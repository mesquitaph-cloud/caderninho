package br.app.soneca;

import androidx.annotation.NonNull;
import com.google.firebase.messaging.FirebaseMessagingService;
import com.google.firebase.messaging.RemoteMessage;
import java.util.Map;

// O push do sono (item 126): a função sono-push do Supabase manda uma mensagem só de dados quando outro
// celular da família anota Ninou, Dormiu ou Acordou. {type: "sono", state} mostra ou troca a notificação;
// {type: "sono", end: <bebê>} tira. Estes métodos já rodam fora da tela principal.
public class SonoPushService extends FirebaseMessagingService {
    @Override
    public void onMessageReceived(@NonNull RemoteMessage message) {
        Map<String, String> data = message.getData();
        if (!"sono".equals(data.get("type"))) return;
        // Item 142: bebê dormindo ou ninando em outro celular: o aviso da janela de sono daqui não vale mais.
        String state = data.get("state");
        if (state != null) {
            try { Sono.cancelWindowNotice(getApplicationContext(), new org.json.JSONObject(state).optString("baby")); }
            catch (org.json.JSONException e) { /* o cartão segue normal */ }
        }
        if (Sono.pushed(getApplicationContext(), data.get("state"), data.get("end"))) {
            SonoPlugin.pushed();
            Sono.awaitAnimation();
        }
    }

    // O Firebase trocou o endereço deste aparelho: avisa o servidor mesmo com o app fechado.
    @Override
    public void onNewToken(@NonNull String token) {
        Sono.newToken(getApplicationContext(), token);
        SonoPlugin.pushed();
    }
}
