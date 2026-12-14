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
        registerPlugin(BarrasPlugin.class);
        // Item 140: tela de ponta a ponta em todos os Android (no 15 em diante o sistema já obriga). O recuo para
        // nada ficar atrás das barras nem do teclado é feito pelo plugin SystemBars do Capacitor.
        WindowCompat.setDecorFitsSystemWindows(getWindow(), false);
        super.onCreate(savedInstanceState);
    }

    // Item 161: com as barras transparentes, a hora, a bateria e os botões de baixo têm de acompanhar o tema que
    // o app está mostrando (escuros no claro, claros no escuro). Esse tema é o escolhido em Perfil > Aparência,
    // que pode ser o contrário do tema do celular; sem escolha, vale o do celular. O pedido é refeito quando o
    // app volta, ganha o foco (depois da abertura) ou o tema muda.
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
        // Depois do super: o SystemBars do Capacitor reaplica aqui o tema do celular.
        super.onConfigurationChanged(newConfig);
        ajustarBarras();
    }

    void ajustarBarras() {
        Configuration config = new Configuration(getResources().getConfiguration());
        String tema = BarrasPlugin.tema(this);
        boolean noite = tema.equals("dark")
            || (!tema.equals("light") && (config.uiMode & Configuration.UI_MODE_NIGHT_MASK) == Configuration.UI_MODE_NIGHT_YES);
        WindowInsetsControllerCompat barras =
            WindowCompat.getInsetsController(getWindow(), getWindow().getDecorView());
        barras.setAppearanceLightStatusBars(!noite);
        barras.setAppearanceLightNavigationBars(!noite);
        // Em WebView antigo o app não desenha atrás das barras: quem aparece ali é o fundo da janela, que
        // também precisa ser o do tema do app, senão os ícones somem nele.
        config.uiMode = (config.uiMode & ~Configuration.UI_MODE_NIGHT_MASK)
            | (noite ? Configuration.UI_MODE_NIGHT_YES : Configuration.UI_MODE_NIGHT_NO);
        getWindow().getDecorView().setBackgroundColor(
            createConfigurationContext(config).getColor(R.color.soneca_abertura_fundo));
    }
}
