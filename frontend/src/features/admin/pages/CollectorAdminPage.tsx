import { useEffect, useState } from "react";
import { ErrorMessage } from "../../../components/ui/ErrorMessage";
import { PageHeader } from "../../../components/ui/PageHeader";
import { Spinner } from "../../../components/ui/Spinner";
import { useFetch } from "../../../hooks/useFetch";
import { usePageTitle } from "../../../hooks/usePageTitle";
import {
  fetchCollectorJobs,
  fetchCollectorRuns,
  runCollectorJob,
} from "../api/adminApi";
import { ConfirmDialog } from "../../../components/admin/ConfirmDialog";
import { DataTable } from "../../../components/admin/DataTable";
import { StatusBadge } from "../../../components/admin/StatusBadge";
import { StatusMessage } from "../../../components/admin/StatusMessage";
import { useSave } from "../../../components/admin/useSave";
import { CollectorRuns } from "../components/CollectorRuns";
import type { CollectorJob } from "../types";
import { describeCron, describeInterval } from "../utils/cron";
import { splitWords } from "../utils/audit";

const POLL_INTERVAL_MS = 3000;

export function CollectorAdminPage() {
  usePageTitle("Admin: collector");
  const jobs = useFetch(fetchCollectorJobs, []);
  const runs = useFetch(fetchCollectorRuns, [], { keepPrevious: true });
  const [confirming, setConfirming] = useState<CollectorJob | null>(null);
  const start = useSave();
  const running = runs.data?.some((run) => run.status === "RUNNING") ?? false;
  const reloadRuns = runs.reload;

  useEffect(() => {
    if (!running) {
      return undefined;
    }
    const timer = window.setInterval(reloadRuns, POLL_INTERVAL_MS);
    return () => window.clearInterval(timer);
  }, [running, reloadRuns]);

  async function confirmRun() {
    if (!confirming) {
      return;
    }
    const name = confirming.name;
    const started = await start.run(
      () => runCollectorJob(name),
      `Job ${name} started.`,
    );
    if (started) {
      reloadRuns();
    }
    setConfirming(null);
  }

  return (
    <>
      <PageHeader
        title="Collector"
        subtitle="Manual runs send many requests to Blizzard. Use them sparingly."
      />
      <StatusMessage error={start.error} />
      {jobs.loading && <Spinner label="Loading collector jobs" />}
      {jobs.error && (
        <ErrorMessage failure={jobs.error} onRetry={jobs.reload} />
      )}
      {jobs.data && (
        <DataTable
          rows={jobs.data}
          rowKey={(job) => job.name}
          columns={[
            { header: "Job", render: (job) => splitWords(job.name) },
            {
              header: "When it runs",
              render: (job) => {
                if (!job.cron) {
                  return (
                    <>
                      After {splitWords(job.after ?? "")} finds changes
                      {job.minInterval && (
                        <>
                          <br />
                          <span className="muted">
                            at most once per {describeInterval(job.minInterval)}
                          </span>
                        </>
                      )}
                    </>
                  );
                }
                const description = describeCron(job.cron);
                return description ?? <code>{job.cron}</code>;
              },
            },
            {
              header: "State",
              render: (job) => (
                <StatusBadge
                  value={job.enabled ? "Enabled" : "Disabled"}
                  tone={job.enabled ? "good" : "neutral"}
                />
              ),
            },
            {
              header: "",
              render: (job) => (
                <button
                  type="button"
                  className="button button--ghost"
                  disabled={running || start.saving}
                  aria-label={`Run now: ${job.name}`}
                  onClick={() => setConfirming(job)}
                >
                  Run now
                </button>
              ),
            },
          ]}
        />
      )}
      <h2 className="section">Run history</h2>
      {running && <Spinner label="A run is in progress" />}
      {runs.error && (
        <ErrorMessage failure={runs.error} onRetry={runs.reload} />
      )}
      {runs.data && <CollectorRuns runs={runs.data} />}
      {confirming && (
        <ConfirmDialog
          title="Run collector"
          message={`Start ${confirming.name} now? It sends many requests to Blizzard and should not be repeated often.`}
          confirmLabel="Run"
          busy={start.saving}
          onConfirm={() => void confirmRun()}
          onCancel={() => setConfirming(null)}
        />
      )}
    </>
  );
}
