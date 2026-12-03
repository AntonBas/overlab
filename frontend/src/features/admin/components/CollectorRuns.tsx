import clsx from "clsx";
import { ChevronDown } from "lucide-react";
import { Fragment, useState } from "react";
import { EmptyState } from "../../../components/ui/EmptyState";
import { Pagination } from "../../../components/admin/Pagination";
import { rangeSummary } from "../../../components/admin/rangeSummary";
import { formatDateTime } from "../../../utils/format";
import type { CollectorRun, CollectorRunStatus } from "../types";
import { splitWords } from "../utils/audit";
import {
  describeResult,
  describeTrigger,
  parseIssues,
} from "../utils/collector";

const PAGE_SIZE = 10;

const RESULT_TONES: Record<CollectorRunStatus, string> = {
  SUCCESS: "good",
  FAILED: "bad",
  PARTIAL: "warning",
  RUNNING: "info",
};

function formatDuration(startedAt: string, finishedAt: string | null): string {
  if (!finishedAt) {
    return "running";
  }
  const seconds = Math.max(
    0,
    Math.round(
      (new Date(finishedAt).getTime() - new Date(startedAt).getTime()) / 1000,
    ),
  );
  if (seconds < 60) {
    return `${seconds} s`;
  }
  return `${Math.floor(seconds / 60)} min ${seconds % 60} s`;
}

export function CollectorRuns({ runs }: { runs: CollectorRun[] }) {
  const [requestedPage, setPage] = useState(0);
  const [opened, setOpened] = useState<ReadonlySet<number>>(new Set());
  const totalPages = Math.max(1, Math.ceil(runs.length / PAGE_SIZE));
  const page = Math.min(requestedPage, totalPages - 1);

  if (runs.length === 0) {
    return <EmptyState>No runs yet.</EmptyState>;
  }

  function toggle(id: number) {
    setOpened((current) => {
      const next = new Set(current);
      if (!next.delete(id)) {
        next.add(id);
      }
      return next;
    });
  }

  return (
    <>
      <div className="table-wrap">
        <table className="table table--cards table--collector">
          <thead>
            <tr>
              <th scope="col">Job</th>
              <th scope="col">Result</th>
              <th scope="col">Started</th>
              <th scope="col">What it did</th>
            </tr>
          </thead>
          <tbody>
            {runs.slice(page * PAGE_SIZE, (page + 1) * PAGE_SIZE).map((run) => {
              const issues = parseIssues(run.errorSummary);
              const open = opened.has(run.id);
              return (
                <Fragment key={run.id}>
                  <tr>
                    <td data-label="Job">
                      <strong>{splitWords(run.jobName)}</strong>
                      <br />
                      <span className="muted">
                        {describeTrigger(run.trigger)}
                      </span>
                    </td>
                    <td data-label="Result">
                      <span
                        className={`collector-result collector-result--${RESULT_TONES[run.status]}`}
                      >
                        {describeResult(run.status)}
                      </span>
                      {issues.length > 0 && (
                        <button
                          type="button"
                          className="collector-issues-toggle"
                          aria-expanded={open}
                          onClick={() => toggle(run.id)}
                        >
                          {issues.length}{" "}
                          {issues.length === 1 ? "issue" : "issues"}
                          <ChevronDown
                            aria-hidden="true"
                            size={14}
                            className={clsx({ "is-open": open })}
                          />
                        </button>
                      )}
                    </td>
                    <td className="nowrap" data-label="Started">
                      {formatDateTime(run.startedAt)}
                      <br />
                      <span className="muted">
                        {formatDuration(run.startedAt, run.finishedAt)}
                      </span>
                    </td>
                    <td className="nowrap" data-label="What it did">
                      <span>
                        {`${run.requestsTotal - run.requestsFailed}/${run.requestsTotal}`}
                      </span>{" "}
                      <span className="muted">requests</span>
                      <br />
                      <span>{run.rowsSaved.toLocaleString("en-GB")}</span>{" "}
                      <span className="muted">numbers saved</span>
                    </td>
                  </tr>
                  {open && (
                    <tr className="collector-issues-row">
                      <td colSpan={4}>
                        <ul className="collector-issues">
                          {issues.map((issue) => (
                            <li key={`${issue.where}-${issue.message}`}>
                              {issue.where && <strong>{issue.where}</strong>}
                              <span>{issue.message}</span>
                            </li>
                          ))}
                        </ul>
                      </td>
                    </tr>
                  )}
                </Fragment>
              );
            })}
          </tbody>
        </table>
      </div>
      <Pagination
        page={page}
        totalPages={totalPages}
        onChange={setPage}
        summary={rangeSummary(
          page,
          PAGE_SIZE,
          Math.min(PAGE_SIZE, runs.length - page * PAGE_SIZE),
          runs.length,
        )}
      />
    </>
  );
}
