package app.caderninho.infantil;

import static org.junit.Assert.*;
import java.util.List;
import java.util.Random;
import org.junit.Test;

public class RegrasTest {
    @Test public void contasCabemNoNivel() {
        Random r = new Random(1);
        int[] max = {10, 20, 100, 90};
        for (int n = 0; n < 4; n++) for (int i = 0; i < 20_000; i++) {
            Regras.Conta c = Regras.novaConta(n, r);
            String[] p = c.texto.split(" ");
            int a = Integer.parseInt(p[0]), b = Integer.parseInt(p[2]);
            assertEquals(c.texto, p[1].equals("+") ? a + b : p[1].equals("−") ? a - b : a * b, c.resposta);
            assertTrue(c.texto, c.resposta >= 1 && c.resposta <= max[n] && a <= 100 && b >= 1);
            if (n == 0) assertEquals("+", p[1]);
        }
    }

    @Test public void tempo() {
        assertEquals(60_000, Regras.restante(1, 0, 0));
        assertEquals(0, Regras.restante(1, 0, 90_000));
        assertEquals(30_000, Regras.restante(1, 1, 90_000));
        assertEquals(Long.MAX_VALUE, Regras.restante(0, 0, 999_999_999));
    }

    @Test public void enderecos() {
        assertEquals("https://exemplo.com.br/jogos", Regras.arrumarEndereco(" exemplo.com.br/jogos "));
        assertEquals("https://exemplo.com", Regras.arrumarEndereco("http://exemplo.com"));
        for (String ruim : new String[] {"", "jogos", "ola mundo.com", "javascript:alert(1)", "https://", null})
            assertNull(ruim, Regras.arrumarEndereco(ruim));
    }

    @Test public void soSitesLiberados() {
        List<String> s = List.of("https://www.exemplo.com/a", "https://jogos.org");
        for (String ok : new String[] {"https://exemplo.com", "https://www.exemplo.com/b?x=|y", "https://m.exemplo.com/#a b",
            "https://jogos.org:443/x", "https://JOGOS.org"}) assertTrue(ok, Regras.liberado(ok, s));
        for (String nao : new String[] {"http://exemplo.com", "https://malexemplo.com", "https://exemplo.com.mal.net",
            "https://mal.net/exemplo.com", "https://exemplo.com@mal.net/", "https://mal.net\\@exemplo.com", "https://mal.net?exemplo.com",
            "https://org", "intent://exemplo.com#Intent;end", "file:///sdcard/a.html", "javascript:1", "", null})
            assertFalse(String.valueOf(nao), Regras.liberado(nao, s));
    }

    @Test public void senha() {
        byte[] sal = Regras.bytes("00ff10");
        assertEquals("00ff10", Regras.hex(sal));
        String h = Regras.embaralhar("1234", sal);
        assertTrue(Regras.iguais(h, Regras.embaralhar("1234", sal)));
        assertFalse(Regras.iguais(h, Regras.embaralhar("1235", sal)));
        assertEquals(0, Regras.espera(4));
        assertEquals(30_000, Regras.espera(5));
        assertEquals(3_600_000, Regras.espera(50));
    }
}
