package io.github.gcasaf.foodgym;

import android.app.Activity;
import android.app.NotificationManager;
import android.content.ClipData;
import android.content.ClipboardManager;
import android.content.ContentUris;
import android.content.Intent;
import android.content.SharedPreferences;
import android.content.pm.PackageManager;
import android.database.Cursor;
import android.net.Uri;
import android.os.Build;
import android.os.Bundle;
import android.provider.CalendarContract;
import android.provider.Settings;
import android.speech.tts.TextToSpeech;
import android.view.WindowManager;
import android.webkit.JavascriptInterface;
import android.webkit.ValueCallback;
import android.webkit.WebChromeClient;
import android.webkit.WebResourceError;
import android.webkit.WebResourceRequest;
import android.webkit.WebSettings;
import android.webkit.WebView;
import android.webkit.WebViewClient;
import java.io.OutputStream;
import java.nio.charset.StandardCharsets;
import java.util.Locale;
import org.json.JSONArray;
import org.json.JSONObject;

/** Shows the plan's website full screen. The site itself keeps working offline after the first visit. */
public class MainActivity extends Activity {
    private static final String HOST = "gcasaf.github.io";
    private static final String PATH = "/food-gym-app/";
    private static final String HOME = "https://" + HOST + PATH;
    private static final int PICK = 1, SAVE = 2, ALLOW = 3, ACCESS = 4;
    private static final String NOTIFY = "android.permission.POST_NOTIFICATIONS", CALENDAR = "android.permission.READ_CALENDAR";

    private WebView web;
    private ValueCallback<Uri[]> picker;
    private String toSave;
    private TextToSpeech voice;
    private boolean voiceReady;
    private String toSay;
    private String wanted;

    @Override
    protected void onCreate(Bundle state) {
        super.onCreate(state);
        web = new WebView(this);
        web.setBackgroundColor(getColor(R.color.head));
        WebSettings settings = web.getSettings();
        settings.setJavaScriptEnabled(true);
        settings.setDomStorageEnabled(true);
        settings.setAllowFileAccess(false);
        settings.setAllowContentAccess(false);
        web.addJavascriptInterface(new Bridge(), "FoodGymApp");
        web.setWebViewClient(new WebViewClient() {
            @Override
            public boolean shouldOverrideUrlLoading(WebView view, WebResourceRequest request) {
                Uri uri = request.getUrl();
                if ("https".equals(uri.getScheme()) && HOST.equals(uri.getHost()) && uri.getPath() != null && uri.getPath().startsWith(PATH)) return false;
                if ("https".equals(uri.getScheme())) open(uri);
                return true; // Nothing but the plan itself opens inside the app.
            }

            @Override
            public void onPageFinished(WebView view, String url) {
                openWanted();
            }

            @Override
            public void onReceivedError(WebView view, WebResourceRequest request, WebResourceError error) {
                if (request.isForMainFrame()) view.loadDataWithBaseURL(HOME, "<meta name=viewport content='width=device-width'><body style='background:#1c3fb5;color:#fff;font:18px sans-serif;padding:80px 24px;text-align:center'><h2>No connection</h2><p>Go online once to load your plan. After that it also opens offline.</p><p><a style='color:#ffd23f;font-weight:700' href='" + HOME + "'>Try again</a></p>", "text/html", "utf-8", HOME);
            }
        });
        web.setWebChromeClient(new WebChromeClient() {
            @Override
            public boolean onShowFileChooser(WebView view, ValueCallback<Uri[]> callback, FileChooserParams params) {
                if (picker != null) picker.onReceiveValue(null);
                picker = callback;
                Intent intent = new Intent(Intent.ACTION_OPEN_DOCUMENT).addCategory(Intent.CATEGORY_OPENABLE).setType("*/*");
                return start(intent, PICK);
            }
        });
        setContentView(web);
        if (state == null || web.restoreState(state) == null) web.loadUrl(HOME + "#" + tab(getIntent()));
    }

    /** The part of the plan that a tapped reminder is about. */
    private static String tab(Intent intent) {
        if (intent != null && "android.intent.action.VIEW_PERMISSION_USAGE".equals(intent.getAction())) return "guide"; // Health Connect asks what the data is for.
        String tab = intent == null ? null : intent.getStringExtra("tab");
        return tab != null && tab.matches("[a-z]{1,10}") ? tab : "day";
    }

    @Override
    protected void onNewIntent(Intent intent) {
        super.onNewIntent(intent);
        if (!intent.hasExtra("tab")) return;
        wanted = tab(intent);
        openWanted();
    }

    /** Android may have closed the page in the background. Then this runs again once the page is back. */
    private void openWanted() {
        String tab = wanted;
        if (tab != null) web.evaluateJavascript("window.openTab?(openTab('" + tab + "'),1):0", done -> {
            if ("1".equals(done) && tab.equals(wanted)) wanted = null;
        });
    }

    private boolean notificationsOn() {
        return getSystemService(NotificationManager.class).areNotificationsEnabled();
    }

    private void askForNotifications() {
        if (Build.VERSION.SDK_INT >= 33) ask(ALLOW, new Intent(Settings.ACTION_APP_NOTIFICATION_SETTINGS).putExtra(Settings.EXTRA_APP_PACKAGE, getPackageName()), NOTIFY);
        else if (!notificationsOn()) start(new Intent(Settings.ACTION_APP_NOTIFICATION_SETTINGS).putExtra(Settings.EXTRA_APP_PACKAGE, getPackageName()), ALLOW);
    }

    private boolean has(String permission) {
        return checkSelfPermission(permission) == PackageManager.PERMISSION_GRANTED;
    }

    /** Shows Android's own question. Once Android stops asking, it opens the settings page instead. */
    private void ask(int code, Intent settings, String... permissions) {
        SharedPreferences memory = getSharedPreferences("app", MODE_PRIVATE);
        String asked = "asked " + permissions[0];
        boolean all = true, again = !memory.getBoolean(asked, false);
        for (String one : permissions) {
            all &= has(one);
            again |= shouldShowRequestPermissionRationale(one);
        }
        if (all && code != ALLOW) onRequestPermissionsResult(code, permissions, new int[0]);
        else if (!all && again) {
            memory.edit().putBoolean(asked, true).apply();
            requestPermissions(permissions, code);
        } else start(settings, code);
    }

    private Intent appSettings() {
        return new Intent(Settings.ACTION_APPLICATION_DETAILS_SETTINGS, Uri.fromParts("package", getPackageName(), null));
    }

    @Override
    public void onRequestPermissionsResult(int code, String[] names, int[] results) {
        if (code == ALLOW) web.evaluateJavascript("window.onAllowed&&onAllowed()", null);
        if (code == ACCESS) web.evaluateJavascript("window.onAccess&&onAccess()", null);
    }

    private void say(String text) {
        toSay = text;
        if (voice == null) {
            voice = new TextToSpeech(this, status -> runOnUiThread(() -> {
                voiceReady = status == TextToSpeech.SUCCESS;
                if (voiceReady) {
                    voice.setLanguage(Locale.UK);
                    say(toSay);
                }
            }));
        } else if (voiceReady) {
            if (text.isEmpty()) voice.stop();
            else voice.speak(text, TextToSpeech.QUEUE_FLUSH, null, "step");
        }
    }

    private void open(Uri uri) {
        try {
            startActivity(new Intent(Intent.ACTION_VIEW, uri));
        } catch (RuntimeException ignored) {
            // No browser on this phone.
        }
    }

    private boolean start(Intent intent, int code) {
        try {
            startActivityForResult(intent, code);
            return true;
        } catch (RuntimeException e) {
            if (picker != null) picker.onReceiveValue(null);
            picker = null;
            return true;
        }
    }

    @Override
    protected void onActivityResult(int code, int result, Intent data) {
        Uri uri = result == RESULT_OK && data != null ? data.getData() : null;
        if (code == PICK && picker != null) {
            picker.onReceiveValue(uri == null ? null : new Uri[] {uri});
            picker = null;
        } else if (code == ALLOW || code == ACCESS) {
            onRequestPermissionsResult(code, null, null);
        } else if (code == SAVE && uri != null && toSave != null) {
            try (OutputStream out = getContentResolver().openOutputStream(uri)) {
                out.write(toSave.getBytes(StandardCharsets.UTF_8));
            } catch (Exception e) {
                android.widget.Toast.makeText(this, "The backup could not be saved", android.widget.Toast.LENGTH_LONG).show();
            }
            toSave = null;
        }
    }

    @Override
    public void onBackPressed() {
        web.evaluateJavascript("(()=>{const d=document.querySelector('dialog[open]');if(d){d.close();return 1}return 0})()", closed -> {
            if ("1".equals(closed)) return;
            if (web.canGoBack()) web.goBack();
            else finish();
        });
    }

    @Override
    protected void onSaveInstanceState(Bundle state) {
        super.onSaveInstanceState(state);
        web.saveState(state);
    }

    @Override
    protected void onDestroy() {
        if (voice != null) voice.shutdown();
        web.destroy();
        super.onDestroy();
    }

    /** What the page cannot do by itself inside an app. */
    private class Bridge {
        @JavascriptInterface
        public void save(String name, String text) {
            runOnUiThread(() -> {
                toSave = text;
                start(new Intent(Intent.ACTION_CREATE_DOCUMENT).addCategory(Intent.CATEGORY_OPENABLE).setType("application/json").putExtra(Intent.EXTRA_TITLE, name), SAVE);
            });
        }

        @JavascriptInterface
        public int version() {
            try {
                return getPackageManager().getPackageInfo(getPackageName(), 0).versionCode;
            } catch (Exception e) {
                return 0;
            }
        }

        @JavascriptInterface
        public boolean allowed() {
            return notificationsOn();
        }

        @JavascriptInterface
        public void askAllowed() {
            runOnUiThread(MainActivity.this::askForNotifications);
        }

        /** [{t: time in ms, h: title, b: text, g: tab}], everything that is still to come. Replaces the earlier list. */
        @JavascriptInterface
        public void reminders(String json) {
            Reminders.store(getApplicationContext(), json);
        }

        /** What the home screen widget shows: the coming seven days. */
        @JavascriptInterface
        public void agenda(String json) {
            Widget.store(getApplicationContext(), json);
        }

        @JavascriptInterface
        public boolean pin() {
            return Widget.pin(MainActivity.this);
        }

        @JavascriptInterface
        public boolean calendarAllowed() {
            return has(CALENDAR);
        }

        @JavascriptInterface
        public void askCalendar() {
            runOnUiThread(() -> ask(ACCESS, appSettings(), CALENDAR));
        }

        @JavascriptInterface
        public String calendars() {
            return rows(CalendarContract.Calendars.CONTENT_URI, new String[] {CalendarContract.Calendars._ID, CalendarContract.Calendars.CALENDAR_DISPLAY_NAME}, "in", CalendarContract.Calendars.VISIBLE + "=1", null);
        }

        /** Events between two times in ms. They are only read, and go to the page inside this app. */
        @JavascriptInterface
        public String calendar(double from, double to) {
            Uri.Builder range = CalendarContract.Instances.CONTENT_URI.buildUpon();
            ContentUris.appendId(range, (long) from);
            ContentUris.appendId(range, (long) to);
            return rows(range.build(), new String[] {CalendarContract.Instances.EVENT_ID, CalendarContract.Instances.TITLE, CalendarContract.Instances.BEGIN, CalendarContract.Instances.END, CalendarContract.Instances.ALL_DAY, CalendarContract.Instances.EVENT_LOCATION, CalendarContract.Instances.CALENDAR_ID}, "itbealc",
                    CalendarContract.Instances.VISIBLE + "=1 AND ifnull(" + CalendarContract.Instances.STATUS + ",0)<>" + CalendarContract.Instances.STATUS_CANCELED + " AND ifnull(" + CalendarContract.Instances.SELF_ATTENDEE_STATUS + ",0)<>" + CalendarContract.Attendees.ATTENDEE_STATUS_DECLINED, CalendarContract.Instances.BEGIN);
        }

        private String rows(Uri uri, String[] columns, String names, String where, String order) {
            JSONArray all = new JSONArray();
            if (!has(CALENDAR)) return "[]";
            try (Cursor cursor = getContentResolver().query(uri, columns, where, null, order)) {
                while (cursor != null && cursor.moveToNext() && all.length() < 1000) {
                    JSONObject one = new JSONObject();
                    for (int i = 0; i < columns.length; i++) {
                        String name = names.substring(i, i + 1);
                        if (cursor.getType(i) == Cursor.FIELD_TYPE_INTEGER) one.put(name, cursor.getLong(i));
                        else one.put(name, cursor.isNull(i) ? "" : cursor.getString(i));
                    }
                    all.put(one);
                }
            } catch (Exception e) {
                android.util.Log.w("foodgym", "calendar", e);
            }
            return all.toString();
        }

        @JavascriptInterface
        public void openEvent(String id) {
            if (id.matches("[0-9]{1,18}")) runOnUiThread(() -> start(new Intent(Intent.ACTION_VIEW, ContentUris.withAppendedId(CalendarContract.Events.CONTENT_URI, Long.parseLong(id))), 9));
        }

        /** Opens the phone's calendar with a new event filled in. The user saves it there. */
        @JavascriptInterface
        public void insert(String title, double begin, boolean allDay) {
            runOnUiThread(() -> start(new Intent(Intent.ACTION_INSERT, CalendarContract.Events.CONTENT_URI).putExtra(CalendarContract.Events.TITLE, title).putExtra(CalendarContract.EXTRA_EVENT_BEGIN_TIME, (long) begin).putExtra(CalendarContract.EXTRA_EVENT_ALL_DAY, allDay), 9));
        }

        @JavascriptInterface
        public String healthState() {
            return Build.VERSION.SDK_INT < 34 ? "none" : Health.state(MainActivity.this);
        }

        @JavascriptInterface
        public void askHealth() {
            if (Build.VERSION.SDK_INT >= 34) runOnUiThread(() -> ask(ACCESS, Health.settings(MainActivity.this), Health.ASK));
        }

        /** Answers with window.onHealth({steps: {date: count}, kg: {date: weight}}). */
        @JavascriptInterface
        public void health() {
            if (Build.VERSION.SDK_INT >= 34) Health.read(getApplicationContext(), json -> runOnUiThread(() -> web.evaluateJavascript("window.onHealth&&onHealth(" + json + ")", null)));
        }

        @JavascriptInterface
        public void test() {
            Reminders.show(getApplicationContext(), 1, "Reminders work", "This is how they look. Tap to open the plan.", "day");
        }

        @JavascriptInterface
        public void speak(String text) {
            runOnUiThread(() -> say(text));
        }

        @JavascriptInterface
        public void share(String text) {
            runOnUiThread(() -> start(Intent.createChooser(new Intent(Intent.ACTION_SEND).setType("text/plain").putExtra(Intent.EXTRA_TEXT, text), null), 9));
        }

        @JavascriptInterface
        public void copy(String text) {
            runOnUiThread(() -> getSystemService(ClipboardManager.class).setPrimaryClip(ClipData.newPlainText("Shopping list", text)));
        }

        @JavascriptInterface
        public void awake(boolean on) {
            runOnUiThread(() -> {
                if (on) getWindow().addFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON);
                else getWindow().clearFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON);
            });
        }
    }
}
