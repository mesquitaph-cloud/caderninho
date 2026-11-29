import Foundation
import ActivityKit
import AppIntents

// O sono na tela de bloqueio do iPhone (item 116): uma Atividade ao Vivo com há quanto tempo o bebê dorme e
// o botão "Acordou". O estado vem do app (sono-bloqueio.js), guardado no grupo do app: {sleep, baby, family,
// start, key, url, apikey}, horários em milissegundos. O botão acrescenta {woke, sent, failed} e, com a chave
// do supabase/033, grava o "Acordou" sem abrir o app. Entra no app e no widget; o que só o app faz (abrir a
// Atividade e enviar) fica fora do widget (WIDGET). A mamada continua em MamadaShared.swift.

@available(iOS 16.1, *)
struct SonoAttributes: ActivityAttributes {
    struct ContentState: Codable, Hashable {
        var start: Date    // quando dormiu
        var woke: Date?    // depois do "Acordou"
        var sent: Bool     // o "Acordou" já chegou ao banco
    }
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
}

extension Notification.Name {
    static let sonoMudou = Notification.Name("br.app.soneca.sonoMudou")
}

enum SonoStore {
    // Igual ao app: depois de 14 horas o "Dormiu" é tratado como esquecido.
    static let longSleep: Double = 14 * 60 * 60
    static var defaults: UserDefaults? { UserDefaults(suiteName: "group.br.app.soneca") }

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
    // Abre, atualiza ou fecha a Atividade conforme o estado guardado. Só o app pode abrir uma Atividade, e só
    // com ele na tela. Depois de 8 horas o iPhone encerra a Atividade; abrir o app abre outra.
    static func sync() async {
        let acts = Activity<SonoAttributes>.activities
        guard let s = SonoStore.load(), Date().timeIntervalSince1970 - s.start / 1000 < SonoStore.longSleep else {
            for a in acts { await a.end(nil, dismissalPolicy: .immediate) }
            return
        }
        if s.woke != nil { return }
        let start = Date(timeIntervalSince1970: s.start / 1000)
        let content = ActivityContent(state: SonoAttributes.ContentState(start: start, woke: nil, sent: false),
                                      staleDate: start.addingTimeInterval(SonoStore.longSleep))
        let live = acts.first { $0.activityState == .active || $0.activityState == .stale }
        for a in acts where a.id != live?.id { await a.end(nil, dismissalPolicy: .immediate) }
        if let live {
            await live.update(content)
        } else if ActivityAuthorizationInfo().areActivitiesEnabled {
            _ = try? Activity.request(attributes: SonoAttributes(), content: content, pushType: nil)
        }
    }

    // O aviso depois do "Acordou": enviado, sai em alguns segundos; sem envio, fica até 4 horas.
    static func finish(_ s: SonoState, sent: Bool) async {
        guard let woke = s.woke else { return }
        let content = ActivityContent(state: SonoAttributes.ContentState(
            start: Date(timeIntervalSince1970: s.start / 1000), woke: Date(timeIntervalSince1970: woke / 1000), sent: sent),
            staleDate: nil)
        for a in Activity<SonoAttributes>.activities {
            await a.end(content, dismissalPolicy: .after(Date().addingTimeInterval(sent ? 8 : 4 * 60 * 60)))
        }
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
        r.httpBody = try? JSONSerialization.data(withJSONObject: ["k": key, "woke_at": iso.string(from: Date(timeIntervalSince1970: woke / 1000))])
        guard let (data, response) = try? await URLSession.shared.data(for: r),
              (response as? HTTPURLResponse)?.statusCode == 200 else { return nil }
        return try? JSONDecoder().decode(String.self, from: data)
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
        guard var s = SonoStore.load(), s.woke == nil else {
            await SonoLive.sync()
            return .result()
        }
        // A hora do toque fica guardada antes de tentar enviar.
        s.woke = (Date().timeIntervalSince1970 * 1000).rounded()
        SonoStore.save(s)
        NotificationCenter.default.post(name: .sonoMudou, object: nil)
        let answer = await SonoLive.post(s)
        let sent = answer == "ok" || answer == "already"
        // O app pode ter resolvido ou trocado o estado enquanto a rede respondia.
        if var cur = SonoStore.load(), cur.woke == s.woke {
            if sent { cur.sent = true } else { cur.failed = true }
            SonoStore.save(cur)
            await SonoLive.finish(cur, sent: sent)
        }
        NotificationCenter.default.post(name: .sonoMudou, object: nil)
        #endif
        return .result()
    }
}
