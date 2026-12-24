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
import org.json.JSONArray;
import org.json.JSONObject;

/** Affiche le site en plein écran : une mise à jour du site met donc les jeux à jour, sans réinstaller l'appli. */
public class Jeu extends Activity {
  static final String HOTE = "shadoow111.github.io", CHEMIN = "/morpion-gravite", SITE = "https://" + HOTE + CHEMIN + "/";
  private WebView web;
  private long retour;
  private boolean secours, proposee, voulue;
  private MiseAJour maj;

  @Override protected void onCreate(Bundle etat) {
    super.onCreate(etat);
    getWindow().addFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON);
    ouvrir(adresse(getIntent()));
    maj = new MiseAJour(this, o -> runOnUiThread(() -> suivreMaj(o)));
    if (etat == null) maj.chercher(true);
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

  /** Les jeux se mettent à jour par le site ; ceci ne concerne que l'enveloppe Android, qui change rarement et pèse quelques dizaines de Ko. */
  private void suivreMaj(JSONObject o) {
    if (isFinishing()) return;
    String e = o.optString("etat");
    if (e.equals("erreur") && voulue) { voulue = false; Toast.makeText(this, "La mise à jour n’a pas abouti. Elle sera reproposée au prochain lancement.", Toast.LENGTH_LONG).show(); }
    if (!e.equals("prete") || proposee) return;
    proposee = true;
    StringBuilder t = new StringBuilder(); JSONArray l = o.optJSONArray("nouveautes");
    for (int i = 0; l != null && i < l.length(); i++) t.append("• ").append(l.optString(i)).append('\n');
    new AlertDialog.Builder(this).setTitle("Nouvelle version de l’appli").setMessage(t + "\nTes réglages sont conservés.")
      .setPositiveButton("Installer", (d, w) -> { voulue = true; maj.installer(); }).setNegativeButton("Plus tard", null).show();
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
  @Override protected void onResume() { super.onResume(); web.onResume(); maj.reprendre(); }
  @Override protected void onDestroy() { maj.fermer(); web.destroy(); super.onDestroy(); }

  /** Un retour accidentel ne doit pas faire perdre la partie. */
  @SuppressWarnings("deprecation")
  @Override public void onBackPressed() {
    long t = System.currentTimeMillis();
    if (t - retour < 2500) { finish(); return; }
    retour = t;
    Toast.makeText(this, "Encore une fois pour quitter", Toast.LENGTH_SHORT).show();
  }
}
