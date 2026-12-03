package link.qatif.live;

import android.app.Activity;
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
import android.os.Bundle;
import android.text.InputType;
import android.text.TextUtils;
import android.util.TypedValue;
import android.view.Gravity;
import android.view.View;
import android.view.inputmethod.InputMethodManager;
import android.widget.EditText;
import android.widget.FrameLayout;
import android.widget.ImageView;
import android.widget.LinearLayout;
import android.widget.ScrollView;
import android.widget.TextView;
import android.widget.Toast;

import java.io.ByteArrayOutputStream;
import java.io.InputStream;
import java.net.HttpURLConnection;
import java.net.URL;
import java.nio.charset.StandardCharsets;
import java.util.ArrayList;
import java.util.List;
import java.util.concurrent.ExecutorService;
import java.util.concurrent.Executors;
import java.util.regex.Matcher;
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

    final ExecutorService pool = Executors.newFixedThreadPool(3);
    final List<Channel> channels = new ArrayList<>();
    SharedPreferences sp;
    float dp;
    int screenW;
    Typeface cairoB, cairoM, tjR, tjM, tjB;

    LinearLayout listBox, gridBox;
    ScrollView page1, page2;
    EditText input;
    TextView subtitle, tabLabel1, tabLabel2, tabIcon1, tabIcon2;
    View tabBar1, tabBar2;
    TextView[] modeBtns = new TextView[3];
    int tab = 0;
    int mode = 1; // 0 صغيرة، 1 وسط، 2 كبيرة

    /** نتيجة فحص قناة. */
    static class Result {
        boolean live;
        String channel = "", title = "", url = "", thumb = "", resolved = "";
    }

    static class Channel {
        String src, name = "", resolved = "";
        int state = CHECKING;
        String err = "", title = "", url = "";
        Bitmap thumb;
        int token;
        Channel(String s) { src = s; }
        String label() { return name.isEmpty() ? src : name; }
    }

    int px(float v) { return (int) (v * dp + 0.5f); }

    TextView tv(String s, float sp, int color, Typeface tf) {
        TextView t = new TextView(this);
        t.setText(s);
        t.setTextSize(TypedValue.COMPLEX_UNIT_SP, sp);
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
        dp = getResources().getDisplayMetrics().density;
        screenW = getResources().getDisplayMetrics().widthPixels;
        sp = getSharedPreferences("s", MODE_PRIVATE);
        cairoB = Typeface.createFromAsset(getAssets(), "fonts/Cairo-800.ttf");
        cairoM = Typeface.createFromAsset(getAssets(), "fonts/Cairo-600.ttf");
        tjR = Typeface.createFromAsset(getAssets(), "fonts/Tajawal-400.ttf");
        tjM = Typeface.createFromAsset(getAssets(), "fonts/Tajawal-500.ttf");
        tjB = Typeface.createFromAsset(getAssets(), "fonts/Tajawal-700.ttf");
        mode = sp.getInt("mode", 1);
        getWindow().setStatusBarColor(Color.parseColor("#2B050C"));
        getWindow().setNavigationBarColor(Color.parseColor("#101013"));

        LinearLayout root = new LinearLayout(this);
        root.setOrientation(LinearLayout.VERTICAL);
        root.setBackgroundColor(BG);
        root.setLayoutDirection(View.LAYOUT_DIRECTION_RTL);

        // الترويسة
        LinearLayout head = new LinearLayout(this);
        head.setOrientation(LinearLayout.VERTICAL);
        head.setPadding(px(18), px(14), px(18), px(14));
        GradientDrawable hg = new GradientDrawable(GradientDrawable.Orientation.TOP_BOTTOM,
                new int[]{Color.parseColor("#2B050C"), BG});
        head.setBackground(hg);
        head.addView(tv("تطبيق البث الحسيني", 22, TXT, cairoB));
        subtitle = tv("", 12, GOLD, tjM);
        subtitle.setPadding(0, px(4), 0, 0);
        head.addView(subtitle);
        root.addView(head);

        // المحتوى
        FrameLayout content = new FrameLayout(this);
        page1 = new ScrollView(this);
        page2 = new ScrollView(this);
        page1.addView(buildTab1());
        page2.addView(buildTab2());
        content.addView(page1);
        content.addView(page2);
        root.addView(content, new LinearLayout.LayoutParams(-1, 0, 1));

        // شريط التبويبات
        LinearLayout bar = new LinearLayout(this);
        bar.setOrientation(LinearLayout.HORIZONTAL);
        bar.setBackgroundColor(Color.parseColor("#101013"));
        bar.addView(makeTab(0, "＋", "القنوات"), new LinearLayout.LayoutParams(0, px(62), 1));
        bar.addView(makeTab(1, "▶", "البث"), new LinearLayout.LayoutParams(0, px(62), 1));
        root.addView(bar);

        setContentView(root);

        String saved = sp.getString("list2", "@aljazeera\t\t\n");
        for (String line : saved.split("\n")) {
            if (line.trim().isEmpty()) continue;
            String[] f = line.split("\t", -1);
            Channel c = new Channel(f[0]);
            if (f.length > 1) c.name = f[1];
            if (f.length > 2) c.resolved = f[2];
            channels.add(c);
        }
        showTab(0);
        refreshAll();
    }

    // ---------- التبويبات ----------

    View makeTab(final int idx, String icon, String label) {
        FrameLayout f = new FrameLayout(this);
        LinearLayout col = new LinearLayout(this);
        col.setOrientation(LinearLayout.VERTICAL);
        col.setGravity(Gravity.CENTER);
        TextView ic = tv(icon, 19, MUT, tjB);
        TextView lb = tv(label, 12, MUT, tjM);
        lb.setPadding(0, px(3), 0, 0);
        col.addView(ic);
        col.addView(lb);
        f.addView(col, new FrameLayout.LayoutParams(-1, -1));
        View ind = new View(this);
        ind.setBackground(box(RED2, 2, 0));
        FrameLayout.LayoutParams ilp = new FrameLayout.LayoutParams(px(44), px(3), Gravity.TOP | Gravity.CENTER_HORIZONTAL);
        f.addView(ind, ilp);
        f.setOnClickListener(v -> showTab(idx));
        if (idx == 0) { tabIcon1 = ic; tabLabel1 = lb; tabBar1 = ind; }
        else { tabIcon2 = ic; tabLabel2 = lb; tabBar2 = ind; }
        return f;
    }

    void showTab(int t) {
        tab = t;
        page1.setVisibility(t == 0 ? View.VISIBLE : View.GONE);
        page2.setVisibility(t == 1 ? View.VISIBLE : View.GONE);
        int c1 = t == 0 ? GOLD : MUT, c2 = t == 1 ? GOLD : MUT;
        tabIcon1.setTextColor(c1); tabLabel1.setTextColor(c1);
        tabIcon2.setTextColor(c2); tabLabel2.setTextColor(c2);
        tabBar1.setVisibility(t == 0 ? View.VISIBLE : View.INVISIBLE);
        tabBar2.setVisibility(t == 1 ? View.VISIBLE : View.INVISIBLE);
        updateSubtitle();
        if (t == 0) hideKeyboard();
    }

    void hideKeyboard() {
        InputMethodManager im = (InputMethodManager) getSystemService(Context.INPUT_METHOD_SERVICE);
        if (im != null && input != null) im.hideSoftInputFromWindow(input.getWindowToken(), 0);
    }

    void updateSubtitle() {
        if (tab == 0) {
            subtitle.setText("إدارة القنوات");
        } else {
            int live = 0;
            for (Channel c : channels) if (c.state == LIVE) live++;
            subtitle.setText("البث المباشر الآن · " + live + " من " + channels.size());
        }
    }

    // ---------- التبويب الأول: إضافة القنوات ----------

    View buildTab1() {
        LinearLayout box = new LinearLayout(this);
        box.setOrientation(LinearLayout.VERTICAL);
        box.setPadding(px(16), px(14), px(16), px(24));

        LinearLayout add = new LinearLayout(this);
        add.setOrientation(LinearLayout.HORIZONTAL);
        add.setGravity(Gravity.CENTER_VERTICAL);
        add.setPadding(px(10), px(8), px(8), px(8));
        add.setBackground(box(CARD, 14, LINE));

        input = new EditText(this);
        input.setHint("الصق أي رابط يوتيوب هنا…");
        input.setHintTextColor(MUT);
        input.setTextColor(TXT);
        input.setTypeface(tjR);
        input.setTextSize(TypedValue.COMPLEX_UNIT_SP, 14);
        input.setSingleLine(true);
        input.setBackground(null);
        input.setInputType(InputType.TYPE_CLASS_TEXT | InputType.TYPE_TEXT_VARIATION_URI);
        add.addView(input, new LinearLayout.LayoutParams(0, -2, 1));

        TextView btn = tv("إضافة", 14, Color.WHITE, tjB);
        btn.setGravity(Gravity.CENTER);
        btn.setPadding(px(18), px(10), px(18), px(10));
        btn.setBackground(box(RED, 10, 0));
        btn.setOnClickListener(v -> addFromInput());
        add.addView(btn);
        box.addView(add);

        TextView lbl = tv("القنوات المضافة", 12, MUT, tjM);
        lbl.setPadding(px(4), px(18), 0, px(8));
        lbl.setTag("lbl");
        box.addView(lbl);

        listBox = new LinearLayout(this);
        listBox.setOrientation(LinearLayout.VERTICAL);
        box.addView(listBox);
        return box;
    }

    void addFromInput() {
        String q = input.getText().toString().trim();
        if (q.isEmpty()) return;
        for (Channel c : channels) {
            if (c.src.equalsIgnoreCase(q)) {
                Toast.makeText(this, "هذه القناة مضافة مسبقًا", Toast.LENGTH_SHORT).show();
                return;
            }
        }
        input.setText("");
        hideKeyboard();
        Channel c = new Channel(q);
        channels.add(c);
        save();
        check(c);
    }

    void renderList() {
        listBox.removeAllViews();
        if (channels.isEmpty()) {
            TextView e = tv("لم تُضف أي قناة بعد.\nالصق رابطًا في الخانة أعلاه.", 14, MUT, tjR);
            e.setGravity(Gravity.CENTER);
            e.setPadding(0, px(40), 0, 0);
            listBox.addView(e, new LinearLayout.LayoutParams(-1, -2));
            return;
        }
        for (final Channel c : channels) listBox.addView(makeRow(c));
    }

    View makeRow(final Channel c) {
        LinearLayout row = new LinearLayout(this);
        row.setOrientation(LinearLayout.HORIZONTAL);
        row.setGravity(Gravity.CENTER_VERTICAL);
        row.setPadding(px(12), px(12), px(12), px(12));
        row.setBackground(box(CARD, 14, LINE));
        LinearLayout.LayoutParams lp = new LinearLayout.LayoutParams(-1, -2);
        lp.bottomMargin = px(10);
        row.setLayoutParams(lp);

        String name = c.label();
        String letter = name.replaceAll("^[@\\s]+", "");
        letter = letter.isEmpty() ? "؟" : letter.substring(0, letter.offsetByCodePoints(0, 1));
        TextView av = tv(letter, 18, GOLD, cairoB);
        av.setGravity(Gravity.CENTER);
        GradientDrawable ag = new GradientDrawable(GradientDrawable.Orientation.TL_BR,
                new int[]{RED, Color.parseColor("#4A0912")});
        ag.setShape(GradientDrawable.OVAL);
        av.setBackground(ag);
        row.addView(av, new LinearLayout.LayoutParams(px(44), px(44)));

        LinearLayout mid = new LinearLayout(this);
        mid.setOrientation(LinearLayout.VERTICAL);
        mid.setPadding(px(12), 0, px(8), 0);
        TextView nm = tv(name, 15, TXT, cairoM);
        nm.setSingleLine(true);
        nm.setEllipsize(TextUtils.TruncateAt.END);
        mid.addView(nm);
        TextView sub;
        if (c.state == LIVE) {
            sub = tv("● " + c.url, 12, Color.parseColor("#6AA7FF"), tjR);
            sub.setTextDirection(View.TEXT_DIRECTION_LTR);
            sub.setOnClickListener(v -> open(c.url));
        } else if (c.state == NONE) {
            sub = tv("لا يوجد بث حاليا", 12, MUT, tjR);
        } else if (c.state == ERROR) {
            sub = tv("⚠ " + c.err, 12, Color.parseColor("#F59E0B"), tjR);
        } else {
            sub = tv("جارٍ الفحص…", 12, MUT, tjR);
        }
        sub.setSingleLine(true);
        sub.setEllipsize(TextUtils.TruncateAt.END);
        sub.setPadding(0, px(3), 0, 0);
        mid.addView(sub);
        row.addView(mid, new LinearLayout.LayoutParams(0, -2, 1));

        TextView del = tv("✕", 18, Color.parseColor("#6B6B72"), tjB);
        del.setPadding(px(10), px(6), px(6), px(6));
        del.setOnClickListener(v -> {
            c.token++;
            channels.remove(c);
            save();
            render();
        });
        row.addView(del);
        return row;
    }

    void open(String url) {
        startActivity(new Intent(Intent.ACTION_VIEW, Uri.parse(url)));
    }

    // ---------- التبويب الثاني: شاشة البث ----------

    View buildTab2() {
        LinearLayout box = new LinearLayout(this);
        box.setOrientation(LinearLayout.VERTICAL);
        box.setPadding(px(16), px(12), px(16), px(24));

        LinearLayout opt = new LinearLayout(this);
        opt.setOrientation(LinearLayout.HORIZONTAL);
        opt.setGravity(Gravity.CENTER_VERTICAL);

        LinearLayout seg = new LinearLayout(this);
        seg.setOrientation(LinearLayout.HORIZONTAL);
        seg.setBackground(box(CARD, 12, LINE));
        seg.setPadding(px(3), px(3), px(3), px(3));
        String[] names = {"صغيرة", "وسط", "كبيرة"};
        for (int i = 0; i < 3; i++) {
            final int m = i;
            TextView t = tv(names[i], 13, MUT, tjM);
            t.setGravity(Gravity.CENTER);
            t.setPadding(px(14), px(7), px(14), px(7));
            t.setOnClickListener(v -> { mode = m; sp.edit().putInt("mode", m).apply(); renderGrid(); });
            modeBtns[i] = t;
            seg.addView(t);
        }
        opt.addView(seg);
        View sp1 = new View(this);
        opt.addView(sp1, new LinearLayout.LayoutParams(0, 1, 1));
        TextView ref = tv("⟳ تحديث", 13, Color.WHITE, tjB);
        ref.setPadding(px(14), px(9), px(14), px(9));
        ref.setBackground(box(RED, 12, 0));
        ref.setOnClickListener(v -> refreshAll());
        opt.addView(ref);
        box.addView(opt);

        gridBox = new LinearLayout(this);
        gridBox.setOrientation(LinearLayout.VERTICAL);
        gridBox.setPadding(0, px(14), 0, 0);
        box.addView(gridBox);
        return box;
    }

    void renderGrid() {
        for (int i = 0; i < 3; i++) {
            boolean on = i == mode;
            modeBtns[i].setTextColor(on ? Color.BLACK : MUT);
            modeBtns[i].setBackground(on ? box(GOLD, 9, 0) : null);
        }
        gridBox.removeAllViews();
        if (channels.isEmpty()) {
            TextView e = tv("أضف قنوات من تبويب «القنوات» لتظهر هنا.", 14, MUT, tjR);
            e.setGravity(Gravity.CENTER);
            e.setPadding(0, px(40), 0, 0);
            gridBox.addView(e, new LinearLayout.LayoutParams(-1, -2));
            return;
        }
        int cols = mode == 0 ? 3 : (mode == 1 ? 2 : 1);
        int gap = px(10);
        int avail = screenW - px(32);
        int w = (avail - gap * (cols - 1)) / cols;
        int h = w * 9 / 16;
        LinearLayout row = null;
        for (int i = 0; i < channels.size(); i++) {
            if (i % cols == 0) {
                row = new LinearLayout(this);
                row.setOrientation(LinearLayout.HORIZONTAL);
                LinearLayout.LayoutParams rl = new LinearLayout.LayoutParams(-1, -2);
                rl.bottomMargin = gap;
                gridBox.addView(row, rl);
            }
            LinearLayout.LayoutParams tl = new LinearLayout.LayoutParams(w, h);
            tl.setMarginEnd(gap);
            row.addView(makeTile(channels.get(i), w, h), tl);
        }
    }

    /** أحجام الخط والأيقونة حسب نمط العرض. */
    float nameSp() { return mode == 0 ? 10.5f : (mode == 1 ? 13 : 16); }

    View makeTile(final Channel c, int w, int h) {
        FrameLayout f = new FrameLayout(this);
        f.setBackground(box(Color.BLACK, mode == 0 ? 10 : 14, LINE));
        f.setClipToOutline(true);

        boolean live = c.state == LIVE;
        if (live) {
            ImageView iv = new ImageView(this);
            iv.setScaleType(ImageView.ScaleType.CENTER_CROP);
            if (c.thumb != null) iv.setImageBitmap(c.thumb);
            else iv.setBackgroundColor(Color.parseColor("#14233A"));
            f.addView(iv, new FrameLayout.LayoutParams(-1, -1));

            View shade = new View(this);
            shade.setBackground(new GradientDrawable(GradientDrawable.Orientation.BOTTOM_TOP,
                    new int[]{Color.parseColor("#E6000000"), Color.TRANSPARENT}));
            f.addView(shade, new FrameLayout.LayoutParams(-1, h * 3 / 5, Gravity.BOTTOM));

            TextView badge = tv(mode == 0 ? "●" : "● مباشر", mode == 0 ? 9 : 11, Color.WHITE, tjB);
            badge.setPadding(px(mode == 0 ? 6 : 9), px(3), px(mode == 0 ? 6 : 9), px(3));
            badge.setBackground(box(RED2, 20, 0));
            FrameLayout.LayoutParams bl = new FrameLayout.LayoutParams(-2, -2, Gravity.TOP | Gravity.RIGHT);
            bl.setMargins(px(7), px(7), px(7), px(7));
            f.addView(badge, bl);

            LinearLayout cap = new LinearLayout(this);
            cap.setOrientation(LinearLayout.VERTICAL);
            cap.setPadding(px(9), 0, px(9), px(7));
            TextView nm = tv(c.label(), nameSp(), Color.WHITE, cairoM);
            nm.setSingleLine(true);
            nm.setEllipsize(TextUtils.TruncateAt.END);
            cap.addView(nm);
            if (mode > 0 && !c.title.isEmpty()) {
                TextView ti = tv(c.title, mode == 1 ? 10.5f : 12.5f, Color.parseColor("#D8D8D8"), tjR);
                ti.setSingleLine(true);
                ti.setEllipsize(TextUtils.TruncateAt.END);
                cap.addView(ti);
            }
            f.addView(cap, new FrameLayout.LayoutParams(-1, -2, Gravity.BOTTOM));
            f.setOnClickListener(v -> open(c.url));
        } else {
            LinearLayout mid = new LinearLayout(this);
            mid.setOrientation(LinearLayout.VERTICAL);
            mid.setGravity(Gravity.CENTER);
            int icon = mode == 0 ? 24 : (mode == 1 ? 38 : 52);
            mid.addView(new NoSignalView(this), new LinearLayout.LayoutParams(px(icon), px(icon)));
            String msg = c.state == CHECKING ? "جارٍ الفحص…"
                    : (c.state == ERROR ? "تعذر الفحص · اضغط للإعادة" : "لا يوجد بث");
            if (mode == 0 && c.state == ERROR) msg = "تعذر الفحص";
            TextView m = tv(msg, mode == 0 ? 10 : (mode == 1 ? 12 : 14),
                    c.state == ERROR ? Color.parseColor("#F59E0B") : Color.parseColor("#8A8A92"), tjM);
            m.setGravity(Gravity.CENTER);
            m.setPadding(0, px(mode == 0 ? 3 : 6), 0, 0);
            mid.addView(m);
            f.addView(mid, new FrameLayout.LayoutParams(-1, -1, Gravity.CENTER));

            TextView nm = tv(c.label(), nameSp(), Color.parseColor("#B5B5BA"), cairoM);
            nm.setSingleLine(true);
            nm.setEllipsize(TextUtils.TruncateAt.END);
            nm.setPadding(px(9), 0, px(9), px(7));
            f.addView(nm, new FrameLayout.LayoutParams(-1, -2, Gravity.BOTTOM));
            if (c.state == ERROR) f.setOnClickListener(v -> check(c));
        }
        return f;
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

    // ---------- الفحص والحفظ ----------

    void render() {
        TextView lbl = (TextView) ((LinearLayout) listBox.getParent()).findViewWithTag("lbl");
        if (lbl != null) lbl.setText("القنوات المضافة (" + channels.size() + ")");
        renderList();
        renderGrid();
        updateSubtitle();
    }

    void refreshAll() {
        for (Channel c : channels) { c.state = CHECKING; c.token++; }
        render();
        for (Channel c : new ArrayList<>(channels)) startCheck(c);
    }

    void check(Channel c) {
        c.state = CHECKING;
        render();
        startCheck(c);
    }

    void startCheck(final Channel c) {
        final int my = ++c.token;
        final String src = c.src, resolved = c.resolved;
        pool.execute(() -> {
            Result res = null;
            Bitmap bmp = null;
            String err = null;
            try {
                res = lookup(src, resolved);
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
                if (fe != null) {
                    c.state = ERROR;
                    c.err = fe;
                } else {
                    if (!fr.resolved.isEmpty()) c.resolved = fr.resolved;
                    if (!fr.channel.isEmpty()) c.name = fr.channel;
                    if (fr.live) {
                        c.state = LIVE;
                        c.title = fr.title;
                        c.url = fr.url;
                        c.thumb = fb;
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

    void save() {
        StringBuilder sb = new StringBuilder();
        for (Channel c : channels) {
            sb.append(c.src.replace('\t', ' ').replace('\n', ' ')).append('\t')
              .append(c.name.replace('\t', ' ').replace('\n', ' ')).append('\t')
              .append(c.resolved).append('\n');
        }
        sp.edit().putString("list2", sb.toString()).apply();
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
        c.setConnectTimeout(15000);
        c.setReadTimeout(25000);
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
        Pattern canon = Pattern.compile("<link rel=\"canonical\" href=\"([^\"]+)\"");
        for (int i = 0; i < 6; i++) {
            page = new String(fetchBytes(livePage(target)), StandardCharsets.UTF_8);
            Matcher m = canon.matcher(page);
            url = m.find() ? unescapeHtml(m.group(1)) : "";
            if (url.startsWith("http")) break;
            url = "";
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
