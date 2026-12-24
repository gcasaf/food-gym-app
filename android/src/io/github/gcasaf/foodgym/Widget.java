package io.github.gcasaf.foodgym;

import android.app.PendingIntent;
import android.appwidget.AppWidgetManager;
import android.appwidget.AppWidgetProvider;
import android.content.ComponentName;
import android.content.Context;
import android.content.Intent;
import android.content.SharedPreferences;
import android.os.Build;
import android.os.Bundle;
import android.util.SizeF;
import android.view.View;
import android.widget.RemoteViews;
import java.time.LocalDate;
import java.time.LocalTime;
import java.util.ArrayList;
import java.util.HashMap;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import org.json.JSONArray;
import org.json.JSONException;
import org.json.JSONObject;

/** The home screen widget: what comes next, then the rest of the day, from the list that the page left here. */
public class Widget extends AppWidgetProvider {
    static void store(Context context, String json) {
        SharedPreferences memory = memory(context);
        if (json.equals(memory.getString("days", ""))) return;
        memory.edit().putString("days", json).apply();
        refresh(context);
    }

    private static SharedPreferences memory(Context context) {
        return context.getSharedPreferences("widget", Context.MODE_PRIVATE);
    }

    static void refresh(Context context) {
        AppWidgetManager manager = AppWidgetManager.getInstance(context);
        if (manager == null) return;
        for (int id : manager.getAppWidgetIds(new ComponentName(context, Widget.class))) draw(context, manager, id);
    }

    static boolean pin(Context context) {
        AppWidgetManager manager = AppWidgetManager.getInstance(context);
        return manager != null && manager.isRequestPinAppWidgetSupported() && manager.requestPinAppWidget(new ComponentName(context, Widget.class), null, null);
    }

    @Override
    public void onUpdate(Context context, AppWidgetManager manager, int[] ids) {
        for (int id : ids) draw(context, manager, id);
    }

    @Override
    public void onAppWidgetOptionsChanged(Context context, AppWidgetManager manager, int id, Bundle options) {
        draw(context, manager, id);
    }

    /** One picture for each size that the home screen may use, such as both screens of a folding phone. */
    private static void draw(Context context, AppWidgetManager manager, int id) {
        Bundle options = manager.getAppWidgetOptions(id);
        if (Build.VERSION.SDK_INT >= 31) {
            List<SizeF> sizes = options.getParcelableArrayList(AppWidgetManager.OPTION_APPWIDGET_SIZES);
            if (sizes != null && !sizes.isEmpty() && sizes.size() < 9) {
                Map<SizeF, RemoteViews> all = new HashMap<>();
                for (SizeF size : sizes) all.put(size, build(context, (int) size.getHeight()));
                manager.updateAppWidget(id, new RemoteViews(all));
                return;
            }
        }
        manager.updateAppWidget(id, build(context, options.getInt(AppWidgetManager.OPTION_APPWIDGET_MIN_HEIGHT, 180)));
    }

    private static class Row {
        final int minute;
        final String title, note;

        Row(JSONArray from) throws JSONException {
            minute = from.getInt(0);
            title = from.getString(1);
            note = from.optString(2);
        }

        String time() {
            return minute < 0 ? "" : String.format(Locale.ROOT, "%02d:%02d", minute / 60, minute % 60);
        }
    }

    /** What is still open on a day. For today, what is long past is left out. */
    private static List<Row> open(JSONObject day, int now) throws JSONException {
        List<Row> rows = new ArrayList<>();
        JSONArray all = day.getJSONArray("i");
        for (int i = 0; i < all.length(); i++) {
            Row row = new Row(all.getJSONArray(i));
            if (all.getJSONArray(i).optInt(3) == 0 && (row.minute < 0 || row.minute >= now - 45)) rows.add(row);
        }
        return rows;
    }

    private static RemoteViews build(Context context, int height) {
        RemoteViews views = new RemoteViews(context.getPackageName(), R.layout.widget);
        views.removeAllViews(R.id.rows);
        String title = context.getString(R.string.app_name), when = "", next = context.getString(R.string.widget_empty), note = "";
        List<Row> rest = new ArrayList<>();
        try {
            JSONArray days = new JSONArray(memory(context).getString("days", "[]"));
            String today = LocalDate.now().toString();
            for (int i = 0; i < days.length(); i++) {
                JSONObject day = days.getJSONObject(i);
                if (!today.equals(day.getString("d"))) continue;
                title = day.getString("h");
                LocalTime clock = LocalTime.now();
                rest = open(day, clock.getHour() * 60 + clock.getMinute());
                Row first = null;
                for (Row row : rest) if (first == null && row.minute >= 0) first = row;
                when = context.getString(R.string.widget_next);
                if (first == null && !rest.isEmpty()) {
                    first = rest.get(0);
                    when = context.getString(R.string.widget_any);
                }
                if (first == null && i + 1 < days.length()) {
                    when = context.getString(R.string.widget_tomorrow);
                    for (Row row : open(days.getJSONObject(i + 1), 0)) if (first == null && row.minute >= 0) first = row;
                }
                next = first == null ? context.getString(R.string.widget_free) : first.title;
                note = first == null ? "" : first.note;
                if (first == null) when = "";
                else if (first.minute >= 0) when += ", " + first.time();
                rest.remove(first);
            }
        } catch (JSONException e) {
            android.util.Log.w("foodgym", "widget", e);
        }
        views.setTextViewText(R.id.day, title);
        text(views, R.id.when, when);
        views.setTextViewText(R.id.next, next);
        text(views, R.id.note, height > 150 ? note : "");
        int room = Math.max(0, (height - (note.isEmpty() ? 128 : 148)) / 32);
        boolean timed = false;
        for (int i = 0; i < rest.size() && i < room; i++) timed |= rest.get(i).minute >= 0;
        for (int i = 0; i < rest.size() && i < room; i++) {
            RemoteViews row = new RemoteViews(context.getPackageName(), R.layout.widget_row);
            row.setTextViewText(R.id.time, rest.get(i).time());
            if (!timed) row.setViewVisibility(R.id.time, View.GONE); // Only things without a time: no empty column.
            row.setTextViewText(R.id.title, rest.get(i).title);
            views.addView(R.id.rows, row);
        }
        views.setOnClickPendingIntent(R.id.root, open(context, "day", 1));
        views.setOnClickPendingIntent(R.id.add, open(context, "add", 2));
        return views;
    }

    private static void text(RemoteViews views, int id, String text) {
        views.setTextViewText(id, text);
        views.setViewVisibility(id, text.isEmpty() ? View.GONE : View.VISIBLE);
    }

    private static PendingIntent open(Context context, String tab, int code) {
        Intent intent = new Intent(context, MainActivity.class).setAction("widget." + tab).putExtra("tab", tab).addFlags(Intent.FLAG_ACTIVITY_NEW_TASK | Intent.FLAG_ACTIVITY_SINGLE_TOP);
        return PendingIntent.getActivity(context, code, intent, PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE);
    }
}
