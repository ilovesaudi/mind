package link.qatif.live;

import android.app.Activity;
import android.app.AlertDialog;
import android.content.ClipData;
import android.content.ClipboardManager;
import android.content.Context;
import android.content.Intent;
import android.content.SharedPreferences;
import android.graphics.Bitmap;
import android.graphics.BitmapFactory;
import android.graphics.Canvas;
import android.graphics.Color;
import android.graphics.Paint;
import android.graphics.Typeface;
import android.graphics.drawable.GradientDrawable;
import android.net.Uri;
import android.content.pm.PackageManager;
import android.os.Build;
import android.os.Bundle;
import android.os.Handler;
import android.os.Looper;
import android.text.InputType;
import android.text.TextUtils;
import android.util.TypedValue;
import android.view.Gravity;
import android.view.View;
import android.view.Menu;
import android.view.ViewGroup;
import android.view.inputmethod.InputMethodManager;
import android.widget.EditText;
import android.widget.FrameLayout;
import android.widget.HorizontalScrollView;
import android.widget.ImageView;
import android.widget.LinearLayout;
import android.widget.PopupMenu;
import android.widget.ScrollView;
import android.webkit.WebView;
import android.widget.TextView;
import android.widget.Toast;

import java.io.ByteArrayOutputStream;
import java.io.File;
import java.io.FileOutputStream;
import java.io.OutputStream;
import java.io.InputStream;
import java.net.HttpURLConnection;
import java.net.URL;
import java.nio.charset.StandardCharsets;
import java.text.SimpleDateFormat;
import java.util.ArrayList;
import java.util.Date;
import java.util.Locale;
import java.util.Arrays;
import java.util.HashMap;
import java.util.HashSet;
import java.util.Map;
import java.util.Set;
import java.util.List;
import java.util.concurrent.ExecutorService;
import java.util.concurrent.ThreadPoolExecutor;
import java.util.concurrent.Executors;
import java.util.regex.Matcher;
import org.json.JSONArray;
import org.json.JSONObject;
import java.util.regex.Pattern;

public class MainActivity extends Activity {
    // تعريف الحاسوب ضروري: نسخة الهاتف من الصفحة لا تحتوي حالة البث
    static final String UA = "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 "
            + "(KHTML, like Gecko) Chrome/124.0 Safari/537.36";

    static final int BG = Color.parseColor("#0B0B0D");
    static final int CARD = Color.parseColor("#16161A");
    static final int LINE = Color.parseColor("#26262C");
    static final int RED = Color.parseColor("#B3122B");
    static final int RED2 = Color.parseColor("#E11D48");
    static final int GOLD = Color.parseColor("#D4A84B");
    static final int TXT = Color.parseColor("#F4F1EA");
    static final int MUT = Color.parseColor("#9A968C");

    static final int CHECKING = 0, LIVE = 1, NONE = 2, ERROR = 3;
    static final String DEFAULT_REGIONS =
            "القطيف\nسيهات\nصفوى\nالعوامية\nتاروت\nالجش\nأم الحمام\nالدمام\nالخبر\nالأحساء\nأخرى";

    final ThreadPoolExecutor pool = (ThreadPoolExecutor) Executors.newFixedThreadPool(4);
    int progDone, progTotal;
    final Handler handler = new Handler(Looper.getMainLooper());
    final List<Channel> channels = new ArrayList<>();
    final List<String> regions = new ArrayList<>();
    SharedPreferences sp;
    float dp;
    int screenW;
    Typeface cairoB, cairoM, tjR, tjM, tjB;

    LinearLayout listBox, gridBox, regionBox;
    ScrollView pageLive, pageManage;
    EditText input;
    TextView subtitle, countLabel;
    TextView[] tabIcon = new TextView[2], tabLabel = new TextView[2];
    View[] tabInd = new View[2];
    Seg modeSeg;
    int tab = 0;
    int mode = 1;          // 0 صغيرة، 1 وسط، 2 كبيرة
    boolean sortLive = true;
    int autoMin = 0;       // 0 إيقاف، 3، 5
    String selRegion = "";
    String filterRegion = "*"; // "*" الكل، "" غير محددة، وإلا اسم المنطقة
    TextView regionDrop;
    int notifyMode = 0;    // 0 إيقاف، 1 المثبّتة، 2 الكل
    boolean sortPinned = true;      // قسم «المثبّتة» أولًا
    boolean previewPinnedOnly;      // المعاينة الصامتة للمثبّتة فقط
    int previewMax = 0;    // عدد المعاينات الحية الصامتة المتزامنة (0 إيقاف)
    final Map<String, LivePlayerView> previews = new HashMap<>();
    final Set<String> usedPreviews = new HashSet<>();
    int previewUsed;
    /** بثوث منعت التضمين؛ تُفتح في يوتيوب مباشرة. */
    static final Set<String> noEmbed = new HashSet<>();
    static List<LiveItem> liveItems = new ArrayList<>();

    static class LiveItem {
        String name = "", region = "", title = "", url = "", videoId = "", src = "";
        boolean pinned;
    }

    interface IntCb { void on(int i); }

    /** نتيجة فحص قناة. */
    static class Result {
        boolean live;
        String channel = "", title = "", url = "", thumb = "", resolved = "";
    }

    static class Channel {
        String src, name = "", resolved = "", region = "";
        boolean pinned, customName;
        int state = CHECKING;
        String err = "", title = "", url = "";
        Bitmap thumb;
        volatile int token;
        Channel(String s) { src = s; }
        String label() { return name.isEmpty() ? src : name; }
    }

    /** شريط خيارات (مقطعي). */
    class Seg {
        LinearLayout view;
        TextView[] items;
        IntCb cb;
        Seg(String[] names, int sel, IntCb cb) {
            this.cb = cb;
            view = new LinearLayout(MainActivity.this);
            view.setOrientation(LinearLayout.HORIZONTAL);
            view.setBackground(box(BG, 12, LINE));
            view.setPadding(px(3), px(3), px(3), px(3));
            items = new TextView[names.length];
            for (int i = 0; i < names.length; i++) {
                final int idx = i;
                TextView t = tv(names[i], 13, MUT, tjM);
                t.setGravity(Gravity.CENTER);
                t.setPadding(px(13), px(7), px(13), px(7));
                t.setOnClickListener(v -> { select(idx); Seg.this.cb.on(idx); });
                items[i] = t;
                view.addView(t, new LinearLayout.LayoutParams(-2, -2));
            }
            select(sel);
        }
        void select(int sel) {
            for (int i = 0; i < items.length; i++) {
                boolean on = i == sel;
                items[i].setTextColor(on ? Color.BLACK : MUT);
                items[i].setBackground(on ? box(GOLD, 9, 0) : null);
            }
        }
    }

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

    GradientDrawable box(int color, float radiusDp, int strokeColor) {
        GradientDrawable g = new GradientDrawable();
        g.setColor(color);
        g.setCornerRadius(px(radiusDp));
        if (strokeColor != 0) g.setStroke(px(1), strokeColor);
        return g;
    }

    @Override
    protected void onCreate(Bundle b) {
        super.onCreate(b);
        Thread.setDefaultUncaughtExceptionHandler((t, e) -> {
            try {
                java.io.StringWriter sw = new java.io.StringWriter();
                e.printStackTrace(new java.io.PrintWriter(sw));
                String trace = "v5.12 | " + Build.MANUFACTURER + " " + Build.MODEL + " | Android "
                        + Build.VERSION.RELEASE + " (API " + Build.VERSION.SDK_INT + ")\n\n" + sw;
                getSharedPreferences("s", MODE_PRIVATE).edit().putString("lastCrash", trace).commit();
                Intent ci = new Intent(getApplicationContext(), CrashActivity.class);
                ci.putExtra("trace", trace);
                ci.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK | Intent.FLAG_ACTIVITY_CLEAR_TASK);
                getApplicationContext().startActivity(ci);
                Thread.sleep(700);
            } catch (Throwable ignored) { }
            android.os.Process.killProcess(android.os.Process.myPid());
            System.exit(10);
        });
        dp = getResources().getDisplayMetrics().density;
        screenW = getResources().getDisplayMetrics().widthPixels;
        sp = getSharedPreferences("s", MODE_PRIVATE);
        // الوضع الآمن: إن لم يكتمل التشغيل السابق نُعطّل التنبيهات لكسر حلقة الإغلاق
        boolean safeMode = sp.getBoolean("booting", false);
        sp.edit().putBoolean("booting", true).commit();
        if (safeMode) {
            sp.edit().putInt("notify", 0).commit();
            try { Notifier.cancel(this); } catch (Throwable ignored) { }
        }
        cairoB = Typeface.createFromAsset(getAssets(), "fonts/Cairo-800.ttf");
        cairoM = Typeface.createFromAsset(getAssets(), "fonts/Cairo-600.ttf");
        tjR = Typeface.createFromAsset(getAssets(), "fonts/Tajawal-400.ttf");
        tjM = Typeface.createFromAsset(getAssets(), "fonts/Tajawal-500.ttf");
        tjB = Typeface.createFromAsset(getAssets(), "fonts/Tajawal-700.ttf");
        mode = sp.getInt("mode", 1);
        sortLive = sp.getBoolean("sortLive", true);
        autoMin = sp.getInt("auto", 0);
        previewMax = sp.getInt("preview", 0);
        sortPinned = sp.getBoolean("sortPinned", true);
        previewPinnedOnly = sp.getBoolean("previewPin", false);
        notifyMode = sp.getInt("notify", 0);
        filterRegion = sp.getString("filterRegion", "*");
        selRegion = sp.getString("selRegion", "");
        for (String r : sp.getString("regions", DEFAULT_REGIONS).split("\n"))
            if (!r.trim().isEmpty()) regions.add(r.trim());
        getWindow().setStatusBarColor(Color.parseColor("#2B050C"));
        getWindow().setNavigationBarColor(Color.parseColor("#101013"));

        LinearLayout root = new LinearLayout(this);
        root.setOrientation(LinearLayout.VERTICAL);
        root.setBackgroundColor(BG);
        root.setLayoutDirection(View.LAYOUT_DIRECTION_RTL);

        LinearLayout head = new LinearLayout(this);
        head.setOrientation(LinearLayout.VERTICAL);
        head.setPadding(px(18), px(14), px(18), px(14));
        head.setBackground(new GradientDrawable(GradientDrawable.Orientation.TOP_BOTTOM,
                new int[]{Color.parseColor("#2B050C"), BG}));
        LinearLayout titleRow = new LinearLayout(this);
        titleRow.setOrientation(LinearLayout.HORIZONTAL);
        titleRow.setGravity(Gravity.CENTER_VERTICAL);
        titleRow.addView(tv("تطبيق البث الحسيني", 22, TXT, cairoB));
        String verName = "";
        try { verName = getPackageManager().getPackageInfo(getPackageName(), 0).versionName; } catch (Throwable ignored) { }
        if (!verName.isEmpty()) {
            TextView ver = tv("v" + verName, 11, GOLD, tjM);
            ver.setPadding(px(8), px(2), px(8), px(2));
            ver.setBackground(box(BG, 10, Color.parseColor("#55D4A84B")));
            LinearLayout.LayoutParams vlp = new LinearLayout.LayoutParams(-2, -2);
            vlp.setMarginStart(px(8));
            titleRow.addView(ver, vlp);
        }
        head.addView(titleRow);
        subtitle = tv("", 12, GOLD, tjM);
        subtitle.setPadding(0, px(4), 0, 0);
        head.addView(subtitle);
        root.addView(head);

        FrameLayout content = new FrameLayout(this);
        pageLive = new ScrollView(this);
        pageManage = new ScrollView(this);
        pageLive.addView(buildLiveTab());
        pageManage.addView(buildManageTab());
        content.addView(pageLive);
        content.addView(pageManage);
        root.addView(content, new LinearLayout.LayoutParams(-1, 0, 1));

        LinearLayout bar = new LinearLayout(this);
        bar.setOrientation(LinearLayout.HORIZONTAL);
        bar.setBackgroundColor(Color.parseColor("#101013"));
        bar.addView(makeTab(0, "▶", "البث"), new LinearLayout.LayoutParams(0, px(64), 1));
        bar.addView(makeTab(1, "＋", "القنوات"), new LinearLayout.LayoutParams(0, px(64), 1));
        root.addView(bar);

        setContentView(root);
        loadChannels();
        if (notifyMode > 0) {
            try { Notifier.ensureScheduled(this); }
            catch (Throwable e) {
                notifyMode = 0;
                sp.edit().putInt("notify", 0).apply();
            }
        }
        showTab(0);
        renderRegionChips();
        refreshAll(false);
        sp.edit().putBoolean("booting", false).apply();
        if (safeMode) Toast.makeText(this, "تم تعطيل التنبيهات مؤقتًا بعد إغلاق سابق", Toast.LENGTH_LONG).show();
    }

    @Override protected void onResume() {
        super.onResume();
        scheduleAuto();
        syncPins();
        if (tab == 0) setPreviewsActive(true);
    }
    @Override protected void onPause() {
        super.onPause();
        handler.removeCallbacksAndMessages(null);
        setPreviewsActive(false);
    }
    @Override protected void onDestroy() {
        for (String k : new ArrayList<>(previews.keySet())) destroyPreview(k);
        super.onDestroy();
    }

    void setPreviewsActive(boolean on) {
        for (LivePlayerView v : previews.values()) {
            if (on) v.resumePlayer(); else v.pausePlayer();
        }
    }

    void destroyPreview(String vid) {
        LivePlayerView v = previews.remove(vid);
        if (v == null) return;
        if (v.getParent() != null) ((ViewGroup) v.getParent()).removeView(v);
        v.destroyPlayer();
    }

    void cleanupPreviews() {
        for (String k : new ArrayList<>(previews.keySet()))
            if (!usedPreviews.contains(k)) destroyPreview(k);
    }

    void openPlayer(Channel c) {
        List<Channel> live = new ArrayList<>();
        for (Channel x : visibleChannels()) if (x.state == LIVE) live.add(x);
        List<LiveItem> list = new ArrayList<>();
        int idx = 0;
        for (Channel x : pinnedFirst(live)) {
            String v = videoId(x.url);
            if (v == null) continue;
            LiveItem it = new LiveItem();
            it.name = x.label(); it.region = x.region; it.title = x.title; it.url = x.url; it.videoId = v;
            it.src = x.src; it.pinned = x.pinned;
            if (x == c) idx = list.size();
            list.add(it);
        }
        if (list.isEmpty()) return;
        liveItems = list;
        Intent i = new Intent(this, PlayerActivity.class);
        i.putExtra("index", idx);
        startActivity(i);
    }

    void scheduleAuto() {
        handler.removeCallbacksAndMessages(null);
        if (autoMin > 0) {
            handler.postDelayed(() -> { refreshAll(true); scheduleAuto(); }, autoMin * 60000L);
        }
    }

    // ---------- التبويبات السفلية ----------

    View makeTab(final int idx, String icon, String label) {
        FrameLayout f = new FrameLayout(this);
        LinearLayout col = new LinearLayout(this);
        col.setOrientation(LinearLayout.VERTICAL);
        col.setGravity(Gravity.CENTER);
        TextView ic = tv(icon, 19, MUT, tjB);
        ic.setGravity(Gravity.CENTER);
        TextView lb = tv(label, 12, MUT, tjM);
        lb.setGravity(Gravity.CENTER);
        lb.setPadding(0, px(4), 0, 0);
        col.addView(ic, new LinearLayout.LayoutParams(-1, -2));
        col.addView(lb, new LinearLayout.LayoutParams(-1, -2));
        f.addView(col, new FrameLayout.LayoutParams(-1, -1));
        View ind = new View(this);
        ind.setBackground(box(RED2, 2, 0));
        f.addView(ind, new FrameLayout.LayoutParams(px(44), px(3), Gravity.TOP | Gravity.CENTER_HORIZONTAL));
        f.setOnClickListener(v -> showTab(idx));
        tabIcon[idx] = ic; tabLabel[idx] = lb; tabInd[idx] = ind;
        return f;
    }

    void showTab(int t) {
        tab = t;
        pageLive.setVisibility(t == 0 ? View.VISIBLE : View.GONE);
        pageManage.setVisibility(t == 1 ? View.VISIBLE : View.GONE);
        for (int i = 0; i < 2; i++) {
            int c = i == t ? GOLD : MUT;
            tabIcon[i].setTextColor(c);
            tabLabel[i].setTextColor(c);
            tabInd[i].setVisibility(i == t ? View.VISIBLE : View.INVISIBLE);
        }
        updateSubtitle();
        setPreviewsActive(t == 0);
        if (t == 0) hideKeyboard();
    }

    void hideKeyboard() {
        InputMethodManager im = (InputMethodManager) getSystemService(Context.INPUT_METHOD_SERVICE);
        if (im != null && input != null) im.hideSoftInputFromWindow(input.getWindowToken(), 0);
    }

    void updateSubtitle() {
        if (tab == 1) {
            subtitle.setText("إدارة القنوات");
        } else {
            List<Channel> vis = visibleChannels();
            int live = 0;
            for (Channel c : vis) if (c.state == LIVE) live++;
            String t = "البث المباشر الآن · " + live + " من " + vis.size();
            if (!filterRegion.equals("*")) t += " · " + regionTitle(filterRegion);
            if (progDone < progTotal) t += " · ⏳ " + progDone + "/" + progTotal;
            subtitle.setText(t);
        }
    }

    // ---------- تبويب البث ----------

    View buildLiveTab() {
        LinearLayout box = new LinearLayout(this);
        box.setOrientation(LinearLayout.VERTICAL);
        box.setPadding(px(16), px(12), px(16), px(24));

        LinearLayout opt = new LinearLayout(this);
        opt.setOrientation(LinearLayout.HORIZONTAL);
        opt.setGravity(Gravity.CENTER_VERTICAL);
        modeSeg = new Seg(new String[]{"صغيرة", "وسط", "كبيرة"}, mode, i -> {
            mode = i;
            sp.edit().putInt("mode", i).apply();
            renderGrid();
        });
        opt.addView(modeSeg.view);
        opt.addView(new View(this), new LinearLayout.LayoutParams(0, 1, 1));
        TextView ref = tv("⟳ تحديث", 13, Color.WHITE, tjB);
        ref.setPadding(px(14), px(9), px(14), px(9));
        ref.setBackground(box(RED, 12, 0));
        ref.setOnClickListener(v -> refreshAll(false));
        ref.setOnLongClickListener(v -> { resetChecks(); return true; });
        opt.addView(ref);
        box.addView(opt);

        regionDrop = tv("", 14, TXT, tjM);
        regionDrop.setPadding(px(14), px(11), px(14), px(11));
        regionDrop.setBackground(box(CARD, 12, LINE));
        regionDrop.setOnClickListener(v -> showRegionMenu(v));
        LinearLayout dropRow = new LinearLayout(this);
        dropRow.setOrientation(LinearLayout.HORIZONTAL);
        dropRow.setGravity(Gravity.CENTER_VERTICAL);
        dropRow.addView(regionDrop, new LinearLayout.LayoutParams(0, -2, 1));
        TextView shareAll = tv("📤 مشاركة", 13, GOLD, tjB);
        shareAll.setGravity(Gravity.CENTER);
        shareAll.setPadding(px(14), px(11), px(14), px(11));
        shareAll.setBackground(box(BG, 12, GOLD));
        shareAll.setOnClickListener(v -> shareLiveList());
        LinearLayout.LayoutParams sal = new LinearLayout.LayoutParams(-2, -2);
        sal.setMarginStart(px(8));
        dropRow.addView(shareAll, sal);
        LinearLayout.LayoutParams dl = new LinearLayout.LayoutParams(-1, -2);
        dl.topMargin = px(10);
        box.addView(dropRow, dl);
        updateRegionDrop();

        gridBox = new LinearLayout(this);
        gridBox.setOrientation(LinearLayout.VERTICAL);
        gridBox.setPadding(0, px(14), 0, 0);
        box.addView(gridBox);
        return box;
    }

    Seg notifSegRef;

    void setNotifyMode(int m) {
        try {
            notifyMode = m;
            sp.edit().putInt("notify", m).apply();
            if (m > 0) {
                if (Build.VERSION.SDK_INT >= 33 && !Notifier.canNotify(this))
                    requestPermissions(new String[]{"android.permission.POST_NOTIFICATIONS"}, 77);
                Notifier.ensureChannel(this);
                // خط أساس: ما هو مباشر الآن لا يُنبَّه عنه
                Set<String> base = new HashSet<>();
                for (Channel c : channels) {
                    String v = c.state == LIVE ? videoId(c.url) : null;
                    if (v != null) base.add(c.src + "\t" + v);
                }
                sp.edit().putStringSet("liveSet", base).apply();
                Notifier.schedule(this);
                Toast.makeText(this, "تم تفعيل التنبيهات", Toast.LENGTH_SHORT).show();
            } else {
                Notifier.cancel(this);
            }
        } catch (Throwable e) {
            notifyMode = 0;
            sp.edit().putInt("notify", 0).apply();
            if (notifSegRef != null) notifSegRef.select(0);
            Toast.makeText(this, "تعذر تفعيل التنبيهات: " + e.getClass().getSimpleName()
                    + " — " + e.getMessage(), Toast.LENGTH_LONG).show();
        }
    }

    void testNotification() {
        if (!Notifier.canNotify(this)) {
            if (Build.VERSION.SDK_INT >= 33)
                requestPermissions(new String[]{"android.permission.POST_NOTIFICATIONS"}, 77);
            Toast.makeText(this, "اسمح بالإشعارات ثم اضغط إرسال مرة أخرى", Toast.LENGTH_LONG).show();
            return;
        }
        List<String[]> t = new ArrayList<>();
        t.add(new String[]{"تنبيه تجريبي", "القطيف", "هكذا سيظهر تنبيه بدء البث"});
        Notifier.notifyNew(this, t);
    }

    /** تقرير آخر إغلاق مفاجئ: يظهر عند فتح التطبيق ليُرسل للمطوّر. */
    void showCrash(final String trace) {
        TextView t = tv(trace.length() > 1800 ? trace.substring(0, 1800) : trace, 11, TXT, tjR);
        t.setTextIsSelectable(true);
        t.setPadding(px(16), px(8), px(16), px(8));
        t.setTextDirection(View.TEXT_DIRECTION_LTR);
        ScrollView sv = new ScrollView(this);
        sv.addView(t);
        new AlertDialog.Builder(this, AlertDialog.THEME_DEVICE_DEFAULT_DARK)
                .setTitle("حدث إغلاق مفاجئ سابقًا")
                .setView(sv)
                .setPositiveButton("نسخ التقرير", (d, w) -> {
                    ClipboardManager cm = (ClipboardManager) getSystemService(Context.CLIPBOARD_SERVICE);
                    if (cm != null) cm.setPrimaryClip(ClipData.newPlainText("crash", trace));
                    Toast.makeText(this, "تم النسخ، أرسله للمطوّر", Toast.LENGTH_LONG).show();
                })
                .setNegativeButton("إغلاق", null)
                .show();
    }

    /** يغيّر حالة التثبيت (المفضلة) في الإعدادات من أي شاشة. */
    static boolean togglePin(Context ctx, String src) {
        SharedPreferences prefs = ctx.getSharedPreferences("s", Context.MODE_PRIVATE);
        StringBuilder sb = new StringBuilder();
        boolean result = false;
        for (String line : prefs.getString("list3", "").split("\n")) {
            if (line.isEmpty()) continue;
            String[] f = line.split("\t", -1);
            if (f[0].equalsIgnoreCase(src)) {
                String[] g = new String[6];
                for (int i = 0; i < 6; i++) g[i] = i < f.length ? f[i] : ((i == 4 || i == 5) ? "0" : "");
                g[4] = g[4].equals("1") ? "0" : "1";
                result = g[4].equals("1");
                f = g;
            }
            sb.append(TextUtils.join("\t", f)).append('\n');
        }
        prefs.edit().putString("list3", sb.toString()).apply();
        return result;
    }

    void syncPins() {
        boolean changed = false;
        for (String line : sp.getString("list3", "").split("\n")) {
            String[] f = line.split("\t", -1);
            if (f.length <= 4) continue;
            boolean pin = f[4].equals("1");
            for (Channel c : channels) {
                if (c.src.equalsIgnoreCase(f[0]) && c.pinned != pin) { c.pinned = pin; changed = true; }
            }
        }
        if (changed) render();
    }

    String regionTitle(String v) { return v.equals("★") ? "المثبّتة" : (v.isEmpty() ? "غير محددة" : v); }

    void updateRegionDrop() {
        if (regionDrop == null) return;
        String name = filterRegion.equals("*") ? "الكل" : (filterRegion.equals("★") ? "⭐ المثبّتة" : regionTitle(filterRegion));
        regionDrop.setText("📍 المنطقة:  " + name + "   ▾");
    }

    List<Channel> visibleChannels() {
        if (filterRegion.equals("*")) return channels;
        List<Channel> out = new ArrayList<>();
        boolean pinsOnly = filterRegion.equals("★");
        for (Channel c : channels) if (pinsOnly ? c.pinned : c.region.equals(filterRegion)) out.add(c);
        return out;
    }

    /** قائمة منسدلة بالمناطق مع عدد قنوات كل منطقة وعدد المباشر منها. */
    void showRegionMenu(View anchor) {
        List<String> vals = new ArrayList<>();
        vals.add("*");
        vals.add("★");
        for (String r : regions) vals.add(r);
        for (Channel c : channels) if (!c.region.isEmpty() && !vals.contains(c.region)) vals.add(c.region);
        vals.add("");
        PopupMenu pm = new PopupMenu(this, anchor);
        final List<String> shown = new ArrayList<>();
        for (String v : vals) {
            int n = 0, live = 0;
            for (Channel c : channels) {
                boolean match = v.equals("*") || (v.equals("★") ? c.pinned : c.region.equals(v));
                if (match) { n++; if (c.state == LIVE) live++; }
            }
            if (n == 0 && !v.equals("*") && !v.equals(filterRegion)) continue; // أخفِ المناطق الفارغة
            String title = (v.equals("*") ? "الكل" : (v.equals("★") ? "⭐ المثبّتة" : regionTitle(v))) + "  (" + n + (live > 0 ? " · " + live + " مباشر" : "") + ")";
            if (v.equals(filterRegion)) title = "✓ " + title;
            pm.getMenu().add(Menu.NONE, shown.size(), shown.size(), title);
            shown.add(v);
        }
        pm.setOnMenuItemClickListener(item -> {
            filterRegion = shown.get(item.getItemId());
            sp.edit().putString("filterRegion", filterRegion).apply();
            updateRegionDrop();
            renderGrid();
            updateSubtitle();
            return true;
        });
        pm.show();
    }

    static String wa(String t) { return t.replace('*', ' ').replace('_', ' ').replace('~', ' ').trim(); }

    static String cut(String t, int n) { return t.length() <= n ? t : t.substring(0, n - 1).trim() + "…"; }

    /** رسالة منسّقة لواتساب بكل البثوث المباشرة (حسب المنطقة المختارة)، مرتبة بالمناطق. */
    void shareLiveList() {
        List<Channel> live = new ArrayList<>();
        for (Channel c : visibleChannels()) if (c.state == LIVE && !c.url.isEmpty()) live.add(c);
        if (live.isEmpty()) {
            Toast.makeText(this, "لا توجد بثوث مباشرة الآن", Toast.LENGTH_SHORT).show();
            return;
        }
        List<String> order = new ArrayList<>(regions);
        for (Channel c : live) if (!c.region.isEmpty() && !order.contains(c.region)) order.add(c.region);
        order.add("");
        String bar = "━━━━━━━━━━━━━━━";
        StringBuilder sb = new StringBuilder();
        sb.append("🔴 *البث المباشر الآن*\n");
        sb.append("🗓 ").append(new SimpleDateFormat("EEEE d MMMM yyyy  •  hh:mm a", new Locale("ar")).format(new Date())).append("\n");
        sb.append("🟢 ").append(live.size()).append(live.size() == 1 ? " بث مباشر" : " بثوث مباشرة").append("\n");
        for (String r : order) {
            List<Channel> g = new ArrayList<>();
            for (Channel c : live) if (c.region.equals(r)) g.add(c);
            if (g.isEmpty()) continue;
            g = pinnedFirst(g);
            sb.append("\n").append(bar).append("\n");
            sb.append(r.isEmpty() ? "🌐 *أخرى*" : "📍 *" + wa(r) + "*").append("  (").append(g.size()).append(")\n");
            for (Channel c : g) {
                sb.append("\n").append(c.pinned ? "⭐ " : "🔸 ").append("*").append(wa(c.label())).append("*\n");
                if (!c.title.isEmpty() && !c.title.equals(c.label()))
                    sb.append("📝 _").append(wa(cut(c.title, 60))).append("_\n");
                sb.append("▶️ ").append(c.url).append("\n");
            }
        }
        sb.append("\n").append(bar).append("\n📲 _أُرسلت من تطبيق البث الحسيني_");
        Intent i = new Intent(Intent.ACTION_SEND);
        i.setType("text/plain");
        i.putExtra(Intent.EXTRA_TEXT, sb.toString());
        startActivity(Intent.createChooser(i, "مشاركة قائمة البث"));
    }

    /** ترتيب: المثبّتة أولًا مع الحفاظ على ترتيب الإضافة. */
    List<Channel> pinnedFirst(List<Channel> in) {
        List<Channel> out = new ArrayList<>();
        for (Channel c : in) if (c.pinned) out.add(c);
        for (Channel c : in) if (!c.pinned) out.add(c);
        return out;
    }

    void renderGrid() {
        gridBox.removeAllViews();
        usedPreviews.clear();
        previewUsed = 0;
        if (channels.isEmpty()) {
            cleanupPreviews();
            TextView e = tv("أضف قنوات من تبويب «القنوات» لتظهر هنا.", 14, MUT, tjR);
            e.setGravity(Gravity.CENTER);
            e.setPadding(0, px(40), 0, 0);
            gridBox.addView(e, new LinearLayout.LayoutParams(-1, -2));
            return;
        }
        List<Channel> vis = visibleChannels();
        if (vis.isEmpty()) {
            TextView e = tv("لا توجد قنوات في هذه المنطقة.", 14, MUT, tjR);
            e.setGravity(Gravity.CENTER);
            e.setPadding(0, px(40), 0, 0);
            gridBox.addView(e, new LinearLayout.LayoutParams(-1, -2));
            cleanupPreviews();
            return;
        }
        List<Channel> rest = vis;
        if (sortPinned) {
            List<Channel> pins = new ArrayList<>(), others = new ArrayList<>();
            for (Channel c : vis) (c.pinned ? pins : others).add(c);
            if (!pins.isEmpty()) {
                addSection("⭐ المثبّتة", GOLD);
                List<Channel> ordered = new ArrayList<>();
                if (sortLive) {
                    for (Channel c : pins) if (c.state == LIVE) ordered.add(c);
                    for (Channel c : pins) if (c.state != LIVE) ordered.add(c);
                } else ordered = pins;
                addGrid(ordered);
            }
            rest = others;
        }
        if (rest.isEmpty()) {
            // كل القنوات الظاهرة مثبّتة وقد عُرضت
        } else if (sortLive) {
            List<Channel> live = new ArrayList<>(), off = new ArrayList<>();
            for (Channel c : rest) (c.state == LIVE ? live : off).add(c);
            if (!live.isEmpty()) { addSection("مباشر الآن", RED2); addGrid(pinnedFirst(live)); }
            if (!off.isEmpty()) { addSection("لا يوجد بث", Color.parseColor("#666670")); addGrid(pinnedFirst(off)); }
        } else {
            addGrid(pinnedFirst(rest));
        }
        cleanupPreviews();
    }

    void addSection(String text, int dot) {
        LinearLayout s = new LinearLayout(this);
        s.setOrientation(LinearLayout.HORIZONTAL);
        s.setGravity(Gravity.CENTER_VERTICAL);
        s.setPadding(px(2), px(6), px(2), px(10));
        View d = new View(this);
        GradientDrawable g = new GradientDrawable();
        g.setShape(GradientDrawable.OVAL);
        g.setColor(dot);
        d.setBackground(g);
        LinearLayout.LayoutParams dl = new LinearLayout.LayoutParams(px(7), px(7));
        dl.setMarginEnd(px(8));
        s.addView(d, dl);
        s.addView(tv(text, 12, MUT, tjM));
        View ln = new View(this);
        ln.setBackground(new GradientDrawable(GradientDrawable.Orientation.RIGHT_LEFT,
                new int[]{Color.parseColor("#1CFFFFFF"), Color.TRANSPARENT}));
        LinearLayout.LayoutParams ll = new LinearLayout.LayoutParams(0, px(1), 1);
        ll.setMarginStart(px(10));
        s.addView(ln, ll);
        gridBox.addView(s);
    }

    float nameSp() { return mode == 0 ? 11 : (mode == 1 ? 13 : 16); }

    void addGrid(List<Channel> list) {
        int cols = mode == 0 ? 3 : (mode == 1 ? 2 : 1);
        int gap = px(13);
        int w = (screenW - px(32) - gap * (cols - 1)) / cols;
        int h = w * 9 / 16;
        for (int start = 0; start < list.size(); start += cols) {
            LinearLayout row = new LinearLayout(this);
            row.setOrientation(LinearLayout.HORIZONTAL);
            for (int k = 0; k < cols; k++) {
                if (k > 0) {
                    View sep = new View(this);
                    sep.setBackground(new GradientDrawable(GradientDrawable.Orientation.TOP_BOTTOM,
                            new int[]{Color.TRANSPARENT, Color.parseColor("#18FFFFFF"), Color.TRANSPARENT}));
                    LinearLayout.LayoutParams sl = new LinearLayout.LayoutParams(px(1), -1);
                    sl.setMargins(px(6), px(4), px(6), px(4));
                    row.addView(sep, sl);
                }
                int idx = start + k;
                if (idx < list.size()) row.addView(makeCell(list.get(idx), w, h), new LinearLayout.LayoutParams(w, -2));
                else row.addView(new View(this), new LinearLayout.LayoutParams(w, 1));
            }
            gridBox.addView(row, new LinearLayout.LayoutParams(-1, -2));
            View ln = new View(this);
            ln.setBackground(new GradientDrawable(GradientDrawable.Orientation.LEFT_RIGHT,
                    new int[]{Color.TRANSPARENT, Color.parseColor("#1EFFFFFF"), Color.TRANSPARENT}));
            LinearLayout.LayoutParams ll = new LinearLayout.LayoutParams(-1, px(1));
            ll.setMargins(0, px(10), 0, px(12));
            gridBox.addView(ln, ll);
        }
    }

    /** بطاقة قناة: الصورة ثم الاسم والمشاركة تحتها. */
    View makeCell(final Channel c, int w, int h) {
        LinearLayout cell = new LinearLayout(this);
        cell.setOrientation(LinearLayout.VERTICAL);

        FrameLayout f = new FrameLayout(this);
        f.setBackground(box(Color.BLACK, mode == 0 ? 10 : 14, LINE));
        f.setClipToOutline(true);
        boolean live = c.state == LIVE;
        if (live) {
            final String vid = videoId(c.url);
            ImageView iv = new ImageView(this);
            iv.setScaleType(ImageView.ScaleType.CENTER_CROP);
            if (c.thumb != null) iv.setImageBitmap(c.thumb);
            else iv.setBackgroundColor(Color.parseColor("#14233A"));
            f.addView(iv, new FrameLayout.LayoutParams(-1, -1));

            boolean preview = vid != null && previewMax > 0 && previewUsed < previewMax
                    && !noEmbed.contains(vid) && (!previewPinnedOnly || c.pinned);
            if (preview) {
                previewUsed++;
                usedPreviews.add(vid);
                LivePlayerView pv = previews.get(vid);
                if (pv == null) {
                    pv = new LivePlayerView(this, true, false);
                    pv.setAlpha(0.01f);
                    final LivePlayerView fpv = pv;
                    pv.setListener(new LivePlayerView.Listener() {
                        @Override public void onPlaying() { fpv.animate().alpha(1f).setDuration(400).start(); }
                        @Override public void onError(int code) {
                            noEmbed.add(vid);
                            destroyPreview(vid);
                            render();
                        }
                    });
                    previews.put(vid, pv);
                    pv.play(vid);
                }
                if (pv.getParent() != null) ((ViewGroup) pv.getParent()).removeView(pv);
                f.addView(pv, new FrameLayout.LayoutParams(-1, -1));
            }

            // طبقة لمس شفافة فوق المشغّل: ضغطة = تكبير بالصوت
            View hit = new View(this);
            hit.setOnClickListener(v -> {
                if (vid == null || noEmbed.contains(vid)) open(c.url); else openPlayer(c);
            });
            f.addView(hit, new FrameLayout.LayoutParams(-1, -1));

            TextView badge = tv(mode == 0 ? "●" : "● مباشر", mode == 0 ? 9 : 11, Color.WHITE, tjB);
            badge.setPadding(px(mode == 0 ? 6 : 9), px(3), px(mode == 0 ? 6 : 9), px(3));
            badge.setBackground(box(RED2, 20, 0));
            FrameLayout.LayoutParams bl = new FrameLayout.LayoutParams(-2, -2, Gravity.TOP | Gravity.RIGHT);
            bl.setMargins(px(7), px(7), px(7), px(7));
            f.addView(badge, bl);

            if (preview && mode > 0) {
                TextView hint = tv("اضغط للتكبير", 10, Color.WHITE, tjM);
                hint.setPadding(px(8), px(3), px(8), px(3));
                hint.setBackground(box(Color.parseColor("#99000000"), 20, 0));
                FrameLayout.LayoutParams hl = new FrameLayout.LayoutParams(-2, -2, Gravity.TOP | Gravity.LEFT);
                hl.setMargins(px(7), px(7), px(7), px(7));
                f.addView(hint, hl);
            }
        } else {
            LinearLayout mid = new LinearLayout(this);
            mid.setOrientation(LinearLayout.VERTICAL);
            mid.setGravity(Gravity.CENTER);
            int icon = mode == 0 ? 24 : (mode == 1 ? 36 : 50);
            mid.addView(new NoSignalView(this), new LinearLayout.LayoutParams(px(icon), px(icon)));
            String msg = c.state == CHECKING ? "جارٍ الفحص…"
                    : (c.state == ERROR ? (mode == 0 ? "تعذر الفحص" : "تعذر الفحص · اضغط") : "لا يوجد بث");
            TextView m = tv(msg, mode == 0 ? 10 : (mode == 1 ? 12 : 14),
                    c.state == ERROR ? Color.parseColor("#F59E0B") : Color.parseColor("#8A8A92"), tjM);
            m.setGravity(Gravity.CENTER);
            m.setPadding(0, px(mode == 0 ? 3 : 6), 0, 0);
            mid.addView(m, new LinearLayout.LayoutParams(-1, -2));
            f.addView(mid, new FrameLayout.LayoutParams(-1, -1, Gravity.CENTER));
            if (c.state == ERROR) f.setOnClickListener(v -> check(c));
        }
        cell.addView(f, new LinearLayout.LayoutParams(w, h));

        // الاسم والمشاركة أسفل البطاقة
        LinearLayout meta = new LinearLayout(this);
        meta.setOrientation(LinearLayout.HORIZONTAL);
        meta.setGravity(Gravity.CENTER_VERTICAL);
        meta.setPadding(px(2), px(7), px(2), 0);
        LinearLayout info = new LinearLayout(this);
        info.setOrientation(LinearLayout.VERTICAL);
        TextView nm = tv(c.label(), nameSp(), live ? TXT : Color.parseColor("#9C9CA3"), cairoM);
        nm.setMaxLines(2);
        nm.setEllipsize(TextUtils.TruncateAt.END);
        nm.setTextDirection(View.TEXT_DIRECTION_ANY_RTL);
        info.addView(nm, new LinearLayout.LayoutParams(-1, -2));
        if (mode > 0 && !c.region.isEmpty()) {
            TextView rg = tv("📍 " + c.region, mode == 1 ? 10.5f : 12, MUT, tjR);
            rg.setSingleLine(true);
            info.addView(rg, new LinearLayout.LayoutParams(-1, -2));
        }
        if (mode == 2 && live && !c.title.isEmpty()) {
            TextView ti = tv(c.title, 12, MUT, tjR);
            ti.setSingleLine(true);
            ti.setEllipsize(TextUtils.TruncateAt.END);
            info.addView(ti, new LinearLayout.LayoutParams(-1, -2));
        }
        meta.addView(info, new LinearLayout.LayoutParams(0, -2, 1));
        if (live) {
            int s = px(mode == 0 ? 24 : 32);
            ShareView sh = new ShareView(this);
            sh.setOnClickListener(v -> share(c));
            LinearLayout.LayoutParams sl = new LinearLayout.LayoutParams(s, s);
            sl.setMarginStart(px(6));
            meta.addView(sh, sl);
        }
        int ss = px(mode == 0 ? 24 : 32);
        TextView star = tv(c.pinned ? "★" : "☆", mode == 0 ? 15 : 19, c.pinned ? GOLD : MUT, tjB);
        star.setGravity(Gravity.CENTER);
        star.setOnClickListener(v -> { c.pinned = !c.pinned; save(); render(); });
        LinearLayout.LayoutParams stl = new LinearLayout.LayoutParams(ss, ss);
        stl.setMarginStart(px(4));
        meta.addView(star, stl);
        cell.addView(meta, new LinearLayout.LayoutParams(-1, -2));
        return cell;
    }

    void share(Channel c) {
        Intent i = new Intent(Intent.ACTION_SEND);
        i.setType("text/plain");
        i.putExtra(Intent.EXTRA_TEXT, c.label() + "\n" + c.url);
        startActivity(Intent.createChooser(i, "مشاركة رابط البث"));
    }

    void open(String url) {
        startActivity(new Intent(Intent.ACTION_VIEW, Uri.parse(url)));
    }

    /** رمز «لا بث»: دائرة بخط مائل. */
    static class NoSignalView extends View {
        final Paint p = new Paint(Paint.ANTI_ALIAS_FLAG);
        NoSignalView(Context c) {
            super(c);
            p.setStyle(Paint.Style.STROKE);
            p.setColor(Color.parseColor("#4A4A52"));
            p.setStrokeCap(Paint.Cap.ROUND);
        }
        @Override protected void onDraw(Canvas cv) {
            float s = Math.min(getWidth(), getHeight());
            float sw = Math.max(2f, s / 16f);
            p.setStrokeWidth(sw);
            float r = s / 2f - sw;
            float cx = getWidth() / 2f, cy = getHeight() / 2f;
            cv.drawCircle(cx, cy, r, p);
            float d = r * 0.7071f;
            cv.drawLine(cx - d, cy + d, cx + d, cy - d, p);
        }
    }

    /** رمز المشاركة. */
    static class ShareView extends View {
        final Paint line = new Paint(Paint.ANTI_ALIAS_FLAG);
        final Paint bg = new Paint(Paint.ANTI_ALIAS_FLAG);
        ShareView(Context c) {
            super(c);
            line.setStyle(Paint.Style.STROKE);
            line.setColor(Color.parseColor("#D4A84B"));
            line.setStrokeCap(Paint.Cap.ROUND);
            bg.setColor(Color.parseColor("#14FFFFFF"));
        }
        @Override protected void onDraw(Canvas cv) {
            float w = getWidth(), h = getHeight(), s = Math.min(w, h);
            cv.drawCircle(w / 2, h / 2, s / 2, bg);
            line.setStrokeWidth(Math.max(1.8f, s / 14f));
            float r = s * 0.09f;
            float ax = w / 2 + s * 0.17f, ay = h / 2 - s * 0.2f;
            float bx = w / 2 - s * 0.17f, by = h / 2;
            float dx = ax, dy = h / 2 + s * 0.2f;
            cv.drawLine(bx, by, ax, ay, line);
            cv.drawLine(bx, by, dx, dy, line);
            cv.drawCircle(ax, ay, r, line);
            cv.drawCircle(bx, by, r, line);
            cv.drawCircle(dx, dy, r, line);
        }
    }

    // ---------- تبويب القنوات ----------

    View buildManageTab() {
        LinearLayout box = new LinearLayout(this);
        box.setOrientation(LinearLayout.VERTICAL);
        box.setPadding(px(16), px(14), px(16), px(24));

        LinearLayout add = new LinearLayout(this);
        add.setOrientation(LinearLayout.HORIZONTAL);
        add.setGravity(Gravity.CENTER_VERTICAL);
        add.setPadding(px(10), px(8), px(8), px(8));
        add.setBackground(box(CARD, 14, LINE));
        input = new EditText(this);
        input.setHint("الصق رابطًا أو عدة روابط…");
        input.setHintTextColor(MUT);
        input.setTextColor(TXT);
        input.setTypeface(tjR);
        input.setTextSize(TypedValue.COMPLEX_UNIT_SP, 14);
        input.setMaxLines(4);
        input.setBackground(null);
        input.setInputType(InputType.TYPE_CLASS_TEXT | InputType.TYPE_TEXT_FLAG_MULTI_LINE
                | InputType.TYPE_TEXT_VARIATION_URI);
        add.addView(input, new LinearLayout.LayoutParams(0, -2, 1));
        TextView paste = tv("لصق", 13, GOLD, tjB);
        paste.setGravity(Gravity.CENTER);
        paste.setPadding(px(14), px(10), px(14), px(10));
        paste.setBackground(box(BG, 10, GOLD));
        paste.setOnClickListener(v -> pasteToInput());
        LinearLayout.LayoutParams pastelp = new LinearLayout.LayoutParams(-2, -2);
        pastelp.setMarginEnd(px(8));
        add.addView(paste, pastelp);
        TextView btn = tv("إضافة", 14, Color.WHITE, tjB);
        btn.setGravity(Gravity.CENTER);
        btn.setPadding(px(18), px(10), px(18), px(10));
        btn.setBackground(box(RED, 10, 0));
        btn.setOnClickListener(v -> addFromInput());
        add.addView(btn);
        box.addView(add);

        // المنطقة
        TextView rl = tv("المنطقة", 12, MUT, tjM);
        rl.setPadding(px(4), px(14), 0, px(6));
        box.addView(rl);
        HorizontalScrollView hs = new HorizontalScrollView(this);
        hs.setHorizontalScrollBarEnabled(false);
        regionBox = new LinearLayout(this);
        regionBox.setOrientation(LinearLayout.HORIZONTAL);
        hs.addView(regionBox);
        box.addView(hs);

        // أدوات
        LinearLayout tools = new LinearLayout(this);
        tools.setOrientation(LinearLayout.HORIZONTAL);
        tools.setPadding(0, px(12), 0, 0);
        tools.addView(toolChip("⬆ استيراد ملف", v -> importList()));
        tools.addView(toolChip("⬇ تصدير ملف", v -> showExportMenu(v)));
        HorizontalScrollView ths = new HorizontalScrollView(this);
        ths.setHorizontalScrollBarEnabled(false);
        ths.addView(tools);
        box.addView(ths);

        // خيارات
        LinearLayout panel = new LinearLayout(this);
        panel.setOrientation(LinearLayout.VERTICAL);
        panel.setBackground(box(CARD, 14, LINE));
        LinearLayout.LayoutParams pl = new LinearLayout.LayoutParams(-1, -2);
        pl.topMargin = px(14);
        panel.addView(optRow("المباشر أولًا", "رفع القنوات التي لديها بث للأعلى", makeToggle()), new LinearLayout.LayoutParams(-1, -2));
        panel.addView(optRow("المثبّتة أولًا", "قسم «⭐ المثبّتة» في أعلى شاشة البث", makeToggleFor(() -> sortPinned, v -> {
            sortPinned = v;
            sp.edit().putBoolean("sortPinned", v).apply();
            renderGrid();
        })), new LinearLayout.LayoutParams(-1, -2));
        Seg autoSeg = new Seg(new String[]{"إيقاف", "3 د", "5 د"}, autoMin == 3 ? 1 : (autoMin == 5 ? 2 : 0), i -> {
            autoMin = i == 1 ? 3 : (i == 2 ? 5 : 0);
            sp.edit().putInt("auto", autoMin).apply();
            scheduleAuto();
        });
        panel.addView(optRow("تحديث تلقائي", "أثناء فتح التطبيق", autoSeg.view), new LinearLayout.LayoutParams(-1, -2));
        TextView resetBtn = tv("إعادة", 13, GOLD, tjB);
        resetBtn.setPadding(px(16), px(8), px(16), px(8));
        resetBtn.setBackground(box(BG, 10, GOLD));
        resetBtn.setOnClickListener(v -> resetChecks());
        panel.addView(optRow("مسح الذاكرة وإعادة الفحص", "إن علّق الفحص أو ظهرت نتائج قديمة (ضغطة مطوّلة على «تحديث» تفعل الشيء نفسه)", resetBtn),
                new LinearLayout.LayoutParams(-1, -2));
        Seg prevSeg = new Seg(new String[]{"إيقاف", "المثبّتة ★", "2", "4"},
                previewMax == 0 ? 0 : (previewPinnedOnly ? 1 : (previewMax == 2 ? 2 : 3)), i -> {
            previewPinnedOnly = i == 1;
            previewMax = i == 0 ? 0 : (i == 1 ? 4 : (i == 2 ? 2 : 4));
            sp.edit().putInt("preview", previewMax).putBoolean("previewPin", previewPinnedOnly).apply();
            renderGrid();
        });
        Seg notifSeg = new Seg(new String[]{"إيقاف", "المثبّتة ★", "الكل"}, notifyMode, i -> setNotifyMode(i));
        notifSegRef = notifSeg;
        panel.addView(optRow("تنبيه عند بدء البث", "فحص كل 15 دقيقة تقريبًا في الخلفية", notifSeg.view),
                new LinearLayout.LayoutParams(-1, -2));
        TextView testBtn = tv("إرسال", 13, GOLD, tjB);
        testBtn.setPadding(px(16), px(8), px(16), px(8));
        testBtn.setBackground(box(BG, 10, GOLD));
        testBtn.setOnClickListener(v -> testNotification());
        panel.addView(optRow("اختبار التنبيه", "يرسل تنبيهًا الآن للتأكد من عمله", testBtn),
                new LinearLayout.LayoutParams(-1, -2));
        panel.addView(optRow("معاينة حية صامتة (تجريبية)", "لا تعمل مع كل القنوات وتستهلك بيانات", prevSeg.view),
                new LinearLayout.LayoutParams(-1, -2));
        box.addView(panel, pl);

        countLabel = tv("القنوات المضافة", 12, MUT, tjM);
        countLabel.setPadding(px(4), px(18), 0, px(8));
        box.addView(countLabel);
        listBox = new LinearLayout(this);
        listBox.setOrientation(LinearLayout.VERTICAL);
        box.addView(listBox);
        return box;
    }

    View toolChip(String text, View.OnClickListener l) {
        TextView t = tv(text, 12, MUT, tjM);
        t.setPadding(px(13), px(7), px(13), px(7));
        t.setBackground(box(CARD, 20, LINE));
        t.setOnClickListener(l);
        LinearLayout.LayoutParams lp = new LinearLayout.LayoutParams(-2, -2);
        lp.setMarginEnd(px(8));
        t.setLayoutParams(lp);
        return t;
    }

    View optRow(String title, String sub, View control) {
        LinearLayout r = new LinearLayout(this);
        r.setOrientation(LinearLayout.HORIZONTAL);
        r.setGravity(Gravity.CENTER_VERTICAL);
        r.setPadding(px(14), px(12), px(14), px(12));
        LinearLayout t = new LinearLayout(this);
        t.setOrientation(LinearLayout.VERTICAL);
        t.addView(tv(title, 14, TXT, tjM));
        TextView s = tv(sub, 11, MUT, tjR);
        s.setPadding(0, px(2), 0, 0);
        t.addView(s);
        r.addView(t, new LinearLayout.LayoutParams(0, -2, 1));
        r.addView(control);
        return r;
    }

    View makeToggle() {
        return makeToggleFor(() -> sortLive, v -> {
            sortLive = v;
            sp.edit().putBoolean("sortLive", v).apply();
            renderGrid();
        });
    }

    View makeToggleFor(final java.util.function.BooleanSupplier get, final java.util.function.Consumer<Boolean> set) {
        final FrameLayout track = new FrameLayout(this);
        final View knob = new View(this);
        GradientDrawable kg = new GradientDrawable();
        kg.setShape(GradientDrawable.OVAL);
        kg.setColor(Color.WHITE);
        knob.setBackground(kg);
        FrameLayout.LayoutParams kl = new FrameLayout.LayoutParams(px(16), px(16), Gravity.CENTER_VERTICAL | Gravity.LEFT);
        kl.setMargins(px(3), 0, px(3), 0);
        track.addView(knob, kl);
        track.setLayoutParams(new LinearLayout.LayoutParams(px(40), px(22)));
        final Runnable paint = () -> {
            boolean on = get.getAsBoolean();
            track.setBackground(box(on ? RED : Color.parseColor("#33333A"), 12, 0));
            FrameLayout.LayoutParams p = (FrameLayout.LayoutParams) knob.getLayoutParams();
            p.gravity = Gravity.CENTER_VERTICAL | (on ? Gravity.RIGHT : Gravity.LEFT);
            knob.setLayoutParams(p);
        };
        paint.run();
        track.setOnClickListener(v -> {
            set.accept(!get.getAsBoolean());
            paint.run();
        });
        return track;
    }

    void renderRegionChips() {
        regionBox.removeAllViews();
        regionBox.addView(regionChip("غير محددة", ""));
        for (String r : regions) regionBox.addView(regionChip(r, r));
        TextView add = tv("＋ جديدة", 12, GOLD, tjB);
        add.setPadding(px(13), px(7), px(13), px(7));
        add.setBackground(box(BG, 20, GOLD));
        add.setOnClickListener(v -> askNewRegion(null));
        LinearLayout.LayoutParams lp = new LinearLayout.LayoutParams(-2, -2);
        add.setLayoutParams(lp);
        regionBox.addView(add);
    }

    View regionChip(String label, final String value) {
        boolean on = selRegion.equals(value);
        TextView t = tv(label, 12, on ? Color.BLACK : MUT, tjM);
        t.setPadding(px(13), px(7), px(13), px(7));
        t.setBackground(on ? box(GOLD, 20, 0) : box(CARD, 20, LINE));
        t.setOnClickListener(v -> {
            selRegion = value;
            sp.edit().putString("selRegion", value).apply();
            renderRegionChips();
        });
        LinearLayout.LayoutParams lp = new LinearLayout.LayoutParams(-2, -2);
        lp.setMarginEnd(px(8));
        t.setLayoutParams(lp);
        return t;
    }

    void askNewRegion(final IntCb after) {
        final EditText e = new EditText(this);
        e.setHint("اسم المنطقة");
        e.setSingleLine(true);
        new AlertDialog.Builder(this, AlertDialog.THEME_DEVICE_DEFAULT_DARK)
                .setTitle("منطقة جديدة")
                .setView(e)
                .setPositiveButton("إضافة", (d, w) -> {
                    String r = e.getText().toString().trim();
                    if (r.isEmpty()) return;
                    if (!regions.contains(r)) regions.add(r);
                    saveRegions();
                    selRegion = r;
                    sp.edit().putString("selRegion", r).apply();
                    renderRegionChips();
                    if (after != null) after.on(regions.indexOf(r));
                })
                .setNegativeButton("إلغاء", null)
                .show();
    }

    void saveRegions() {
        sp.edit().putString("regions", TextUtils.join("\n", regions)).apply();
    }

    // ---------- إضافة واستيراد وتصدير ----------

    boolean exists(String src) {
        for (Channel c : channels) if (c.src.equalsIgnoreCase(src)) return true;
        return false;
    }

    void addFromInput() {
        String text = input.getText().toString().trim();
        if (text.isEmpty()) return;
        int added = 0, dup = 0;
        for (String q : text.split("\\s+")) {
            if (q.isEmpty()) continue;
            if (exists(q)) { dup++; continue; }
            Channel c = new Channel(q);
            c.region = selRegion;
            channels.add(c);
            added++;
        }
        input.setText("");
        hideKeyboard();
        if (dup > 0) Toast.makeText(this, dup + " مضافة مسبقًا", Toast.LENGTH_SHORT).show();
        save();
        render();
        for (Channel c : channels) if (c.state == CHECKING) startCheck(c, false);
    }

    void pasteToInput() {
        ClipboardManager cm = (ClipboardManager) getSystemService(Context.CLIPBOARD_SERVICE);
        if (cm != null && cm.hasPrimaryClip() && cm.getPrimaryClip().getItemCount() > 0) {
            CharSequence t = cm.getPrimaryClip().getItemAt(0).coerceToText(this);
            if (t != null && t.length() > 0) { input.setText(t); return; }
        }
        Toast.makeText(this, "الحافظة فارغة", Toast.LENGTH_SHORT).show();
    }

    // ---------- التصدير والاستيراد كملف ----------

    static final int REQ_SAVE = 91, REQ_OPEN = 92;

    String exportName() {
        return "husseini-channels-" + new SimpleDateFormat("yyyy-MM-dd", Locale.US).format(new Date()) + ".json";
    }

    String exportJson() {
        try {
            JSONObject o = new JSONObject();
            o.put("app", "البث الحسيني");
            o.put("version", 1);
            o.put("date", new SimpleDateFormat("yyyy-MM-dd HH:mm", Locale.US).format(new Date()));
            JSONArray rs = new JSONArray();
            for (String r : regions) rs.put(r);
            o.put("regions", rs);
            JSONArray cs = new JSONArray();
            for (Channel c : channels) {
                JSONObject j = new JSONObject();
                j.put("link", c.src);
                j.put("name", c.name);
                j.put("region", c.region);
                j.put("pinned", c.pinned);
                j.put("customName", c.customName);
                j.put("resolved", c.resolved);
                cs.put(j);
            }
            o.put("channels", cs);
            return o.toString(2);
        } catch (Exception e) {
            return "{}";
        }
    }

    void showExportMenu(View anchor) {
        if (channels.isEmpty()) {
            Toast.makeText(this, "لا توجد قنوات للتصدير", Toast.LENGTH_SHORT).show();
            return;
        }
        PopupMenu pm = new PopupMenu(this, anchor);
        pm.getMenu().add(Menu.NONE, 1, 1, "📤 مشاركة كملف (واتساب…)");
        pm.getMenu().add(Menu.NONE, 2, 2, "💾 حفظ في الهاتف…");
        pm.setOnMenuItemClickListener(item -> {
            if (item.getItemId() == 1) shareFile(); else saveFile();
            return true;
        });
        pm.show();
    }

    void shareFile() {
        try {
            File dir = new File(getCacheDir(), "export");
            dir.mkdirs();
            File f = new File(dir, exportName());
            try (FileOutputStream os = new FileOutputStream(f)) {
                os.write(exportJson().getBytes(StandardCharsets.UTF_8));
            }
            Uri uri = new Uri.Builder().scheme("content").authority(ExportProvider.AUTH)
                    .appendPath(f.getName()).build();
            Intent i = new Intent(Intent.ACTION_SEND);
            i.setType("application/json");
            i.putExtra(Intent.EXTRA_STREAM, uri);
            i.putExtra(Intent.EXTRA_SUBJECT, "قنوات البث الحسيني");
            i.setClipData(ClipData.newRawUri("", uri));
            i.addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION);
            startActivity(Intent.createChooser(i, "مشاركة ملف القنوات"));
        } catch (Exception e) {
            Toast.makeText(this, "تعذر إنشاء الملف", Toast.LENGTH_SHORT).show();
        }
    }

    void saveFile() {
        Intent i = new Intent(Intent.ACTION_CREATE_DOCUMENT);
        i.addCategory(Intent.CATEGORY_OPENABLE);
        i.setType("application/json");
        i.putExtra(Intent.EXTRA_TITLE, exportName());
        startActivityForResult(i, REQ_SAVE);
    }

    void importList() {
        Intent i = new Intent(Intent.ACTION_OPEN_DOCUMENT);
        i.addCategory(Intent.CATEGORY_OPENABLE);
        i.setType("*/*");
        startActivityForResult(i, REQ_OPEN);
    }

    @Override
    protected void onActivityResult(int req, int res, Intent data) {
        super.onActivityResult(req, res, data);
        if (res != RESULT_OK || data == null || data.getData() == null) return;
        Uri u = data.getData();
        try {
            if (req == REQ_SAVE) {
                try (OutputStream os = getContentResolver().openOutputStream(u)) {
                    os.write(exportJson().getBytes(StandardCharsets.UTF_8));
                }
                Toast.makeText(this, "تم حفظ الملف", Toast.LENGTH_SHORT).show();
            } else if (req == REQ_OPEN) {
                String text;
                try (InputStream in = getContentResolver().openInputStream(u)) {
                    ByteArrayOutputStream out = new ByteArrayOutputStream();
                    byte[] buf = new byte[16384];
                    int n;
                    while ((n = in.read(buf)) > 0) out.write(buf, 0, n);
                    text = new String(out.toByteArray(), StandardCharsets.UTF_8);
                }
                handleImport(text);
            }
        } catch (Exception e) {
            Toast.makeText(this, req == REQ_SAVE ? "تعذر حفظ الملف" : "تعذر قراءة الملف", Toast.LENGTH_LONG).show();
        }
    }

    /** يحلل ملف JSON (أو الصيغة النصية القديمة) إلى قنوات. */
    List<Channel> parseImport(String text, List<String> regs) throws Exception {
        List<Channel> out = new ArrayList<>();
        Set<String> seen = new HashSet<>();
        text = text.trim();
        if (text.startsWith("\uFEFF")) text = text.substring(1).trim();
        if (text.startsWith("{")) {
            JSONObject o = new JSONObject(text);
            JSONArray rs = o.optJSONArray("regions");
            if (rs != null) for (int i = 0; i < rs.length(); i++) regs.add(rs.getString(i));
            JSONArray cs = o.getJSONArray("channels");
            for (int i = 0; i < cs.length(); i++) {
                JSONObject j = cs.getJSONObject(i);
                String link = j.optString("link", "").trim();
                if (link.isEmpty() || !seen.add(link.toLowerCase())) continue;
                Channel c = new Channel(link);
                c.name = j.optString("name", "");
                c.region = j.optString("region", "");
                c.pinned = j.optBoolean("pinned", false);
                c.customName = j.optBoolean("customName", false);
                String resolvedStr = j.optString("resolved", "");
                if (resolvedStr.matches("https://www\\.youtube\\.com/channel/UC[A-Za-z0-9_-]{22}")) c.resolved = resolvedStr;
                out.add(c);
            }
        } else {
            for (String line : text.split("\n")) {
                if (line.trim().isEmpty()) continue;
                String[] f = line.split("\t", -1);
                if (f.length >= 3) {
                    String src = f[2].trim();
                    if (src.isEmpty() || !seen.add(src.toLowerCase())) continue;
                    Channel c = new Channel(src);
                    c.region = f[0].trim();
                    c.name = f[1].trim();
                    out.add(c);
                } else {
                    for (String q : line.trim().split("\\s+")) {
                        if (q.isEmpty() || !seen.add(q.toLowerCase())) continue;
                        out.add(new Channel(q));
                    }
                }
            }
        }
        return out;
    }

    void handleImport(String text) {
        final List<String> regs = new ArrayList<>();
        final List<Channel> parsed;
        try {
            parsed = parseImport(text, regs);
        } catch (Exception e) {
            Toast.makeText(this, "الملف غير صالح", Toast.LENGTH_LONG).show();
            return;
        }
        if (parsed.isEmpty()) {
            Toast.makeText(this, "لا توجد قنوات في هذا الملف", Toast.LENGTH_LONG).show();
            return;
        }
        int fresh = 0;
        for (Channel c : parsed) if (!exists(c.src)) fresh++;
        new AlertDialog.Builder(this, AlertDialog.THEME_DEVICE_DEFAULT_DARK)
                .setTitle("استيراد القنوات")
                .setMessage("في الملف " + parsed.size() + " قناة، منها " + fresh + " جديدة.\n\n"
                        + "«دمج»: يضيف الجديدة ويُبقي قائمتك.\n«استبدال»: يستبدل قائمتك بقائمة الملف.")
                .setPositiveButton("دمج", (d, w) -> applyImport(parsed, regs, false))
                .setNeutralButton("استبدال", (d, w) -> applyImport(parsed, regs, true))
                .setNegativeButton("إلغاء", null)
                .show();
    }

    void applyImport(List<Channel> parsed, List<String> regs, boolean replace) {
        int added = 0;
        if (replace) {
            for (Channel c : channels) c.token++;
            channels.clear();
        }
        for (Channel c : parsed) {
            if (exists(c.src)) continue;
            channels.add(c);
            added++;
            if (!c.region.isEmpty() && !regions.contains(c.region)) regions.add(c.region);
        }
        for (String r : regs) if (!r.isEmpty() && !regions.contains(r)) regions.add(r);
        saveRegions();
        renderRegionChips();
        save();
        render();
        for (Channel c : channels) if (c.state == CHECKING) startCheck(c, false);
        Toast.makeText(this, (replace ? "تم الاستبدال: " : "تمت الإضافة: ") + added + " قناة", Toast.LENGTH_SHORT).show();
    }

    // ---------- قائمة القنوات ----------

    void renderList() {
        countLabel.setText("القنوات المضافة (" + channels.size() + ")");
        listBox.removeAllViews();
        if (channels.isEmpty()) {
            TextView e = tv("لم تُضف أي قناة بعد.\nالصق رابطًا في الخانة أعلاه.", 14, MUT, tjR);
            e.setGravity(Gravity.CENTER);
            e.setPadding(0, px(30), 0, 0);
            listBox.addView(e, new LinearLayout.LayoutParams(-1, -2));
            return;
        }
        for (Channel c : channels) listBox.addView(makeRow(c));
    }

    View makeRow(final Channel c) {
        LinearLayout row = new LinearLayout(this);
        row.setOrientation(LinearLayout.HORIZONTAL);
        row.setGravity(Gravity.CENTER_VERTICAL);
        row.setPadding(px(12), px(10), px(8), px(10));
        row.setBackground(box(CARD, 14, LINE));
        LinearLayout.LayoutParams lp = new LinearLayout.LayoutParams(-1, -2);
        lp.bottomMargin = px(8);
        row.setLayoutParams(lp);

        String name = c.label();
        String letter = name.replaceAll("^[@\\s]+", "");
        letter = letter.isEmpty() ? "؟" : letter.substring(0, letter.offsetByCodePoints(0, 1));
        TextView av = tv(letter, 17, GOLD, cairoB);
        av.setGravity(Gravity.CENTER);
        GradientDrawable ag = new GradientDrawable(GradientDrawable.Orientation.TL_BR,
                new int[]{RED, Color.parseColor("#4A0912")});
        ag.setShape(GradientDrawable.OVAL);
        av.setBackground(ag);
        row.addView(av, new LinearLayout.LayoutParams(px(42), px(42)));

        LinearLayout mid = new LinearLayout(this);
        mid.setOrientation(LinearLayout.VERTICAL);
        mid.setPadding(px(12), 0, px(6), 0);
        TextView nm = tv(name, 14.5f, TXT, cairoM);
        nm.setMaxLines(2);
        nm.setEllipsize(TextUtils.TruncateAt.END);
        nm.setTextDirection(View.TEXT_DIRECTION_ANY_RTL);
        mid.addView(nm, new LinearLayout.LayoutParams(-1, -2));
        if (!c.region.isEmpty()) {
            TextView rg = tv("📍 " + c.region, 11, GOLD, tjM);
            rg.setPadding(0, px(2), 0, 0);
            mid.addView(rg, new LinearLayout.LayoutParams(-1, -2));
        }
        TextView sub;
        if (c.state == LIVE) {
            sub = tv("● " + c.url, 11.5f, Color.parseColor("#6AA7FF"), tjR);
            sub.setTextDirection(View.TEXT_DIRECTION_LTR);
            sub.setOnClickListener(v -> open(c.url));
        } else if (c.state == NONE) {
            sub = tv("لا يوجد بث حاليا", 11.5f, MUT, tjR);
        } else if (c.state == ERROR) {
            sub = tv("⚠ " + c.err, 11.5f, Color.parseColor("#F59E0B"), tjR);
        } else {
            sub = tv("جارٍ الفحص…", 11.5f, MUT, tjR);
        }
        sub.setSingleLine(true);
        sub.setEllipsize(TextUtils.TruncateAt.END);
        sub.setPadding(0, px(3), 0, 0);
        mid.addView(sub, new LinearLayout.LayoutParams(-1, -2));
        row.addView(mid, new LinearLayout.LayoutParams(0, -2, 1));

        TextView star = tv(c.pinned ? "★" : "☆", 19, c.pinned ? GOLD : Color.parseColor("#6B6B72"), tjB);
        star.setPadding(px(8), px(6), px(8), px(6));
        star.setOnClickListener(v -> { c.pinned = !c.pinned; save(); render(); });
        row.addView(star);
        TextView ed = tv("✎", 17, Color.parseColor("#7B7B83"), tjB);
        ed.setPadding(px(8), px(6), px(8), px(6));
        ed.setOnClickListener(v -> editChannel(c));
        row.addView(ed);
        TextView del = tv("✕", 17, Color.parseColor("#7B7B83"), tjB);
        del.setPadding(px(8), px(6), px(8), px(6));
        del.setOnClickListener(v -> confirmDelete(c));
        row.addView(del);
        return row;
    }

    void confirmDelete(final Channel c) {
        new AlertDialog.Builder(this, AlertDialog.THEME_DEVICE_DEFAULT_DARK)
                .setTitle("حذف القناة؟")
                .setMessage(c.label())
                .setPositiveButton("حذف", (d, w) -> {
                    c.token++;
                    channels.remove(c);
                    save();
                    render();
                })
                .setNegativeButton("إلغاء", null)
                .show();
    }

    void editChannel(final Channel c) {
        LinearLayout lay = new LinearLayout(this);
        lay.setOrientation(LinearLayout.VERTICAL);
        lay.setPadding(px(20), px(8), px(20), 0);
        lay.setLayoutDirection(View.LAYOUT_DIRECTION_RTL);
        final EditText en = new EditText(this);
        en.setText(c.label());
        en.setSingleLine(true);
        lay.addView(en, new LinearLayout.LayoutParams(-1, -2));
        final String[] reg = {c.region};
        final TextView rb = tv("", 14, GOLD, tjM);
        rb.setPadding(0, px(14), 0, px(6));
        final Runnable paint = () -> rb.setText("المنطقة: " + (reg[0].isEmpty() ? "غير محددة" : reg[0]) + " ▾");
        paint.run();
        rb.setOnClickListener(v -> pickRegion(r -> { reg[0] = r; paint.run(); }));
        lay.addView(rb, new LinearLayout.LayoutParams(-1, -2));
        new AlertDialog.Builder(this, AlertDialog.THEME_DEVICE_DEFAULT_DARK)
                .setTitle("تعديل القناة")
                .setView(lay)
                .setPositiveButton("حفظ", (d, w) -> {
                    String nn = en.getText().toString().trim();
                    if (nn.isEmpty() || nn.equals(c.src)) { c.customName = false; }
                    else { c.name = nn; c.customName = true; }
                    c.region = reg[0];
                    save();
                    render();
                })
                .setNegativeButton("إلغاء", null)
                .show();
    }

    interface StrCb { void on(String s); }

    void pickRegion(final StrCb cb) {
        final List<String> items = new ArrayList<>();
        items.add("غير محددة");
        items.addAll(regions);
        items.add("＋ منطقة جديدة…");
        new AlertDialog.Builder(this, AlertDialog.THEME_DEVICE_DEFAULT_DARK)
                .setTitle("اختر المنطقة")
                .setItems(items.toArray(new String[0]), (d, which) -> {
                    if (which == 0) cb.on("");
                    else if (which == items.size() - 1) askNewRegion(i -> cb.on(regions.get(i)));
                    else cb.on(items.get(which));
                })
                .show();
    }

    // ---------- الفحص والحفظ ----------

    void render() {
        updateRegionDrop();
        renderList();
        renderGrid();
        updateSubtitle();
    }

    void refreshAll(boolean soft) {
        pool.getQueue().clear();                       // ألغِ ما لم يبدأ من تحديث سابق
        progDone = 0;
        progTotal = channels.size();
        for (Channel c : channels) {
            c.token++;
            if (c.state != LIVE && c.state != NONE) c.state = CHECKING;   // نُبقي آخر حالة معروفة
        }
        render();
        for (Channel c : new ArrayList<>(channels)) startCheck(c, soft);
    }

    /** مسح الذاكرة المؤقتة وإعادة فحص كل شيء من الصفر (القنوات والإعدادات تبقى). */
    void resetChecks() {
        pool.getQueue().clear();
        for (Channel c : channels) {
            c.token++;
            c.state = CHECKING;
            c.thumb = null; c.url = ""; c.title = ""; c.err = "";
        }
        noEmbed.clear();
        for (String k : new ArrayList<>(previews.keySet())) destroyPreview(k);
        try { WebView w = new WebView(this); w.clearCache(true); w.destroy(); } catch (Throwable ignored) { }
        progDone = 0;
        progTotal = channels.size();
        save();
        render();
        for (Channel c : new ArrayList<>(channels)) startCheck(c, false);
        Toast.makeText(this, "تم مسح الذاكرة المؤقتة وإعادة الفحص", Toast.LENGTH_SHORT).show();
    }

    void check(Channel c) {
        c.state = CHECKING;
        render();
        startCheck(c, false);
    }

    void startCheck(final Channel c, final boolean soft) {
        final int my = ++c.token;
        final String src = c.src, resolved = c.resolved;
        final boolean wasLive = c.state == LIVE;
        pool.execute(() -> {
            if (c.token != my) return;                 // طلب قديم ألغاه تحديث أحدث
            Result res = null;
            Bitmap bmp = null;
            String err = null;
            try {
                res = lookup(src, resolved);
                if (!res.live && wasLive) {            // كانت مباشرة: نتأكد مرة ثانية قبل أن نغيّر حالتها
                    Thread.sleep(1500);
                    if (c.token != my) return;
                    res = lookup(src, resolved);
                }
                if (res.live) {
                    try {
                        byte[] raw = fetchBytes(res.thumb);
                        BitmapFactory.Options o = new BitmapFactory.Options();
                        o.inSampleSize = 2;
                        bmp = BitmapFactory.decodeByteArray(raw, 0, raw.length, o);
                    } catch (Exception ignored) { }
                }
            } catch (Exception e) {
                err = e.getMessage() == null ? "خطأ غير معروف" : e.getMessage();
            }
            final Result fr = res;
            final Bitmap fb = bmp;
            final String fe = err;
            runOnUiThread(() -> {
                if (c.token != my || !channels.contains(c)) return;
                progDone++;
                if (fe != null) {
                    if (soft && c.state != CHECKING && c.state != ERROR) { updateSubtitle(); return; } // نُبقي آخر حالة معروفة
                    c.state = ERROR;
                    c.err = fe;
                } else {
                    if (!fr.resolved.isEmpty()) c.resolved = fr.resolved;
                    if (!fr.channel.isEmpty() && !c.customName) c.name = fr.channel;
                    if (fr.live) {
                        c.state = LIVE;
                        c.title = fr.title;
                        c.url = fr.url;
                        c.thumb = fb != null ? fb : c.thumb;
                    } else {
                        c.state = NONE;
                        c.thumb = null;
                    }
                }
                save();
                render();
            });
        });
    }

    void loadChannels() {
        String saved = sp.getString("list3", null);
        if (saved == null) saved = sp.getString("list2", "@aljazeera\t\t\n");
        for (String line : saved.split("\n")) {
            if (line.trim().isEmpty()) continue;
            String[] f = line.split("\t", -1);
            Channel c = new Channel(f[0]);
            if (f.length > 1) c.name = f[1];
            if (f.length > 2) c.resolved = f[2];
            if (f.length > 3) c.region = f[3];
            if (f.length > 4) c.pinned = f[4].equals("1");
            if (f.length > 5) c.customName = f[5].equals("1");
            channels.add(c);
        }
    }

    static String clean(String s) { return s.replace('\t', ' ').replace('\n', ' '); }

    void save() {
        if (notifyMode > 0) {
            Set<String> ls = new HashSet<>(sp.getStringSet("liveSet", new HashSet<String>()));
            for (Channel c : channels) {
                String v = c.state == LIVE ? videoId(c.url) : null;
                if (v != null) ls.add(c.src + "\t" + v);
            }
            sp.edit().putStringSet("liveSet", ls).apply();
        }
        StringBuilder sb = new StringBuilder();
        for (Channel c : channels) {
            sb.append(clean(c.src)).append('\t').append(clean(c.name)).append('\t')
              .append(c.resolved).append('\t').append(clean(c.region)).append('\t')
              .append(c.pinned ? "1" : "0").append('\t').append(c.customName ? "1" : "0").append('\n');
        }
        sp.edit().putString("list3", sb.toString()).apply();
    }

    // ---------- الشبكة والتحليل ----------

    static String livePage(String a) {
        a = a.trim();
        while (a.endsWith("/")) a = a.substring(0, a.length() - 1);
        if (a.startsWith("http")) {
            int q = a.indexOf('?');
            if (q > 0) a = a.substring(0, q);
            for (String s : new String[]{"/live", "/videos", "/streams", "/featured", "/about"})
                if (a.endsWith(s)) a = a.substring(0, a.length() - s.length());
            return a + "/live";
        }
        if (a.startsWith("www.") || a.startsWith("youtube.com") || a.startsWith("m.youtube.com"))
            return livePage("https://" + a);
        if (a.startsWith("@")) return "https://www.youtube.com/" + a + "/live";
        if (a.startsWith("UC") && a.length() == 24)
            return "https://www.youtube.com/channel/" + a + "/live";
        return "https://www.youtube.com/@" + a + "/live";
    }

    static byte[] fetchBytes(String url) throws Exception {
        HttpURLConnection c = (HttpURLConnection) new URL(url).openConnection();
        c.setConnectTimeout(8000);
        c.setReadTimeout(12000);
        c.setRequestProperty("User-Agent", UA);
        c.setRequestProperty("Accept-Language", "en-US,en;q=0.9");
        c.setRequestProperty("Cookie", "CONSENT=YES+1; SOCS=CAI");
        int code = c.getResponseCode();
        if (code == 429) throw new Exception("طلبات كثيرة على يوتيوب، انتظر قليلًا ثم حدّث.");
        if (code == 404) throw new Exception("القناة غير موجودة، تأكد من الرابط.");
        if (code >= 400) throw new Exception("خطأ من يوتيوب (HTTP " + code + ")");
        try (InputStream in = c.getInputStream()) {
            ByteArrayOutputStream out = new ByteArrayOutputStream();
            byte[] buf = new byte[65536];
            int n;
            while ((n = in.read(buf)) > 0) out.write(buf, 0, n);
            return out.toByteArray();
        }
    }

    static String unescapeHtml(String s) {
        return s.replace("&amp;", "&").replace("&quot;", "\"").replace("&#39;", "'")
                .replace("&lt;", "<").replace("&gt;", ">");
    }

    static String meta(String page, String prop) {
        Matcher m = Pattern.compile("<meta property=\"" + Pattern.quote(prop)
                + "\" content=\"([^\"]*)\"").matcher(page);
        return m.find() ? unescapeHtml(m.group(1)) : null;
    }

    static final Pattern[] VIDEO_PATTERNS = {
        Pattern.compile("[?&]v=([A-Za-z0-9_-]{11})"),
        Pattern.compile("youtu\\.be/([A-Za-z0-9_-]{11})"),
        Pattern.compile("youtube\\.com/(?:shorts|live|embed)/([A-Za-z0-9_-]{11})"),
    };

    static String videoId(String s) {
        for (Pattern p : VIDEO_PATTERNS) {
            Matcher m = p.matcher(s);
            if (m.find()) return m.group(1);
        }
        return null;
    }

    /** يستخرج رابط القناة من رابط فيديو/بث. */
    static String channelFromVideo(String vid) throws Exception {
        Pattern id = Pattern.compile("\"channelId\"\\s*:\\s*\"(UC[A-Za-z0-9_-]{22})\"");
        for (int i = 0; i < 4; i++) {
            String page = new String(
                    fetchBytes("https://www.youtube.com/watch?v=" + vid), StandardCharsets.UTF_8);
            Matcher m = id.matcher(page);
            if (m.find()) return "https://www.youtube.com/channel/" + m.group(1);
            Thread.sleep(1200);
        }
        throw new Exception("تعذر استخراج القناة من هذا الرابط.");
    }

    static String jsonAfter(String page, String marker, int from) {
        int i = page.indexOf(marker, from);
        if (i < 0) return "";
        i += marker.length();
        int k = i;
        while (k < page.length() && page.charAt(k) != '"') k += page.charAt(k) == '\\' ? 2 : 1;
        String raw = page.substring(i, Math.min(k, page.length()));
        try { return (String) new org.json.JSONTokener("\"" + raw + "\"").nextValue(); }
        catch (Exception e) { return raw; }
    }

    /** تصميم بديل لصفحة المشاهدة يرجعه يوتيوب أحيانًا (بلا canonical). */
    static Result altParse(String page, String resolved) {
        int vd = page.indexOf("\"videoDetails\":{\"playerOverlayVideoDetailsRenderer\"");
        if (vd < 0) return null;
        Result r = new Result();
        r.resolved = resolved == null ? "" : resolved;
        r.channel = jsonAfter(page, "\"subtitle\":{\"runs\":[{\"text\":\"", vd);
        String seg = page.substring(vd, Math.min(page.length(), vd + 900));
        if (!seg.contains("\"liveIndicatorText\"")) return r;
        int ci = page.indexOf("\"currentVideoEndpoint\"");
        int j = ci < 0 ? -1 : page.indexOf("\"url\":\"/watch?v=", ci);
        if (j < 0 || j + 27 > page.length()) return null;
        String vid = page.substring(j + 16, j + 27);
        if (!vid.matches("[A-Za-z0-9_-]{11}")) return null;
        Matcher cm = Pattern.compile("\"channelId\":\"(UC[A-Za-z0-9_-]{22})\"").matcher(page);
        if (r.resolved.isEmpty() && cm.find()) r.resolved = "https://www.youtube.com/channel/" + cm.group(1);
        r.title = jsonAfter(page, "\"title\":{\"simpleText\":\"", vd);
        r.live = true;
        r.url = "https://www.youtube.com/watch?v=" + vid;
        r.thumb = "https://i.ytimg.com/vi/" + vid + "/maxresdefault.jpg";
        return r;
    }

    static Result lookup(String q, String resolved) throws Exception {
        String target = q;
        if (resolved != null && !resolved.isEmpty()) {
            target = resolved;
        } else {
            String vid = videoId(q);
            if (vid != null) {
                resolved = channelFromVideo(vid);
                target = resolved;
            }
        }
        String page = null, url = "";
        final long t0 = System.currentTimeMillis();
        Pattern canon = Pattern.compile("<link rel=\"canonical\" href=\"([^\"]+)\"");
        for (int i = 0; i < 6 && System.currentTimeMillis() - t0 < 25000; i++) {
            page = new String(fetchBytes(livePage(target)), StandardCharsets.UTF_8);
            Matcher m = canon.matcher(page);
            url = m.find() ? unescapeHtml(m.group(1)) : "";
            if (url.startsWith("http")) break;
            url = "";
            Result alt = altParse(page, resolved);
            if (alt != null) return alt;
            Thread.sleep(1200);
        }
        if (url.isEmpty()) throw new Exception("تعذر التحقق الآن، حاول مرة أخرى.");
        Result r = new Result();
        r.resolved = resolved == null ? "" : resolved;
        String ogTitle = meta(page, "og:title");
        boolean isWatch = url.contains("watch?v=");
        boolean liveNow = isWatch
                && Pattern.compile("\"isLiveNow\"\\s*:\\s*true").matcher(page).find();
        if (!liveNow) {
            r.live = false;
            if (!isWatch && ogTitle != null) r.channel = ogTitle;
            return r;
        }
        String vid = url.substring(url.indexOf("watch?v=") + 8);
        if (vid.contains("&")) vid = vid.substring(0, vid.indexOf('&'));
        Matcher o = Pattern.compile("\"ownerChannelName\"\\s*:\\s*\"((?:[^\"\\\\]|\\\\.)*)\"").matcher(page);
        if (o.find()) {
            try {
                r.channel = (String) new org.json.JSONTokener("\"" + o.group(1) + "\"").nextValue();
            } catch (Exception e) {
                r.channel = o.group(1);
            }
        }
        String thumb = meta(page, "og:image");
        if (thumb == null) thumb = "https://i.ytimg.com/vi/" + vid + "/maxresdefault.jpg";
        if (thumb.contains("?")) thumb = thumb.substring(0, thumb.indexOf('?'));
        r.live = true;
        r.thumb = thumb;
        r.title = ogTitle == null ? "" : ogTitle;
        r.url = "https://www.youtube.com/watch?v=" + vid;
        return r;
    }
}
