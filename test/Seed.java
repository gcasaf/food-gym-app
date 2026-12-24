package io.github.gcasaf.foodgym;

import android.app.Activity;
import android.health.connect.HealthConnectException;
import android.health.connect.HealthConnectManager;
import android.health.connect.InsertRecordsResponse;
import android.health.connect.datatypes.ExerciseSessionRecord;
import android.health.connect.datatypes.ExerciseSessionType;
import android.health.connect.datatypes.Metadata;
import android.health.connect.datatypes.StepsRecord;
import android.health.connect.datatypes.WeightRecord;
import android.health.connect.datatypes.units.Mass;
import android.os.Bundle;
import android.os.OutcomeReceiver;
import android.util.Log;
import java.time.Instant;
import java.util.Arrays;

/** Only in the test build: puts made-up steps and a weight in Health Connect of the virtual phone. */
public class Seed extends Activity {
    @Override
    protected void onCreate(Bundle state) {
        super.onCreate(state);
        Instant now = Instant.now();
        getSystemService(HealthConnectManager.class).insertRecords(Arrays.asList(
                new StepsRecord.Builder(new Metadata.Builder().build(), now.minusSeconds(3000), now.minusSeconds(1800), 3210).build(),
                new StepsRecord.Builder(new Metadata.Builder().build(), now.minusSeconds(90000), now.minusSeconds(88000), 8123).build(),
                new ExerciseSessionRecord.Builder(new Metadata.Builder().build(), now.minusSeconds(90000), now.minusSeconds(86700), ExerciseSessionType.EXERCISE_SESSION_TYPE_STRENGTH_TRAINING).build(),
                new WeightRecord.Builder(new Metadata.Builder().build(), now.minusSeconds(4000), Mass.fromGrams(88400)).build()), Runnable::run, new OutcomeReceiver<InsertRecordsResponse, HealthConnectException>() {
            @Override
            public void onResult(InsertRecordsResponse done) {
                Log.i("foodgym-seed", "stored " + done.getRecords().size());
            }

            @Override
            public void onError(HealthConnectException error) {
                Log.e("foodgym-seed", "failed", error);
            }
        });
        finish();
    }
}
