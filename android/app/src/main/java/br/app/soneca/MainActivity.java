package br.app.soneca;

import android.os.Bundle;
import androidx.core.view.WindowCompat;
import com.getcapacitor.BridgeActivity;

public class MainActivity extends BridgeActivity {
    @Override
    public void onCreate(Bundle savedInstanceState) {
        // Plugin do próprio app (a mamada na tela de bloqueio); registra antes de a ponte subir.
        registerPlugin(MamadaPlugin.class);
        registerPlugin(SonoPlugin.class);
        // Item 140: tela de ponta a ponta em todos os Android (no 15 em diante o sistema já obriga). O recuo para
        // nada ficar atrás das barras nem do teclado é feito pelo plugin SystemBars do Capacitor.
        WindowCompat.setDecorFitsSystemWindows(getWindow(), false);
        super.onCreate(savedInstanceState);
    }
}
