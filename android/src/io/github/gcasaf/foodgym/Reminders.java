package io.github.gcasaf.foodgym;

import android.app.AlarmManager;
import android.app.Notification;
import android.app.NotificationChannel;
import android.app.NotificationManager;
import android.app.PendingIntent;
import android.content.BroadcastReceiver;
import android.content.Context;
import android.content.Intent;
import android.content.SharedPreferences;
import org.json.JSONArray;
import org.json.JSONObject;

/** Keeps the list of reminders that the page worked out, and shows each one when its time comes, also when the app is closed. */
public class Reminders extends BroadcastReceiver {
    private static final String CHANNEL = "reminders", RING = "io.github.gcasaf.foodgym.RING";
    private static final long LATE = 3 * 60 * 60 * 1000L;

    @Override
    public void onReceive(Context context, Intent intent) {
        showDue(context);
        schedule(context);
        Widget.refresh(context);
    }

    static synchronized void store(Context context, String json) {
        showDue(context); // One that is due this minute must not get lost with the old list.
        memory(context).edit().putString("list", json).apply();
        schedule(context);
    }

    private static SharedPreferences memory(Context context) {
        return context.getSharedPreferences("reminders", Context.MODE_PRIVATE);
    }

    private static JSONArray list(Context context) {
        try {
            return new JSONArray(memory(context).getString("list", "[]"));
        } catch (Exception e) {
            return new JSONArray();
        }
    }

    /** Shows what came due since the last time. After the phone was off, only the last three hours. */
    private static synchronized void showDue(Context context) {
        long now = System.currentTimeMillis(), last = memory(context).getLong("last", now);
        JSONArray all = list(context);
        for (int i = 0; i < all.length(); i++) {
            JSONObject one = all.optJSONObject(i);
            long time = one == null ? 0 : one.optLong("t");
            if (time > last && time <= now && now - time < LATE) show(context, (int) (time / 60000), one.optString("h"), one.optString("b"), one.optString("g"));
        }
        memory(context).edit().putLong("last", now).apply();
    }

    /** Sets one alarm, for the next reminder. */
    private static void schedule(Context context) {
        long now = System.currentTimeMillis(), next = Long.MAX_VALUE;
        JSONArray all = list(context);
        for (int i = 0; i < all.length(); i++) {
            JSONObject one = all.optJSONObject(i);
            long time = one == null ? 0 : one.optLong("t");
            if (time > now && time < next) next = time;
        }
        PendingIntent ring = PendingIntent.getBroadcast(context, 0, new Intent(context, Reminders.class).setAction(RING), PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE);
        AlarmManager alarms = context.getSystemService(AlarmManager.class);
        alarms.cancel(ring);
        if (next != Long.MAX_VALUE) alarms.setAndAllowWhileIdle(AlarmManager.RTC_WAKEUP, next, ring);
    }

    static void show(Context context, int id, String title, String text, String tab) {
        NotificationManager manager = context.getSystemService(NotificationManager.class);
        manager.createNotificationChannel(new NotificationChannel(CHANNEL, "Reminders", NotificationManager.IMPORTANCE_DEFAULT));
        Intent open = new Intent(context, MainActivity.class).putExtra("tab", tab).addFlags(Intent.FLAG_ACTIVITY_NEW_TASK | Intent.FLAG_ACTIVITY_SINGLE_TOP);
        manager.notify(id, new Notification.Builder(context, CHANNEL)
                .setSmallIcon(R.drawable.ic_note).setColor(context.getColor(R.color.blue))
                .setContentTitle(title).setContentText(text).setStyle(new Notification.BigTextStyle().bigText(text))
                .setAutoCancel(true).setContentIntent(PendingIntent.getActivity(context, id, open, PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE))
                .build());
    }
}
