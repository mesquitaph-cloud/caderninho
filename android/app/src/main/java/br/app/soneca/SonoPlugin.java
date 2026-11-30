package br.app.soneca;

import com.getcapacitor.JSObject;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;
import org.json.JSONException;
import org.json.JSONObject;

// Ponte do sono na tela de bloqueio: update({state}) guarda o estado e mostra (ou fecha) a notificação;
// get() devolve {state}; o evento "changed" avisa quando o "Acordou" de lá mudou algo. A permissão de
// notificações é pedida pelo app (sonoAsk, no app.js); sem ela, a notificação não aparece.
@CapacitorPlugin(name = "Sono")
public class SonoPlugin extends Plugin {
    private static SonoPlugin current;

    @Override
    public void load() { current = this; }

    static void changed() {
        if (current != null) current.notifyListeners("changed", new JSObject());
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
        // trazer a ninada de volta.
        if (t != null && old != null && t.optBoolean("lull") && old.optString("from").equals(t.optString("sleep"))
            && System.currentTimeMillis() - old.optLong("start") < 30000) {
            changed();
            call.resolve();
            return;
        }
        Sono.save(getContext(), t);
        Sono.show(getContext(), t);
        call.resolve();
    }

    @PluginMethod
    public void get(PluginCall call) {
        JSObject r = new JSObject();
        r.put("state", Sono.prefs(getContext()).getString(Sono.KEY, null));
        call.resolve(r);
    }
}
