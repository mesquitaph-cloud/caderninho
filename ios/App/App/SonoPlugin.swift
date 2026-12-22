import Foundation
import Capacitor

// Ponte do sono na tela de bloqueio, com a mesma forma do plugin do Android: update({state}) guarda o estado
// e abre, atualiza ou fecha a Atividade ao Vivo; get() devolve {state}; o evento "changed" avisa quando o
// "Acordou" da tela de bloqueio mudou algo ({push: true} quando foi um push de outro celular). push() guarda
// os dados do push (item 126) e devolve os endereços deste iPhone.
@objc(SonoPlugin)
public class SonoPlugin: CAPPlugin, CAPBridgedPlugin {
    public let identifier = "SonoPlugin"
    public let jsName = "Sono"
    public let pluginMethods: [CAPPluginMethod] = [
        CAPPluginMethod(name: "update", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "get", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "push", returnType: CAPPluginReturnPromise),
    ]

    override public func load() {
        NotificationCenter.default.addObserver(forName: .sonoMudou, object: nil, queue: .main) { [weak self] n in
            self?.notifyListeners("changed", data: ["push": n.userInfo?["push"] as? Bool ?? false])
        }
    }

    @objc func update(_ call: CAPPluginCall) {
        let raw = call.getString("state")
        // Um toque em "Acordou" que o app ainda não leu não pode ser apagado por uma atualização do mesmo sono.
        if let d = raw?.data(using: .utf8), let new = try? JSONDecoder().decode(SonoState.self, from: d),
           let old = SonoStore.load(), old.woke != nil, new.woke == nil, old.sleep == new.sleep {
            notifyListeners("changed", data: [:])
            call.resolve()
            return
        }
        // Depois de um "Dormiu" do Ninar enviado pela tela de bloqueio, o app, ainda sem o sono novo, não pode
        // trazer a ninada de volta. Do mesmo jeito, depois do "Voltar a ninar" (item 212), o sono encerrado.
        if let d = raw?.data(using: .utf8), let new = try? JSONDecoder().decode(SonoState.self, from: d),
           let old = SonoStore.load(), old.from == new.sleep, Date().timeIntervalSince1970 - old.start / 1000 < 30 {
            notifyListeners("changed", data: [:])
            call.resolve()
            return
        }
        SonoStore.saveRaw(raw)
        if #available(iOS 16.2, *) {
            Task { await SonoLive.sync(); call.resolve() }
        } else {
            call.resolve()
        }
    }

    // push({device, secret, url, apikey, on}) devolve {platform, token, activity}. "token" abre a Atividade de
    // longe (iOS 17.2+); "activity" muda e encerra a que está aberta.
    @objc func push(_ call: CAPPluginCall) {
        var c = SonoStore.pushConfig() ?? SonoPushConfig()
        if let v = call.getString("device") { c.device = v }
        if let v = call.getString("secret") { c.secret = v }
        if let v = call.getString("url") { c.url = v }
        if let v = call.getString("apikey") { c.apikey = v }
        c.on = call.getBool("on") ?? false
        SonoStore.savePushConfig(c)
        let on = c.on
        guard #available(iOS 16.2, *) else { return call.resolve() }
        Task { @MainActor in
            var r: [String: Any] = ["platform": "ios"]
            if on {
                SonoPush.observe()
                if let t = SonoPush.startToken() { r["token"] = t }
                if let a = SonoPush.activityToken() { r["activity"] = a }
            }
            call.resolve(r)
        }
    }

    @objc func get(_ call: CAPPluginCall) {
        if #available(iOS 16.2, *) { SonoLive.adopt() }
        var r: [String: Any] = [:]
        if let s = SonoStore.raw() { r["state"] = s }
        call.resolve(r)
    }
}
