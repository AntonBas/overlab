export function relationsTitle(name: string, hasSynergies: boolean) {
  return hasSynergies ? `${name} counters and synergies` : `${name} counters`;
}
