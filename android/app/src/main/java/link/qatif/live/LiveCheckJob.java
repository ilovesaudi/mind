package link.qatif.live;

import android.app.job.JobParameters;
import android.app.job.JobService;
import android.content.SharedPreferences;

import java.util.ArrayList;
import java.util.HashMap;
import java.util.HashSet;
import java.util.List;
import java.util.Map;
import java.util.Set;

/** فحص دوري في الخلفية (نحو كل 15 دقيقة): ينبّه حين تبدأ قناة بالبث. */
public class LiveCheckJob extends JobService {
    volatile boolean stopped;

    @Override
    public boolean onStartJob(final JobParameters params) {
        stopped = false;
        new Thread(() -> {
            try { run(); } catch (Throwable ignored) { }
            jobFinished(params, false);
        }).start();
        return true;
    }

    @Override
    public boolean onStopJob(JobParameters params) {
        stopped = true;
        return true; // أعد الجدولة
    }

    void run() throws Exception {
        SharedPreferences sp = getSharedPreferences("s", MODE_PRIVATE);
        int mode = sp.getInt("notify", 0); // 1 المثبّتة فقط، 2 الكل
        if (mode == 0) return;

        Map<String, String> prev = new HashMap<>();
        for (String e : sp.getStringSet("liveSet", new HashSet<String>())) {
            String[] kv = e.split("\t", 2);
            if (kv.length == 2) prev.put(kv[0], kv[1]);
        }
        Set<String> now = new HashSet<>();
        List<String[]> fresh = new ArrayList<>();

        for (String line : sp.getString("list3", "").split("\n")) {
            if (stopped) return;
            if (line.trim().isEmpty()) continue;
            String[] f = line.split("\t", -1);
            boolean pinned = f.length > 4 && f[4].equals("1");
            if (mode == 1 && !pinned) continue;
            String src = f[0];
            try {
                MainActivity.Result r = MainActivity.lookup(src, f.length > 2 ? f[2] : "");
                if (r.live) {
                    String vid = MainActivity.videoId(r.url);
                    if (vid != null) {
                        now.add(src + "\t" + vid);
                        if (!vid.equals(prev.get(src))) {
                            String name = !r.channel.isEmpty() ? r.channel : (f.length > 1 && !f[1].isEmpty() ? f[1] : src);
                            fresh.add(new String[]{name, f.length > 3 ? f[3] : "", r.title});
                        }
                    }
                }
            } catch (Exception e) {
                // تعذر الفحص: نُبقي آخر حالة معروفة حتى لا نكرر التنبيه لاحقًا
                String old = prev.get(src);
                if (old != null) now.add(src + "\t" + old);
            }
            Thread.sleep(1500); // مهلة بين القنوات لتجنب «طلبات كثيرة»
        }
        sp.edit().putStringSet("liveSet", now).apply();
        Notifier.notifyNew(this, fresh);
    }
}
