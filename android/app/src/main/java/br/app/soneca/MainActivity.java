package br.app.soneca;

import android.content.res.Configuration;
import android.os.Bundle;
import androidx.core.view.WindowCompat;
import androidx.core.view.WindowInsetsControllerCompat;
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

    // Item 161: com as barras transparentes, a hora, a bateria e os botões de baixo têm de acompanhar o tema
    // (escuros de dia, claros de noite). Os estilos já pedem isso, mas no Samsung saíam brancos sobre o creme;
    // por isso o pedido é refeito quando o app volta, ganha o foco (depois da abertura) ou o tema muda.
    @Override
    public void onResume() {
        super.onResume();
        ajustarBarras();
    }

    @Override
    public void onWindowFocusChanged(boolean hasFocus) {
        super.onWindowFocusChanged(hasFocus);
        if (hasFocus) ajustarBarras();
    }

    @Override
    public void onConfigurationChanged(Configuration newConfig) {
        // Depois do super: o SystemBars do Capacitor reaplica aqui o tema antigo.
        super.onConfigurationChanged(newConfig);
        ajustarBarras();
    }

    private void ajustarBarras() {
        boolean dia = (getResources().getConfiguration().uiMode & Configuration.UI_MODE_NIGHT_MASK)
            != Configuration.UI_MODE_NIGHT_YES;
        WindowInsetsControllerCompat barras =
            WindowCompat.getInsetsController(getWindow(), getWindow().getDecorView());
        barras.setAppearanceLightStatusBars(dia);
        barras.setAppearanceLightNavigationBars(dia);
    }
}
