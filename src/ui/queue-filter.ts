export function queueMatches(text: string, itemStatus: string, query: string, status: string) {
  const normalize = (value: string) => value.normalize("NFKC").toLocaleLowerCase("ko");
  return (!status || itemStatus === status) && (!query.trim() || normalize(text).includes(normalize(query.trim())));
}
export function queueQuery(value: unknown) { return typeof value === "string" ? value.slice(0, 120) : ""; }
