import { EmptyState } from "../../../components/ui/EmptyState";
import { useState } from "react";
import { FormField } from "../../../components/ui/FormField";
import { ErrorMessage } from "../../../components/ui/ErrorMessage";
import { PageHeader } from "../../../components/ui/PageHeader";
import { Spinner } from "../../../components/ui/Spinner";
import { useFetch } from "../../../hooks/useFetch";
import { useDebouncedValue } from "../../../hooks/useDebouncedValue";
import { useResettingPage } from "../../../hooks/useResettingPage";
import { usePageTitle } from "../../../hooks/usePageTitle";
import { formatDateTime } from "../../../utils/format";
import { fetchAdminUsers, fetchAuditLog } from "../api/adminApi";
import { ChangeView } from "../components/ChangeView";
import { SelectField } from "../../../components/admin/Fields";
import { Pagination } from "../../../components/admin/Pagination";
import { rangeSummary } from "../../../components/admin/rangeSummary";
import type { AuditAction, AuditFilters } from "../types";
import { actorLabel } from "../utils/audit";
import { tellAudit } from "../utils/auditStory";

const ACTIONS: { value: AuditAction; label: string }[] = [
  { value: "CREATE", label: "Added" },
  { value: "UPDATE", label: "Changed" },
  { value: "DELETE", label: "Removed" },
  { value: "LOGIN", label: "Signed in" },
  { value: "PASSWORD_CHANGE", label: "Password changed" },
];

const SECTIONS = [
  { value: "Hero", label: "Heroes" },
  { value: "HeroAbility", label: "Abilities" },
  { value: "Perk", label: "Perks" },
  { value: "HeroCategoryRelation", label: "Hero type matchups" },
  { value: "HeroRelation", label: "Hero matchups" },
  { value: "HeroCategory", label: "Hero types" },
  { value: "Guide", label: "Guides" },
  { value: "Patch", label: "Patches" },
  { value: "Map", label: "Maps" },
  { value: "User", label: "Accounts" },
  { value: "Feedback", label: "Feedback" },
  { value: "CollectorRun", label: "Data collection" },
];

const PERIODS = [
  { value: "24h", label: "Last 24 hours", hours: 24 },
  { value: "7d", label: "Last 7 days", hours: 24 * 7 },
  { value: "30d", label: "Last 30 days", hours: 24 * 30 },
];

const CUSTOM_PERIOD = "custom";

function toLocalInput(date: Date): string {
  const shifted = new Date(date.getTime() - date.getTimezoneOffset() * 60000);
  return shifted.toISOString().slice(0, 16);
}

const EMPTY: Omit<AuditFilters, "page"> = {};

export function AuditAdminPage() {
  usePageTitle("Admin: audit log");
  const [fields, setFields] = useState(EMPTY);
  const [period, setPeriod] = useState("");
  const admins = useFetch(
    () =>
      fetchAdminUsers({
        query: "",
        role: "ADMIN",
        enabled: "",
        emailVerified: "",
        provider: "",
        sort: "displayName",
        direction: "asc",
        page: 0,
      }),
    [],
  );
  const applied = useDebouncedValue(fields, 400);
  const [page, setPage] = useResettingPage(applied);
  const log = useFetch(
    () => fetchAuditLog({ ...applied, page }),
    [applied, page],
    { keepPrevious: true },
  );
  const filtered = Object.values(fields).some(Boolean);

  function change(key: keyof typeof fields, value: string) {
    setFields((current) => ({ ...current, [key]: value }));
  }

  function choosePeriod(value: string) {
    setPeriod(value);
    const preset = PERIODS.find((entry) => entry.value === value);
    setFields((current) => ({
      ...current,
      from: preset
        ? toLocalInput(new Date(Date.now() - preset.hours * 3600000))
        : "",
      to: "",
    }));
  }

  return (
    <>
      <PageHeader title="Audit log" />
      <div className="admin-filters">
        <SelectField
          label="Section"
          name="entityType"
          value={fields.entityType ?? ""}
          onChange={(event) => change("entityType", event.target.value)}
        >
          <option value="">All</option>
          {SECTIONS.map((section) => (
            <option key={section.value} value={section.value}>
              {section.label}
            </option>
          ))}
        </SelectField>
        <SelectField
          label="What happened"
          name="action"
          value={fields.action ?? ""}
          onChange={(event) => change("action", event.target.value)}
        >
          <option value="">Anything</option>
          {ACTIONS.map((action) => (
            <option key={action.value} value={action.value}>
              {action.label}
            </option>
          ))}
        </SelectField>
        <SelectField
          label="Who"
          name="actorId"
          value={fields.actorId ?? ""}
          onChange={(event) => change("actorId", event.target.value)}
        >
          <option value="">Anyone</option>
          {admins.data?.content.map((admin) => (
            <option key={admin.id} value={String(admin.id)}>
              {admin.displayName}
            </option>
          ))}
        </SelectField>
        <SelectField
          label="When"
          name="period"
          value={period}
          onChange={(event) => choosePeriod(event.target.value)}
        >
          <option value="">Any time</option>
          {PERIODS.map((entry) => (
            <option key={entry.value} value={entry.value}>
              {entry.label}
            </option>
          ))}
          <option value={CUSTOM_PERIOD}>Custom range</option>
        </SelectField>
        {period === CUSTOM_PERIOD && (
          <>
            <FormField
              label="From"
              name="from"
              type="datetime-local"
              value={fields.from ?? ""}
              onChange={(event) => change("from", event.target.value)}
            />
            <FormField
              label="To"
              name="to"
              type="datetime-local"
              value={fields.to ?? ""}
              onChange={(event) => change("to", event.target.value)}
            />
          </>
        )}
        {filtered && (
          <button
            type="button"
            className="button button--ghost"
            onClick={() => {
              setFields(EMPTY);
              setPeriod("");
            }}
          >
            Reset
          </button>
        )}
      </div>
      {log.loading && <Spinner label="Loading audit log" />}
      {log.error && <ErrorMessage failure={log.error} onRetry={log.reload} />}
      {log.data && log.data.content.length === 0 && (
        <EmptyState kind="no-match">No entries match these filters.</EmptyState>
      )}
      {log.data && log.data.content.length > 0 && (
        <div className="table-wrap">
          <table className="table table--cards table--audit">
            <thead>
              <tr>
                <th scope="col">When</th>
                <th scope="col">Who</th>
                <th scope="col">What happened</th>
              </tr>
            </thead>
            <tbody>
              {log.data.content.map((entry) => {
                const story = tellAudit(entry);
                return (
                  <tr key={entry.id}>
                    <td className="nowrap" data-label="When">
                      {formatDateTime(entry.occurredAt)}
                    </td>
                    <td data-label="Who">
                      {actorLabel(entry.actorId, entry.actorName)}
                    </td>
                    <td data-label="What happened">
                      <span className="audit-story">
                        <span
                          className={`audit-verb audit-verb--${story.tone}`}
                        >
                          {story.verb}
                        </span>
                        {story.headline && (
                          <span className="audit-headline">
                            {story.headline}
                          </span>
                        )}
                      </span>
                      <ChangeView details={story.details} />
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
      {log.data && (
        <Pagination
          page={page}
          totalPages={log.data.totalPages}
          onChange={setPage}
          summary={
            log.data.content.length > 0
              ? rangeSummary(
                  page,
                  log.data.size,
                  log.data.content.length,
                  log.data.totalElements,
                )
              : undefined
          }
        />
      )}
    </>
  );
}
