package studio.lumentide.rain;
import android.app.Activity;
import android.os.Bundle;
import android.view.View;
import android.webkit.*;
import android.graphics.Color;

public final class GameActivity extends Activity {
 private WebView web;
 private void immersive() {
  getWindow().getDecorView().setSystemUiVisibility(View.SYSTEM_UI_FLAG_FULLSCREEN |
    View.SYSTEM_UI_FLAG_IMMERSIVE_STICKY | View.SYSTEM_UI_FLAG_HIDE_NAVIGATION |
    View.SYSTEM_UI_FLAG_LAYOUT_STABLE | View.SYSTEM_UI_FLAG_LAYOUT_HIDE_NAVIGATION |
    View.SYSTEM_UI_FLAG_LAYOUT_FULLSCREEN);
 }
 @Override public void onCreate(Bundle bundle) {
  super.onCreate(bundle);
  immersive();
  web = new WebView(this);
  web.setBackgroundColor(Color.rgb(2,11,24));
  web.setOverScrollMode(View.OVER_SCROLL_NEVER);
  web.setVerticalScrollBarEnabled(false);
  web.setHorizontalScrollBarEnabled(false);
  WebSettings w = web.getSettings();
  w.setJavaScriptEnabled(true);
  w.setDomStorageEnabled(true);
  w.setAllowFileAccess(false);
  w.setAllowContentAccess(false);
  w.setBlockNetworkLoads(true);
  w.setMediaPlaybackRequiresUserGesture(false);
  web.setWebViewClient(new WebViewClient(){
   @Override public boolean shouldOverrideUrlLoading(WebView v, WebResourceRequest r){
    if(r.isForMainFrame() && "file:///android_asset/index.html".equals(v.getUrl())
       && "dancingstar://close".equals(r.getUrl().toString())) finishAndRemoveTask();
    return true;
   }
  });
  setContentView(web);
  web.loadUrl("file:///android_asset/index.html");
 }
 @Override public void onWindowFocusChanged(boolean focus){super.onWindowFocusChanged(focus);if(focus)immersive();}
 @Override public void onBackPressed(){
  web.evaluateJavascript("window.mobileBack && window.mobileBack()",result->{if(!"true".equals(result))finish();});
 }
 @Override protected void onPause(){
  web.evaluateJavascript("if(typeof state!='undefined'&&state==='play')pause();if(typeof bgm!='undefined')bgm.pause()",null);
  web.onPause();super.onPause();
 }
 @Override protected void onResume(){super.onResume();web.onResume();immersive();}
 @Override protected void onDestroy(){web.destroy();super.onDestroy();}
}
