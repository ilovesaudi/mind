package link.qatif.live;

import android.app.Activity;
import android.content.Intent;
import android.content.SharedPreferences;
import android.graphics.Bitmap;
import android.graphics.BitmapFactory;
import android.graphics.Color;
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
import java.util.regex.Matcher;
import java.util.regex.Pattern;

public class MainActivity extends Activity {
    static final String UA = "Mozilla/5.0 (Linux; Android 14) AppleWebKit/537.36 "
            + "(KHTML, like Gecko) Chrome/124.0 Mobile Safari/537.36";

    EditText input;
    Button button;
    TextView status, channelView, titleView, linkView;
    ImageView image;

    @Override
    protected void onCreate(Bundle b) {
        super.onCreate(b);
        int p = (int) (16 * getResources().getDisplayMetrics().density);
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
        input.setHint("@aljazeera أو رابط القناة");
        input.setSingleLine(true);
        input.setInputType(InputType.TYPE_CLASS_TEXT | InputType.TYPE_TEXT_VARIATION_URI);
        SharedPreferences sp = getSharedPreferences("s", MODE_PRIVATE);
        input.setText(sp.getString("last", "@aljazeera"));
        root.addView(input);

        button = new Button(this);
        button.setText("فحص");
        button.setOnClickListener(v -> check());
        root.addView(button);

        status = new TextView(this);
        status.setTextSize(18);
        status.setGravity(Gravity.CENTER);
        status.setPadding(0, p, 0, p);
        root.addView(status);

        image = new ImageView(this);
        image.setAdjustViewBounds(true);
        root.addView(image);

        channelView = new TextView(this);
        channelView.setTextSize(20);
        channelView.setTextColor(Color.BLACK);
        root.addView(channelView);

        titleView = new TextView(this);
        titleView.setTextSize(16);
        root.addView(titleView);

        linkView = new TextView(this);
        linkView.setTextSize(15);
        linkView.setTextColor(Color.parseColor("#1a56db"));
        linkView.setTextIsSelectable(false);
        root.addView(linkView);

        ScrollView sv = new ScrollView(this);
        sv.addView(root);
        setContentView(sv);
    }

    void clear() {
        image.setImageDrawable(null);
        channelView.setText("");
        titleView.setText("");
        linkView.setText("");
        linkView.setOnClickListener(null);
    }

    void check() {
        final String q = input.getText().toString().trim();
        if (q.isEmpty()) return;
        getSharedPreferences("s", MODE_PRIVATE).edit().putString("last", q).apply();
        button.setEnabled(false);
        clear();
        status.setText("جارٍ الفحص…");
        new Thread(() -> {
            String err = null;
            String[] info = null;
            Bitmap bmp = null;
            try {
                info = lookup(q);
                if (info != null) {
                    try {
                        byte[] raw = fetchBytes(info[3]);
                        bmp = BitmapFactory.decodeByteArray(raw, 0, raw.length);
                    } catch (Exception ignored) { }
                }
            } catch (Exception e) {
                err = e.getMessage();
            }
            final String fErr = err;
            final String[] fInfo = info;
            final Bitmap fBmp = bmp;
            runOnUiThread(() -> {
                button.setEnabled(true);
                if (fErr != null) {
                    status.setText("❌ " + fErr);
                } else if (fInfo == null) {
                    status.setText("📴 لا يوجد بث حاليا");
                } else {
                    status.setText("🔴 البث المباشر متاح الآن");
                    if (fBmp != null) image.setImageBitmap(fBmp);
                    channelView.setText(fInfo[0]);
                    titleView.setText(fInfo[1]);
                    linkView.setText(fInfo[2]);
                    linkView.setOnClickListener(v -> startActivity(
                            new Intent(Intent.ACTION_VIEW, Uri.parse(fInfo[2]))));
                }
            });
        }).start();
    }

    static String livePage(String a) {
        a = a.trim();
        while (a.endsWith("/")) a = a.substring(0, a.length() - 1);
        if (a.startsWith("http")) {
            for (String s : new String[]{"/live", "/videos", "/streams", "/featured"})
                if (a.endsWith(s)) a = a.substring(0, a.length() - s.length());
            return a + "/live";
        }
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
        if (code == 404) throw new Exception("لم يتم العثور على القناة، تأكد من الاسم أو الرابط.");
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

    /** يرجع {القناة، العنوان، الرابط، الصورة} أو null إذا لا يوجد بث. */
    static String[] lookup(String q) throws Exception {
        String page = null, url = "";
        Pattern canon = Pattern.compile("<link rel=\"canonical\" href=\"([^\"]+)\"");
        for (int i = 0; i < 6; i++) {
            page = new String(fetchBytes(livePage(q)), StandardCharsets.UTF_8);
            Matcher m = canon.matcher(page);
            url = m.find() ? unescapeHtml(m.group(1)) : "";
            if (url.startsWith("http")) break;
            url = "";
        }
        if (url.isEmpty()) throw new Exception("تعذر التحقق من حالة البث الآن، حاول مرة أخرى.");
        if (!url.contains("watch?v=")) return null;
        if (!Pattern.compile("\"isLiveNow\"\\s*:\\s*true").matcher(page).find()) return null;
        String vid = url.substring(url.indexOf("watch?v=") + 8);
        if (vid.contains("&")) vid = vid.substring(0, vid.indexOf('&'));
        String name = null;
        Matcher o = Pattern.compile("\"ownerChannelName\"\\s*:\\s*\"((?:[^\"\\\\]|\\\\.)*)\"").matcher(page);
        if (o.find()) {
            try {
                name = (String) new org.json.JSONTokener("\"" + o.group(1) + "\"").nextValue();
            } catch (Exception e) {
                name = o.group(1);
            }
        }
        String thumb = meta(page, "og:image");
        if (thumb == null) thumb = "https://i.ytimg.com/vi/" + vid + "/maxresdefault.jpg";
        if (thumb.contains("?")) thumb = thumb.substring(0, thumb.indexOf('?'));
        String title = meta(page, "og:title");
        return new String[]{name == null ? "" : name, title == null ? "" : title,
                "https://www.youtube.com/watch?v=" + vid, thumb};
    }
}
