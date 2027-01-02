package app.caderninho.infantil;

import android.content.BroadcastReceiver;
import android.content.Context;
import android.content.Intent;

/** Só na versão de testes: am broadcast -n .../.Ajuste --ei usadoSeg 3590 --es app pacote */
public class Ajuste extends BroadcastReceiver {
    @Override public void onReceive(Context c, Intent i) {
        Config cfg = Config.de(c);
        if (i.hasExtra("usadoSeg")) cfg.usado(i.getIntExtra("usadoSeg", 0) * 1000L);
        if (i.hasExtra("app")) cfg.app(i.getStringExtra("app"), true);
        if (i.hasExtra("site")) cfg.sites(java.util.Arrays.asList(i.getStringExtra("site").split(",")));
        Tablet.aplicar(c);
    }
}
