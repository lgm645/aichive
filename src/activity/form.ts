import { QnaError } from "../qna/public";

export async function actionFields(request: Request) {
  if (!request.body || request.headers.get("content-type")?.split(";")[0] !== "application/x-www-form-urlencoded") throw new QnaError("invalid_input");
  const reader = request.body.getReader(), decoder = new TextDecoder("utf-8", { fatal: true });
  let body = "", bytes = 0;
  try {
    while (true) {
      const { value, done } = await reader.read();
      if (done) break;
      bytes += value.length;
      if (bytes > 32768) { await reader.cancel(); throw new QnaError("invalid_input"); }
      body += decoder.decode(value, { stream: true });
    }
    body += decoder.decode();
  } finally { reader.releaseLock(); }
  const fields = new URLSearchParams(body);
  for (const key of fields.keys()) if (fields.getAll(key).length !== 1) throw new QnaError("invalid_input");
  return fields;
}
