import { Coffee } from "lucide-react";
import { supportUrl } from "../../features/legal";

interface SupportLinkProps {
  variant: "header" | "footer";
}

export function SupportLink({ variant }: SupportLinkProps) {
  const url = supportUrl();
  if (!url) {
    return null;
  }
  if (variant === "header") {
    return (
      <a
        className="site-header__support"
        href={url}
        target="_blank"
        rel="noopener noreferrer"
        aria-label="Support Overlab"
        title="Support Overlab"
      >
        <Coffee aria-hidden="true" size={18} />
      </a>
    );
  }
  return (
    <a href={url} target="_blank" rel="noopener noreferrer">
      Support the project
    </a>
  );
}
