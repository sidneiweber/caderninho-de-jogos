package app.caderninho.infantil;

import android.content.BroadcastReceiver;
import android.content.Context;
import android.content.Intent;

/** Apaga a senha esquecida. Veja o comando em android/README.md. */
public class Recuperar extends BroadcastReceiver {
    @Override public void onReceive(Context c, Intent i) {
        Config.de(c).esquecerSenha();
        Tablet.trazerDeVolta(c);
    }
}
