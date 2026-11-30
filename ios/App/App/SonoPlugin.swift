import Foundation
import Capacitor

// Ponte do sono na tela de bloqueio, com a mesma forma do plugin do Android: update({state}) guarda o estado
// e abre, atualiza ou fecha a Atividade ao Vivo; get() devolve {state}; o evento "changed" avisa quando o
// "Acordou" da tela de bloqueio mudou algo.
@objc(SonoPlugin)
public class SonoPlugin: CAPPlugin, CAPBridgedPlugin {
    public let identifier = "SonoPlugin"
    public let jsName = "Sono"
    public let pluginMethods: [CAPPluginMethod] = [
        CAPPluginMethod(name: "update", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "get", returnType: CAPPluginReturnPromise),
    ]

    override public func load() {
        NotificationCenter.default.addObserver(forName: .sonoMudou, object: nil, queue: .main) { [weak self] _ in
            self?.notifyListeners("changed", data: [:])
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
        // trazer a ninada de volta.
        if let d = raw?.data(using: .utf8), let new = try? JSONDecoder().decode(SonoState.self, from: d),
           let old = SonoStore.load(), new.lull == true, old.from == new.sleep, Date().timeIntervalSince1970 - old.start / 1000 < 30 {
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

    @objc func get(_ call: CAPPluginCall) {
        var r: [String: Any] = [:]
        if let s = SonoStore.raw() { r["state"] = s }
        call.resolve(r)
    }
}
