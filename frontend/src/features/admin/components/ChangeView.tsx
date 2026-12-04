import type { AuditDetail } from "../utils/auditStory";

interface ChangeViewProps {
  details: AuditDetail[];
}

export function ChangeView({ details }: ChangeViewProps) {
  if (details.length === 0) {
    return null;
  }
  return (
    <details className="audit-details">
      <summary>Details</summary>
      <ul className="audit-changes">
        {details.map((detail) => (
          <li key={detail.label}>
            <strong>{detail.label}</strong>:{" "}
            {detail.from !== undefined && detail.to !== undefined ? (
              <>
                <del>{detail.from}</del> &rarr; <ins>{detail.to}</ins>
              </>
            ) : (
              <span>{detail.value}</span>
            )}
          </li>
        ))}
      </ul>
    </details>
  );
}
