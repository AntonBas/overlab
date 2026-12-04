interface TableSearchProps {
  label: string;
  value: string;
  onChange: (value: string) => void;
}

export function TableSearch({ label, value, onChange }: TableSearchProps) {
  return (
    <input
      type="search"
      className="admin-search"
      value={value}
      placeholder={label}
      aria-label={label}
      onChange={(event) => onChange(event.target.value)}
    />
  );
}
