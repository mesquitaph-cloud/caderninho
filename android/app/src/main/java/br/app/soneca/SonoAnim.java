package br.app.soneca;

import android.app.PendingIntent;
import android.content.Context;
import android.content.res.TypedArray;
import android.text.format.DateUtils;
import android.view.View;
import android.widget.RemoteViews;

// As animações do sono na notificação (item 129), com as regras do iPhone (SonoWidget.swift): "Cor do sono"
// (Ninando → Dormindo, o "Acordou" abrindo junto com a cor) e "Espreguiça" (Dormindo → Acordou). A
// notificação não anima sozinha: cada momento é um quadro pronto, trocado a cada 80 ms por um ViewFlipper.
// Os desenhos vêm do scripts/gerar-animacao-sono-android.py.
final class SonoAnim {
    static final int STEP = 80;                 // o mesmo do sono_anim.xml e do gerador
    static final int TAP = 560;                 // até aqui é a confirmação do toque no botão
    static final int COR = 2560, ESP = 2400;    // o fim de cada animação
    private static final int HOLD = 50;         // a confirmação fica parada enquanto o banco responde (~4 s)
    private static final int REST = 12;         // o último quadro espera o cartão parado, sem recomeçar (~1 s)

    private SonoAnim() {}

    // O toque: o texto do botão some e o ícone entra. lull = no "Dormiu"; senão, no "Acordou".
    static RemoteViews confirm(Context c, boolean lull, long start, long woke) {
        RemoteViews flipper = flipper(c);
        Frames f = new Frames(c);
        for (int t = 0; t <= TAP; t += STEP) flipper.addView(R.id.anim_quadros, lull ? f.cor(t, start, woke, null) : f.esp(t, start, woke, 0, null));
        for (int i = 0; i < HOLD; i++) flipper.addView(R.id.anim_quadros, lull ? f.cor(TAP, start, woke, null) : f.esp(TAP, start, woke, 0, null));
        f.close();
        return flipper;
    }

    // "Cor do sono". from: onde começar (TAP se o toque já foi confirmado aqui). slept: a hora do "Dormiu".
    static RemoteViews cor(Context c, int from, long lullStart, long slept, PendingIntent wake) {
        RemoteViews flipper = flipper(c);
        Frames f = new Frames(c);
        for (int t = from; t <= COR; t += STEP) flipper.addView(R.id.anim_quadros, f.cor(t, lullStart, slept, wake));
        for (int i = 0; i < REST; i++) flipper.addView(R.id.anim_quadros, f.cor(COR, lullStart, slept, wake));
        f.close();
        return flipper;
    }

    // "Espreguiça", já com o "Voltar a ninar" entrando no fim.
    static RemoteViews esp(Context c, int from, long start, long woke, PendingIntent again) {
        RemoteViews flipper = flipper(c);
        Frames f = new Frames(c);
        for (int t = from; t <= ESP; t += STEP) flipper.addView(R.id.anim_quadros, f.esp(t, start, woke, t - from, again));
        for (int i = 1; i <= REST; i++) flipper.addView(R.id.anim_quadros, f.esp(ESP, start, woke, ESP - from + i * STEP, again));
        f.close();
        return flipper;
    }

    private static RemoteViews flipper(Context c) {
        RemoteViews v = new RemoteViews(c.getPackageName(), R.layout.sono_anim);
        v.removeAllViews(R.id.anim_quadros);   // uma atualização reaproveita a tela: sem isto os quadros se somam
        return v;
    }

    private static float part(int t, int from, int length) { return Math.max(0, Math.min(1, (t - from) / (float) length)); }
    private static float ease(float v) { return v < .5f ? 2 * v * v : 1 - (-2 * v + 2) * (-2 * v + 2) / 2; }
    private static int alpha(int color, float a) { return (color & 0x00FFFFFF) | (Math.round(255 * a) << 24); }

    private static final class Frames {
        private final Context c;
        private final float dp;
        private final TypedArray corCapi, corOnda, espCapi, lua, ok;

        Frames(Context c) {
            this.c = c;
            dp = c.getResources().getDisplayMetrics().density;
            corCapi = c.getResources().obtainTypedArray(R.array.sono_an_cor_capi);
            corOnda = c.getResources().obtainTypedArray(R.array.sono_an_cor_onda);
            espCapi = c.getResources().obtainTypedArray(R.array.sono_an_esp_capi);
            lua = c.getResources().obtainTypedArray(R.array.sono_an_lua);
            ok = c.getResources().obtainTypedArray(R.array.sono_an_ok);
        }

        void close() { corCapi.recycle(); corOnda.recycle(); espCapi.recycle(); lua.recycle(); ok.recycle(); }

        private static int frame(TypedArray a, int t) { return a.getResourceId(Math.min(t / STEP, a.length() - 1), 0); }

        RemoteViews cor(int t, long lullStart, long slept, PendingIntent wake) {
            RemoteViews v = new RemoteViews(c.getPackageName(), R.layout.sono_quadro);
            v.setImageViewResource(R.id.anim_capi, frame(corCapi, t));
            // O cartão do Ninar não tem desenho (item 125): a capivara aparece aos poucos.
            v.setInt(R.id.anim_capi, "setImageAlpha", Math.round(255 * part(t, 0, 480)));
            int wave = frame(corOnda, t);
            if (wave != 0) v.setImageViewResource(R.id.anim_onda, wave);
            v.setViewVisibility(R.id.anim_onda, wave != 0 ? View.VISIBLE : View.INVISIBLE);

            float out = part(t, 960, 320), in = part(t, 1120, 400);
            if (out < 1) time(v, R.string.ninar_ha, elapsed(slept - lullStart), R.color.ninar_time, 1 - out, -14 * out);
            else time(v, R.string.sono_ha, elapsed(t - 560), R.color.sono_time, in, 16 * (1 - in));

            float grow = ease(part(t, 600, 1700)), text = part(t, 0, 200);
            boolean open = grow >= 1;
            v.setImageViewResource(R.id.anim_pilula, R.drawable.ninar_botao);
            v.setViewVisibility(R.id.anim_pilula, open ? View.INVISIBLE : View.VISIBLE);
            v.setViewVisibility(R.id.anim_resta, View.INVISIBLE);
            v.setTextViewText(R.id.anim_antes, c.getString(R.string.ninar_dormiu));
            v.setTextColor(R.id.anim_antes, alpha(c.getColor(R.color.ninar_botao_texto), 1 - text));
            v.setImageViewResource(R.id.anim_icone, frame(lua, t));
            v.setViewVisibility(R.id.anim_icone, grow < .3f ? View.VISIBLE : View.INVISIBLE);
            v.setViewVisibility(R.id.anim_cresce, t > 600 ? View.VISIBLE : View.INVISIBLE);
            v.setProgressBar(R.id.anim_cresce, 100, Math.round(100 * grow), false);
            v.setTextViewText(R.id.anim_depois, c.getString(R.string.sono_acordou));
            v.setTextColor(R.id.anim_depois, alpha(c.getColor(R.color.sono_botao_texto), part(t, 900, 400)));
            // O "Parar" sai e o botão ocupa o lugar dele.
            v.setViewVisibility(R.id.anim_parar, t < 500 ? View.VISIBLE : View.INVISIBLE);
            v.setViewPadding(R.id.anim_botao, 0, 0, Math.round(80 * dp * (1 - part(t, 500, 200))), 0);
            if (open && wake != null) v.setOnClickPendingIntent(R.id.anim_botao, wake);
            return v;
        }

        // shown: há quanto tempo a Espreguiça está na tela (é o que a barra do "Voltar a ninar" já andou).
        RemoteViews esp(int t, long start, long woke, int shown, PendingIntent again) {
            RemoteViews v = new RemoteViews(c.getPackageName(), R.layout.sono_quadro);
            v.setImageViewResource(R.id.anim_capi, frame(espCapi, t));
            v.setViewVisibility(R.id.anim_onda, View.INVISIBLE);

            float out = part(t, 1300, 300), in = part(t, 1500, 400);
            if (out < 1) time(v, R.string.sono_ha, elapsed(woke - start), R.color.sono_time, 1 - out, -14 * out);
            else time(v, R.string.sono_acordou_as, Sono.hhmm(woke), R.color.sono_time, in, 16 * (1 - in));

            float text = part(t, 0, 200), swap = part(t, 1600, 400);
            v.setImageViewResource(R.id.anim_pilula, R.drawable.sono_botao);
            v.setInt(R.id.anim_pilula, "setImageAlpha", Math.round(255 * (1 - swap)));
            v.setViewVisibility(R.id.anim_cresce, View.INVISIBLE);
            v.setTextViewText(R.id.anim_antes, c.getString(R.string.sono_acordou));
            v.setTextColor(R.id.anim_antes, alpha(c.getColor(R.color.sono_botao_texto), 1 - text));
            v.setImageViewResource(R.id.anim_icone, frame(ok, t));
            v.setViewVisibility(R.id.anim_icone, swap < .5f ? View.VISIBLE : View.INVISIBLE);
            v.setViewVisibility(R.id.anim_resta, swap > 0 ? View.VISIBLE : View.INVISIBLE);
            v.setProgressBar(R.id.anim_resta, 40, Math.max(0, 40 - shown / 250), false);
            v.setTextViewText(R.id.anim_depois, c.getString(R.string.ninar_voltar));
            v.setTextColor(R.id.anim_depois, alpha(c.getColor(R.color.ninar_resta_texto), swap));
            v.setViewVisibility(R.id.anim_parar, View.GONE);
            if (swap >= .5f && again != null) v.setOnClickPendingIntent(R.id.anim_botao, again);
            return v;
        }

        private void time(RemoteViews v, int label, String value, int color, float a, float dy) {
            v.setTextViewText(R.id.anim_rotulo, c.getString(label));
            v.setTextColor(R.id.anim_rotulo, alpha(c.getColor(R.color.sono_rotulo), a));
            v.setTextViewText(R.id.anim_hora, value);
            v.setTextColor(R.id.anim_hora, alpha(c.getColor(color), a));
            // Sobe ou desce sem mudar a altura do cartão.
            v.setViewPadding(R.id.anim_tempo, 0, Math.round(dy * dp), 0, -Math.round(dy * dp));
        }

        // Como o relógio da notificação (Chronometer): 00:07, 12:04, 1:12:40.
        private static String elapsed(long ms) { return DateUtils.formatElapsedTime(Math.max(0, ms / 1000)); }
    }
}
