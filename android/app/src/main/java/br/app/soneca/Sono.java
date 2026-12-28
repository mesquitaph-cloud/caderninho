package br.app.soneca;

import android.Manifest;
import android.app.NotificationChannel;
import android.app.AlarmManager;
import android.app.NotificationManager;
import android.app.PendingIntent;
import android.app.job.JobInfo;
import android.app.job.JobScheduler;
import android.content.ComponentName;
import android.content.Context;
import android.content.Intent;
import android.content.SharedPreferences;
import android.content.pm.PackageManager;
import android.os.Build;
import android.os.SystemClock;
import android.view.View;
import android.widget.RemoteViews;
import androidx.core.app.NotificationCompat;
import com.capacitorjs.plugins.localnotifications.TimedNotificationPublisher;
import java.io.OutputStream;
import java.net.HttpURLConnection;
import java.net.URL;
import java.nio.charset.StandardCharsets;
import java.text.SimpleDateFormat;
import java.util.Calendar;
import java.util.Date;
import java.util.Locale;
import java.util.Scanner;
import java.util.TimeZone;
import org.json.JSONArray;
import org.json.JSONException;
import org.json.JSONObject;

// O sono na tela de bloqueio (item 116): notificação fixa com a capivara, há quanto tempo o bebê dorme e o
// botão "Acordou". O estado vem do app (sono-bloqueio.js): {sleep, baby, family, start, key, url, apikey},
// horários em ms. O botão acrescenta {woke, sent, failed} e, com a chave do supabase/033, grava o "Acordou"
// sem abrir o app; sem internet, o SonoSendJob envia quando ela voltar (ou o app, ao abrir).
// Ninar (item 121): a mesma notificação, com lull = true (e em "sleep" o id da ninada) e os botões "Dormiu" e
// "Parar". O toque acrescenta {woke (a hora do toque), act}. No "Dormiu" enviado, o estado vira o do sono novo
// (com "from", a ninada) e a notificação passa a mostrar o sono.
// Push (item 126): o mesmo cartão chega aos outros celulares da família pelo SonoPushService. "push" guarda
// {device, secret, url, apikey, on}, entregue pelo app; com a chave Sono desligada, on = false.
// Voltar a ninar (item 212): com o "Acordou" enviado, o botão fica 10 segundos na notificação. O toque começa
// uma ninada (supabase/049). O sono encerrado fica à parte, em "again", porque o app pode limpar o estado assim
// que lê o "Acordou". Sem resposta do banco, o estado leva "relull" (a hora do toque) e é enviado depois.
final class Sono {
    static final String PREFS = "soneca_sono", KEY = "state", ACT_WAKE = "br.app.soneca.SONO_ACORDOU";
    static final String ACT_SLEPT = "br.app.soneca.NINAR_DORMIU", ACT_STOP = "br.app.soneca.NINAR_PARAR";
    static final String ACT_AGAIN = "br.app.soneca.VOLTAR_A_NINAR";
    static final String ACT_PLACE = "br.app.soneca.SONO_LUGAR";
    private static final long AGAIN_FOR = 10000;
    private static final String CHANNEL = "sono_bloqueio";
    private static final int ID = 1216, JOB = 1216;
    // Igual ao app: depois de 14 horas o "Dormiu" é tratado como esquecido.
    private static final long LONG_SLEEP = 14 * 60 * 60 * 1000L;
    // E uma ninada sem fim, depois de 3 horas (LONG_LULL no util.js).
    private static final long LONG_LULL = 3 * 60 * 60 * 1000L;
    // Item 129: a animação na tela. Enquanto vale, o mesmo sono não é redesenhado por cima; um cartão
    // diferente aumenta "animation", e a animação anterior não mexe em mais nada.
    private static int animation;
    private static long animUntil;
    private static String animSleep;
    private static volatile Thread settling;

    private Sono() {}

    static SharedPreferences prefs(Context c) { return c.getSharedPreferences(PREFS, Context.MODE_PRIVATE); }

    static JSONObject load(Context c) {
        String s = prefs(c).getString(KEY, null);
        if (s == null) return null;
        try { return new JSONObject(s); } catch (JSONException e) { return null; }
    }

    static void save(Context c, JSONObject t) { prefs(c).edit().putString(KEY, t == null ? null : t.toString()).apply(); }

    static JSONObject config(Context c) {
        String s = prefs(c).getString("push", null);
        if (s == null) return null;
        try { return new JSONObject(s); } catch (JSONException e) { return null; }
    }

    // Um push com o cartão novo (stateJson) ou com o fim do sono de um bebê (end). true = algo mudou aqui.
    static synchronized boolean pushed(Context c, String stateJson, String end) {
        JSONObject cfg = config(c);
        if (cfg == null || !cfg.optBoolean("on")) return false;
        JSONObject old = load(c);
        // Um toque feito aqui que ainda não foi enviado não pode ser apagado: o SonoSendJob ou o app envia.
        if (old != null && old.has("woke") && (!old.optBoolean("sent") || old.has("relull"))) return false;
        if (end != null) {
            if (old != null && !end.equals(old.optString("baby"))) return false;   // cartão de outro bebê
            save(c, null);
            show(c, null);
            return true;
        }
        if (stateJson == null) return false;
        try {
            JSONObject next = new JSONObject(stateJson).put("url", cfg.optString("url")).put("apikey", cfg.optString("apikey"));
            // Um toque do lugar daqui ainda por enviar vem antes do que chegou.
            if (old != null && old.has("moves") && old.optString("sleep").equals(next.optString("sleep"))) return false;
            save(c, next);
            change(c, old, next, 0);
            return true;
        } catch (JSONException e) { return false; }
    }

    // Item 142: o aviso da janela de sono é uma notificação local marcada neste celular (app.js, winSync). Se
    // outro celular da família anota Ninou ou Dormiu com o app fechado, este não ficaria sabendo e o aviso
    // tocaria com o bebê já dormindo. O push do sono cancela o alarme dele, como o plugin faz (mesmo id,
    // mesma Intent). O id é o do app.js: alertId('janela-' + bebê).
    static void cancelWindowNotice(Context c, String baby) {
        if (baby == null || baby.isEmpty()) return;
        int h = 7;
        for (int i = 0; i < ("janela-" + baby).length(); i++) h = h * 31 + ("janela-" + baby).charAt(i);
        int id = Math.abs(h) == 0 ? 1 : Math.abs(h);
        try {
            int flags = PendingIntent.FLAG_NO_CREATE;
            if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.S) flags |= PendingIntent.FLAG_MUTABLE;
            PendingIntent pi = PendingIntent.getBroadcast(c, id, new Intent(c, TimedNotificationPublisher.class), flags);
            if (pi == null) return;
            ((AlarmManager) c.getSystemService(Context.ALARM_SERVICE)).cancel(pi);
            pi.cancel();
        } catch (RuntimeException e) { /* sem cancelar, o aviso toca como antes */ }
    }

    static void newToken(Context c, String token) {
        JSONObject cfg = config(c);
        if (cfg == null || !cfg.optBoolean("on")) return;
        try {
            JSONObject json = new JSONObject().put("p_device", cfg.optString("device")).put("p_secret", cfg.optString("secret")).put("p_token", token);
            rpc(cfg.optString("url"), cfg.optString("apikey"), "push_device_tokens", json, null);
        } catch (JSONException e) { /* o app cadastra de novo ao abrir */ }
    }

    // Mostra (ou fecha) a notificação do sono em andamento.
    static void show(Context c, JSONObject t) {
        NotificationManager nm = c.getSystemService(NotificationManager.class);
        // Sem estado, o "Voltar a ninar" continua os 10 segundos dele (sai sozinho).
        if (t == null) { if (again(c) == null) { stopAnimation(); nm.cancel(ID); } return; }
        if (t.has("woke")) return;
        if (System.currentTimeMillis() < animUntil && t.optString("sleep").equals(animSleep)) return;
        stopAnimation();
        card(c, t, null);
    }

    // O cartão do sono ou da ninada. "big" troca a parte aberta por uma animação (item 129).
    private static void card(Context c, JSONObject t, RemoteViews big) {
        NotificationManager nm = c.getSystemService(NotificationManager.class);
        boolean lull = t.optBoolean("lull");
        long now = System.currentTimeMillis(), start = t.optLong("start"), left = start + (lull ? LONG_LULL : LONG_SLEEP) - now;
        if (left <= 0) { nm.cancel(ID); return; }
        NotificationCompat.Builder b = builder(c);
        if (b == null) return;
        long base = SystemClock.elapsedRealtime() - (now - start);
        b.setSubText((lull ? "ninando desde " : "dormiu ") + hhmm(start))
            .setStyle(new NotificationCompat.DecoratedCustomViewStyle())
            .setCustomContentView(views(c, lull ? R.layout.ninar_small : R.layout.sono_small, base, lull))
            .setCustomBigContentView(big != null ? big : views(c, lull ? R.layout.ninar_big : R.layout.sono_big, base, lull))
            .setOngoing(true)
            .setTimeoutAfter(left);
        nm.notify(ID, b.build());
    }

    // Ninando virou Dormindo: "Cor do sono" (item 129). from = SonoAnim.TAP se o toque já foi confirmado aqui.
    // Sem ninada antes, ou de outro bebê, o cartão só muda.
    static synchronized void change(Context c, JSONObject old, JSONObject next, int from) {
        boolean slept = old != null && old.optBoolean("lull") && !next.optBoolean("lull") && !next.has("woke")
            && old.optString("baby").equals(next.optString("baby"))
            && System.currentTimeMillis() - next.optLong("start") < LONG_SLEEP;
        if (!slept) { show(c, next); return; }
        animate(c, next.optString("sleep"), SonoAnim.COR - from);
        card(c, next, SonoAnim.cor(c, from, old.optLong("start"), next.optLong("start"), tap(c, ACT_WAKE, 12)));
    }

    // O toque em "Dormiu" ou "Acordou": o botão confirma na hora, antes da resposta do banco, como no app.
    static void confirm(Context c, JSONObject t) {
        if ("stop".equals(t.optString("act"))) return;
        NotificationCompat.Builder b = builder(c);
        if (b == null) return;
        stopAnimation();
        boolean lull = t.optBoolean("lull");
        long start = t.optLong("start"), woke = t.optLong("woke");
        long base = SystemClock.elapsedRealtime() - (System.currentTimeMillis() - start);
        b.setSubText((lull ? "ninando desde " : "dormiu ") + hhmm(start))
            .setStyle(new NotificationCompat.DecoratedCustomViewStyle())
            .setCustomContentView(views(c, lull ? R.layout.ninar_small : R.layout.sono_small, base, lull))
            .setCustomBigContentView(SonoAnim.confirm(c, lull, start, woke))
            .setOngoing(true);
        c.getSystemService(NotificationManager.class).notify(ID, b.build());
    }

    private static synchronized void stopAnimation() {
        animation++;
        animUntil = 0;
    }

    // Depois de "length" ms a animação dá lugar ao cartão parado.
    private static synchronized void animate(Context c, String sleep, int length) {
        final int mine = ++animation;
        final long wait = length + 400;   // o ViewFlipper demora um pouco a começar
        animSleep = sleep;
        animUntil = System.currentTimeMillis() + wait;
        settling = new Thread(() -> {
            SystemClock.sleep(wait);
            settle(c, mine);
        });
        settling.start();
    }

    private static synchronized void settle(Context c, int mine) {
        if (mine != animation) return;
        animUntil = 0;
        // A pessoa pode ter dispensado a notificação enquanto isso: não volta.
        boolean there = false;
        for (android.service.notification.StatusBarNotification n : c.getSystemService(NotificationManager.class).getActiveNotifications())
            if (n.getId() == ID) there = true;
        if (!there) return;
        JSONObject t = load(c), a = again(c);
        if (t != null && !t.has("woke")) show(c, t);
        else if (a != null) againCard(c, a, null);
    }

    // Segura o receptor ou o push vivos até a animação terminar.
    static void awaitAnimation() {
        Thread t = settling;
        if (t == null) return;
        try { t.join(3500); } catch (InterruptedException e) { Thread.currentThread().interrupt(); }
    }

    // O sono encerrado enquanto o botão vale (com 1 s de folga), ou null.
    private static JSONObject again(Context c) {
        String s = prefs(c).getString("again", null);
        if (s == null) return null;
        try {
            JSONObject a = new JSONObject(s);
            return System.currentTimeMillis() < a.optLong("until") + 1000 ? a : null;
        } catch (JSONException e) { return null; }
    }

    // false = sem o botão (antes do Android 8 a notificação não sai sozinha): vale o aviso de sempre.
    private static boolean showAgain(Context c, JSONObject t) {
        if (Build.VERSION.SDK_INT < 26 || t.isNull("key") || System.currentTimeMillis() - t.optLong("woke") > 15000) return false;
        if (builder(c) == null) return false;
        JSONObject a;
        try {
            a = new JSONObject(t.toString()).put("until", System.currentTimeMillis() + AGAIN_FOR);
            prefs(c).edit().putString("again", a.toString()).apply();
        } catch (JSONException e) { return false; }
        // "Espreguiça" (item 129), se o toque acabou de acontecer.
        boolean fresh = System.currentTimeMillis() - t.optLong("woke") < 8000;
        if (fresh) animate(c, null, SonoAnim.ESP - SonoAnim.TAP);
        else stopAnimation();
        againCard(c, a, fresh ? SonoAnim.esp(c, SonoAnim.TAP, t.optLong("start"), t.optLong("woke"), tap(c, ACT_AGAIN, 15)) : null);
        return true;
    }

    // O cartão do "Voltar a ninar", com o tempo que ainda falta. "big" troca a parte aberta pela animação.
    private static void againCard(Context c, JSONObject a, RemoteViews big) {
        NotificationCompat.Builder b = builder(c);
        if (b == null) return;
        long left = Math.min(AGAIN_FOR, a.optLong("until") - System.currentTimeMillis());
        if (left <= 0) return;
        RemoteViews[] v = { new RemoteViews(c.getPackageName(), R.layout.sono_again_small), new RemoteViews(c.getPackageName(), R.layout.sono_again_big) };
        for (RemoteViews r : v) {
            r.setTextViewText(R.id.sono_woke, hhmm(a.optLong("woke")));
            r.setOnClickPendingIntent(R.id.sono_again, tap(c, ACT_AGAIN, 15));
            // A barra continua de onde estava (um quadro a cada 250 ms).
            r.setDisplayedChild(R.id.sono_resta_quadros, (int) Math.min(39, (AGAIN_FOR - left) / 250));
        }
        b.setSubText("dormiu " + hhmm(a.optLong("start")))
            .setStyle(new NotificationCompat.DecoratedCustomViewStyle())
            .setCustomContentView(v[0])
            .setCustomBigContentView(big != null ? big : v[1])
            .setOngoing(false)
            .setTimeoutAfter(left);
        c.getSystemService(NotificationManager.class).notify(ID, b.build());
    }

    // O toque em "Voltar a ninar": guarda a hora. null = passou o tempo ou já foi tocado.
    static synchronized JSONObject tappedAgain(Context c) {
        JSONObject a = again(c);
        prefs(c).edit().remove("again").apply();
        if (a == null) return null;
        JSONObject t = load(c);
        // Outro sono ou ninada começou enquanto isso: o botão não vale mais.
        if (t != null && !(t.has("woke") && t.optString("sleep").equals(a.optString("sleep")))) { show(c, t); return null; }
        try {
            a.remove("until");
            a.put("sent", true).put("relull", System.currentTimeMillis());
        } catch (JSONException e) { return null; }
        save(c, a);
        return a;
    }

    // Envia o "Voltar a ninar" guardado. false = tentar de novo mais tarde.
    private static boolean sendAgain(Context c, JSONObject t) {
        String answer = null;
        JSONObject cfg = config(c);
        String device = cfg == null || cfg.isNull("device") ? null : cfg.optString("device");
        long at = t.optLong("relull");
        try {
            JSONObject json = new JSONObject().put("k", t.optString("key")).put("tapped_at", iso(at));
            answer = rpc(t.optString("url"), t.optString("apikey"), "relull_with_key", json, device);
        } catch (JSONException e) { return true; }
        JSONObject obj = null;
        if (answer != null) {
            try { obj = new JSONObject(answer); answer = obj.optString("status"); } catch (JSONException e) { answer = null; }
        }
        JSONObject cur = load(c);
        if (cur == null || cur.optLong("relull") != at) return true;
        if ("ok".equals(answer)) {
            try {
                JSONObject next = new JSONObject().put("sleep", obj.getString("lull")).put("baby", cur.optString("baby"))
                    .put("family", cur.optString("family")).put("start", at).put("key", obj.getString("key"))
                    .put("url", cur.optString("url")).put("apikey", cur.optString("apikey")).put("lull", true)
                    .put("from", cur.optString("sleep"));
                save(c, next);
                show(c, next);
            } catch (JSONException e) { /* o app mostra ao abrir */ }
            return true;
        }
        if ("already".equals(answer)) {
            save(c, null);
            c.getSystemService(NotificationManager.class).cancel(ID);
            return true;
        }
        // Sem resposta ou recusado: o aviso pede para abrir o app, que grava a ninada.
        try { cur.put("failed", true); } catch (JSONException e) { /* segue */ }
        save(c, cur);
        showDone(c, cur, false);
        return "invalid".equals(answer);
    }

    // Depois do "Acordou": o aviso curto. Enviado, sai em alguns segundos; sem envio, fica até ser tocado.
    private static void showDone(Context c, JSONObject t, boolean sent) {
        NotificationCompat.Builder b = builder(c);
        if (b == null) return;
        long woke = t.optLong("woke"), start = t.optLong("start");
        boolean lull = t.optBoolean("lull");
        String did = !lull ? "Acordou às " : "stop".equals(t.optString("act")) ? "Parou às " : "Dormiu às ";
        b.setSubText((lull ? "ninando desde " : "dormiu ") + hhmm(start))
            .setContentTitle((sent ? "✓ " : "") + did + hhmm(woke))
            .setContentText(sent ? "Dormiu " + dur(woke - start) : "Abra o Soneca com internet para enviar.")
            .setOngoing(false)
            .setAutoCancel(true);
        if (sent) b.setTimeoutAfter(8000);
        c.getSystemService(NotificationManager.class).notify(ID, b.build());
    }

    private static NotificationCompat.Builder builder(Context c) {
        NotificationManager nm = c.getSystemService(NotificationManager.class);
        if (Build.VERSION.SDK_INT >= 33
            && c.checkSelfPermission(Manifest.permission.POST_NOTIFICATIONS) != PackageManager.PERMISSION_GRANTED) return null;
        if (Build.VERSION.SDK_INT >= 26 && nm.getNotificationChannel(CHANNEL) == null) {
            NotificationChannel ch = new NotificationChannel(CHANNEL, "Sono em andamento", NotificationManager.IMPORTANCE_DEFAULT);
            ch.setSound(null, null);
            ch.enableVibration(false);
            ch.setShowBadge(false);
            ch.setLockscreenVisibility(android.app.Notification.VISIBILITY_PUBLIC);
            nm.createNotificationChannel(ch);
        }
        Intent open = new Intent(c, MainActivity.class).addFlags(Intent.FLAG_ACTIVITY_SINGLE_TOP);
        return new NotificationCompat.Builder(c, CHANNEL)
            .setSmallIcon(R.drawable.ic_stat_sono)
            .setShowWhen(false)
            .setOnlyAlertOnce(true)
            .setPriority(NotificationCompat.PRIORITY_DEFAULT)
            .setCategory(NotificationCompat.CATEGORY_STOPWATCH)
            .setVisibility(NotificationCompat.VISIBILITY_PUBLIC)
            .setContentIntent(PendingIntent.getActivity(c, 11, open, PendingIntent.FLAG_IMMUTABLE | PendingIntent.FLAG_UPDATE_CURRENT));
    }

    private static RemoteViews views(Context c, int layout, long base, boolean lull) {
        RemoteViews v = new RemoteViews(c.getPackageName(), layout);
        v.setChronometer(R.id.sono_time, base, null, true);
        v.setOnClickPendingIntent(R.id.sono_wake, tap(c, lull ? ACT_SLEPT : ACT_WAKE, lull ? 13 : 12));
        if (lull) v.setOnClickPendingIntent(R.id.ninar_stop, tap(c, ACT_STOP, 14));
        // Item 146: o botão do lugar, só no cartão aberto do sono e quando o app diz onde o bebê está.
        if (layout == R.layout.sono_big) {
            JSONObject t = load(c);
            String place = t == null || t.isNull("place") ? "" : t.optString("place");
            v.setViewVisibility(R.id.sono_place, place.isEmpty() ? View.GONE : View.VISIBLE);
            if (!place.isEmpty()) {
                v.setTextViewText(R.id.sono_place, c.getString("berco".equals(place) ? R.string.sono_colo : R.string.sono_berco));
                v.setOnClickPendingIntent(R.id.sono_place, tap(c, ACT_PLACE, 16));
            }
        }
        return v;
    }

    // "Coloquei no berço" ou "Voltou para o colo": o cartão muda na hora; o toque fica guardado até o banco
    // responder, e sem rede quem envia é o app.
    static synchronized boolean tappedPlace(Context c) {
        JSONObject t = load(c);
        if (t == null || t.has("woke") || t.optBoolean("lull") || t.isNull("place")) { show(c, t); return false; }
        try {
            String next = "berco".equals(t.optString("place")) ? "colo" : "berco";
            JSONArray moves = t.optJSONArray("moves");
            if (moves == null) moves = new JSONArray();
            moves.put(new JSONObject().put("t", System.currentTimeMillis()).put("p", next));
            t.put("place", next).put("moves", moves);
        } catch (JSONException e) { return false; }
        save(c, t);
        show(c, t);
        return true;
    }

    static void sendPlaces(Context c) {
        JSONObject t = load(c);
        JSONArray moves = t == null ? null : t.optJSONArray("moves");
        String key = t == null || t.isNull("key") ? "" : t.optString("key");
        if (moves == null || key.isEmpty()) return;
        JSONObject cfg = config(c);
        String device = cfg == null || cfg.isNull("device") ? null : cfg.optString("device");
        java.util.HashSet<Long> sent = new java.util.HashSet<>();
        for (int i = 0; i < moves.length(); i++) {
            JSONObject m = moves.optJSONObject(i);
            try {
                JSONObject json = new JSONObject().put("k", key).put("tapped_at", iso(m.optLong("t"))).put("p", m.optString("p"));
                String r = rpc(t.optString("url"), t.optString("apikey"), "place_with_key", json, device);
                if (r == null || !"ok".equals(r.replace("\"", ""))) break;
                sent.add(m.optLong("t"));
            } catch (JSONException e) { break; }
        }
        synchronized (Sono.class) {
            JSONObject cur = load(c);
            JSONArray now = cur == null ? null : cur.optJSONArray("moves");
            if (now == null || !cur.optString("sleep").equals(t.optString("sleep"))) return;
            JSONArray left = new JSONArray();
            for (int i = 0; i < now.length(); i++) if (!sent.contains(now.optJSONObject(i).optLong("t"))) left.put(now.optJSONObject(i));
            if (left.length() == 0) cur.remove("moves");
            else try { cur.put("moves", left); } catch (JSONException e) { return; }
            save(c, cur);
        }
    }

    private static PendingIntent tap(Context c, String action, int code) {
        Intent i = new Intent(c, SonoReceiver.class).setAction(action);
        return PendingIntent.getBroadcast(c, code, i, PendingIntent.FLAG_IMMUTABLE | PendingIntent.FLAG_UPDATE_CURRENT);
    }

    // O toque em "Acordou": guarda a hora no celular antes de tentar enviar.
    static JSONObject tapped(Context c, String action) {
        JSONObject t = load(c);
        if (t == null) { show(c, null); return null; }
        if (t.has("woke")) return null;
        // Um botão de uma notificação antiga não vale para o que está em andamento agora.
        boolean lull = !ACT_WAKE.equals(action);
        if (lull != t.optBoolean("lull")) { show(c, t); return null; }
        try {
            t.put("woke", System.currentTimeMillis());
            if (lull) t.put("act", ACT_STOP.equals(action) ? "stop" : "slept");
        } catch (JSONException e) { return null; }
        save(c, t);
        return t;
    }

    // Envia o "Acordou" guardado (fora da tela principal: usa a rede). false = tentar de novo mais tarde.
    static boolean send(Context c) {
        JSONObject t = load(c);
        if (t != null && t.has("relull")) return sendAgain(c, t);
        if (t == null || !t.has("woke") || t.optBoolean("sent")) return true;
        String key = t.isNull("key") ? "" : t.optString("key");
        boolean lull = t.optBoolean("lull"), slept = "slept".equals(t.optString("act"));
        JSONObject cfg = config(c);
        String device = cfg == null || cfg.isNull("device") ? null : cfg.optString("device");
        String answer = key.isEmpty() ? null : post(t, key, lull, slept, device);
        // No Ninar a resposta é um objeto: {status, sleep, key}.
        JSONObject obj = null;
        if (lull && answer != null) {
            try { obj = new JSONObject(answer); answer = obj.optString("status"); } catch (JSONException e) { answer = null; }
        }
        boolean sent = "ok".equals(answer) || "already".equals(answer);
        // Uma resposta rápida não corta a confirmação do botão (item 129).
        long shown = System.currentTimeMillis() - t.optLong("woke");
        boolean fresh = shown >= 0 && shown < 8000;
        if (sent && shown >= 0 && shown < SonoAnim.TAP + SonoAnim.STEP) SystemClock.sleep(SonoAnim.TAP + SonoAnim.STEP - shown);
        // O app pode ter resolvido ou trocado o estado enquanto a rede respondia.
        JSONObject cur = load(c);
        if (cur == null || cur.optLong("woke") != t.optLong("woke")) return true;
        // "Dormiu" do Ninar enviado: passa a ser o sono em andamento, com a chave do "Acordou" dele.
        if (sent && lull && slept && obj.has("sleep")) {
            try {
                JSONObject next = new JSONObject().put("sleep", obj.getString("sleep")).put("baby", cur.optString("baby"))
                    .put("family", cur.optString("family")).put("start", cur.optLong("woke")).put("key", obj.getString("key"))
                    .put("url", cur.optString("url")).put("apikey", cur.optString("apikey")).put("from", cur.optString("sleep"));
                save(c, next);
                if (fresh) change(c, cur, next, SonoAnim.TAP);
                else show(c, next);
            } catch (JSONException e) { return true; }
            return true;
        }
        try { cur.put(sent ? "sent" : "failed", true); } catch (JSONException e) { return true; }
        save(c, cur);
        // "Parar" enviado: a notificação some.
        if (sent && lull) c.getSystemService(NotificationManager.class).cancel(ID);
        else if (!sent || !showAgain(c, cur)) showDone(c, cur, sent);
        // Sem resposta do banco: tenta de novo. Sem chave ou chave recusada: fica para o app.
        return sent || key.isEmpty() || "invalid".equals(answer);
    }

    private static String post(JSONObject t, String key, boolean lull, boolean slept, String device) {
        try {
            JSONObject json = new JSONObject().put("k", key).put(lull ? "tapped_at" : "woke_at", iso(t.optLong("woke")));
            if (lull) json.put("slept", slept);
            String r = rpc(t.optString("url"), t.optString("apikey"), lull ? "lull_with_key" : "wake_with_key", json, device);
            return r == null || lull ? r : r.replace("\"", "");
        } catch (JSONException e) {
            return null;
        }
    }

    private static String iso(long t) {
        SimpleDateFormat f = new SimpleDateFormat("yyyy-MM-dd'T'HH:mm:ss.SSS'Z'", Locale.US);
        f.setTimeZone(TimeZone.getTimeZone("UTC"));
        return f.format(new Date(t));
    }

    // Uma função do banco, sem login. "device" diz qual aparelho gravou (o push não volta para ele).
    // Devolve o corpo da resposta, ou null (sem rede ou recusada).
    private static String rpc(String url, String apikey, String name, JSONObject json, String device) {
        HttpURLConnection h = null;
        try {
            byte[] body = json.toString().getBytes(StandardCharsets.UTF_8);
            h = (HttpURLConnection) new URL(url + "/rest/v1/rpc/" + name).openConnection();
            h.setConnectTimeout(4000);
            h.setReadTimeout(4000);
            h.setRequestMethod("POST");
            h.setDoOutput(true);
            h.setRequestProperty("apikey", apikey);
            h.setRequestProperty("Content-Type", "application/json");
            if (device != null) h.setRequestProperty("x-soneca-device", device);
            try (OutputStream o = h.getOutputStream()) { o.write(body); }
            if (h.getResponseCode() != 200) return null;
            try (Scanner s = new Scanner(h.getInputStream(), "UTF-8")) {
                s.useDelimiter("\\A");
                return s.hasNext() ? s.next().trim() : null;
            }
        } catch (Exception e) {
            return null;
        } finally {
            if (h != null) h.disconnect();
        }
    }

    // Sem internet: o Android chama o SonoSendJob quando ela voltar.
    static void sendLater(Context c) {
        c.getSystemService(JobScheduler.class).schedule(new JobInfo.Builder(JOB, new ComponentName(c, SonoSendJob.class))
            .setRequiredNetworkType(JobInfo.NETWORK_TYPE_ANY).build());
    }

    static String hhmm(long t) {
        Calendar d = Calendar.getInstance();
        d.setTimeInMillis(t);
        return String.format(Locale.ROOT, "%02dh%02d", d.get(Calendar.HOUR_OF_DAY), d.get(Calendar.MINUTE));
    }

    // Como o dur() do app: "45 min", "1 h", "1 h 12 min".
    private static String dur(long ms) {
        long m = Math.max(0, Math.round(ms / 60000.0)), h = m / 60;
        return h == 0 ? m + " min" : h + " h" + (m % 60 == 0 ? "" : " " + (m % 60) + " min");
    }
}
