import { NextRequest, NextResponse } from "next/server";
import { formResponse } from "../../../form-response";
import { routeAuth } from "../../../auth/context";
import { requireAccount } from "../../../../auth/account";
import { sameOriginMutation } from "../../../../auth/validation";
import { manageSanction, reviewSanctionAppeal } from "../../../../admin/sanctions";
import { sanctionForm } from "../../../../auth/sanction-request";
import { sanctionFailure } from "../../../account/sanctions/ui";
export async function POST(request: NextRequest) {
  const response = new NextResponse(null, { status: 303 }); response.headers.set("Cache-Control", "private, no-store, max-age=0");
  let origin = request.nextUrl.origin, destination = "/admin/account-sanctions", code = "updated";
  try { const { config, client } = routeAuth(request, response); origin = config.origin; sameOriginMutation(request.headers.get("origin"), origin); await requireAccount(client);
    const form = await sanctionForm(request, "manager");
    if (["review", "close"].includes(form.get("operation")!)) { await reviewSanctionAppeal(client, form); code = "reviewed"; }
    else { const result = await manageSanction(client, form); destination += `/${result.action_id}?kind=action`; }
  } catch (error) { code = sanctionFailure(error); }
  response.headers.set("Location", new URL(`${destination}${destination.includes("?") ? "&" : "?"}message=${code}`, origin).href); return formResponse(request, response);
}
