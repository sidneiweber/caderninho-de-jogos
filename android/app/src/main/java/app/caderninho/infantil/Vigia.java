package app.caderninho.infantil;

import android.app.Notification;
import android.app.NotificationChannel;
import android.app.NotificationManager;
import android.app.Service;
import android.app.usage.UsageEvents;
import android.app.usage.UsageStatsManager;
import android.content.BroadcastReceiver;
import android.content.Context;
import android.content.Intent;
import android.content.IntentFilter;
import android.os.Handler;
import android.os.IBinder;
import android.os.Looper;
import android.os.PowerManager;
import android.os.SystemClock;
import android.widget.Toast;

/** Conta o tempo de uso e traz a criança de volta quando ele acaba. */
public class Vigia extends Service {
    /** Uma tela deste app que não gasta tempo (início ou área dos pais) está aberta. */
    static boolean semContar;

    private final Handler relogio = new Handler(Looper.getMainLooper());
    private final Runnable tique = this::tique;
    private Config cfg;
    private PowerManager energia;
    private long antes, olhouAte;
    private String aberto = "";

    private final BroadcastReceiver tela = new BroadcastReceiver() {
        @Override public void onReceive(Context c, Intent i) {
            cfg.salvarUso();
            if (!cfg.ligado() || !cfg.pedirConta()) return;
            cfg.trancar(true);
            Tablet.aplicar(c);
            Tablet.trazerDeVolta(c);
        }
    };

    static void ligar(Context c) { c.startForegroundService(new Intent(c, Vigia.class)); }

    @Override public void onCreate() {
        cfg = Config.de(this);
        energia = getSystemService(PowerManager.class);
        registerReceiver(tela, new IntentFilter(Intent.ACTION_SCREEN_OFF));
        getSystemService(NotificationManager.class).createNotificationChannel(
            new NotificationChannel("vigia", "Modo infantil", NotificationManager.IMPORTANCE_LOW));
        startForeground(1, new Notification.Builder(this, "vigia")
            .setSmallIcon(android.R.drawable.ic_lock_idle_alarm)
            .setContentTitle("Modo infantil ligado").setOngoing(true).build());
        antes = SystemClock.uptimeMillis();
        olhouAte = System.currentTimeMillis();
        relogio.postDelayed(tique, 1000);
    }

    @Override public int onStartCommand(Intent i, int f, int id) { return START_STICKY; }
    @Override public IBinder onBind(Intent i) { return null; }
    @Override public void onDestroy() {
        relogio.removeCallbacks(tique);
        unregisterReceiver(tela);
        cfg.salvarUso();
    }

    private void tique() {
        if (!cfg.ligado()) { stopSelf(); return; }
        relogio.postDelayed(tique, 1000);
        long agora = SystemClock.uptimeMillis();
        long passou = Math.min(agora - antes, 5000);
        antes = agora;
        if (!energia.isInteractive()) return;
        String app = Tablet.firme(this) ? "" : appAberto();
        if (semContar) return;
        if (!cfg.podeUsar() || foraDaLista(app)) {
            voltar();
            return;
        }
        long tinha = cfg.restante();
        cfg.somarUso(passou);
        long resta = cfg.restante();
        avisar(tinha, resta, 5);
        avisar(tinha, resta, 1);
        if (resta == 0) voltar();
    }

    private void voltar() {
        Tablet.aplicar(this);
        Tablet.trazerDeVolta(this);
    }

    private void avisar(long tinha, long resta, int min) {
        long m = min * 60_000L;
        if (tinha > m && resta <= m && resta > 0) {
            Toast.makeText(this, min == 1 ? "Falta 1 minuto" : "Faltam " + min + " minutos", Toast.LENGTH_LONG).show();
        }
    }

    private boolean foraDaLista(String app) {
        return !app.isEmpty() && !app.equals(getPackageName()) && !cfg.apps().contains(app)
            && !app.endsWith(".permissioncontroller");
    }

    /** Modo simples: o último app que veio para a frente (precisa do acesso ao uso). */
    private String appAberto() {
        if (!Tablet.podeVerUso(this)) return "";
        long agora = System.currentTimeMillis();
        UsageEvents es = getSystemService(UsageStatsManager.class).queryEvents(olhouAte - 2000, agora);
        olhouAte = agora;
        UsageEvents.Event e = new UsageEvents.Event();
        while (es != null && es.hasNextEvent()) {
            es.getNextEvent(e);
            if (e.getEventType() == UsageEvents.Event.ACTIVITY_RESUMED) aberto = e.getPackageName();
        }
        return aberto;
    }
}
