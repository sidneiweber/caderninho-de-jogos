package app.caderninho.infantil;

import android.app.Activity;
import android.app.AlertDialog;
import android.content.Intent;
import android.content.pm.PackageManager;
import android.content.pm.ResolveInfo;
import android.net.Uri;
import android.os.Bundle;
import android.provider.Settings;
import android.text.InputType;
import android.view.Gravity;
import android.widget.EditText;
import android.widget.ImageView;
import android.widget.LinearLayout;
import android.widget.ScrollView;
import android.widget.Switch;
import android.widget.TextView;
import android.widget.Toast;
import java.util.List;
import java.util.Set;
import java.util.TreeMap;
import java.util.function.Consumer;
import java.util.function.IntConsumer;

/** Área dos pais. Só abre por dentro do app, depois da senha (ou na primeira vez, para criá-la). */
public class Pais extends Activity {
    private Config cfg;
    private LinearLayout l;
    private ScrollView rolagem;
    private boolean nasConfiguracoes;

    @Override protected void onCreate(Bundle b) {
        super.onCreate(b);
        cfg = Config.de(this);
        Tablet.pausarApps(this, false); // ao sair daqui, a Inicio pausa de novo se o tempo acabou
        if (cfg.temSenha()) desenhar(); else criarSenha(null);
    }

    @Override protected void onResume() {
        super.onResume();
        Vigia.semContar = true;
        if (nasConfiguracoes) { nasConfiguracoes = false; desenhar(); }
    }
    @Override protected void onPause() { super.onPause(); Vigia.semContar = false; }

    /** Saiu desta tela (ou a tela apagou): a senha é pedida de novo. */
    @Override protected void onStop() {
        super.onStop();
        if (!nasConfiguracoes) finish();
    }

    private void tela() {
        l = Ui.coluna(this);
        l.setGravity(Gravity.START);
        l.setPadding(Ui.dp(this, 24), Ui.dp(this, 16), Ui.dp(this, 24), Ui.dp(this, 32));
        rolagem = new ScrollView(this);
        rolagem.addView(l);
        setContentView(rolagem);
    }

    private void criarSenha(String primeira) {
        LinearLayout c = Ui.coluna(this);
        c.setGravity(Gravity.CENTER);
        c.addView(Ui.texto(this, primeira == null ? "Crie a senha dos pais" : "Digite a senha de novo", 26, true), Ui.solto(this, 4));
        c.addView(Ui.texto(this, "De 4 a 8 números. Ela abre esta área e desliga o modo infantil.", 16, false));
        c.addView(new Ui.Numeros(this, true, 8, s -> {
            if (primeira == null) {
                if (s.length() < 4) Toast.makeText(this, "Use pelo menos 4 números.", Toast.LENGTH_SHORT).show();
                else criarSenha(s);
            } else if (primeira.equals(s)) {
                cfg.senha(s);
                desenhar();
            } else {
                Toast.makeText(this, "As senhas não são iguais. Comece de novo.", Toast.LENGTH_LONG).show();
                criarSenha(null);
            }
        }));
        ScrollView s = new ScrollView(this);
        s.setFillViewport(true);
        s.addView(c);
        setContentView(s);
    }

    private void desenhar() {
        int y = rolagem == null ? 0 : rolagem.getScrollY();
        tela();
        l.addView(Ui.texto(this, "Área dos pais", 28, true));
        if (cfg.ligado()) {
            botao("Voltar para o modo infantil", Ui.LARANJA, this::finish);
            botao("Desligar o modo infantil", Ui.CLARO, () -> {
                Tablet.soltar(this);
                if (!Tablet.abrirTelaNormal(this)) Toast.makeText(this, "Não achei outra tela inicial.", Toast.LENGTH_LONG).show();
                finish();
            });
            nota("Desligado, o tablet volta ao normal. O modo infantil liga sozinho quando o tablet for reiniciado.");
        } else {
            botao("Ligar o modo infantil", Ui.LARANJA, () -> {
                cfg.ligar(true);
                Tablet.aplicar(this);
                Tablet.trazerDeVolta(this);
                finish();
            });
        }

        titulo("Proteção");
        if (Tablet.firme(this)) {
            nota("Bloqueio firme: o Android não deixa sair do modo infantil sem a senha.");
        } else {
            nota("Bloqueio simples: funciona, mas uma criança esperta pode achar uma saída. O guia de instalação mostra como deixar firme. Para o simples, libere os três itens:");
            permissao("1. Ser a tela inicial", Tablet.ehTelaInicial(this), new Intent(Settings.ACTION_HOME_SETTINGS));
            permissao("2. Aparecer sobre outros apps", Tablet.podeVoltar(this),
                new Intent(Settings.ACTION_MANAGE_OVERLAY_PERMISSION, Uri.parse("package:" + getPackageName())));
            permissao("3. Ver qual app está aberto", Tablet.podeVerUso(this), new Intent(Settings.ACTION_USAGE_ACCESS_SETTINGS));
        }

        titulo("Tempo por dia");
        opcoes(new int[] {30, 45, 60, 90, 120, 0}, cfg.limite(), v -> v == 0 ? "Sem limite" : v + " min", cfg::limite);
        if (cfg.limite() > 0) {
            long min = (cfg.restante() + 59_999) / 60_000;
            nota("Hoje ainda restam " + min + " min.");
            botao("Dar mais 15 minutos hoje", Ui.CLARO, () -> { cfg.darTempo(15); desenhar(); });
        }

        titulo("Matemática");
        chave("Pedir uma conta ao ligar a tela", cfg.pedirConta(), cfg::pedirConta);
        nota("Nível das contas");
        opcoes(new int[] {0, 1, 2, 3}, cfg.nivel(), v -> Regras.NIVEIS[v], cfg::nivel);
        nota("Quando o tempo acabar, quantas vezes por dia a criança pode ganhar mais, acertando " + Inicio.ACERTOS + " contas");
        opcoes(new int[] {0, 1, 2, 3}, cfg.bonusVezes(), v -> v == 0 ? "Nenhuma" : v + "×", cfg::bonusVezes);
        nota("Quanto tempo ganha em cada vez");
        opcoes(new int[] {5, 10, 15}, cfg.bonusMin(), v -> v + " min", cfg::bonusMin);

        titulo("Sites liberados");
        for (String s : cfg.sites()) {
            LinearLayout f = linha();
            f.addView(Ui.texto(this, Regras.dominio(s), 18, false), new LinearLayout.LayoutParams(0, -2, 1));
            TextView x = Ui.botao(this, "Tirar", Ui.CLARO, () -> {
                List<String> v = cfg.sites();
                v.remove(s);
                cfg.sites(v);
                desenhar();
            });
            x.setTextSize(16);
            f.addView(x);
        }
        botao("Adicionar site", Ui.CLARO, this::novoSite);

        titulo("Apps liberados");
        Set<String> livres = cfg.apps();
        PackageManager pm = getPackageManager();
        TreeMap<String, ResolveInfo> apps = new TreeMap<>(String.CASE_INSENSITIVE_ORDER);
        for (ResolveInfo r : pm.queryIntentActivities(new Intent(Intent.ACTION_MAIN).addCategory(Intent.CATEGORY_LAUNCHER), 0)) {
            String p = r.activityInfo.packageName;
            if (!p.equals(getPackageName())) apps.put(r.loadLabel(pm) + "\u0000" + p, r);
        }
        for (ResolveInfo r : apps.values()) {
            String p = r.activityInfo.packageName;
            LinearLayout f = linha();
            ImageView i = new ImageView(this);
            i.setImageDrawable(r.loadIcon(pm));
            f.addView(i, Ui.lp(this, Ui.dp(this, 40), Ui.dp(this, 40), 4));
            Switch s = new Switch(this);
            s.setText(r.loadLabel(pm));
            s.setTextSize(18);
            s.setTextColor(Ui.TINTA);
            s.setMinHeight(Ui.dp(this, 48));
            s.setChecked(livres.contains(p));
            s.setOnCheckedChangeListener((v, on) -> cfg.app(p, on));
            f.addView(s, new LinearLayout.LayoutParams(0, -2, 1));
        }
        nota("Não libere as Configurações, a Play Store nem um navegador como o Chrome: por eles dá para chegar ao resto do tablet ou da internet.");

        titulo("Mais");
        botao("Trocar a senha", Ui.CLARO, () -> criarSenha(null));
        if (Tablet.firme(this)) {
            botao("Remover o bloqueio firme", Ui.CLARO, () -> new AlertDialog.Builder(this)
                .setTitle("Remover o bloqueio firme?")
                .setMessage("O app poderá ser desinstalado. Para voltar ao bloqueio firme, será preciso usar o computador de novo.")
                .setNegativeButton("Cancelar", null)
                .setPositiveButton("Remover", (d, w) -> { Tablet.deixarDeSerDono(this); desenhar(); })
                .show());
        }
        rolagem.post(() -> rolagem.scrollTo(0, y));
    }

    private void novoSite() {
        EditText e = new EditText(this);
        e.setHint("exemplo.com.br");
        e.setInputType(InputType.TYPE_CLASS_TEXT | InputType.TYPE_TEXT_VARIATION_URI);
        new AlertDialog.Builder(this).setTitle("Qual é o endereço do site?").setView(e)
            .setNegativeButton("Cancelar", null)
            .setPositiveButton("Adicionar", (d, w) -> {
                String s = Regras.arrumarEndereco(e.getText().toString());
                List<String> v = cfg.sites();
                if (s == null) Toast.makeText(this, "Não entendi esse endereço.", Toast.LENGTH_LONG).show();
                else if (!v.contains(s)) { v.add(s); cfg.sites(v); }
                desenhar();
            }).show();
    }

    // ---------- peças ----------

    private void titulo(String s) {
        l.addView(Ui.espaco(this, 24));
        l.addView(Ui.texto(this, s, 22, true));
    }
    private void nota(String s) {
        TextView t = Ui.texto(this, s, 16, false);
        t.setTextColor(Ui.CINZA);
        t.setPadding(0, Ui.dp(this, 6), 0, Ui.dp(this, 6));
        l.addView(t);
    }
    private void botao(String s, int cor, Runnable r) {
        LinearLayout.LayoutParams p = new LinearLayout.LayoutParams(-2, -2);
        p.topMargin = Ui.dp(this, 10);
        l.addView(Ui.botao(this, s, cor, r), p);
    }
    private LinearLayout linha() {
        LinearLayout f = new LinearLayout(this);
        f.setGravity(Gravity.CENTER_VERTICAL);
        l.addView(f, new LinearLayout.LayoutParams(-1, -2));
        return f;
    }
    private void chave(String s, boolean v, Consumer<Boolean> muda) {
        Switch k = new Switch(this);
        k.setText(s);
        k.setTextSize(18);
        k.setTextColor(Ui.TINTA);
        k.setMinHeight(Ui.dp(this, 48));
        k.setChecked(v);
        k.setOnCheckedChangeListener((b, on) -> muda.accept(on));
        l.addView(k, new LinearLayout.LayoutParams(-1, -2));
    }
    private interface Nome { String de(int v); }
    private void opcoes(int[] vs, int atual, Nome nome, IntConsumer muda) {
        // em tela estreita, as opções quebram em filas de três
        boolean larga = getResources().getConfiguration().screenWidthDp >= 600 && vs.length * 4 <= 24;
        LinearLayout f = null;
        int porFila = larga ? vs.length : nome.de(vs[vs.length - 1]).length() > 6 && vs.length == 4 ? 1 : 3;
        for (int i = 0; i < vs.length; i++) {
            if (i % porFila == 0) f = linha();
            int v = vs[i];
            TextView b = Ui.botao(this, nome.de(v), v == atual ? Ui.AMARELO : Ui.CLARO, () -> { muda.accept(v); desenhar(); });
            b.setTextSize(16);
            b.setPadding(Ui.dp(this, 8), 0, Ui.dp(this, 8), 0);
            b.setSelected(v == atual);
            f.addView(b, new LinearLayout.LayoutParams(0, Ui.dp(this, 56), 1));
            ((LinearLayout.LayoutParams) b.getLayoutParams()).setMargins(Ui.dp(this, 3), Ui.dp(this, 3), Ui.dp(this, 3), Ui.dp(this, 3));
        }
    }
    private void permissao(String s, boolean ok, Intent abre) {
        botao((ok ? "✓ " : "") + s, ok ? Ui.AMARELO : Ui.CLARO, () -> {
            // com o modo ligado, a Vigia fecharia as Configurações
            if (cfg.ligado()) Tablet.soltar(this);
            nasConfiguracoes = true;
            startActivity(abre);
        });
    }
}
