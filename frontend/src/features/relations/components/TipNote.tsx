import { AbilityText } from "../../abilities";
import { splitRelationNote } from "../utils/relationNote";

export function TipNote({ note }: { note: string }) {
  const parts = splitRelationNote(note);
  return (
    <span className="tip-note">
      {parts.reason && (
        <span className="tip-note__block tip-note__block--reason">
          <span className="tip-note__label">Why it works</span>
          <span>
            <AbilityText text={parts.reason} />
          </span>
        </span>
      )}
      {parts.limits && (
        <span className="tip-note__block tip-note__block--limits">
          <span className="tip-note__label">Limits</span>
          <span>
            <AbilityText text={parts.limits} />
          </span>
        </span>
      )}
    </span>
  );
}
