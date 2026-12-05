package link.qatif.live;

import android.app.Activity;
import android.app.PictureInPictureParams;
import android.content.Intent;
import android.content.pm.ActivityInfo;
import android.content.pm.PackageManager;
import android.content.res.Configuration;
import android.graphics.Color;
import android.graphics.Typeface;
import android.graphics.drawable.GradientDrawable;
import android.net.Uri;
import android.os.Build;
import android.os.Bundle;
import android.os.Handler;
import android.os.Looper;
import android.util.Rational;
import android.util.TypedValue;
import android.view.Gravity;
import android.view.View;
import android.view.WindowManager;
import android.widget.FrameLayout;
import android.widget.LinearLayout;
import android.widget.ScrollView;
import android.widget.TextView;

import java.util.List;

/** شاشة التشغيل: طولي (مشغّل + معلومات + قنوات أخرى) أو عرضي (ملء الشاشة). */
public class PlayerActivity extends Activity {
    List<MainActivity.LiveItem> items;
    int index;
    LivePlayerView player;
    FrameLayout holder;
    ScrollView panel;
    TextView nameTv, titleTv, regionTv, errorTv, backBtn, rotBtn, pipBtn, starBtn, othersBtn, othersLbl;
    boolean wasInPip;
    LinearLayout othersBox;
    float dp;
    Typeface cairoB, cairoM, tjR, tjM, tjB;
    final Handler handler = new Handler(Looper.getMainLooper());

    int px(float v) { return (int) (v * dp + 0.5f); }

    TextView tv(String s, float size, int color, Typeface tf) {
        TextView t = new TextView(this);
        t.setText(s);
        t.setTextSize(TypedValue.COMPLEX_UNIT_SP, size);
        t.setTextColor(color);
        t.setTypeface(tf);
        t.setIncludeFontPadding(false);
        return t;
    }

    GradientDrawable box(int color, float radiusDp) {
        GradientDrawable g = new GradientDrawable();
        g.setColor(color);
        g.setCornerRadius(px(radiusDp));
        return g;
    }

    @Override
    protected void onCreate(Bundle b) {
        super.onCreate(b);
        items = MainActivity.liveItems;
        index = getIntent().getIntExtra("index", 0);
        if (items == null || items.isEmpty() || index >= items.size()) { finish(); return; }
        dp = getResources().getDisplayMetrics().density;
        cairoB = Typeface.createFromAsset(getAssets(), "fonts/Cairo-800.ttf");
        cairoM = Typeface.createFromAsset(getAssets(), "fonts/Cairo-600.ttf");
        tjR = Typeface.createFromAsset(getAssets(), "fonts/Tajawal-400.ttf");
        tjM = Typeface.createFromAsset(getAssets(), "fonts/Tajawal-500.ttf");
        tjB = Typeface.createFromAsset(getAssets(), "fonts/Tajawal-700.ttf");
        getWindow().addFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON);
        getWindow().setStatusBarColor(Color.BLACK);
        getWindow().setNavigationBarColor(Color.BLACK);

        FrameLayout root = new FrameLayout(this);
        root.setBackgroundColor(MainActivity.BG);
        root.setLayoutDirection(View.LAYOUT_DIRECTION_RTL);

        holder = new FrameLayout(this);
        holder.setBackgroundColor(Color.BLACK);
        player = new LivePlayerView(this, false, true);
        player.setListener(new LivePlayerView.Listener() {
            @Override public void onPlaying() { errorTv.setVisibility(View.GONE); }
            @Override public void onError(int code) {
                MainActivity.noEmbed.add(items.get(index).videoId);
                errorTv.setText("القناة لا تسمح بالتشغيل داخل التطبيق (رمز " + code + ").\nاضغط «فتح في يوتيوب».");
                errorTv.setVisibility(View.VISIBLE);
            }
        });
        holder.addView(player, new FrameLayout.LayoutParams(-1, -1));

        TextView back = tv("✕", 18, Color.WHITE, tjB);
        back.setGravity(Gravity.CENTER);
        back.setBackground(box(Color.parseColor("#99000000"), 20));
        back.setOnClickListener(v -> finish());
        FrameLayout.LayoutParams bl = new FrameLayout.LayoutParams(px(38), px(38), Gravity.TOP | Gravity.RIGHT);
        bl.setMargins(px(10), px(10), px(10), px(10));
        holder.addView(back, bl);
        backBtn = back;

        TextView rot = tv("⛶", 18, Color.WHITE, tjB);
        rot.setGravity(Gravity.CENTER);
        rot.setBackground(box(Color.parseColor("#99000000"), 20));
        rot.setOnClickListener(v -> toggleOrientation());
        FrameLayout.LayoutParams rl = new FrameLayout.LayoutParams(px(38), px(38), Gravity.TOP | Gravity.LEFT);
        rl.setMargins(px(10), px(10), px(10), px(10));
        holder.addView(rot, rl);
        rotBtn = rot;

        pipBtn = tv("⧉", 18, Color.WHITE, tjB);
        pipBtn.setGravity(Gravity.CENTER);
        pipBtn.setBackground(box(Color.parseColor("#99000000"), 20));
        pipBtn.setOnClickListener(v -> enterPip());
        FrameLayout.LayoutParams pipl = new FrameLayout.LayoutParams(px(38), px(38), Gravity.TOP | Gravity.LEFT);
        pipl.setMargins(px(56), px(10), px(10), px(10));
        holder.addView(pipBtn, pipl);
        pipBtn.setVisibility(pipSupported() ? View.VISIBLE : View.GONE);
        root.addView(holder, new FrameLayout.LayoutParams(-1, -1));

        // اللوحة السفلية (الوضع الطولي)
        panel = new ScrollView(this);
        LinearLayout col = new LinearLayout(this);
        col.setOrientation(LinearLayout.VERTICAL);
        col.setPadding(px(18), px(16), px(18), px(24));
        nameTv = tv("", 20, MainActivity.TXT, cairoB);
        nameTv.setTextDirection(View.TEXT_DIRECTION_ANY_RTL);
        col.addView(nameTv, new LinearLayout.LayoutParams(-1, -2));
        titleTv = tv("", 14, MainActivity.MUT, tjR);
        titleTv.setPadding(0, px(4), 0, 0);
        col.addView(titleTv, new LinearLayout.LayoutParams(-1, -2));
        regionTv = tv("", 12, MainActivity.GOLD, tjM);
        regionTv.setPadding(0, px(4), 0, 0);
        col.addView(regionTv, new LinearLayout.LayoutParams(-1, -2));

        errorTv = tv("", 13, Color.parseColor("#F59E0B"), tjM);
        errorTv.setPadding(0, px(12), 0, 0);
        errorTv.setVisibility(View.GONE);
        col.addView(errorTv, new LinearLayout.LayoutParams(-1, -2));

        LinearLayout acts = new LinearLayout(this);
        acts.setOrientation(LinearLayout.HORIZONTAL);
        acts.setPadding(0, px(14), 0, px(6));
        acts.addView(actionBtn("مشاركة", false, v -> share()));
        acts.addView(actionBtn("فتح في يوتيوب", true, v -> openYoutube()));
        col.addView(acts);

        LinearLayout acts2 = new LinearLayout(this);
        acts2.setOrientation(LinearLayout.HORIZONTAL);
        acts2.setPadding(0, 0, 0, px(6));
        starBtn = (TextView) actionBtn("☆ مفضلة", false, v -> togglePin());
        othersBtn = (TextView) actionBtn("☰ القنوات الأخرى", false, v -> toggleOthers());
        acts2.addView(starBtn);
        acts2.addView(othersBtn);
        col.addView(acts2);

        TextView lbl = tv("قنوات أخرى مباشرة", 12, MainActivity.MUT, tjM);
        lbl.setPadding(px(2), px(16), 0, px(8));
        othersLbl = lbl;
        col.addView(lbl);
        othersBox = new LinearLayout(this);
        othersBox.setOrientation(LinearLayout.VERTICAL);
        col.addView(othersBox);
        panel.addView(col);
        root.addView(panel, new FrameLayout.LayoutParams(-1, -1));

        setContentView(root);
        applyOrientation(getResources().getConfiguration().orientation == Configuration.ORIENTATION_LANDSCAPE);
        select(index);
    }

    View actionBtn(String text, boolean primary, View.OnClickListener l) {
        TextView t = tv(text, 13, primary ? Color.WHITE : MainActivity.GOLD, tjB);
        t.setGravity(Gravity.CENTER);
        t.setPadding(px(18), px(10), px(18), px(10));
        t.setBackground(primary ? box(MainActivity.RED, 12) : box(MainActivity.CARD, 12));
        t.setOnClickListener(l);
        LinearLayout.LayoutParams lp = new LinearLayout.LayoutParams(-2, -2);
        lp.setMarginEnd(px(10));
        t.setLayoutParams(lp);
        return t;
    }

    void select(int i) {
        index = i;
        MainActivity.LiveItem it = items.get(i);
        nameTv.setText(it.name);
        titleTv.setText(it.title);
        titleTv.setVisibility(it.title.isEmpty() ? View.GONE : View.VISIBLE);
        regionTv.setText(it.region.isEmpty() ? "" : "📍 " + it.region);
        regionTv.setVisibility(it.region.isEmpty() ? View.GONE : View.VISIBLE);
        errorTv.setVisibility(View.GONE);
        player.play(it.videoId);
        starBtn.setText(it.pinned ? "★ في المفضلة" : "☆ مفضلة");
        applyOthers();
        othersBox.removeAllViews();
        for (int k = 0; k < items.size(); k++) {
            if (k == i) continue;
            final int idx = k;
            TextView r = tv("🔴  " + items.get(k).name, 14, MainActivity.TXT, cairoM);
            r.setTextDirection(View.TEXT_DIRECTION_ANY_RTL);
            r.setPadding(px(14), px(12), px(14), px(12));
            r.setBackground(box(MainActivity.CARD, 12));
            LinearLayout.LayoutParams lp = new LinearLayout.LayoutParams(-1, -2);
            lp.bottomMargin = px(8);
            r.setLayoutParams(lp);
            r.setOnClickListener(v -> select(idx));
            othersBox.addView(r);
        }
    }

    boolean showOthers() {
        return getSharedPreferences("s", MODE_PRIVATE).getBoolean("showOthers", true);
    }

    void applyOthers() {
        boolean on = showOthers();
        othersLbl.setVisibility(on ? View.VISIBLE : View.GONE);
        othersBox.setVisibility(on ? View.VISIBLE : View.GONE);
        othersBtn.setText(on ? "☰ إخفاء القنوات الأخرى" : "☰ عرض القنوات الأخرى");
    }

    void toggleOthers() {
        getSharedPreferences("s", MODE_PRIVATE).edit().putBoolean("showOthers", !showOthers()).apply();
        applyOthers();
    }

    void togglePin() {
        MainActivity.LiveItem it = items.get(index);
        it.pinned = MainActivity.togglePin(this, it.src);
        starBtn.setText(it.pinned ? "★ في المفضلة" : "☆ مفضلة");
    }

    void share() {
        MainActivity.LiveItem it = items.get(index);
        Intent i = new Intent(Intent.ACTION_SEND);
        i.setType("text/plain");
        i.putExtra(Intent.EXTRA_TEXT, it.name + "\n" + it.url);
        startActivity(Intent.createChooser(i, "مشاركة رابط البث"));
    }

    void openYoutube() {
        startActivity(new Intent(Intent.ACTION_VIEW, Uri.parse(items.get(index).url)));
    }

    void toggleOrientation() {
        boolean land = getResources().getConfiguration().orientation == Configuration.ORIENTATION_LANDSCAPE;
        setRequestedOrientation(land ? ActivityInfo.SCREEN_ORIENTATION_PORTRAIT
                : ActivityInfo.SCREEN_ORIENTATION_LANDSCAPE);
        // بعد التبديل نعيد التدوير التلقائي
        handler.postDelayed(() -> setRequestedOrientation(ActivityInfo.SCREEN_ORIENTATION_FULL_SENSOR), 2500);
    }

    @Override
    public void onConfigurationChanged(Configuration c) {
        super.onConfigurationChanged(c);
        applyOrientation(c.orientation == Configuration.ORIENTATION_LANDSCAPE);
    }

    void applyOrientation(boolean land) {
        if (land) {
            holder.setLayoutParams(new FrameLayout.LayoutParams(-1, -1));
            panel.setVisibility(View.GONE);
            getWindow().getDecorView().setSystemUiVisibility(
                    View.SYSTEM_UI_FLAG_FULLSCREEN | View.SYSTEM_UI_FLAG_HIDE_NAVIGATION
                            | View.SYSTEM_UI_FLAG_IMMERSIVE_STICKY | View.SYSTEM_UI_FLAG_LAYOUT_STABLE
                            | View.SYSTEM_UI_FLAG_LAYOUT_HIDE_NAVIGATION | View.SYSTEM_UI_FLAG_LAYOUT_FULLSCREEN);
        } else {
            int w = getResources().getDisplayMetrics().widthPixels;
            int h = w * 9 / 16;
            holder.setLayoutParams(new FrameLayout.LayoutParams(-1, h));
            FrameLayout.LayoutParams pl = new FrameLayout.LayoutParams(-1, -1);
            pl.topMargin = h;
            panel.setLayoutParams(pl);
            panel.setVisibility(View.VISIBLE);
            getWindow().getDecorView().setSystemUiVisibility(View.SYSTEM_UI_FLAG_VISIBLE);
        }
    }

    // في وضع النافذة المنبثقة يستمر التشغيل؛ نوقفه فقط حين لا يكون التطبيق ظاهرًا
    @Override protected void onStop() {
        super.onStop();
        boolean inPip = Build.VERSION.SDK_INT >= 24 && isInPictureInPictureMode();
        if (player != null && !inPip) player.pausePlayer();
        if (wasInPip && !inPip) finish(); // أُغلقت النافذة المنبثقة
    }

    boolean pipSupported() {
        return Build.VERSION.SDK_INT >= 26
                && getPackageManager().hasSystemFeature(PackageManager.FEATURE_PICTURE_IN_PICTURE);
    }

    void enterPip() {
        if (!pipSupported() || errorTv.getVisibility() == View.VISIBLE) return;
        try {
            enterPictureInPictureMode(new PictureInPictureParams.Builder()
                    .setAspectRatio(new Rational(16, 9)).build());
        } catch (Exception ignored) { }
    }

    @Override protected void onUserLeaveHint() {
        super.onUserLeaveHint();
        enterPip();
    }

    @Override
    public void onPictureInPictureModeChanged(boolean inPip, Configuration cfg) {
        super.onPictureInPictureModeChanged(inPip, cfg);
        if (inPip) wasInPip = true;
        int vis = inPip ? View.GONE : View.VISIBLE;
        backBtn.setVisibility(vis);
        rotBtn.setVisibility(vis);
        pipBtn.setVisibility(inPip || !pipSupported() ? View.GONE : View.VISIBLE);
        if (inPip) {
            panel.setVisibility(View.GONE);
            holder.setLayoutParams(new FrameLayout.LayoutParams(-1, -1));
        } else {
            applyOrientation(getResources().getConfiguration().orientation == Configuration.ORIENTATION_LANDSCAPE);
        }
    }

    @Override protected void onResume() { super.onResume(); if (player != null) player.resumePlayer(); }

    @Override
    protected void onDestroy() {
        handler.removeCallbacksAndMessages(null);
        if (player != null) player.destroyPlayer();
        super.onDestroy();
    }
}
