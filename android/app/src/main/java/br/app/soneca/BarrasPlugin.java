package br.app.soneca;

import android.content.Context;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;

// Item 161: o app avisa o tema escolhido em Perfil > Aparência, para os ícones das barras acompanharem.
// tema({tema}): "light", "dark" ou "" (seguir o celular). Fica guardado para já valer na próxima abertura.
@CapacitorPlugin(name = "Barras")
public class BarrasPlugin extends Plugin {
    static String tema(Context context) {
        return context.getSharedPreferences("soneca_barras", Context.MODE_PRIVATE).getString("tema", "");
    }

    @PluginMethod
    public void tema(PluginCall call) {
        getContext().getSharedPreferences("soneca_barras", Context.MODE_PRIVATE)
            .edit().putString("tema", call.getString("tema", "")).apply();
        getActivity().runOnUiThread(() -> {
            ((MainActivity) getActivity()).ajustarBarras();
            call.resolve();
        });
    }
}
