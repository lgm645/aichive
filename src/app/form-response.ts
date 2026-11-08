import { NextResponse } from "next/server";
import { listContext } from "../ui/list-context";

export function requestListContext(request: Request) {
  const values = new URL(request.url).searchParams.getAll("returnTo");
  return values.length === 1 ? listContext(values[0], "") : "";
}

// The existing action has already validated input and chosen the native 303 destination.
// A JSON envelope retains fragments that a followed fetch redirect would discard.
export function formResponse(request: Request, response: NextResponse) {
  let destination = response.headers.get("Location");
  const requestUrl = new URL(request.url);
  const context = requestListContext(request);
  if (destination && context) {
    const target = new URL(destination);
    if (target.origin === requestUrl.origin && /^\/(qna|notices|admin|account\/verification|account\/sanctions)(\/|$)/.test(target.pathname)) {
      const list = new URL(context, target.origin);
      if (list.pathname === target.pathname) {
        for (const [key, value] of list.searchParams) {
          if (!target.searchParams.has(key)) target.searchParams.set(key, value);
        }
      } else {
        target.searchParams.set("returnTo", context);
      }
      destination = target.href;
      response.headers.set("Location", destination);
    }
  }
  if (request.headers.get("X-Aichive-UI") !== "resilient-form" || !destination) return response;
  const headers = new Headers(response.headers);
  headers.delete("Location");
  headers.append("Vary", "X-Aichive-UI");
  return NextResponse.json({ destination }, { status: 200, headers });
}
