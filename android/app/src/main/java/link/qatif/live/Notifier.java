package link.qatif.live;

import android.app.Notification;
import android.app.NotificationChannel;
import android.app.NotificationManager;
import android.app.PendingIntent;
import android.app.job.JobInfo;
import android.app.job.JobScheduler;
import android.content.ComponentName;
import android.content.Context;
import android.content.Intent;
import android.content.pm.PackageManager;
import android.os.Build;

import java.util.List;

/** التنبيهات: القناة، الجدولة، وإرسال إشعار بدء البث. */
final class Notifier {
    static final String CH = "live";
    static final int JOB_ID = 1001;

    static boolean canNotify(Context c) {
        if (Build.VERSION.SDK_INT >= 33)
            return c.checkSelfPermission("android.permission.POST_NOTIFICATIONS") == PackageManager.PERMISSION_GRANTED;
        return true;
    }

    static void ensureChannel(Context c) {
        if (Build.VERSION.SDK_INT >= 26) {
            NotificationManager nm = c.getSystemService(NotificationManager.class);
            nm.createNotificationChannel(new NotificationChannel(CH, "تنبيهات البث", NotificationManager.IMPORTANCE_DEFAULT));
        }
    }

    static void schedule(Context c) {
        JobScheduler js = (JobScheduler) c.getSystemService(Context.JOB_SCHEDULER_SERVICE);
        JobInfo ji = new JobInfo.Builder(JOB_ID, new ComponentName(c, LiveCheckJob.class))
                .setPeriodic(15 * 60 * 1000L)
                .setRequiredNetworkType(JobInfo.NETWORK_TYPE_ANY)
                .setPersisted(true)
                .build();
        js.schedule(ji);
    }

    static void ensureScheduled(Context c) {
        JobScheduler js = (JobScheduler) c.getSystemService(Context.JOB_SCHEDULER_SERVICE);
        if (js.getPendingJob(JOB_ID) == null) schedule(c);
    }

    static void cancel(Context c) {
        ((JobScheduler) c.getSystemService(Context.JOB_SCHEDULER_SERVICE)).cancel(JOB_ID);
    }

    /** كل عنصر: {الاسم، المنطقة، العنوان}. */
    static void notifyNew(Context c, List<String[]> items) {
        if (items.isEmpty() || !canNotify(c)) return;
        ensureChannel(c);
        Notification.Builder b = Build.VERSION.SDK_INT >= 26
                ? new Notification.Builder(c, CH) : new Notification.Builder(c);
        Intent open = new Intent(c, MainActivity.class);
        open.setFlags(Intent.FLAG_ACTIVITY_NEW_TASK | Intent.FLAG_ACTIVITY_CLEAR_TOP);
        PendingIntent pi = PendingIntent.getActivity(c, 0, open,
                PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE);
        String title, text;
        if (items.size() == 1) {
            String[] it = items.get(0);
            title = "🔴 بدأ البث: " + it[0];
            text = (it[1].isEmpty() ? "" : "📍 " + it[1] + " · ") + it[2];
        } else {
            title = "🔴 بدأ البث في " + items.size() + " قنوات";
            StringBuilder sb = new StringBuilder();
            Notification.InboxStyle st = new Notification.InboxStyle();
            for (String[] it : items) {
                String line = "• " + it[0] + (it[1].isEmpty() ? "" : " — " + it[1]);
                st.addLine(line);
                if (sb.length() > 0) sb.append("، ");
                sb.append(it[0]);
            }
            text = sb.toString();
            b.setStyle(st);
        }
        b.setSmallIcon(R.drawable.ic_stat_live)
         .setContentTitle(title)
         .setContentText(text)
         .setColor(0xFFB3122B)
         .setContentIntent(pi)
         .setAutoCancel(true);
        if (Build.VERSION.SDK_INT < 26) b.setPriority(Notification.PRIORITY_DEFAULT);
        NotificationManager nm = (NotificationManager) c.getSystemService(Context.NOTIFICATION_SERVICE);
        nm.notify((int) (System.currentTimeMillis() / 1000), b.build());
    }
}
