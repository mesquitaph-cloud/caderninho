package br.app.soneca;

import android.content.BroadcastReceiver;
import android.content.Context;
import android.content.Intent;

// Os botões da notificação ("Acordou" no sono; "Dormiu" e "Parar" no Ninar; "Voltar a ninar" depois do
// "Acordou"): gravam sem abrir o app.
public class SonoReceiver extends BroadcastReceiver {
    @Override
    public void onReceive(Context context, Intent i) {
        String a = i.getAction();
        if (Sono.ACT_PLACE.equals(a)) {
            Context app = context.getApplicationContext();
            if (!Sono.tappedPlace(app)) return;
            SonoPlugin.changed();
            PendingResult sending = goAsync();
            new Thread(() -> {
                try { Sono.sendPlaces(app); SonoPlugin.changed(); } finally { sending.finish(); }
            }).start();
            return;
        }
        boolean again = Sono.ACT_AGAIN.equals(a);
        if (!again && !Sono.ACT_WAKE.equals(a) && !Sono.ACT_SLEPT.equals(a) && !Sono.ACT_STOP.equals(a)) return;
        Context c = context.getApplicationContext();
        org.json.JSONObject tapped = again ? Sono.tappedAgain(c) : Sono.tapped(c, a);
        if (tapped == null) return;
        if (!again) Sono.confirm(c, tapped);
        SonoPlugin.changed();
        PendingResult pending = goAsync();
        new Thread(() -> {
            try {
                if (!Sono.send(c)) Sono.sendLater(c);
                SonoPlugin.changed();
                // Só com folga: o Android dá cerca de 10 s ao receptor.
                if (System.currentTimeMillis() - tapped.optLong("woke") < 5000) Sono.awaitAnimation();
            } finally {
                pending.finish();
            }
        }).start();
    }
}
