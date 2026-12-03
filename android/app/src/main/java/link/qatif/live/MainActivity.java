package link.qatif.live;

import android.app.Activity;
import android.content.Intent;
import android.content.SharedPreferences;
import android.graphics.Bitmap;
import android.graphics.BitmapFactory;
import android.graphics.Color;
import android.graphics.drawable.GradientDrawable;
import android.net.Uri;
import android.os.Bundle;
import android.text.InputType;
import android.view.Gravity;
import android.view.View;
import android.widget.Button;
import android.widget.EditText;
import android.widget.ImageView;
import android.widget.LinearLayout;
import android.widget.ScrollView;
import android.widget.TextView;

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
    static final String UA = "Mozilla/5.0 (Linux; Android 14) AppleWebKit/537.36 "
            + "(KHTML, like Gecko) Chrome/124.0 Mobile Safari/537.36";
    static final String NO_LIVE = "📴 لا يوجد بث";

    final ExecutorService pool = Executors.newFixedThreadPool(3);
    final List<String> sources = new ArrayList<>();
    final List<Row> rows = new ArrayList<>();
    LinearLayout listBox;
    EditText input;
    SharedPreferences sp;
    float dp;

    /** نتيجة فحص قناة. */
    static class Result {
        boolean live;
        String channel = "", title = "", url = "", thumb = "";
    }

    /** عناصر واجهة صف قناة واحدة. */
    class Row {
        String src;
        LinearLayout card;
        TextView name, status, title, link;
        ImageView image;
        int token; // لتجاهل نتائج فحص قديمة
    }

    @Override
    protected void onCreate(Bundle b) {
        super.onCreate(b);
        dp = getResources().getDisplayMetrics().density;
        sp = getSharedPreferences("s", MODE_PRIVATE);
        int p = (int) (16 * dp);

        LinearLayout root = new LinearLayout(this);
        root.setOrientation(LinearLayout.VERTICAL);
        root.setPadding(p, p * 2, p, p);
        root.setLayoutDirection(View.LAYOUT_DIRECTION_RTL);

        TextView head = new TextView(this);
        head.setText("🔴 فاحص البث المباشر");
        head.setTextSize(22);
        head.setTextColor(Color.BLACK);
        root.addView(head);

        input = new EditText(this);
        input.setHint("الصق رابط القناة أو @اسم_القناة");
        input.setSingleLine(true);
        input.setInputType(InputType.TYPE_CLASS_TEXT | InputType.TYPE_TEXT_VARIATION_URI);
        root.addView(input);

        LinearLayout bar = new LinearLayout(this);
        bar.setOrientation(LinearLayout.HORIZONTAL);
        Button add = new Button(this);
        add.setText("إضافة");
        add.setOnClickListener(v -> addFromInput());
        Button all = new Button(this);
        all.setText("تحديث الكل");
        all.setOnClickListener(v -> checkAll());
        bar.addView(add, new LinearLayout.LayoutParams(0, -2, 1));
        bar.addView(all, new LinearLayout.LayoutParams(0, -2, 1));
        root.addView(bar);

        listBox = new LinearLayout(this);
        listBox.setOrientation(LinearLayout.VERTICAL);
        root.addView(listBox);

        ScrollView sv = new ScrollView(this);
        sv.addView(root);
        setContentView(sv);

        String saved = sp.getString("list", "@aljazeera");
        for (String s : saved.split("\n")) if (!s.trim().isEmpty()) sources.add(s.trim());
        for (String s : sources) listBox.addView(makeRow(s).card);
        checkAll();
    }

    void save() {
        StringBuilder sb = new StringBuilder();
        for (String s : sources) sb.append(s).append('\n');
        sp.edit().putString("list", sb.toString()).apply();
    }

    void addFromInput() {
        String q = input.getText().toString().trim();
        if (q.isEmpty()) return;
        input.setText("");
        for (String s : sources) {
            if (s.equalsIgnoreCase(q)) return;
        }
        sources.add(q);
        save();
        Row r = makeRow(q);
        listBox.addView(r.card);
        check(r);
    }

    Row makeRow(String src) {
        final Row r = new Row();
        r.src = src;
        int p = (int) (12 * dp);
        r.card = new LinearLayout(this);
        r.card.setOrientation(LinearLayout.VERTICAL);
        r.card.setPadding(p, p, p, p);
        GradientDrawable bg = new GradientDrawable();
        bg.setColor(Color.parseColor("#f3f4f6"));
        bg.setCornerRadius(12 * dp);
        r.card.setBackground(bg);
        LinearLayout.LayoutParams lp = new LinearLayout.LayoutParams(-1, -2);
        lp.topMargin = (int) (10 * dp);
        r.card.setLayoutParams(lp);

        LinearLayout top = new LinearLayout(this);
        top.setOrientation(LinearLayout.HORIZONTAL);
        r.name = new TextView(this);
        r.name.setText(src);
        r.name.setTextSize(18);
        r.name.setTextColor(Color.BLACK);
        top.addView(r.name, new LinearLayout.LayoutParams(0, -2, 1));
        TextView del = new TextView(this);
        del.setText("✕ حذف");
        del.setTextColor(Color.parseColor("#b91c1c"));
        del.setPadding(p, 0, 0, 0);
        del.setOnClickListener(v -> {
            sources.remove(r.src);
            rows.remove(r);
            listBox.removeView(r.card);
            r.token++;
            save();
        });
        top.addView(del);
        r.card.addView(top);

        r.status = new TextView(this);
        r.status.setTextSize(16);
        r.status.setPadding(0, (int) (6 * dp), 0, (int) (6 * dp));
        r.card.addView(r.status);

        r.image = new ImageView(this);
        r.image.setAdjustViewBounds(true);
        r.image.setVisibility(View.GONE);
        r.card.addView(r.image);

        r.title = new TextView(this);
        r.title.setTextSize(15);
        r.title.setVisibility(View.GONE);
        r.card.addView(r.title);

        r.link = new TextView(this);
        r.link.setTextSize(14);
        r.link.setTextColor(Color.parseColor("#1a56db"));
        r.link.setVisibility(View.GONE);
        r.card.addView(r.link);

        rows.add(r);
        return r;
    }

    void checkAll() {
        for (Row r : new ArrayList<>(rows)) check(r);
    }

    void check(final Row r) {
        final int my = ++r.token;
        r.status.setText("⏳ جارٍ الفحص…");
        r.image.setVisibility(View.GONE);
        r.title.setVisibility(View.GONE);
        r.link.setVisibility(View.GONE);
        pool.execute(() -> {
            Result res = null;
            Bitmap bmp = null;
            String err = null;
            try {
                res = lookup(r.src);
                if (res.live) {
                    try {
                        byte[] raw = fetchBytes(res.thumb);
                        bmp = BitmapFactory.decodeByteArray(raw, 0, raw.length);
                    } catch (Exception ignored) { }
                }
            } catch (Exception e) {
                err = e.getMessage();
            }
            final Result fr = res;
            final Bitmap fb = bmp;
            final String fe = err;
            runOnUiThread(() -> {
                if (r.token != my) return;
                if (fe != null) {
                    r.status.setText("❌ " + fe);
                } else if (!fr.live) {
                    if (!fr.channel.isEmpty()) r.name.setText(fr.channel);
                    r.status.setText(NO_LIVE);
                } else {
                    if (!fr.channel.isEmpty()) r.name.setText(fr.channel);
                    r.status.setText("🔴 بث مباشر الآن");
                    if (fb != null) {
                        r.image.setImageBitmap(fb);
                        r.image.setVisibility(View.VISIBLE);
                    }
                    r.title.setText(fr.title);
                    r.title.setVisibility(View.VISIBLE);
                    r.link.setText(fr.url);
                    r.link.setVisibility(View.VISIBLE);
                    r.link.setOnClickListener(v -> startActivity(
                            new Intent(Intent.ACTION_VIEW, Uri.parse(fr.url))));
                }
            });
        });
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

    static Result lookup(String q) throws Exception {
        String page = null, url = "";
        Pattern canon = Pattern.compile("<link rel=\"canonical\" href=\"([^\"]+)\"");
        for (int i = 0; i < 6; i++) {
            page = new String(fetchBytes(livePage(q)), StandardCharsets.UTF_8);
            Matcher m = canon.matcher(page);
            url = m.find() ? unescapeHtml(m.group(1)) : "";
            if (url.startsWith("http")) break;
            url = "";
        }
        if (url.isEmpty()) throw new Exception("تعذر التحقق الآن، حاول مرة أخرى.");
        Result r = new Result();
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
