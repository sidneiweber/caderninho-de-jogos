package app.caderninho.infantil;

import java.net.URI;
import java.security.GeneralSecurityException;
import java.security.MessageDigest;
import java.util.Locale;
import java.util.Random;
import javax.crypto.SecretKeyFactory;
import javax.crypto.spec.PBEKeySpec;

/** O que não depende do Android: contas, tempo, endereços e senha. Os testes ficam em src/test. */
final class Regras {
    private Regras() {}

    static final String[] NIVEIS = {
        "Somas até 10", "Somar e subtrair até 20", "Somar e subtrair até 100", "Tabuada"
    };

    static final class Conta {
        final String texto;
        final int resposta;
        Conta(String texto, int resposta) { this.texto = texto; this.resposta = resposta; }
    }

    static Conta novaConta(int nivel, Random r) {
        if (nivel == 3) {
            int a = 2 + r.nextInt(8), b = 2 + r.nextInt(9);
            return new Conta(a + " × " + b, a * b);
        }
        int max = nivel == 0 ? 10 : nivel == 1 ? 20 : 100;
        int min = nivel == 2 ? 10 : 1;
        if (nivel > 0 && r.nextBoolean()) {
            int a = min + 1 + r.nextInt(max - min);
            int b = 1 + r.nextInt(a - 1);
            return new Conta(a + " − " + b, a - b);
        }
        int a = min + r.nextInt(max - min);
        int b = 1 + r.nextInt(max - a);
        return new Conta(a + " + " + b, a + b);
    }

    /** Quanto ainda pode usar hoje, em ms. Limite 0 quer dizer sem limite. */
    static long restante(int limiteMin, int extraMin, long usadoMs) {
        if (limiteMin == 0) return Long.MAX_VALUE;
        return Math.max(0, (limiteMin + extraMin) * 60_000L - usadoMs);
    }

    /** "www.exemplo.com/jogos" vira "https://www.exemplo.com/jogos"; null se não for um endereço. */
    static String arrumarEndereco(String texto) {
        String t = texto == null ? "" : texto.trim();
        if (t.regionMatches(true, 0, "http://", 0, 7)) t = t.substring(7);
        if (!t.regionMatches(true, 0, "https://", 0, 8)) t = "https://" + t;
        String h = dominio(t);
        return h != null && h.matches("[a-z0-9-]+(\\.[a-z0-9-]+)+") ? t : null;
    }

    /** O domínio sem o "www.", ou null se o endereço não for https. */
    static String dominio(String url) {
        try {
            URI u = new URI(url);
            if (!"https".equalsIgnoreCase(u.getScheme()) || u.getHost() == null) return null;
            String h = u.getHost().toLowerCase(Locale.ROOT);
            return h.startsWith("www.") ? h.substring(4) : h;
        } catch (Exception e) {
            return null;
        }
    }

    /** O endereço é de um site liberado, ou de uma parte dele (jogos.exemplo.com)? */
    static boolean liberado(String url, Iterable<String> sites) {
        // a página pode ter letras que o URI não aceita depois do domínio; só o começo importa
        String d = dominio(comeco(url));
        if (d == null) return false;
        for (String s : sites) {
            String l = dominio(s);
            if (l != null && (d.equals(l) || d.endsWith("." + l))) return true;
        }
        return false;
    }

    private static String comeco(String url) {
        if (url == null) return "";
        int i = url.indexOf("://");
        if (i < 0) return url;
        for (int k = i + 3; k < url.length(); k++) {
            if ("/?#".indexOf(url.charAt(k)) >= 0) return url.substring(0, k);
        }
        return url;
    }

    static String embaralhar(String senha, byte[] sal) {
        try {
            byte[] b = SecretKeyFactory.getInstance("PBKDF2WithHmacSHA256")
                .generateSecret(new PBEKeySpec(senha.toCharArray(), sal, 20_000, 256)).getEncoded();
            return hex(b);
        } catch (GeneralSecurityException e) {
            throw new IllegalStateException(e);
        }
    }

    static boolean iguais(String a, String b) {
        return MessageDigest.isEqual(a.getBytes(), b.getBytes());
    }

    static String hex(byte[] b) {
        StringBuilder s = new StringBuilder();
        for (byte x : b) s.append(String.format("%02x", x));
        return s.toString();
    }

    static byte[] bytes(String hex) {
        byte[] b = new byte[hex.length() / 2];
        for (int i = 0; i < b.length; i++) b[i] = (byte) Integer.parseInt(hex.substring(2 * i, 2 * i + 2), 16);
        return b;
    }

    /** Espera depois de errar a senha: 30 s na 5ª vez, e dobra a cada erro, até 1 hora. */
    static long espera(int erros) {
        return erros < 5 ? 0 : Math.min(3_600_000L, 30_000L << Math.min(erros - 5, 10));
    }
}
