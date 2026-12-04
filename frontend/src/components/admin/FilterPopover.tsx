import { SlidersHorizontal } from "lucide-react";
import { useEffect, useId, useRef, useState, type ReactNode } from "react";

interface FilterPopoverProps {
  label: string;
  count: number;
  children: ReactNode;
}

export function FilterPopover({ label, count, children }: FilterPopoverProps) {
  const [open, setOpen] = useState(false);
  const container = useRef<HTMLDivElement>(null);
  const panelId = useId();

  useEffect(() => {
    if (!open) {
      return undefined;
    }
    function closeOutside(event: MouseEvent) {
      if (!container.current?.contains(event.target as Node)) {
        setOpen(false);
      }
    }
    function closeOnEscape(event: KeyboardEvent) {
      if (event.key === "Escape") {
        setOpen(false);
      }
    }
    document.addEventListener("mousedown", closeOutside);
    document.addEventListener("keydown", closeOnEscape);
    return () => {
      document.removeEventListener("mousedown", closeOutside);
      document.removeEventListener("keydown", closeOnEscape);
    };
  }, [open]);

  return (
    <div className="filter-popover" ref={container}>
      <button
        type="button"
        className="admin-filters__more"
        aria-expanded={open}
        aria-controls={panelId}
        onClick={() => setOpen((current) => !current)}
      >
        <SlidersHorizontal size={14} aria-hidden="true" />
        {label}
        {count > 0 && <span className="admin-filters__count">{count}</span>}
      </button>
      {open && (
        <div className="filter-popover__panel" id={panelId}>
          {children}
        </div>
      )}
    </div>
  );
}
