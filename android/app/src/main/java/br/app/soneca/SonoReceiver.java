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
        boolean again = Sono.ACT_AGAIN.equals(a);
        if (!again && !Sono.ACT_WAKE.equals(a) && !Sono.ACT_SLEPT.equals(a) && !Sono.ACT_STOP.equals(a)) return;
        Context c = context.getApplicationContext();
        if ((again ? Sono.tappedAgain(c) : Sono.tapped(c, a)) == null) return;
        SonoPlugin.changed();
        PendingResult pending = goAsync();
        new Thread(() -> {
            try {
                if (!Sono.send(c)) Sono.sendLater(c);
                SonoPlugin.changed();
            } finally {
                pending.finish();
            }
        }).start();
    }
}
