package br.app.soneca;

import com.getcapacitor.JSObject;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;
import com.google.firebase.messaging.FirebaseMessaging;
import org.json.JSONException;
import org.json.JSONObject;

// Ponte do sono na tela de bloqueio: update({state}) guarda o estado e mostra (ou fecha) a notificação;
// get() devolve {state}; o evento "changed" avisa quando o "Acordou" de lá mudou algo ({push: true} quando
// foi um push de outro celular). push() guarda os dados do push (item 126) e devolve o endereço deste aparelho. A permissão de
// notificações é pedida pelo app (sonoAsk, no app.js); sem ela, a notificação não aparece.
@CapacitorPlugin(name = "Sono")
public class SonoPlugin extends Plugin {
    private static SonoPlugin current;

    @Override
    public void load() { current = this; }

    static void changed() {
        if (current != null) current.notifyListeners("changed", new JSObject());
    }

    static void pushed() {
        if (current != null) current.notifyListeners("changed", new JSObject().put("push", true));
    }

    // push({device, secret, url, apikey, on}) devolve {platform, token}. Sem o google-services.json na
    // compilação, o Firebase não liga e não há token: o app segue como antes.
    @PluginMethod
    public void push(PluginCall call) {
        boolean on = Boolean.TRUE.equals(call.getBoolean("on", false));
        JSONObject cfg = Sono.config(getContext());
        if (cfg == null) cfg = new JSONObject();
        try {
            for (String k : new String[] { "device", "secret", "url", "apikey" }) if (call.getString(k) != null) cfg.put(k, call.getString(k));
            cfg.put("on", on);
        } catch (JSONException e) { call.reject("Dados inválidos"); return; }
        Sono.prefs(getContext()).edit().putString("push", cfg.toString()).apply();
        JSObject r = new JSObject().put("platform", "android");
        if (!on) { call.resolve(r); return; }
        try {
            FirebaseMessaging.getInstance().getToken().addOnCompleteListener(task -> {
                if (task.isSuccessful()) r.put("token", task.getResult());
                call.resolve(r);
            });
        } catch (IllegalStateException e) {
            call.resolve(r);
        }
    }

    @PluginMethod
    public void update(PluginCall call) {
        String s = call.getString("state");
        JSONObject t = null;
        if (s != null) {
            try { t = new JSONObject(s); } catch (JSONException e) { call.reject("Estado inválido"); return; }
        }
        // Um toque em "Acordou" que o app ainda não leu não pode ser apagado por uma atualização do mesmo sono.
        JSONObject old = Sono.load(getContext());
        if (t != null && old != null && old.has("woke") && !t.has("woke") && old.optString("sleep").equals(t.optString("sleep"))) {
            changed();
            call.resolve();
            return;
        }
        // Depois de um "Dormiu" do Ninar enviado pela tela de bloqueio, o app, ainda sem o sono novo, não pode
        // trazer a ninada de volta. Do mesmo jeito, depois do "Voltar a ninar" (item 212), o sono encerrado.
        if (t != null && old != null && old.optString("from").equals(t.optString("sleep"))
            && System.currentTimeMillis() - old.optLong("start") < 30000) {
            changed();
            call.resolve();
            return;
        }
        Sono.save(getContext(), t);
        if (t == null) Sono.show(getContext(), null);
        else Sono.change(getContext(), old, t, 0);
        call.resolve();
    }

    @PluginMethod
    public void get(PluginCall call) {
        JSObject r = new JSObject();
        r.put("state", Sono.prefs(getContext()).getString(Sono.KEY, null));
        call.resolve(r);
    }
}
