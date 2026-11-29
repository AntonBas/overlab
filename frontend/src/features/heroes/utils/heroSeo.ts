import { readableText } from "../../../hooks/usePageDescription";

const MIN_LENGTH = 90;
const MAX_LENGTH = 160;
const DATA_SOURCE_SENTENCE = " Numbers from Blizzard public data.";

export function heroPageTitle(name: string): string {
  return `${name} stats, perks, counters and best maps`;
}

export function heroPageDescription(
  name: string,
  description: string | null | undefined,
  abilityNames?: ReadonlyMap<string, string>,
): string {
  let result = `${name} Overwatch guide.`;
  for (const sentence of readableText(description, abilityNames).split(
    /(?<=[.!?])\s+/,
  )) {
    if (!sentence || result.length + sentence.length + 1 > MAX_LENGTH) {
      break;
    }
    result = `${result} ${sentence}`;
  }
  return result.length >= MIN_LENGTH
    ? result
    : `${name} Overwatch stats: win, pick and ban rates, perks, counters and best maps.${DATA_SOURCE_SENTENCE}`;
}
