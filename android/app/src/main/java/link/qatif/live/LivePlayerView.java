package link.qatif.live;

import android.annotation.SuppressLint;
import android.content.Context;
import android.graphics.Color;
import android.os.Handler;
import android.os.Looper;
import android.webkit.JavascriptInterface;
import android.webkit.WebChromeClient;
import android.webkit.WebSettings;
import android.webkit.WebView;
import android.webkit.WebViewClient;
import android.widget.FrameLayout;

/** مشغّل يوتيوب المضمَّن الرسمي (IFrame Player API) داخل WebView. */
public class LivePlayerView extends FrameLayout {
    public interface Listener {
        void onPlaying();
        void onError(int code);
    }

    static final String PAGE = "<!DOCTYPE html><html><head>"
            + "<meta name='viewport' content='width=device-width,initial-scale=1'>"
            + "<style>html,body{margin:0;height:100%;background:#000;overflow:hidden}"
            + "#p{position:absolute;inset:0;width:100%;height:100%}</style></head><body>"
            + "<div id='p'></div><script>"
            + "var t=document.createElement('script');t.src='https://www.youtube.com/iframe_api';"
            + "document.head.appendChild(t);var player;"
            + "function onYouTubeIframeAPIReady(){player=new YT.Player('p',{width:'100%',height:'100%',"
            + "videoId:'@VID@',playerVars:{autoplay:1,mute:@MUTE@,controls:@CTRL@,playsinline:1,rel:0,"
            + "modestbranding:1,fs:0,iv_load_policy:3,disablekb:1},"
            + "events:{onReady:function(e){if(@MUTE@){e.target.mute();}e.target.playVideo();},"
            + "onError:function(e){Android.onError(e.data);},"
            + "onStateChange:function(e){if(e.data==1){Android.onPlaying();}}}});}"
            + "function loadId(id){if(player&&player.loadVideoById){player.loadVideoById(id);}}"
            + "</script></body></html>";

    final WebView web;
    final Handler ui = new Handler(Looper.getMainLooper());
    final boolean muted, controls;
    boolean pageLoaded;
    Listener listener;

    @SuppressLint({"SetJavaScriptEnabled", "AddJavascriptInterface"})
    public LivePlayerView(Context c, boolean muted, boolean controls) {
        super(c);
        this.muted = muted;
        this.controls = controls;
        setBackgroundColor(Color.BLACK);
        web = new WebView(c);
        web.setBackgroundColor(Color.BLACK);
        WebSettings s = web.getSettings();
        s.setJavaScriptEnabled(true);
        s.setDomStorageEnabled(true);
        s.setMediaPlaybackRequiresUserGesture(false);
        s.setSupportZoom(false);
        web.setWebChromeClient(new WebChromeClient());
        web.setWebViewClient(new WebViewClient());
        web.setVerticalScrollBarEnabled(false);
        web.setHorizontalScrollBarEnabled(false);
        web.addJavascriptInterface(new Object() {
            @JavascriptInterface public void onPlaying() {
                ui.post(() -> { if (listener != null) listener.onPlaying(); });
            }
            @JavascriptInterface public void onError(int code) {
                ui.post(() -> { if (listener != null) listener.onError(code); });
            }
        }, "Android");
        addView(web, new LayoutParams(-1, -1));
    }

    public void setListener(Listener l) { listener = l; }

    /** يشغّل فيديو؛ إن كانت الصفحة محمّلة يبدّله دون إعادة التحميل. */
    public void play(String videoId) {
        if (pageLoaded) {
            web.evaluateJavascript("loadId('" + videoId + "')", null);
            return;
        }
        pageLoaded = true;
        String html = PAGE.replace("@VID@", videoId)
                .replace("@MUTE@", muted ? "1" : "0")
                .replace("@CTRL@", controls ? "1" : "0");
        // الرابط الأساسي HTTPS ضروري: يوتيوب يشترط مرجعًا صالحًا للتضمين
        web.loadDataWithBaseURL("https://qatif.link/", html, "text/html", "UTF-8", null);
    }

    public void pausePlayer() { web.onPause(); }
    public void resumePlayer() { web.onResume(); }

    public void destroyPlayer() {
        listener = null;
        removeAllViews();
        web.stopLoading();
        web.destroy();
    }
}
