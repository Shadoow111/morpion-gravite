package fr.multijeux;

import android.app.Activity;
import android.app.PendingIntent;
import android.content.Intent;
import android.content.pm.PackageInfo;
import android.content.pm.PackageInstaller;
import android.net.ConnectivityManager;
import android.net.Uri;
import android.os.Build;
import android.provider.Settings;
import java.io.ByteArrayOutputStream;
import java.io.File;
import java.io.FileInputStream;
import java.io.FileOutputStream;
import java.io.IOException;
import java.io.InputStream;
import java.io.OutputStream;
import java.net.HttpURLConnection;
import java.net.URL;
import java.security.MessageDigest;
import java.util.concurrent.ExecutorService;
import java.util.concurrent.Executors;
import org.json.JSONException;
import org.json.JSONObject;

/**
 * Cherche la dernière version sur le site des jeux, la télécharge et la propose à l'installation.
 * Seule cette adresse est contactée, rien n'y est envoyé. Android refuse de lui-même un fichier signé avec une autre clé.
 */
final class MiseAJour {
  static final String BASE = "https://shadoow111.github.io/morpion-gravite/app/", APK = "multijeux.apk";
  private static final int MAX = 80 << 20;
  interface Suivi { void dire(JSONObject o); }

  private final Activity a;
  private final Suivi suivi;
  private final ExecutorService fil = Executors.newSingleThreadExecutor();
  private JSONObject annonce;
  private volatile boolean attendAccord;

  MiseAJour(Activity a, Suivi s) { this.a = a; suivi = s; }

  void fermer() { fil.shutdownNow(); }

  static long version(PackageInfo p) { return Build.VERSION.SDK_INT >= 28 ? p.getLongVersionCode() : p.versionCode; }

  long actuelle() {
    try { return version(a.getPackageManager().getPackageInfo(a.getPackageName(), 0)); } catch (Exception e) { return 0; }
  }

  private File fichier() { File d = new File(a.getCacheDir(), "maj"); d.mkdirs(); return new File(d, "nouvelle.apk"); }

  private void etat(String e, int pct) {
    try {
      JSONObject o = annonce == null ? new JSONObject() : new JSONObject(annonce.toString());
      suivi.dire(o.put("etat", e).put("pct", pct));
    } catch (JSONException x) { /* clés fixes : n'arrive pas */ }
  }

  /** Sans « telecharger », le fichier n'est pris tout seul que sur une connexion non limitée (Wi-Fi). */
  void chercher(boolean telecharger) {
    if (fil.isShutdown()) return;
    fil.execute(() -> {
      try {
        etat("cherche", 0);
        annonce = new JSONObject(new String(lire(new URL(BASE + "version.json?" + System.currentTimeMillis() / 60000), 64 << 10), "UTF-8"));
        if (annonce.getLong("version") <= actuelle()) { fichier().delete(); etat("ajour", 0); return; }
        if (valide(fichier())) { etat("prete", 100); return; }
        ConnectivityManager c = a.getSystemService(ConnectivityManager.class);
        if (!telecharger && (c == null || c.isActiveNetworkMetered())) { etat("trouvee", 0); return; }
        telecharger();
        if (!valide(fichier())) { fichier().delete(); etat("erreur", 0); return; }
        etat("prete", 100);
      } catch (Exception e) { etat("erreur", 0); }
    });
  }

  private static HttpURLConnection ouvrir(URL u) throws IOException {
    HttpURLConnection c = (HttpURLConnection) u.openConnection();
    c.setConnectTimeout(10000); c.setReadTimeout(20000); c.setInstanceFollowRedirects(false); c.setUseCaches(false);
    if (c.getResponseCode() != 200) { c.disconnect(); throw new IOException("réponse " + c.getResponseCode()); }
    return c;
  }

  private static byte[] lire(URL u, int max) throws IOException {
    HttpURLConnection c = ouvrir(u);
    try (InputStream i = c.getInputStream()) {
      ByteArrayOutputStream o = new ByteArrayOutputStream(); byte[] b = new byte[8192]; int n;
      while ((n = i.read(b)) > 0) { o.write(b, 0, n); if (o.size() > max) throw new IOException("trop gros"); }
      return o.toByteArray();
    } finally { c.disconnect(); }
  }

  private void telecharger() throws IOException, JSONException {
    HttpURLConnection c = ouvrir(new URL(BASE + APK + "?v=" + annonce.getLong("version")));
    long total = annonce.optLong("octets", 0), fait = 0; int vu = -1;
    try (InputStream i = c.getInputStream(); OutputStream o = new FileOutputStream(fichier())) {
      byte[] b = new byte[65536]; int n;
      while ((n = i.read(b)) > 0) {
        o.write(b, 0, n); fait += n;
        if (fait > MAX) throw new IOException("trop gros");
        int p = total > 0 ? (int) Math.min(99, fait * 100 / total) : 0;
        if (p >= vu + 4) { vu = p; etat("telecharge", p); }
      }
    } finally { c.disconnect(); }
  }

  /** Empreinte annoncée, bon nom d'appli, version annoncée et plus récente que celle installée. */
  private boolean valide(File f) {
    if (!f.isFile() || annonce == null) return false;
    try (InputStream i = new FileInputStream(f)) {
      MessageDigest m = MessageDigest.getInstance("SHA-256"); byte[] b = new byte[65536]; int n;
      while ((n = i.read(b)) > 0) m.update(b, 0, n);
      StringBuilder s = new StringBuilder(); for (byte x : m.digest()) s.append(String.format("%02x", x));
      if (!s.toString().equalsIgnoreCase(annonce.getString("sha256"))) return false;
      PackageInfo p = a.getPackageManager().getPackageArchiveInfo(f.getPath(), 0);
      return p != null && a.getPackageName().equals(p.packageName) && version(p) == annonce.getLong("version") && version(p) > actuelle();
    } catch (Exception e) { return false; }
  }

  void installer() {
    if (!a.getPackageManager().canRequestPackageInstalls()) {
      attendAccord = true;
      a.runOnUiThread(() -> {
        try { a.startActivity(new Intent(Settings.ACTION_MANAGE_UNKNOWN_APP_SOURCES, Uri.parse("package:" + a.getPackageName()))); }
        catch (Exception e) { attendAccord = false; etat("erreur", 0); }
      });
      return;
    }
    attendAccord = false;
    if (fil.isShutdown()) return;
    fil.execute(() -> {
      File f = fichier();
      if (!valide(f)) { etat("erreur", 0); return; }
      PackageInstaller pi = a.getPackageManager().getPackageInstaller();
      try {
        PackageInstaller.SessionParams sp = new PackageInstaller.SessionParams(PackageInstaller.SessionParams.MODE_FULL_INSTALL);
        sp.setAppPackageName(a.getPackageName()); sp.setSize(f.length());
        int id = pi.createSession(sp);
        try (PackageInstaller.Session s = pi.openSession(id)) {
          try (InputStream i = new FileInputStream(f); OutputStream o = s.openWrite("appli", 0, f.length())) {
            byte[] b = new byte[65536]; int n; while ((n = i.read(b)) > 0) o.write(b, 0, n); s.fsync(o);
          }
          int d = PendingIntent.FLAG_UPDATE_CURRENT | (Build.VERSION.SDK_INT >= 31 ? PendingIntent.FLAG_MUTABLE : 0);
          s.commit(PendingIntent.getBroadcast(a, id, new Intent(a, RetourInstallation.class), d).getIntentSender());
        }
        etat("installe", 100);
      } catch (Exception e) { etat("erreur", 0); }
    });
  }

  /** Au retour des réglages : l'accord vient d'être donné, on continue. */
  void reprendre() { if (attendAccord) { attendAccord = false; if (a.getPackageManager().canRequestPackageInstalls()) installer(); else etat("prete", 100); } }
}
