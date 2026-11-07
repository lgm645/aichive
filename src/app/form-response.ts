import { NextResponse } from "next/server";
import { listContext } from "../ui/list-context";

// The existing action has already validated input and chosen the native 303 destination.
// A JSON envelope retains fragments that a followed fetch redirect would discard.
export function formResponse(request: Request, response: NextResponse) {
  let destination = response.headers.get("Location");
  if(destination){
    const target=new URL(destination), context=listContext(new URL(request.url).searchParams.get("returnTo"),"");
    if(context&&/^\/(qna|notices|admin|account\/verification|account\/sanctions)(\/|$)/.test(target.pathname)){
      target.searchParams.set("returnTo",context);destination=target.href;response.headers.set("Location",destination);
    }
  }
  if (request.headers.get("X-Aichive-UI") !== "resilient-form" || !destination) return response;
  const headers = new Headers(response.headers);
  headers.delete("Location");
  headers.append("Vary", "X-Aichive-UI");
  return NextResponse.json({ destination }, { status: 200, headers });
}
