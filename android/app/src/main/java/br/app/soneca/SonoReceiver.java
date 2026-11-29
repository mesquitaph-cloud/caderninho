package br.app.soneca;

import android.content.BroadcastReceiver;
import android.content.Context;
import android.content.Intent;

// O botão "Acordou" da notificação do sono: grava sem abrir o app.
public class SonoReceiver extends BroadcastReceiver {
    @Override
    public void onReceive(Context context, Intent i) {
        if (!Sono.ACT_WAKE.equals(i.getAction())) return;
        Context c = context.getApplicationContext();
        if (Sono.tapped(c) == null) return;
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
