package fr.multijeux;

import android.app.Activity;
import android.app.AlertDialog;
import android.content.Intent;
import android.net.ConnectivityManager;
import android.net.Uri;
import android.os.Build;
import android.os.Bundle;
import android.view.View;
import android.view.WindowInsets;
import android.view.WindowInsetsController;
import android.view.WindowManager;
import android.webkit.RenderProcessGoneDetail;
import android.webkit.WebChromeClient;
import android.webkit.WebResourceError;
import android.webkit.WebResourceRequest;
import android.webkit.WebSettings;
import android.webkit.WebView;
import android.webkit.WebViewClient;
import android.widget.Toast;
import java.io.BufferedReader;
import java.io.InputStreamReader;
import java.net.HttpURLConnection;
import java.net.URL;

/** Affiche le site en plein écran : une mise à jour du site met donc les jeux à jour, sans réinstaller l'appli. */
public class Jeu extends Activity {
  static final String HOTE = "shadoow111.github.io", CHEMIN = "/morpion-gravite", SITE = "https://" + HOTE + CHEMIN + "/";
  private WebView web;
  private long retour;
  private boolean secours;

  @Override protected void onCreate(Bundle etat) {
    super.onCreate(etat);
    getWindow().addFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON);
    ouvrir(adresse(getIntent()));
    if (etat == null) verifierAppli();
  }

  /** Lien d'invitation touché : on n'accepte que le site des jeux. */
  private static String adresse(Intent i) {
    Uri u = i == null ? null : i.getData();
    return u != null && duSite(u) ? u.toString() : SITE;
  }
  private static boolean duSite(Uri u) {
    String p = u.getPath();
    return "https".equals(u.getScheme()) && HOTE.equals(u.getHost()) && p != null && (p.equals(CHEMIN) || p.startsWith(CHEMIN + "/"));
  }
  private boolean enLigne() {
    ConnectivityManager c = getSystemService(ConnectivityManager.class);
    return c != null && c.getActiveNetwork() != null;
  }

  private void ouvrir(String url) {
    web = new WebView(this);
    web.setBackgroundColor(0xFF2D44D0);
    WebSettings s = web.getSettings();
    s.setJavaScriptEnabled(true);
    s.setDomStorageEnabled(true);
    s.setMediaPlaybackRequiresUserGesture(false);
    s.setAllowFileAccess(false);
    s.setAllowContentAccess(false);
    s.setTextZoom(100); // la mise en page des jeux ne suit pas la taille de police du téléphone
    s.setUserAgentString(s.getUserAgentString() + " MultiJeuxApp");
    s.setCacheMode(enLigne() ? WebSettings.LOAD_DEFAULT : WebSettings.LOAD_CACHE_ELSE_NETWORK);
    web.setWebChromeClient(new WebChromeClient());
    web.setWebViewClient(new WebViewClient() {
      @Override public boolean shouldOverrideUrlLoading(WebView v, WebResourceRequest r) {
        if (!r.isForMainFrame() || duSite(r.getUrl()) && !r.getUrl().getPath().endsWith(".apk")) return false;
        dehors(r.getUrl());
        return true;
      }
      @Override public void onReceivedError(WebView v, WebResourceRequest r, WebResourceError e) {
        if (!r.isForMainFrame()) return;
        if (!secours) { // réseau absent : dernière version gardée en mémoire, jouable contre les bots
          secours = true;
          v.getSettings().setCacheMode(WebSettings.LOAD_CACHE_ELSE_NETWORK);
          v.post(() -> v.loadUrl(SITE));
        } else {
          v.post(() -> panne());
        }
      }
      @Override public boolean onRenderProcessGone(WebView v, RenderProcessGoneDetail d) {
        v.destroy();
        ouvrir(SITE);
        return true;
      }
    });
    setContentView(web);
    web.loadUrl(url);
    pleinEcran();
  }

  private void panne() {
    if (isFinishing()) return;
    new AlertDialog.Builder(this).setTitle("Pas de connexion").setMessage("Connecte-toi à internet pour charger les jeux, puis réessaie.").setCancelable(false)
      .setPositiveButton("Réessayer", (d, w) -> { secours = false; web.getSettings().setCacheMode(WebSettings.LOAD_DEFAULT); web.loadUrl(SITE); })
      .setNegativeButton("Quitter", (d, w) -> finish()).show();
  }

  private void dehors(Uri u) {
    if (!"https".equals(u.getScheme()) && !"http".equals(u.getScheme())) return;
    try { startActivity(new Intent(Intent.ACTION_VIEW, u).addCategory(Intent.CATEGORY_BROWSABLE)); } catch (Exception e) { Toast.makeText(this, "Aucun navigateur pour ouvrir ce lien", Toast.LENGTH_SHORT).show(); }
  }

  /** Les jeux se mettent à jour par le site ; ceci ne concerne que l'enveloppe Android, qui change rarement. */
  private void verifierAppli() {
    new Thread(() -> {
      try {
        HttpURLConnection c = (HttpURLConnection) new URL(SITE + "app/version.txt").openConnection();
        c.setConnectTimeout(8000);
        c.setReadTimeout(8000);
        int n;
        try (BufferedReader r = new BufferedReader(new InputStreamReader(c.getInputStream()))) { n = Integer.parseInt(r.readLine().trim()); } finally { c.disconnect(); }
        if (n <= getPackageManager().getPackageInfo(getPackageName(), 0).versionCode) return;
        runOnUiThread(() -> {
          if (isFinishing()) return;
          new AlertDialog.Builder(this).setTitle("Nouvelle version de l’appli").setMessage("Télécharge-la puis ouvre le fichier pour l’installer. Tes réglages sont conservés.")
            .setPositiveButton("Télécharger", (d, w) -> dehors(Uri.parse(SITE + "app/multijeux.apk"))).setNegativeButton("Plus tard", null).show();
        });
      } catch (Exception e) { /* hors ligne : on revérifiera au prochain lancement */ }
    }).start();
  }

  @SuppressWarnings("deprecation")
  private void pleinEcran() {
    if (Build.VERSION.SDK_INT >= 30) {
      WindowInsetsController c = getWindow().getInsetsController();
      if (c == null) return;
      c.setSystemBarsBehavior(WindowInsetsController.BEHAVIOR_SHOW_TRANSIENT_BARS_BY_SWIPE);
      c.hide(WindowInsets.Type.systemBars());
    } else {
      getWindow().getDecorView().setSystemUiVisibility(View.SYSTEM_UI_FLAG_IMMERSIVE_STICKY | View.SYSTEM_UI_FLAG_FULLSCREEN | View.SYSTEM_UI_FLAG_HIDE_NAVIGATION);
    }
  }
  @Override public void onWindowFocusChanged(boolean f) { super.onWindowFocusChanged(f); if (f) pleinEcran(); }
  @Override protected void onNewIntent(Intent i) { super.onNewIntent(i); if (i.getData() != null) web.loadUrl(adresse(i)); }
  @Override protected void onPause() { web.onPause(); super.onPause(); }
  @Override protected void onResume() { super.onResume(); web.onResume(); }
  @Override protected void onDestroy() { web.destroy(); super.onDestroy(); }

  /** Un retour accidentel ne doit pas faire perdre la partie. */
  @SuppressWarnings("deprecation")
  @Override public void onBackPressed() {
    long t = System.currentTimeMillis();
    if (t - retour < 2500) { finish(); return; }
    retour = t;
    Toast.makeText(this, "Encore une fois pour quitter", Toast.LENGTH_SHORT).show();
  }
}
