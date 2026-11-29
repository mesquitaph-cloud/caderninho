package br.app.soneca;

import android.app.job.JobParameters;
import android.app.job.JobService;

// Envia o "Acordou" que ficou no celular quando a internet volta.
public class SonoSendJob extends JobService {
    @Override
    public boolean onStartJob(JobParameters p) {
        new Thread(() -> {
            boolean done = Sono.send(getApplicationContext());
            SonoPlugin.changed();
            jobFinished(p, !done);
        }).start();
        return true;
    }

    @Override
    public boolean onStopJob(JobParameters p) { return true; }
}
