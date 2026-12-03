import { Link } from "react-router-dom";
import { PageHeader } from "../../../components/ui/PageHeader";
import { useFetch } from "../../../hooks/useFetch";
import { usePageTitle } from "../../../hooks/usePageTitle";
import { formatRelativeTime } from "../../../utils/format";
import { fetchFeedback } from "../../feedback/admin/api/feedbackAdminApi";
import { fetchAuditLog, fetchCollectorRuns } from "../api/adminApi";
import { ADMIN_SECTIONS } from "../components/adminSections";
import { actorLabel } from "../utils/audit";
import { tellAudit } from "../utils/auditStory";
import { describeResult } from "../utils/collector";

function AttentionCard({
  to,
  title,
  text,
  hint,
  tone,
}: {
  to: string;
  title: string;
  text: string;
  hint?: string;
  tone: "good" | "warning" | "neutral";
}) {
  return (
    <li>
      <Link className={`admin__attention admin__attention--${tone}`} to={to}>
        <span className="admin__attention-title">{title}</span>
        <span className="admin__attention-text">{text}</span>
        {hint && <span className="admin__attention-hint">{hint}</span>}
      </Link>
    </li>
  );
}

function Attention() {
  const messages = useFetch(() => fetchFeedback("NEW"), []);
  const runs = useFetch(fetchCollectorRuns, []);
  const audit = useFetch(() => fetchAuditLog({ page: 0 }), []);
  const waiting = messages.data?.length ?? null;
  const lastRun = runs.data?.[0];
  const lastChange = audit.data?.content[0];
  const story = lastChange ? tellAudit(lastChange) : null;
  const runTone =
    lastRun?.status === "SUCCESS"
      ? "good"
      : lastRun?.status === "RUNNING"
        ? "neutral"
        : "warning";

  return (
    <ul className="admin__attention-list" aria-label="What needs attention">
      {waiting !== null && (
        <AttentionCard
          to="/admin/feedback"
          title="Visitor messages"
          text={
            waiting === 0
              ? "Nothing waiting"
              : `${waiting} ${waiting === 1 ? "message" : "messages"} to read`
          }
          tone={waiting === 0 ? "good" : "warning"}
        />
      )}
      {lastRun && (
        <AttentionCard
          to="/admin/collector"
          title="Last data collection"
          text={describeResult(lastRun.status)}
          hint={formatRelativeTime(lastRun.startedAt)}
          tone={runTone}
        />
      )}
      {lastChange && story && (
        <AttentionCard
          to="/admin/audit"
          title="Latest change"
          text={[story.verb, story.headline].filter(Boolean).join(" ")}
          hint={`${actorLabel(lastChange.actorId, lastChange.actorName)}, ${formatRelativeTime(lastChange.occurredAt)}`}
          tone="neutral"
        />
      )}
    </ul>
  );
}

export function AdminHomePage() {
  usePageTitle("Admin");
  return (
    <>
      <PageHeader
        title="Admin"
        subtitle="Manage site content and the collector."
      />
      <Attention />
      <ul className="admin__cards">
        {ADMIN_SECTIONS.map((section) => (
          <li key={section.to}>
            <Link className="admin__card" to={section.to}>
              <span className="admin__card-icon">
                <section.icon size={20} aria-hidden="true" />
              </span>
              <span className="admin__card-title">{section.label}</span>
              <span className="admin__card-text">{section.description}</span>
            </Link>
          </li>
        ))}
      </ul>
    </>
  );
}
