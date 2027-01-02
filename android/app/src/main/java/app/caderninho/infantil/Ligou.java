package app.caderninho.infantil;

import android.content.BroadcastReceiver;
import android.content.Context;
import android.content.Intent;

/** O tablet acabou de ligar: o modo infantil sempre volta, mesmo que os pais tenham saído dele antes. */
public class Ligou extends BroadcastReceiver {
    @Override public void onReceive(Context c, Intent i) {
        Config cfg = Config.de(c);
        if (!Intent.ACTION_BOOT_COMPLETED.equals(i.getAction()) || !cfg.temSenha()) return;
        cfg.ligar(true);
        Tablet.aplicar(c);
        Tablet.trazerDeVolta(c);
    }
}
