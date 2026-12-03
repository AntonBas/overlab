import { AllItemsIcon } from "./AllItemsIcon";

interface AllRolesBadgeProps {
  label: string;
  compact?: boolean;
}

export function AllRolesBadge({ label, compact = false }: AllRolesBadgeProps) {
  return (
    <span className="role-badge">
      <AllItemsIcon />
      {compact ? <span className="visually-hidden">{label}</span> : label}
    </span>
  );
}
