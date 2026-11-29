import { readableText } from "../../../hooks/usePageDescription";

const MAX_LENGTH = 160;
const DATA_SOURCE_SENTENCE = " Numbers from Blizzard public data.";

export function heroPageTitle(name: string): string {
  return `${name} stats, perks, counters and best maps`;
}

export function heroPageDescription(
  name: string,
  description: string | null | undefined,
): string {
  const lead = `${name} Overwatch stats: win, pick and ban rates, perks, counters and best maps.`;
  let result = lead;
  for (const sentence of readableText(description).split(/(?<=[.!?])\s+/)) {
    if (!sentence || result.length + sentence.length + 1 > MAX_LENGTH) {
      break;
    }
    result = `${result} ${sentence}`;
  }
  return result === lead ? `${lead}${DATA_SOURCE_SENTENCE}` : result;
}
