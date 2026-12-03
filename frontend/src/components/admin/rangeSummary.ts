export function rangeSummary(
  page: number,
  pageSize: number,
  shown: number,
  total: number,
): string {
  if (shown >= total) {
    return `${total} ${total === 1 ? "row" : "rows"}`;
  }
  return `${page * pageSize + 1}\u2013${page * pageSize + shown} of ${total}`;
}
