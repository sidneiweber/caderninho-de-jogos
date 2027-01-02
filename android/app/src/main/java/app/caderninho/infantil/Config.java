package app.caderninho.infantil;

import android.content.Context;
import android.content.SharedPreferences;
import java.security.SecureRandom;
import java.time.LocalDate;
import java.util.ArrayList;
import java.util.Arrays;
import java.util.HashSet;
import java.util.List;
import java.util.Set;

/** Tudo o que fica salvo no tablet. */
final class Config {
    static final String CADERNINHO = "https://caderninho-de-jogos.vercel.app";

    private static Config unico;
    private final SharedPreferences p;
    private long usado, salvo;

    static synchronized Config de(Context c) {
        if (unico == null) unico = new Config(c.getApplicationContext());
        return unico;
    }

    private Config(Context c) {
        p = c.getSharedPreferences("config", Context.MODE_PRIVATE);
        usado = salvo = p.getLong("usado", 0);
    }

    // modo infantil
    boolean ligado() { return p.getBoolean("ligado", false); }
    void ligar(boolean v) { p.edit().putBoolean("ligado", v).putBoolean("trancado", v && pedirConta()).commit(); }

    // conta para começar
    boolean pedirConta() { return p.getBoolean("pedirConta", true); }
    void pedirConta(boolean v) { p.edit().putBoolean("pedirConta", v).apply(); }
    boolean trancado() { return pedirConta() && p.getBoolean("trancado", false); }
    void trancar(boolean v) { p.edit().putBoolean("trancado", v).apply(); }
    int nivel() { return p.getInt("nivel", 1); }
    void nivel(int v) { p.edit().putInt("nivel", v).apply(); }

    // apps e sites
    Set<String> apps() { return new HashSet<>(p.getStringSet("apps", new HashSet<>())); }
    void app(String pacote, boolean libera) {
        Set<String> s = apps();
        if (libera) s.add(pacote); else s.remove(pacote);
        p.edit().putStringSet("apps", s).apply();
    }
    List<String> sites() {
        String s = p.getString("sites", CADERNINHO);
        return s.isEmpty() ? new ArrayList<>() : new ArrayList<>(Arrays.asList(s.split("\n")));
    }
    void sites(List<String> v) { p.edit().putString("sites", String.join("\n", v)).apply(); }

    // tempo
    int limite() { return p.getInt("limite", 60); }
    void limite(int v) { p.edit().putInt("limite", v).apply(); }
    int bonusMin() { return p.getInt("bonusMin", 10); }
    void bonusMin(int v) { p.edit().putInt("bonusMin", v).apply(); }
    int bonusVezes() { return p.getInt("bonusVezes", 2); }
    void bonusVezes(int v) { p.edit().putInt("bonusVezes", v).apply(); }

    /** Num dia novo, o tempo e as chances de ganhar mais voltam ao começo. */
    private void virarDia() {
        String hoje = LocalDate.now().toString();
        if (hoje.equals(p.getString("dia", ""))) return;
        usado = salvo = 0;
        p.edit().putString("dia", hoje).putLong("usado", 0).putInt("extra", 0).putInt("ganhou", 0).commit();
    }
    long restante() {
        virarDia();
        return Regras.restante(limite(), p.getInt("extra", 0), usado);
    }
    void somarUso(long ms) {
        virarDia();
        usado += ms;
        if (usado - salvo >= 10_000) salvarUso();
    }
    void salvarUso() { salvo = usado; p.edit().putLong("usado", usado).apply(); }
    void usado(long ms) { virarDia(); usado = ms; salvarUso(); }
    int chances() { virarDia(); return Math.max(0, bonusVezes() - p.getInt("ganhou", 0)); }
    void ganharTempo() {
        int extra = p.getInt("extra", 0) + bonusMin();
        p.edit().putInt("extra", extra).putInt("ganhou", p.getInt("ganhou", 0) + 1)
            .putBoolean("trancado", false).commit();
    }
    /** Tempo dado pelos pais, sem gastar as chances da criança. */
    void darTempo(int min) {
        // se já passou do limite, os minutos contam a partir de agora
        virarDia();
        int extra = p.getInt("extra", 0);
        int passou = (int) Math.ceil(usado / 60_000.0) - limite() - extra;
        p.edit().putInt("extra", extra + min + Math.max(0, passou)).commit();
    }

    boolean podeUsar() { return !trancado() && restante() > 0; }

    // senha dos pais
    boolean temSenha() { return p.contains("senha"); }
    void senha(String nova) {
        byte[] sal = new byte[16];
        new SecureRandom().nextBytes(sal);
        p.edit().putString("sal", Regras.hex(sal)).putString("senha", Regras.embaralhar(nova, sal))
            .remove("erros").remove("esperar").commit();
    }
    void esquecerSenha() { p.edit().remove("senha").remove("sal").remove("erros").remove("esperar").commit(); }
    /** Segundos que faltam para poder tentar a senha de novo. */
    int esperarSenha() {
        long falta = p.getLong("esperar", 0) - System.currentTimeMillis();
        return falta <= 0 || falta > 3_600_000L ? 0 : (int) (falta / 1000) + 1;
    }
    boolean confere(String tentativa) {
        if (esperarSenha() > 0) return false;
        if (Regras.iguais(Regras.embaralhar(tentativa, Regras.bytes(p.getString("sal", ""))), p.getString("senha", ""))) {
            p.edit().remove("erros").remove("esperar").apply();
            return true;
        }
        int erros = p.getInt("erros", 0) + 1;
        p.edit().putInt("erros", erros).putLong("esperar", System.currentTimeMillis() + Regras.espera(erros)).commit();
        return false;
    }
}
