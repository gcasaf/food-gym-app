package io.github.gcasaf.foodgym;

import android.annotation.TargetApi;
import android.content.Context;
import android.content.Intent;
import android.content.pm.PackageManager;
import android.health.connect.AggregateRecordsGroupedByPeriodResponse;
import android.health.connect.AggregateRecordsRequest;
import android.health.connect.HealthConnectException;
import android.health.connect.HealthConnectManager;
import android.health.connect.LocalTimeRangeFilter;
import android.health.connect.ReadRecordsRequestUsingFilters;
import android.health.connect.ReadRecordsResponse;
import android.health.connect.TimeInstantRangeFilter;
import android.health.connect.datatypes.ExerciseSessionRecord;
import android.health.connect.datatypes.ExerciseSessionType;
import android.health.connect.datatypes.StepsRecord;
import android.health.connect.datatypes.WeightRecord;
import android.os.OutcomeReceiver;
import android.util.Log;
import java.time.Duration;
import java.time.Instant;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.time.Period;
import java.time.ZoneId;
import java.time.temporal.ChronoUnit;
import java.util.List;
import java.util.concurrent.Executor;
import java.util.function.Consumer;
import org.json.JSONException;
import org.json.JSONObject;

/** Reads steps, weight and workouts of the last four weeks from Health Connect, which is part of Android 14 and newer. Writes nothing. */
@TargetApi(34)
final class Health {
    static final String[] ASK = {"android.permission.health.READ_STEPS", "android.permission.health.READ_WEIGHT", "android.permission.health.READ_EXERCISE"};
    private static final int DAYS = 28;

    private Health() {}

    private static boolean may(Context context, int which) {
        return context.checkSelfPermission(ASK[which]) == PackageManager.PERMISSION_GRANTED;
    }

    static String state(Context context) {
        if (context.getSystemService(HealthConnectManager.class) == null) return "none";
        return may(context, 0) || may(context, 1) || may(context, 2) ? "yes" : "ask";
    }

    static Intent settings(Context context) {
        return new Intent(HealthConnectManager.ACTION_MANAGE_HEALTH_PERMISSIONS).putExtra(Intent.EXTRA_PACKAGE_NAME, context.getPackageName());
    }

    static void read(Context context, Consumer<String> done) {
        steps(context, steps -> weight(context, kg -> workouts(context, ex -> {
            try {
                done.accept(new JSONObject().put("steps", steps).put("kg", kg).put("ex", ex).toString());
            } catch (JSONException e) {
                Log.w("foodgym", "health", e);
            }
        })));
    }

    /** One total for each day. Health Connect itself takes care of steps that both a phone and a watch counted. */
    private static void steps(Context context, Consumer<JSONObject> done) {
        JSONObject days = new JSONObject();
        if (!may(context, 0)) {
            done.accept(days);
            return;
        }
        LocalDateTime end = LocalDate.now().plusDays(1).atStartOfDay();
        try {
            AggregateRecordsRequest<Long> request = new AggregateRecordsRequest.Builder<Long>(new LocalTimeRangeFilter.Builder().setStartTime(end.minusDays(DAYS)).setEndTime(end).build())
                    .addAggregationType(StepsRecord.STEPS_COUNT_TOTAL).build();
            context.getSystemService(HealthConnectManager.class).aggregateGroupByPeriod(request, Period.ofDays(1), direct(), new OutcomeReceiver<List<AggregateRecordsGroupedByPeriodResponse<Long>>, HealthConnectException>() {
                @Override
                public void onResult(List<AggregateRecordsGroupedByPeriodResponse<Long>> all) {
                    for (AggregateRecordsGroupedByPeriodResponse<Long> one : all) {
                        Long count = one.get(StepsRecord.STEPS_COUNT_TOTAL);
                        if (count != null) put(days, one.getStartTime().toLocalDate(), count);
                    }
                    done.accept(days);
                }

                @Override
                public void onError(HealthConnectException error) {
                    Log.w("foodgym", "steps", error);
                    done.accept(days);
                }
            });
        } catch (RuntimeException error) {
            Log.w("foodgym", "steps", error);
            done.accept(days);
        }
    }

    /** The first weighing of each day. */
    private static void weight(Context context, Consumer<JSONObject> done) {
        JSONObject days = new JSONObject();
        if (!may(context, 1)) {
            done.accept(days);
            return;
        }
        try {
            ReadRecordsRequestUsingFilters<WeightRecord> request = new ReadRecordsRequestUsingFilters.Builder<>(WeightRecord.class)
                    .setTimeRangeFilter(new TimeInstantRangeFilter.Builder().setStartTime(Instant.now().minus(DAYS, ChronoUnit.DAYS)).setEndTime(Instant.now()).build()).build();
            context.getSystemService(HealthConnectManager.class).readRecords(request, direct(), new OutcomeReceiver<ReadRecordsResponse<WeightRecord>, HealthConnectException>() {
                @Override
                public void onResult(ReadRecordsResponse<WeightRecord> all) {
                    JSONObject first = new JSONObject();
                    for (WeightRecord one : all.getRecords()) {
                        LocalDate day = one.getTime().atZone(ZoneId.systemDefault()).toLocalDate();
                        long time = one.getTime().toEpochMilli();
                        if (time >= first.optLong(day.toString(), Long.MAX_VALUE)) continue;
                        put(first, day, time);
                        put(days, day, one.getWeight().getInGrams() / 1000);
                    }
                    done.accept(days);
                }

                @Override
                public void onError(HealthConnectException error) {
                    Log.w("foodgym", "weight", error);
                    done.accept(days);
                }
            });
        } catch (RuntimeException error) {
            Log.w("foodgym", "weight", error);
            done.accept(days);
        }
    }

    /** Minutes of recorded workouts for each day, without walks, runs and rides. */
    private static void workouts(Context context, Consumer<JSONObject> done) {
        JSONObject days = new JSONObject();
        if (!may(context, 2)) {
            done.accept(days);
            return;
        }
        try {
            ReadRecordsRequestUsingFilters<ExerciseSessionRecord> request = new ReadRecordsRequestUsingFilters.Builder<>(ExerciseSessionRecord.class)
                    .setTimeRangeFilter(new TimeInstantRangeFilter.Builder().setStartTime(Instant.now().minus(DAYS, ChronoUnit.DAYS)).setEndTime(Instant.now()).build()).build();
            context.getSystemService(HealthConnectManager.class).readRecords(request, direct(), new OutcomeReceiver<ReadRecordsResponse<ExerciseSessionRecord>, HealthConnectException>() {
                @Override
                public void onResult(ReadRecordsResponse<ExerciseSessionRecord> all) {
                    for (ExerciseSessionRecord one : all.getRecords()) {
                        switch (one.getExerciseType()) {
                            case ExerciseSessionType.EXERCISE_SESSION_TYPE_WALKING:
                            case ExerciseSessionType.EXERCISE_SESSION_TYPE_RUNNING:
                            case ExerciseSessionType.EXERCISE_SESSION_TYPE_RUNNING_TREADMILL:
                            case ExerciseSessionType.EXERCISE_SESSION_TYPE_BIKING:
                                continue;
                            default:
                        }
                        LocalDate day = one.getStartTime().atZone(ZoneId.systemDefault()).toLocalDate();
                        put(days, day, Math.min(1440, days.optLong(day.toString()) + Duration.between(one.getStartTime(), one.getEndTime()).toMinutes()));
                    }
                    done.accept(days);
                }

                @Override
                public void onError(HealthConnectException error) {
                    Log.w("foodgym", "workouts", error);
                    done.accept(days);
                }
            });
        } catch (RuntimeException error) {
            Log.w("foodgym", "workouts", error);
            done.accept(days);
        }
    }

    private static Executor direct() {
        return Runnable::run;
    }

    private static void put(JSONObject days, LocalDate day, Object value) {
        try {
            days.put(day.toString(), value);
        } catch (JSONException e) {
            Log.w("foodgym", "health", e);
        }
    }
}
