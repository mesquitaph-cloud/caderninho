package br.app.soneca;

import android.Manifest;
import android.app.NotificationChannel;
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
import android.widget.RemoteViews;
import androidx.core.app.NotificationCompat;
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
import org.json.JSONException;
import org.json.JSONObject;

// O sono na tela de bloqueio (item 116): notificação fixa com a capivara, há quanto tempo o bebê dorme e o
// botão "Acordou". O estado vem do app (sono-bloqueio.js): {sleep, baby, family, start, key, url, apikey},
// horários em ms. O botão acrescenta {woke, sent, failed} e, com a chave do supabase/033, grava o "Acordou"
// sem abrir o app; sem internet, o SonoSendJob envia quando ela voltar (ou o app, ao abrir).
final class Sono {
    static final String PREFS = "soneca_sono", KEY = "state", ACT_WAKE = "br.app.soneca.SONO_ACORDOU";
    private static final String CHANNEL = "sono_bloqueio";
    private static final int ID = 1216, JOB = 1216;
    // Igual ao app: depois de 14 horas o "Dormiu" é tratado como esquecido.
    private static final long LONG_SLEEP = 14 * 60 * 60 * 1000L;

    private Sono() {}

    static SharedPreferences prefs(Context c) { return c.getSharedPreferences(PREFS, Context.MODE_PRIVATE); }

    static JSONObject load(Context c) {
        String s = prefs(c).getString(KEY, null);
        if (s == null) return null;
        try { return new JSONObject(s); } catch (JSONException e) { return null; }
    }

    static void save(Context c, JSONObject t) { prefs(c).edit().putString(KEY, t == null ? null : t.toString()).apply(); }

    // Mostra (ou fecha) a notificação do sono em andamento.
    static void show(Context c, JSONObject t) {
        NotificationManager nm = c.getSystemService(NotificationManager.class);
        if (t == null) { nm.cancel(ID); return; }
        if (t.has("woke")) return;
        long now = System.currentTimeMillis(), start = t.optLong("start"), left = start + LONG_SLEEP - now;
        if (left <= 0) { nm.cancel(ID); return; }
        NotificationCompat.Builder b = builder(c);
        if (b == null) return;
        long base = SystemClock.elapsedRealtime() - (now - start);
        b.setSubText("dormiu " + hhmm(start))
            .setStyle(new NotificationCompat.DecoratedCustomViewStyle())
            .setCustomContentView(views(c, R.layout.sono_small, base))
            .setCustomBigContentView(views(c, R.layout.sono_big, base))
            .setOngoing(true)
            .setTimeoutAfter(left);
        nm.notify(ID, b.build());
    }

    // Depois do "Acordou": o aviso curto. Enviado, sai em alguns segundos; sem envio, fica até ser tocado.
    private static void showDone(Context c, JSONObject t, boolean sent) {
        NotificationCompat.Builder b = builder(c);
        if (b == null) return;
        long woke = t.optLong("woke"), start = t.optLong("start");
        b.setSubText("dormiu " + hhmm(start))
            .setContentTitle((sent ? "✓ " : "") + "Acordou às " + hhmm(woke))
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

    private static RemoteViews views(Context c, int layout, long base) {
        RemoteViews v = new RemoteViews(c.getPackageName(), layout);
        v.setChronometer(R.id.sono_time, base, null, true);
        Intent i = new Intent(c, SonoReceiver.class).setAction(ACT_WAKE);
        v.setOnClickPendingIntent(R.id.sono_wake, PendingIntent.getBroadcast(c, 12, i, PendingIntent.FLAG_IMMUTABLE | PendingIntent.FLAG_UPDATE_CURRENT));
        return v;
    }

    // O toque em "Acordou": guarda a hora no celular antes de tentar enviar.
    static JSONObject tapped(Context c) {
        JSONObject t = load(c);
        if (t == null) { show(c, null); return null; }
        if (t.has("woke")) return null;
        try { t.put("woke", System.currentTimeMillis()); } catch (JSONException e) { return null; }
        save(c, t);
        return t;
    }

    // Envia o "Acordou" guardado (fora da tela principal: usa a rede). false = tentar de novo mais tarde.
    static boolean send(Context c) {
        JSONObject t = load(c);
        if (t == null || !t.has("woke") || t.optBoolean("sent")) return true;
        String key = t.isNull("key") ? "" : t.optString("key");
        String answer = key.isEmpty() ? null : post(t, key);
        boolean sent = "ok".equals(answer) || "already".equals(answer);
        // O app pode ter resolvido ou trocado o estado enquanto a rede respondia.
        JSONObject cur = load(c);
        if (cur == null || cur.optLong("woke") != t.optLong("woke")) return true;
        try { cur.put(sent ? "sent" : "failed", true); } catch (JSONException e) { return true; }
        save(c, cur);
        showDone(c, cur, sent);
        // Sem resposta do banco: tenta de novo. Sem chave ou chave recusada: fica para o app.
        return sent || key.isEmpty() || "invalid".equals(answer);
    }

    private static String post(JSONObject t, String key) {
        HttpURLConnection h = null;
        try {
            SimpleDateFormat iso = new SimpleDateFormat("yyyy-MM-dd'T'HH:mm:ss.SSS'Z'", Locale.US);
            iso.setTimeZone(TimeZone.getTimeZone("UTC"));
            byte[] body = new JSONObject().put("k", key).put("woke_at", iso.format(new Date(t.optLong("woke"))))
                .toString().getBytes(StandardCharsets.UTF_8);
            h = (HttpURLConnection) new URL(t.optString("url") + "/rest/v1/rpc/wake_with_key").openConnection();
            h.setConnectTimeout(4000);
            h.setReadTimeout(4000);
            h.setRequestMethod("POST");
            h.setDoOutput(true);
            h.setRequestProperty("apikey", t.optString("apikey"));
            h.setRequestProperty("Content-Type", "application/json");
            try (OutputStream o = h.getOutputStream()) { o.write(body); }
            if (h.getResponseCode() != 200) return null;
            try (Scanner s = new Scanner(h.getInputStream(), "UTF-8")) {
                s.useDelimiter("\\A");
                return s.hasNext() ? s.next().replace("\"", "").trim() : null;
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

    private static String hhmm(long t) {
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
