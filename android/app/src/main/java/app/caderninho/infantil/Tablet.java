package app.caderninho.infantil;

import android.app.Activity;
import android.app.ActivityManager;
import android.app.AppOpsManager;
import android.app.admin.DevicePolicyManager;
import android.content.ComponentName;
import android.content.Context;
import android.content.Intent;
import android.content.IntentFilter;
import android.content.pm.ResolveInfo;
import android.os.Process;
import android.os.UserManager;
import android.provider.Settings;
import android.util.Log;
import java.util.ArrayList;
import java.util.List;
import java.util.Set;

/**
 * Conversa com o Android. No modo firme o app é o "dono do aparelho" e o próprio Android tranca a tela.
 * No modo simples ele é só a tela inicial, e a Vigia traz a criança de volta.
 */
final class Tablet {
    private Tablet() {}

    static DevicePolicyManager dpm(Context c) { return c.getSystemService(DevicePolicyManager.class); }
    static ComponentName admin(Context c) { return new ComponentName(c, Admin.class); }
    static boolean firme(Context c) { return dpm(c).isDeviceOwnerApp(c.getPackageName()); }

    /** Deixa as travas do Android de acordo com a configuração. Não faz nada no modo simples. */
    static void aplicar(Context c) {
        if (!firme(c)) return;
        Config cfg = Config.de(c);
        DevicePolicyManager d = dpm(c);
        ComponentName a = admin(c);
        if (!cfg.ligado()) return;
        boolean pode = cfg.podeUsar();
        Set<String> apps = cfg.apps();
        List<String> lista = new ArrayList<>();
        lista.add(c.getPackageName());
        // app que sai desta lista é fechado na hora pelo Android
        if (pode) lista.addAll(apps);
        d.setLockTaskPackages(a, lista.toArray(new String[0]));
        d.setLockTaskFeatures(a, DevicePolicyManager.LOCK_TASK_FEATURE_HOME
            | DevicePolicyManager.LOCK_TASK_FEATURE_GLOBAL_ACTIONS
            | DevicePolicyManager.LOCK_TASK_FEATURE_SYSTEM_INFO);
        IntentFilter f = new IntentFilter(Intent.ACTION_MAIN);
        f.addCategory(Intent.CATEGORY_HOME);
        f.addCategory(Intent.CATEGORY_DEFAULT);
        d.addPersistentPreferredActivity(a, f, new ComponentName(c, Inicio.class));
        // o "modo de segurança" do Android desligaria este app
        d.addUserRestriction(a, UserManager.DISALLOW_SAFE_BOOT);
        pausarApps(c, !pode);
    }

    /** App pausado não abre nem toca som. */
    static void pausarApps(Context c, boolean pausar) {
        if (!firme(c)) return;
        Set<String> apps = Config.de(c).apps();
        if (apps.isEmpty()) return;
        try {
            dpm(c).setPackagesSuspended(admin(c), apps.toArray(new String[0]), pausar);
        } catch (RuntimeException e) {
            Log.w("Caderninho", "não deu para pausar os apps", e);
        }
    }

    /** Desliga o modo infantil e devolve o tablet ao normal. */
    static void soltar(Activity t) {
        Config.de(t).ligar(false);
        soltarTela(t);
        if (!firme(t)) return;
        DevicePolicyManager d = dpm(t);
        ComponentName a = admin(t);
        pausarApps(t, false);
        d.clearPackagePersistentPreferredActivities(a, t.getPackageName());
        d.clearUserRestriction(a, UserManager.DISALLOW_SAFE_BOOT);
    }

    static boolean presa(Context c) {
        return c.getSystemService(ActivityManager.class).getLockTaskModeState() != ActivityManager.LOCK_TASK_MODE_NONE;
    }
    static void soltarTela(Activity t) {
        if (presa(t)) try { t.stopLockTask(); } catch (RuntimeException e) { Log.w("Caderninho", "stopLockTask", e); }
    }

    /** Deixa de ser dono do aparelho, para poder desinstalar. */
    @SuppressWarnings("deprecation")
    static void deixarDeSerDono(Activity t) {
        soltar(t);
        dpm(t).clearDeviceOwnerApp(t.getPackageName());
    }

    static void trazerDeVolta(Context c) {
        c.startActivity(new Intent(c, Inicio.class)
            .addFlags(Intent.FLAG_ACTIVITY_NEW_TASK | Intent.FLAG_ACTIVITY_CLEAR_TOP));
    }

    static List<ResolveInfo> telasIniciais(Context c) {
        List<ResolveInfo> r = new ArrayList<>();
        Intent i = new Intent(Intent.ACTION_MAIN).addCategory(Intent.CATEGORY_HOME);
        for (ResolveInfo x : c.getPackageManager().queryIntentActivities(i, 0)) {
            // a tela provisória das Configurações também responde, mas não serve (prioridade negativa)
            if (!x.activityInfo.packageName.equals(c.getPackageName()) && x.priority >= 0) r.add(x);
        }
        return r;
    }

    static boolean abrirTelaNormal(Context c) {
        for (ResolveInfo x : telasIniciais(c)) {
            try {
                c.startActivity(new Intent(Intent.ACTION_MAIN).addCategory(Intent.CATEGORY_HOME)
                    .setClassName(x.activityInfo.packageName, x.activityInfo.name)
                    .addFlags(Intent.FLAG_ACTIVITY_NEW_TASK));
                return true;
            } catch (RuntimeException e) {
                Log.w("Caderninho", "tela inicial", e);
            }
        }
        return false;
    }

    // permissões do modo simples
    static boolean ehTelaInicial(Context c) {
        ResolveInfo r = c.getPackageManager().resolveActivity(
            new Intent(Intent.ACTION_MAIN).addCategory(Intent.CATEGORY_HOME), 0);
        return r != null && r.activityInfo.packageName.equals(c.getPackageName());
    }
    static boolean podeVoltar(Context c) { return Settings.canDrawOverlays(c); }
    static boolean podeVerUso(Context c) {
        return c.getSystemService(AppOpsManager.class).unsafeCheckOpNoThrow(
            AppOpsManager.OPSTR_GET_USAGE_STATS, Process.myUid(), c.getPackageName()) == AppOpsManager.MODE_ALLOWED;
    }
}
