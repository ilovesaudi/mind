package link.qatif.live;

import android.app.Activity;
import android.content.ClipData;
import android.content.ClipboardManager;
import android.content.Context;
import android.graphics.Color;
import android.os.Bundle;
import android.view.Gravity;
import android.view.View;
import android.widget.LinearLayout;
import android.widget.ScrollView;
import android.widget.TextView;
import android.widget.Toast;

/** شاشة تظهر عند أي إغلاق مفاجئ، وتعرض سبب الخطأ لنسخه وإرساله. تعمل في عملية منفصلة. */
public class CrashActivity extends Activity {
    @Override
    protected void onCreate(Bundle b) {
        super.onCreate(b);
        final String trace = getIntent().getStringExtra("trace") == null ? "" : getIntent().getStringExtra("trace");
        float dp = getResources().getDisplayMetrics().density;
        int p = (int) (16 * dp);
        LinearLayout root = new LinearLayout(this);
        root.setOrientation(LinearLayout.VERTICAL);
        root.setBackgroundColor(Color.parseColor("#0B0B0D"));
        root.setPadding(p, p * 2, p, p);
        root.setLayoutDirection(View.LAYOUT_DIRECTION_RTL);

        TextView title = new TextView(this);
        title.setText("حدث خطأ في التطبيق");
        title.setTextSize(20);
        title.setTextColor(Color.parseColor("#F4F1EA"));
        root.addView(title);
        TextView hint = new TextView(this);
        hint.setText("اضغط «نسخ التقرير» ثم الصقه وأرسله للمطوّر ليُصلح الخطأ.");
        hint.setTextSize(13);
        hint.setTextColor(Color.parseColor("#9A968C"));
        hint.setPadding(0, p / 2, 0, p / 2);
        root.addView(hint);

        TextView t = new TextView(this);
        t.setText(trace.length() > 2500 ? trace.substring(0, 2500) : trace);
        t.setTextSize(11);
        t.setTextColor(Color.parseColor("#D8D8D8"));
        t.setTextIsSelectable(true);
        t.setTextDirection(View.TEXT_DIRECTION_LTR);
        ScrollView sv = new ScrollView(this);
        sv.addView(t);
        root.addView(sv, new LinearLayout.LayoutParams(-1, 0, 1));

        LinearLayout row = new LinearLayout(this);
        row.setOrientation(LinearLayout.HORIZONTAL);
        row.setGravity(Gravity.CENTER);
        row.setPadding(0, p / 2, 0, 0);
        TextView copy = btn("نسخ التقرير", "#B3122B", "#FFFFFF");
        copy.setOnClickListener(v -> {
            ClipboardManager cm = (ClipboardManager) getSystemService(Context.CLIPBOARD_SERVICE);
            if (cm != null) cm.setPrimaryClip(ClipData.newPlainText("crash", trace));
            Toast.makeText(this, "تم النسخ", Toast.LENGTH_SHORT).show();
        });
        TextView close = btn("إغلاق", "#16161A", "#D4A84B");
        close.setOnClickListener(v -> finishAndRemoveTask());
        row.addView(copy);
        row.addView(close);
        root.addView(row);
        setContentView(root);
    }

    private TextView btn(String text, String bg, String fg) {
        float dp = getResources().getDisplayMetrics().density;
        TextView t = new TextView(this);
        t.setText(text);
        t.setTextSize(14);
        t.setTextColor(Color.parseColor(fg));
        t.setGravity(Gravity.CENTER);
        t.setPadding((int) (22 * dp), (int) (11 * dp), (int) (22 * dp), (int) (11 * dp));
        android.graphics.drawable.GradientDrawable g = new android.graphics.drawable.GradientDrawable();
        g.setColor(Color.parseColor(bg));
        g.setCornerRadius(12 * dp);
        t.setBackground(g);
        LinearLayout.LayoutParams lp = new LinearLayout.LayoutParams(-2, -2);
        lp.setMargins((int) (6 * dp), 0, (int) (6 * dp), 0);
        t.setLayoutParams(lp);
        return t;
    }
}
