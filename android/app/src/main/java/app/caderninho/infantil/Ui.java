package app.caderninho.infantil;

import android.content.Context;
import android.content.res.ColorStateList;
import android.graphics.Color;
import android.graphics.Typeface;
import android.graphics.drawable.GradientDrawable;
import android.graphics.drawable.RippleDrawable;
import android.view.Gravity;
import android.view.View;
import android.view.ViewGroup;
import android.widget.LinearLayout;
import android.widget.TextView;
import java.util.function.Consumer;

/** Peças de tela com as cores da marca. */
final class Ui {
    private Ui() {}

    static final int LARANJA = Color.parseColor("#FF7A3D"), TINTA = Color.parseColor("#1E2A4A"),
        PAPEL = Color.parseColor("#FFFDF7"), AMARELO = Color.parseColor("#FFC53D"),
        CLARO = Color.parseColor("#F1ECDF"), CINZA = Color.parseColor("#5B647C");

    static int dp(Context c, float v) { return Math.round(v * c.getResources().getDisplayMetrics().density); }

    static LinearLayout coluna(Context c) {
        LinearLayout l = new LinearLayout(c);
        l.setOrientation(LinearLayout.VERTICAL);
        l.setGravity(Gravity.CENTER_HORIZONTAL);
        return l;
    }

    static TextView texto(Context c, String s, float sp, boolean forte) {
        TextView t = new TextView(c);
        t.setText(s);
        t.setTextSize(sp);
        t.setTextColor(TINTA);
        if (forte) t.setTypeface(Typeface.create("sans-serif-medium", Typeface.BOLD));
        return t;
    }

    static GradientDrawable fundo(Context c, int cor, float raio) {
        GradientDrawable g = new GradientDrawable();
        g.setColor(cor);
        g.setCornerRadius(dp(c, raio));
        return g;
    }

    static TextView botao(Context c, String s, int cor, Runnable acao) {
        TextView b = texto(c, s, 20, true);
        b.setGravity(Gravity.CENTER);
        b.setMinHeight(dp(c, 56));
        b.setPadding(dp(c, 24), dp(c, 10), dp(c, 24), dp(c, 10));
        b.setBackground(new RippleDrawable(ColorStateList.valueOf(0x33000000), fundo(c, cor, 20), null));
        b.setOnClickListener(v -> acao.run());
        return b;
    }

    static LinearLayout.LayoutParams lp(Context c, int larg, int alt, int margem) {
        LinearLayout.LayoutParams p = new LinearLayout.LayoutParams(larg, alt);
        int m = dp(c, margem);
        p.setMargins(m, m, m, m);
        return p;
    }
    static LinearLayout.LayoutParams solto(Context c, int margem) {
        return lp(c, ViewGroup.LayoutParams.WRAP_CONTENT, ViewGroup.LayoutParams.WRAP_CONTENT, margem);
    }

    /** Teclado de números na tela, para a conta e para a senha. */
    static final class Numeros extends LinearLayout {
        private final StringBuilder digitado = new StringBuilder();
        private final TextView visor;
        private final boolean senha;
        private final int max;

        Numeros(Context c, boolean senha, int max, Consumer<String> pronto) {
            super(c);
            this.senha = senha;
            this.max = max;
            setOrientation(VERTICAL);
            setGravity(Gravity.CENTER_HORIZONTAL);
            visor = texto(c, "", 32, true);
            visor.setGravity(Gravity.CENTER);
            visor.setBackground(fundo(c, CLARO, 16));
            addView(visor, lp(c, dp(c, 234), dp(c, 58), 6));
            for (String fila : new String[] {"123", "456", "789", "⌫0✓"}) {
                LinearLayout l = new LinearLayout(c);
                for (char k : fila.toCharArray()) {
                    TextView b = botao(c, String.valueOf(k), k == '✓' ? LARANJA : CLARO, () -> tecla(k, pronto));
                    b.setPadding(0, 0, 0, 0);
                    b.setTextSize(24);
                    if (k == '⌫') b.setContentDescription("Apagar");
                    if (k == '✓') b.setContentDescription("Pronto");
                    l.addView(b, lp(c, dp(c, 70), dp(c, 56), 4));
                }
                addView(l);
            }
        }

        private void tecla(char k, Consumer<String> pronto) {
            if (k == '✓') {
                if (digitado.length() == 0) return;
                String s = digitado.toString();
                limpar();
                pronto.accept(s);
                return;
            }
            if (k == '⌫') {
                if (digitado.length() > 0) digitado.setLength(digitado.length() - 1);
            } else if (digitado.length() < max) digitado.append(k);
            mostrar();
        }
        private void mostrar() {
            visor.setText(senha ? "•".repeat(digitado.length()) : digitado);
        }
        void limpar() { digitado.setLength(0); mostrar(); }
    }

    static View espaco(Context c, int alt) {
        View v = new View(c);
        v.setLayoutParams(new LinearLayout.LayoutParams(1, dp(c, alt)));
        return v;
    }
}
