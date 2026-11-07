import { NextResponse } from "next/server";

// The existing action has already validated input and chosen the native 303 destination.
// A JSON envelope retains fragments that a followed fetch redirect would discard.
export function formResponse(request: Request, response: NextResponse) {
  const destination = response.headers.get("Location");
  if (request.headers.get("X-Aichive-UI") !== "resilient-form" || !destination) return response;
  const headers = new Headers(response.headers);
  headers.delete("Location");
  headers.append("Vary", "X-Aichive-UI");
  return NextResponse.json({ destination }, { status: 200, headers });
}
