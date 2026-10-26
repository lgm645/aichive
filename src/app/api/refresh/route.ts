// Web requests must never run the notice collector. Collection is operated
// separately through the restricted GitHub Actions workflow.
export const runtime = "nodejs";
export const dynamic = "force-dynamic";

function disabledResponse(): Response {
  return Response.json(
    { ok: false, code: "REFRESH_DISABLED" },
    { status: 403, headers: { "Cache-Control": "no-store" } },
  );
}

// Keep both legacy methods fail-closed. A mounted RefreshButton observes
// GET's non-2xx status and will not enable the collection action.
export async function GET(): Promise<Response> {
  return disabledResponse();
}

export async function POST(): Promise<Response> {
  return disabledResponse();
}
