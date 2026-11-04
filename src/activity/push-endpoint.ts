const provider = /^(fcm\.googleapis\.com|([a-z0-9-]+\.)?push\.services\.mozilla\.com|([a-z0-9-]+\.)?push\.apple\.com|[a-z0-9-]+\.notify\.windows\.com)$/;

export function pushEndpoint(input: unknown): string {
  if (typeof input !== "string" || input.length > 2048 || /\s|\\/.test(input)) throw new Error("Invalid endpoint");
  const url = new URL(input);
  if (url.protocol !== "https:" || url.port || url.username || url.password || url.hash || url.pathname === "/" || !provider.test(url.hostname)) {
    throw new Error("Invalid endpoint");
  }
  return url.href;
}
