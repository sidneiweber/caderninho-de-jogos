package app.caderninho.infantil;

import android.app.Activity;
import android.content.Intent;
import android.content.pm.PackageManager;
import android.graphics.drawable.Drawable;
import android.os.Bundle;
import android.view.Gravity;
import android.view.View;
import android.view.ViewGroup;
import android.widget.BaseAdapter;
import android.widget.GridView;
import android.widget.ImageView;
import android.widget.LinearLayout;
import android.widget.ScrollView;
import android.widget.TextView;
import android.widget.Toast;
import java.util.ArrayList;
import java.util.List;
import java.util.Random;

/** A tela inicial da criança: os apps liberados, a conta para começar e o aviso de que o tempo acabou. */
public class Inicio extends Activity {
    static final int ACERTOS = 5;

    private final Random sorte = new Random();
    private Config cfg;
    private boolean peloIcone;

    @Override protected void onCreate(Bundle b) {
        super.onCreate(b);
        cfg = Config.de(this);
        peloIcone = ehIcone(getIntent());
    }

    @Override protected void onNewIntent(Intent i) {
        super.onNewIntent(i);
        setIntent(i);
        peloIcone = ehIcone(i);
    }

    private static boolean ehIcone(Intent i) { return !i.hasCategory(Intent.CATEGORY_HOME); }

    @Override protected void onResume() {
        super.onResume();
        Vigia.semContar = true;
        if (!cfg.temSenha()) {
            startActivity(new Intent(this, Pais.class));
            return;
        }
        if (!cfg.ligado()) {
            // fora do modo infantil, o botão de início leva à tela normal do tablet
            if (peloIcone || !Tablet.abrirTelaNormal(this)) pedirSenha();
            return;
        }
        Vigia.ligar(this);
        Tablet.aplicar(this);
        if (Tablet.firme(this) && !Tablet.presa(this)) startLockTask();
        desenhar();
    }

    @Override protected void onPause() {
        super.onPause();
        Vigia.semContar = false;
    }

    @SuppressWarnings("deprecation")
    @Override public void onBackPressed() {
        if (cfg.ligado()) desenhar(); else moveTaskToBack(true);
    }

    private void desenhar() {
        if (cfg.restante() == 0) acabou();
        else if (cfg.trancado()) contas("Responda para começar", 1, () -> { cfg.trancar(false); liberar(); });
        else grade();
    }

    private void liberar() {
        Tablet.aplicar(this);
        desenhar();
    }

    // ---------- apps ----------

    private static final class Item {
        String nome;
        Drawable icone;
        Runnable abrir;
    }

    private void grade() {
        LinearLayout tela = Ui.coluna(this);
        LinearLayout topo = new LinearLayout(this);
        topo.setGravity(Gravity.CENTER_VERTICAL);
        topo.setPadding(Ui.dp(this, 24), Ui.dp(this, 16), Ui.dp(this, 16), Ui.dp(this, 8));
        topo.addView(Ui.texto(this, "Oi! Vamos brincar?", 28, true), new LinearLayout.LayoutParams(0, -2, 1));
        if (cfg.limite() > 0) {
            long min = (cfg.restante() + 59_999) / 60_000;
            TextView t = Ui.texto(this, "⏰ " + min + " min", 20, true);
            t.setBackground(Ui.fundo(this, Ui.AMARELO, 20));
            t.setPadding(Ui.dp(this, 16), Ui.dp(this, 8), Ui.dp(this, 16), Ui.dp(this, 8));
            topo.addView(t);
        }
        topo.addView(engrenagem(), Ui.lp(this, Ui.dp(this, 48), Ui.dp(this, 48), 4));
        tela.addView(topo, new LinearLayout.LayoutParams(-1, -2));

        List<Item> itens = itens();
        if (itens.isEmpty()) {
            TextView t = Ui.texto(this, "Nenhum app liberado ainda.\nPeça para um adulto tocar na engrenagem.", 20, false);
            t.setGravity(Gravity.CENTER);
            tela.addView(t, new LinearLayout.LayoutParams(-1, 0, 1));
        } else {
            GridView g = new GridView(this);
            g.setNumColumns(GridView.AUTO_FIT);
            g.setColumnWidth(Ui.dp(this, 140));
            g.setVerticalSpacing(Ui.dp(this, 16));
            g.setPadding(Ui.dp(this, 16), Ui.dp(this, 8), Ui.dp(this, 16), Ui.dp(this, 16));
            g.setClipToPadding(false);
            g.setAdapter(new Cartoes(itens));
            g.setOnItemClickListener((p, v, i, id) -> itens.get(i).abrir.run());
            tela.addView(g, new LinearLayout.LayoutParams(-1, 0, 1));
        }
        setContentView(tela);
    }

    private TextView engrenagem() {
        TextView e = Ui.texto(this, "⚙", 24, false);
        e.setGravity(Gravity.CENTER);
        e.setTextColor(Ui.CINZA);
        e.setContentDescription("Área dos pais");
        e.setOnClickListener(v -> pedirSenha());
        return e;
    }

    private List<Item> itens() {
        List<Item> r = new ArrayList<>();
        for (String s : cfg.sites()) {
            Item i = new Item();
            boolean nosso = s.equals(Config.CADERNINHO);
            i.nome = nosso ? "Caderninho de jogos" : Regras.dominio(s);
            i.icone = nosso ? getDrawable(R.drawable.icone) : null;
            i.abrir = () -> startActivity(new Intent(this, Site.class).putExtra("url", s));
            r.add(i);
        }
        PackageManager pm = getPackageManager();
        List<Item> apps = new ArrayList<>();
        for (String p : cfg.apps()) {
            Intent abre = pm.getLaunchIntentForPackage(p);
            if (abre == null) continue; // desinstalado
            try {
                Item i = new Item();
                i.nome = pm.getApplicationLabel(pm.getApplicationInfo(p, 0)).toString();
                i.icone = pm.getApplicationIcon(p);
                i.abrir = () -> {
                    try {
                        startActivity(abre);
                    } catch (RuntimeException e) {
                        Toast.makeText(this, "Este app não quis abrir.", Toast.LENGTH_LONG).show();
                    }
                };
                apps.add(i);
            } catch (PackageManager.NameNotFoundException ignorado) { /* acabou de ser desinstalado */ }
        }
        apps.sort((a, b) -> a.nome.compareToIgnoreCase(b.nome));
        r.addAll(apps);
        return r;
    }

    private final class Cartoes extends BaseAdapter {
        private final List<Item> itens;
        Cartoes(List<Item> itens) { this.itens = itens; }
        @Override public int getCount() { return itens.size(); }
        @Override public Object getItem(int i) { return itens.get(i); }
        @Override public long getItemId(int i) { return i; }
        @Override public View getView(int i, View velho, ViewGroup pai) {
            Inicio c = Inicio.this;
            Item it = itens.get(i);
            LinearLayout l = Ui.coluna(c);
            l.setPadding(Ui.dp(c, 8), Ui.dp(c, 12), Ui.dp(c, 8), Ui.dp(c, 12));
            if (it.icone != null) {
                ImageView f = new ImageView(c);
                f.setImageDrawable(it.icone);
                l.addView(f, new LinearLayout.LayoutParams(Ui.dp(c, 80), Ui.dp(c, 80)));
            } else {
                TextView f = Ui.texto(c, it.nome.substring(0, 1).toUpperCase(), 40, true);
                f.setGravity(Gravity.CENTER);
                f.setBackground(Ui.fundo(c, Ui.AMARELO, 20));
                l.addView(f, new LinearLayout.LayoutParams(Ui.dp(c, 80), Ui.dp(c, 80)));
            }
            TextView n = Ui.texto(c, it.nome, 16, true);
            n.setGravity(Gravity.CENTER);
            n.setMaxLines(2);
            n.setPadding(0, Ui.dp(c, 8), 0, 0);
            l.addView(n);
            return l;
        }
    }

    // ---------- tempo e contas ----------

    private void acabou() {
        LinearLayout l = Ui.coluna(this);
        l.addView(Ui.texto(this, "🌙", 72, false));
        l.addView(Ui.texto(this, "O tempo de hoje acabou", 30, true), Ui.solto(this, 8));
        int chances = cfg.chances();
        if (chances > 0) {
            TextView t = Ui.texto(this, "Acerte " + ACERTOS + " contas e ganhe mais " + cfg.bonusMin() + " minutos.", 20, false);
            t.setGravity(Gravity.CENTER);
            l.addView(t, Ui.solto(this, 8));
            l.addView(Ui.botao(this, "Quero fazer contas", Ui.LARANJA, () ->
                contas("Cada conta certa vale uma estrela", ACERTOS, () -> { cfg.ganharTempo(); liberar(); })), Ui.solto(this, 12));
        } else {
            l.addView(Ui.texto(this, "Amanhã tem mais!", 20, false), Ui.solto(this, 8));
        }
        centro(l, true);
    }

    private void contas(String titulo, int quantas, Runnable ganhou) {
        LinearLayout l = Ui.coluna(this);
        l.addView(Ui.texto(this, titulo, 22, true), Ui.solto(this, 4));
        TextView estrelas = Ui.texto(this, "", 24, false);
        if (quantas > 1) l.addView(estrelas);
        TextView pergunta = Ui.texto(this, "", 48, true);
        pergunta.setTag("conta");
        l.addView(pergunta);
        TextView recado = Ui.texto(this, " ", 18, false);
        Regras.Conta[] conta = {null};
        int[] certas = {0};
        Runnable nova = () -> {
            String antes = pergunta.getText().toString();
            do conta[0] = Regras.novaConta(cfg.nivel(), sorte); while (conta[0].texto.equals(antes));
            pergunta.setText(conta[0].texto);
            estrelas.setText("⭐".repeat(certas[0]) + "☆".repeat(quantas - certas[0]));
        };
        l.addView(new Ui.Numeros(this, false, 3, s -> {
            if (Integer.parseInt(s) != conta[0].resposta) {
                recado.setText("Quase! Tente de novo.");
                return;
            }
            recado.setText("Muito bem!");
            if (++certas[0] == quantas) ganhou.run(); else nova.run();
        }));
        l.addView(recado);
        nova.run();
        centro(l, true);
    }

    // ---------- pais ----------

    private void pedirSenha() {
        LinearLayout l = Ui.coluna(this);
        l.addView(Ui.texto(this, "Área dos pais", 26, true), Ui.solto(this, 4));
        TextView recado = Ui.texto(this, "Digite a senha", 18, false);
        l.addView(recado);
        l.addView(new Ui.Numeros(this, true, 8, s -> {
            int espera = cfg.esperarSenha();
            if (espera == 0 && cfg.confere(s)) {
                startActivity(new Intent(this, Pais.class));
                return;
            }
            espera = cfg.esperarSenha();
            recado.setText(espera > 0 ? "Espere " + espera + " segundos e tente de novo" : "Senha errada");
        }));
        l.addView(Ui.botao(this, "Voltar", Ui.CLARO, this::onBackPressed), Ui.solto(this, 8));
        centro(l, false);
    }

    private void centro(LinearLayout l, boolean comEngrenagem) {
        ScrollView s = new ScrollView(this);
        s.setFillViewport(true);
        l.setGravity(Gravity.CENTER);
        l.setPadding(Ui.dp(this, 16), Ui.dp(this, 8), Ui.dp(this, 16), Ui.dp(this, 8));
        if (comEngrenagem) l.addView(engrenagem(), Ui.lp(this, Ui.dp(this, 48), Ui.dp(this, 48), 4));
        s.addView(l);
        setContentView(s);
    }
}
