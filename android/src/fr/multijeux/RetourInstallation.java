package fr.multijeux;

import android.content.BroadcastReceiver;
import android.content.Context;
import android.content.Intent;
import android.content.pm.PackageInstaller;
import android.os.Build;
import android.widget.Toast;

/** Réponse d'Android pendant l'installation : ouvre sa fenêtre de confirmation, ou signale l'échec. Non accessible aux autres applis. */
public class RetourInstallation extends BroadcastReceiver {
  @SuppressWarnings("deprecation")
  @Override public void onReceive(Context c, Intent i) {
    int s = i.getIntExtra(PackageInstaller.EXTRA_STATUS, PackageInstaller.STATUS_FAILURE);
    if (s == PackageInstaller.STATUS_PENDING_USER_ACTION) {
      Intent d = Build.VERSION.SDK_INT >= 33 ? i.getParcelableExtra(Intent.EXTRA_INTENT, Intent.class) : (Intent) i.getParcelableExtra(Intent.EXTRA_INTENT);
      if (d != null) c.startActivity(d.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK));
    } else if (s != PackageInstaller.STATUS_SUCCESS && s != PackageInstaller.STATUS_FAILURE_ABORTED)
      Toast.makeText(c, "La mise à jour n'a pas pu s'installer", Toast.LENGTH_LONG).show();
  }
}
