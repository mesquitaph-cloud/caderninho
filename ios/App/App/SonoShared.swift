import Foundation
import ActivityKit
import UserNotifications
import AppIntents

// O sono na tela de bloqueio do iPhone (item 116): uma Atividade ao Vivo com há quanto tempo o bebê dorme e
// o botão "Acordou". O estado vem do app (sono-bloqueio.js), guardado no grupo do app: {sleep, baby, family,
// start, key, url, apikey}, horários em milissegundos. O botão acrescenta {woke, sent, failed} e, com a chave
// do supabase/033, grava o "Acordou" sem abrir o app. Entra no app e no widget; o que só o app faz (abrir a
// Atividade e enviar) fica fora do widget (WIDGET). A mamada continua em MamadaShared.swift.
// Ninar (item 121): a mesma Atividade, com lull = true (e em "sleep" o id da ninada) e os botões "Dormiu" e
// "Parar". O toque acrescenta {woke (a hora do toque), act}. No "Dormiu" enviado, o estado vira o do sono
// novo (com "from", a ninada) e a mesma Atividade passa a mostrar o sono.
// Push (item 126): a função sono-push do Supabase abre (iOS 17.2+), muda e encerra a Atividade quando outro
// celular da família anota. A Atividade que chega assim não passa pelo app: o que os botões precisam vem
// dentro dela ("info"), e adopt() guarda no celular antes de usar.
// Voltar a ninar (item 212): com o "Acordou" enviado, o botão fica 10 segundos no cartão ("again" = até
// quando). O toque começa uma ninada (supabase/049). O sono encerrado fica à parte, em "sonoAgain", porque o
// app pode limpar o estado assim que lê o "Acordou". Sem resposta do banco, o estado leva "relull" (a hora
// do toque) e o app grava quando for aberto.

@available(iOS 16.1, *)
struct SonoAttributes: ActivityAttributes {
    struct ContentState: Codable, Hashable {
        var start: Date    // quando dormiu
        var woke: Date?    // depois do "Acordou"
        var sent: Bool     // o toque já chegou ao banco
        var lull: Bool? = nil     // ninando (e não dormindo)
        var act: String? = nil    // no Ninar, o botão tocado: "slept" ou "stop"
        var info: SonoPushInfo? = nil   // só no que chegou por push
        var tap: Bool? = nil     // tocado no "Dormiu", no "Acordou" ou no "Voltar a ninar", esperando o banco
        var again: Date? = nil   // até quando vale o "Voltar a ninar" (item 212)
        var place: String? = nil // "colo" ou "berco": com ele o cartão tem o botão do lugar (item 146)
    }
}

struct SonoPushInfo: Codable, Hashable {
    var sleep: String
    var baby: String
    var family: String
    var key: String?
    var place: String? = nil
}

// Entregue pelo app (plugin "Sono", push). on = false: chave Sono desligada ou conta desconectada.
struct SonoPushConfig: Codable {
    var device = ""
    var secret = ""
    var url = ""
    var apikey = ""
    var on = false
}

struct SonoState: Codable {
    var sleep: String
    var baby: String
    var family: String
    var start: Double
    var key: String?
    var url: String
    var apikey: String
    var woke: Double?
    var sent: Bool?
    var failed: Bool?
    var lull: Bool?
    var act: String?
    var from: String?
    var relull: Double? = nil   // "Voltar a ninar" tocado e ainda não gravado
    var until: Double? = nil    // só em "sonoAgain"
    var place: String? = nil    // "colo" ou "berco" (item 146)
    var moves: [SonoMove]? = nil   // toques do lugar ainda não gravados
}

struct SonoMove: Codable, Hashable {
    var t: Double
    var p: String
}

// A resposta da lull_with_key (supabase/034) e da relull_with_key (supabase/049, com "lull").
struct LullAnswer: Codable {
    var status: String
    var sleep: String?
    var key: String?
    var lull: String? = nil
}

extension Notification.Name {
    static let sonoMudou = Notification.Name("br.app.soneca.sonoMudou")
}

enum SonoStore {
    // Igual ao app: depois de 14 horas o "Dormiu" é tratado como esquecido.
    static let longSleep: Double = 14 * 60 * 60
    // E uma ninada sem fim, depois de 3 horas (LONG_LULL no util.js).
    static let longLull: Double = 3 * 60 * 60
    static func limit(_ s: SonoState) -> Double { s.lull == true ? longLull : longSleep }
    static var defaults: UserDefaults? { UserDefaults(suiteName: "group.br.app.soneca") }

    static func pushConfig() -> SonoPushConfig? {
        guard let d = defaults?.data(forKey: "sonoPush") else { return nil }
        return try? JSONDecoder().decode(SonoPushConfig.self, from: d)
    }
    static func savePushConfig(_ c: SonoPushConfig) { defaults?.set(try? JSONEncoder().encode(c), forKey: "sonoPush") }

    // O sono que acabou de ser encerrado, enquanto o "Voltar a ninar" está no cartão.
    static func loadAgain() -> SonoState? {
        guard let d = defaults?.data(forKey: "sonoAgain") else { return nil }
        return try? JSONDecoder().decode(SonoState.self, from: d)
    }
    static func saveAgain(_ s: SonoState?) {
        guard let s, let d = try? JSONEncoder().encode(s) else { defaults?.removeObject(forKey: "sonoAgain"); return }
        defaults?.set(d, forKey: "sonoAgain")
    }

    static func raw() -> String? { defaults?.string(forKey: "sono") }
    static func saveRaw(_ s: String?) { defaults?.set(s, forKey: "sono") }
    static func load() -> SonoState? {
        guard let d = raw()?.data(using: .utf8) else { return nil }
        return try? JSONDecoder().decode(SonoState.self, from: d)
    }
    static func save(_ s: SonoState) {
        guard let d = try? JSONEncoder().encode(s) else { return }
        saveRaw(String(data: d, encoding: .utf8))
    }
}

#if !WIDGET
@available(iOS 16.2, *)
enum SonoLive {
    // Atividades mostrando o "Acordou" antes de encerrar: o app não as fecha no meio da animação.
    @MainActor private static var farewell = Set<String>()

    // Abre, atualiza ou fecha a Atividade conforme o estado guardado. Só o app pode abrir uma Atividade, e só
    // com ele na tela. Depois de 8 horas o iPhone encerra a Atividade; abrir o app abre outra.
    @MainActor static func sync() async {
        let acts = Activity<SonoAttributes>.activities
        guard let s = SonoStore.load(), Date().timeIntervalSince1970 - s.start / 1000 < SonoStore.limit(s),
              !(s.act == "stop" && s.sent == true) else {
            // O "Acordou" enviado já tem hora para sair da tela de bloqueio.
            for a in acts where !farewell.contains(a.id) && !(a.activityState == .ended && a.content.state.sent) {
                await a.end(nil, dismissalPolicy: .immediate)
            }
            return
        }
        if s.woke != nil { return }
        let start = Date(timeIntervalSince1970: s.start / 1000)
        let content = ActivityContent(state: SonoAttributes.ContentState(start: start, woke: nil, sent: false, lull: s.lull, place: s.place),
                                      staleDate: start.addingTimeInterval(SonoStore.limit(s)))
        let live = acts.first { $0.activityState == .active || $0.activityState == .stale }
        for a in acts where a.id != live?.id { await a.end(nil, dismissalPolicy: .immediate) }
        if let live {
            await live.update(content)
        } else if ActivityAuthorizationInfo().areActivitiesEnabled {
            // Com endereço de push; sem a permissão de push no app, abre como antes.
            if (try? Activity.request(attributes: SonoAttributes(), content: content, pushType: .token)) == nil {
                _ = try? Activity.request(attributes: SonoAttributes(), content: content, pushType: nil)
            }
        }
    }

    // O que chegou por push passa a ser o estado guardado no celular. Um toque daqui que ainda não foi enviado
    // vem antes.
    static func adopt() {
        guard let cfg = SonoStore.pushConfig(), cfg.on,
              let a = Activity<SonoAttributes>.activities.first(where: {
                  ($0.activityState == .active || $0.activityState == .stale) && $0.content.state.info != nil }),
              a.content.state.woke == nil, let info = a.content.state.info else { return }
        let start = (a.content.state.start.timeIntervalSince1970 * 1000).rounded()
        if let cur = SonoStore.load() {
            if cur.woke != nil && (cur.sent != true || cur.relull != nil) { return }
            // Um toque do lugar daqui ainda por enviar vem antes do que chegou.
            if cur.woke == nil && cur.sleep == info.sleep && cur.start == start && (cur.moves != nil || cur.place == info.place) { return }
        }
        SonoStore.save(SonoState(sleep: info.sleep, baby: info.baby, family: info.family, start: start, key: info.key,
                                 url: cfg.url, apikey: cfg.apikey, lull: a.content.state.lull == true ? true : nil, place: info.place))
    }

    // Os botões gravam dizendo qual aparelho gravou: o push não volta para ele.
    private static func identify(_ r: inout URLRequest) {
        if let device = SonoStore.pushConfig()?.device, !device.isEmpty { r.setValue(device, forHTTPHeaderField: "x-soneca-device") }
    }

    // O toque aparece no cartão antes da resposta do banco: o botão confirma, como no app (item 129).
    private static func confirmTap(_ s: SonoState) async {
        let start = Date(timeIntervalSince1970: s.start / 1000)
        let content = ActivityContent(state: SonoAttributes.ContentState(start: start, woke: nil, sent: false, lull: s.lull, tap: true, place: s.place),
                                      staleDate: start.addingTimeInterval(SonoStore.limit(s)))
        for a in Activity<SonoAttributes>.activities where a.activityState == .active || a.activityState == .stale {
            await a.update(content)
        }
    }

    private static func pause(_ seconds: Double) async {
        if seconds > 0 { try? await Task.sleep(nanoseconds: UInt64(seconds * 1_000_000_000)) }
    }
    // Uma resposta rápida não corta a confirmação do botão (0,6 s).
    private static func letTapShow(since tapped: Date) async { await pause(0.65 - Date().timeIntervalSince(tapped)) }

    // O aviso depois do "Acordou". Enviado: a Atividade continua aberta por 3 s, para a animação aparecer na
    // Ilha Dinâmica (a encerrada sai dela na hora), e fica 8 s na tela de bloqueio. Sem envio: até 4 horas.
    @MainActor static func finish(_ s: SonoState, sent: Bool) async {
        guard let woke = s.woke else { return }
        let content = ActivityContent(state: SonoAttributes.ContentState(
            start: Date(timeIntervalSince1970: s.start / 1000), woke: Date(timeIntervalSince1970: woke / 1000), sent: sent,
            lull: s.lull, act: s.act),
            staleDate: nil)
        let acts = Activity<SonoAttributes>.activities
        guard sent else {
            for a in acts { await a.end(content, dismissalPolicy: .after(Date().addingTimeInterval(4 * 60 * 60))) }
            return
        }
        // Item 212: o botão "Voltar a ninar" (iOS 17+, só no sono e com a chave).
        var again = false
        if #available(iOS 17.0, *) { again = s.lull != true && s.key != nil }
        let dismissal = Date().addingTimeInterval(8)
        for a in acts { farewell.insert(a.id) }
        for a in acts { await a.update(content) }
        // Primeiro a capivara se espreguiça; depois o botão.
        await pause(again ? 2.4 : 3)
        if again, sameTap(s) {
            let until = Date().addingTimeInterval(10)
            var ended = s
            ended.until = (until.timeIntervalSince1970 * 1000).rounded()
            SonoStore.saveAgain(ended)
            var state = content.state
            state.again = until
            // Se o iPhone parar o app antes dos 10 s, "stale" tira o botão do cartão.
            for a in acts { await a.update(ActivityContent(state: state, staleDate: until)) }
            await pause(10)
            // Tocado: quem cuida do cartão agora é o againTap().
            guard SonoStore.loadAgain()?.woke == s.woke else { return }
            SonoStore.saveAgain(nil)
        }
        for a in acts { farewell.remove(a.id) }
        // Só encerra se ainda for o daquele toque: não fecha um sono ou uma ninada que começou enquanto isso.
        if !sameTap(s) {
            await sync()
            return
        }
        // Um push de outro celular pode ter posto um sono novo no cartão (vem com "info"): esse fica.
        for a in acts where a.content.state.woke != nil || a.content.state.info == nil {
            await a.end(content, dismissalPolicy: again ? .immediate : .after(dismissal))
        }
    }

    // O estado guardado ainda é o daquele "Acordou" (ou o app já o leu e limpou).
    private static func sameTap(_ s: SonoState) -> Bool {
        guard let cur = SonoStore.load() else { return true }
        return cur.woke == s.woke && cur.sleep == s.sleep
    }

    // "Voltar a ninar": guarda a hora, envia e o mesmo cartão vira o do Ninar.
    @MainActor static func againTap() async {
        guard let a = SonoStore.loadAgain(), let woke = a.woke, let until = a.until,
              Date().timeIntervalSince1970 * 1000 < until + 1000 else {
            await sync()
            return
        }
        SonoStore.saveAgain(nil)   // dois toques não gravam em dobro
        if !sameTap(a) {
            for act in Activity<SonoAttributes>.activities { farewell.remove(act.id) }
            await sync()
            return
        }
        let tapped = Date()
        let at = (tapped.timeIntervalSince1970 * 1000).rounded()
        let acts = Activity<SonoAttributes>.activities.filter { $0.activityState == .active || $0.activityState == .stale }
        for act in acts { farewell.insert(act.id) }
        var state = SonoAttributes.ContentState(start: Date(timeIntervalSince1970: a.start / 1000),
                                                woke: Date(timeIntervalSince1970: woke / 1000), sent: true)
        state.tap = true
        state.again = Date(timeIntervalSince1970: until / 1000)
        for act in acts { await act.update(ActivityContent(state: state, staleDate: nil)) }
        let answer = await postAgain(a, tapped: at)
        await letTapShow(since: tapped)
        for act in acts { farewell.remove(act.id) }
        if answer?.status == "ok", let lull = answer?.lull, let key = answer?.key {
            SonoStore.save(SonoState(sleep: lull, baby: a.baby, family: a.family, start: at, key: key,
                                     url: a.url, apikey: a.apikey, lull: true, from: a.sleep))
            await sync()
        } else if answer?.status == "already" {
            for act in acts { await act.end(nil, dismissalPolicy: .immediate) }
        } else {
            // Sem resposta: o app grava a ninada quando for aberto, e o cartão pede para abrir.
            var pending = a
            pending.until = nil
            pending.sent = true
            pending.failed = true
            pending.relull = at
            SonoStore.save(pending)
            state.tap = nil
            state.again = nil
            state.sent = false
            for act in acts { await act.end(ActivityContent(state: state, staleDate: nil), dismissalPolicy: .after(Date().addingTimeInterval(4 * 60 * 60))) }
        }
        NotificationCenter.default.post(name: .sonoMudou, object: nil)
    }

    private static func postAgain(_ s: SonoState, tapped: Double) async -> LullAnswer? {
        guard let key = s.key, let url = URL(string: s.url + "/rest/v1/rpc/relull_with_key") else { return nil }
        let iso = ISO8601DateFormatter()
        iso.formatOptions = [.withInternetDateTime, .withFractionalSeconds]
        var r = URLRequest(url: url, timeoutInterval: 6)
        r.httpMethod = "POST"
        r.setValue(s.apikey, forHTTPHeaderField: "apikey")
        r.setValue("application/json", forHTTPHeaderField: "Content-Type")
        identify(&r)
        r.httpBody = try? JSONSerialization.data(withJSONObject: ["k": key, "tapped_at": iso.string(from: Date(timeIntervalSince1970: tapped / 1000))])
        guard let (data, response) = try? await URLSession.shared.data(for: r),
              (response as? HTTPURLResponse)?.statusCode == 200 else { return nil }
        return try? JSONDecoder().decode(LullAnswer.self, from: data)
    }

    // "Parar" enviado: o cartão some na hora.
    static func endAll() async {
        for a in Activity<SonoAttributes>.activities { await a.end(nil, dismissalPolicy: .immediate) }
    }

    // "Dormiu" ou "Parar" do Ninar, com a chave de uso restrito. Devolve a resposta do banco, ou nil sem rede.
    static func postLull(_ s: SonoState) async -> LullAnswer? {
        guard let key = s.key, let tapped = s.woke, let url = URL(string: s.url + "/rest/v1/rpc/lull_with_key") else { return nil }
        let iso = ISO8601DateFormatter()
        iso.formatOptions = [.withInternetDateTime, .withFractionalSeconds]
        var r = URLRequest(url: url, timeoutInterval: 6)
        r.httpMethod = "POST"
        r.setValue(s.apikey, forHTTPHeaderField: "apikey")
        r.setValue("application/json", forHTTPHeaderField: "Content-Type")
        identify(&r)
        r.httpBody = try? JSONSerialization.data(withJSONObject: ["k": key, "tapped_at": iso.string(from: Date(timeIntervalSince1970: tapped / 1000)), "slept": s.act == "slept"])
        guard let (data, response) = try? await URLSession.shared.data(for: r),
              (response as? HTTPURLResponse)?.statusCode == 200 else { return nil }
        return try? JSONDecoder().decode(LullAnswer.self, from: data)
    }

    // O toque no cartão do Ninar: guarda a hora no celular, envia e troca o cartão.
    // No ator principal, conferir e guardar o toque não se cruzam: dois toques não gravam em dobro.
    @MainActor static func lullTap(_ act: String) async {
        adopt()
        guard var s = SonoStore.load(), s.lull == true, s.woke == nil else {
            await sync()
            return
        }
        let tapped = Date()
        s.woke = (tapped.timeIntervalSince1970 * 1000).rounded()
        s.act = act
        SonoStore.save(s)
        NotificationCenter.default.post(name: .sonoMudou, object: nil)
        if act == "slept" { await confirmTap(s) }
        let answer = await postLull(s)
        if act == "slept" { await letTapShow(since: tapped) }
        // O app pode ter resolvido ou trocado o estado enquanto a rede respondia.
        if var cur = SonoStore.load(), cur.woke == s.woke, cur.sleep == s.sleep {
            if act == "slept", let sleep = answer?.sleep, let key = answer?.key, let tapped = s.woke {
                SonoStore.save(SonoState(sleep: sleep, baby: s.baby, family: s.family, start: tapped, key: key,
                                         url: s.url, apikey: s.apikey, from: s.sleep))
                await sync()
            } else {
                let sent = answer?.status == "ok" || answer?.status == "already"
                if sent { cur.sent = true } else { cur.failed = true }
                SonoStore.save(cur)
                if sent { await endAll() } else { await finish(cur, sent: false) }
            }
        } else {
            await sync()   // o cartão não fica preso na confirmação do botão
        }
        NotificationCenter.default.post(name: .sonoMudou, object: nil)
    }

    // "Coloquei no berço" ou "Voltou para o colo" (item 146): o cartão muda na hora; o toque fica guardado
    // até o banco responder, e sem rede quem envia é o app.
    @MainActor static func placeTap() async {
        adopt()
        guard var s = SonoStore.load(), s.woke == nil, s.lull != true, let now = s.place else {
            await sync()
            return
        }
        let move = SonoMove(t: (Date().timeIntervalSince1970 * 1000).rounded(), p: now == "berco" ? "colo" : "berco")
        s.place = move.p
        s.moves = (s.moves ?? []) + [move]
        SonoStore.save(s)
        await sync()
        NotificationCenter.default.post(name: .sonoMudou, object: nil)
        var sent: [SonoMove] = []
        for m in s.moves ?? [] {
            if await postPlace(s, m) == "ok" { sent.append(m) } else { break }
        }
        if var cur = SonoStore.load(), cur.sleep == s.sleep {
            cur.moves = cur.moves?.filter { !sent.contains($0) }
            if cur.moves?.isEmpty == true { cur.moves = nil }
            SonoStore.save(cur)
        }
        NotificationCenter.default.post(name: .sonoMudou, object: nil)
    }

    private static func postPlace(_ s: SonoState, _ m: SonoMove) async -> String? {
        guard let key = s.key, let url = URL(string: s.url + "/rest/v1/rpc/place_with_key") else { return nil }
        let iso = ISO8601DateFormatter()
        iso.formatOptions = [.withInternetDateTime, .withFractionalSeconds]
        var r = URLRequest(url: url, timeoutInterval: 6)
        r.httpMethod = "POST"
        r.setValue(s.apikey, forHTTPHeaderField: "apikey")
        r.setValue("application/json", forHTTPHeaderField: "Content-Type")
        identify(&r)
        r.httpBody = try? JSONSerialization.data(withJSONObject: ["k": key, "tapped_at": iso.string(from: Date(timeIntervalSince1970: m.t / 1000)), "p": m.p])
        guard let (data, response) = try? await URLSession.shared.data(for: r),
              (response as? HTTPURLResponse)?.statusCode == 200 else { return nil }
        return try? JSONDecoder().decode(String.self, from: data)
    }

    // O toque no "Acordou": guarda a hora no celular, envia e troca o cartão.
    @MainActor static func wakeTap() async {
        adopt()
        guard var s = SonoStore.load(), s.woke == nil, s.lull != true else {
            await sync()
            return
        }
        // A hora do toque fica guardada antes de tentar enviar.
        let tapped = Date()
        s.woke = (tapped.timeIntervalSince1970 * 1000).rounded()
        SonoStore.save(s)
        NotificationCenter.default.post(name: .sonoMudou, object: nil)
        await confirmTap(s)
        let answer = await post(s)
        await letTapShow(since: tapped)
        let sent = answer == "ok" || answer == "already"
        // O app pode ter resolvido ou trocado o estado enquanto a rede respondia.
        if var cur = SonoStore.load(), cur.woke == s.woke {
            if sent { cur.sent = true } else { cur.failed = true }
            SonoStore.save(cur)
            NotificationCenter.default.post(name: .sonoMudou, object: nil)
            await finish(cur, sent: sent)
        } else {
            await sync()
        }
        NotificationCenter.default.post(name: .sonoMudou, object: nil)
    }

    // Grava o "Acordou" com a chave de uso restrito. Devolve a resposta do banco, ou nil sem rede.
    static func post(_ s: SonoState) async -> String? {
        guard let key = s.key, let woke = s.woke, let url = URL(string: s.url + "/rest/v1/rpc/wake_with_key") else { return nil }
        let iso = ISO8601DateFormatter()
        iso.formatOptions = [.withInternetDateTime, .withFractionalSeconds]
        var r = URLRequest(url: url, timeoutInterval: 6)
        r.httpMethod = "POST"
        r.setValue(s.apikey, forHTTPHeaderField: "apikey")
        r.setValue("application/json", forHTTPHeaderField: "Content-Type")
        identify(&r)
        r.httpBody = try? JSONSerialization.data(withJSONObject: ["k": key, "woke_at": iso.string(from: Date(timeIntervalSince1970: woke / 1000))])
        guard let (data, response) = try? await URLSession.shared.data(for: r),
              (response as? HTTPURLResponse)?.statusCode == 200 else { return nil }
        return try? JSONDecoder().decode(String.self, from: data)
    }
}

// Os endereços de push da Atividade (item 126). Ligado na abertura do app (AppDelegate), inclusive quando o
// iPhone abre o app por trás porque um push criou a Atividade.
@available(iOS 16.2, *)
@MainActor
enum SonoPush {
    private static var started = false
    private static var watched = Set<String>()

    static func observe() {
        if started { return }
        started = true
        for a in Activity<SonoAttributes>.activities { watch(a) }
        Task { @MainActor in
            for await a in Activity<SonoAttributes>.activityUpdates { await arrived(a) }
        }
        if #available(iOS 17.2, *) {
            Task { @MainActor in
                for await data in Activity<SonoAttributes>.pushToStartTokenUpdates {
                    await upload(token: hex(data), activity: nil)
                    notify(push: false)
                }
            }
        }
    }

    // O endereço para abrir a Atividade de longe (iOS 17.2+).
    static func startToken() -> String? {
        if #available(iOS 17.2, *) { return Activity<SonoAttributes>.pushToStartToken.map(hex) }
        return nil
    }

    // O endereço da Atividade aberta, para mudar e encerrar.
    static func activityToken() -> String? {
        Activity<SonoAttributes>.activities
            .first { $0.activityState == .active || $0.activityState == .stale }?
            .pushToken.map(hex)
    }

    private static func arrived(_ a: Activity<SonoAttributes>) async {
        let pushed = a.content.state.info != nil
        if pushed {
            if let baby = a.content.state.info?.baby { cancelWindowNotice(baby: baby) }
            if SonoStore.pushConfig()?.on != true {
                await a.end(nil, dismissalPolicy: .immediate)
                return
            }
            // Um cartão só: o que acabou de chegar substitui os outros.
            for b in Activity<SonoAttributes>.activities where b.id != a.id { await b.end(nil, dismissalPolicy: .immediate) }
            SonoLive.adopt()
        }
        watch(a)
        if pushed { notify(push: true) }
    }

    // Item 142: o aviso da janela de sono é uma notificação local marcada neste iPhone (app.js, winSync). Quando
    // outro celular da família anota Ninou ou Dormiu, o push que abre o cartão acorda o app por trás: é a hora de
    // tirar o aviso, que tocaria com o bebê já dormindo. O id é o do app.js: alertId('janela-' + bebê), e o plugin
    // de notificações usa esse número em texto como identificador.
    private static func cancelWindowNotice(baby: String) {
        var h: Int32 = 7
        for u in ("janela-" + baby).utf16 { h = h &* 31 &+ Int32(u) }
        let id = h == Int32.min ? 2147483648 : max(1, Int(h.magnitude))
        UNUserNotificationCenter.current().removePendingNotificationRequests(withIdentifiers: [String(id)])
    }

    private static func watch(_ a: Activity<SonoAttributes>) {
        if !watched.insert(a.id).inserted { return }
        Task { @MainActor in
            for await data in a.pushTokenUpdates {
                await upload(token: nil, activity: hex(data))
                notify(push: false)
            }
        }
    }

    private static func notify(push: Bool) {
        NotificationCenter.default.post(name: .sonoMudou, object: nil, userInfo: ["push": push])
    }

    private static func hex(_ data: Data) -> String { data.map { String(format: "%02x", $0) }.joined() }

    // Sem o login da pessoa: a chave do aparelho (supabase/036). Se falhar, o app cadastra de novo ao abrir.
    private static func upload(token: String?, activity: String?) async {
        guard let c = SonoStore.pushConfig(), c.on, let url = URL(string: c.url + "/rest/v1/rpc/push_device_tokens") else { return }
        var body: [String: Any] = ["p_device": c.device, "p_secret": c.secret]
        if let token { body["p_token"] = token }
        if let activity { body["p_activity"] = activity }
        var r = URLRequest(url: url, timeoutInterval: 8)
        r.httpMethod = "POST"
        r.setValue(c.apikey, forHTTPHeaderField: "apikey")
        r.setValue("application/json", forHTTPHeaderField: "Content-Type")
        r.httpBody = try? JSONSerialization.data(withJSONObject: body)
        _ = try? await URLSession.shared.data(for: r)
    }
}
#endif

// "Acordou": o sistema roda no processo do app, sem abrir a tela. Com o iPhone bloqueado, pede o desbloqueio.
@available(iOS 17.0, *)
struct SonoAcordouIntent: LiveActivityIntent {
    static var title: LocalizedStringResource = "Acordou"
    static var isDiscoverable: Bool = false

    func perform() async throws -> some IntentResult {
        #if !WIDGET
        await SonoLive.wakeTap()
        #endif
        return .result()
    }
}

// "Coloquei no berço" e "Voltou para o colo" (item 146).
@available(iOS 17.0, *)
struct SonoLugarIntent: LiveActivityIntent {
    static var title: LocalizedStringResource = "Colo ou berço"
    static var isDiscoverable: Bool = false

    func perform() async throws -> some IntentResult {
        #if !WIDGET
        await SonoLive.placeTap()
        #endif
        return .result()
    }
}

// "Voltar a ninar", depois do "Acordou" (item 212).
@available(iOS 17.0, *)
struct VoltarANinarIntent: LiveActivityIntent {
    static var title: LocalizedStringResource = "Voltar a ninar"
    static var isDiscoverable: Bool = false

    func perform() async throws -> some IntentResult {
        #if !WIDGET
        await SonoLive.againTap()
        #endif
        return .result()
    }
}

// "Dormiu" e "Parar" do cartão do Ninar (item 121), como o "Acordou".
@available(iOS 17.0, *)
struct NinarDormiuIntent: LiveActivityIntent {
    static var title: LocalizedStringResource = "Dormiu"
    static var isDiscoverable: Bool = false

    func perform() async throws -> some IntentResult {
        #if !WIDGET
        await SonoLive.lullTap("slept")
        #endif
        return .result()
    }
}

@available(iOS 17.0, *)
struct NinarPararIntent: LiveActivityIntent {
    static var title: LocalizedStringResource = "Parar"
    static var isDiscoverable: Bool = false

    func perform() async throws -> some IntentResult {
        #if !WIDGET
        await SonoLive.lullTap("stop")
        #endif
        return .result()
    }
}
