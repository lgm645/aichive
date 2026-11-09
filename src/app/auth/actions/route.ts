import { NextRequest, NextResponse } from "next/server";
import { randomUUID } from "node:crypto";
import { draftEpochCookie } from "../../../ui/draft-store";
import { formResponse } from "../../form-response";
import { routeAuth } from "../context";
import { errorMessageCode } from "../messages";
import { AuthError } from "../../../auth/public";
import { returnPath, sameOriginMutation } from "../../../auth/validation";
import { login, logout, requestRecovery, resendSignup, signup, updateRecoveredPassword, recoveryCookie } from "../../../auth/flows";
import { setNickname } from "../../../auth/account";
import { withdraw } from "../../../auth/withdrawal";
import { authForm } from "../../../auth/request";

export async function POST(request: NextRequest) {
  const response = new NextResponse(null, { status: 303 });
  response.headers.set("Cache-Control", "private, no-store, max-age=0");
  let destination = "/login", origin = request.nextUrl.origin, next = "/account/profile", operation = "";
  try {
    const { config, client } = routeAuth(request, response); origin = config.origin;
    sameOriginMutation(request.headers.get("origin"), origin);
    const { form, operation: op } = await authForm(request);
    operation = op;
    next = returnPath(form.get("next") ?? request.nextUrl.searchParams.get("next"));
    if (["signup", "resend_signup", "recovery"].includes(op)) response.cookies.set("aichive-return", next, { path: "/", httpOnly: true, sameSite: "lax", secure: origin.startsWith("https:"), maxAge: 3600 });
    destination = op === "signup" || op === "resend_signup" ? "/signup" : op === "recovery" ? "/forgot-password" : op === "password" ? "/account/reset-password" : op === "profile" ? "/account/profile" : op === "withdraw" ? "/account/withdraw" : "/login";
    switch (op) {
      case "signup": await signup(client, origin, form.get("email"), form.get("password")); destination += "?message=signup_sent"; break;
      case "resend_signup": await resendSignup(client, origin, form.get("email")); destination += "?message=signup_resend_requested"; break;
      case "login": destination = await login(client, form.get("email"), form.get("password"), form.get("next")); break;
      case "recovery": await requestRecovery(client, origin, form.get("email")); destination += "?message=recovery_sent"; break;
      case "password": {
        const token = request.cookies.get(recoveryCookie)?.value;
        response.cookies.set(recoveryCookie, "", { path: "/", httpOnly: true, sameSite: "lax", secure: origin.startsWith("https:"), maxAge: 0 });
        await updateRecoveredPassword(client, token, form.get("password")); destination = "/login?message=password_updated&next=" + encodeURIComponent(next); response.cookies.set("aichive-return", "", { path: "/", maxAge: 0 }); break;
      }
      case "logout": {
        response.cookies.set("aichive-return", "", { path: "/", maxAge: 0 });
        const device = request.cookies.get("aichive-push-device")?.value;
        if (device && /^[0-9a-f]{64}$/.test(device)) {
          try { await client.rpc("clear_my_push_device", { p_endpoint_hash: device }); } catch { /* Sign-out must still complete. */ }
          response.cookies.set("aichive-push-device", "", { path: "/", httpOnly: true, sameSite: "lax", secure: origin.startsWith("https:"), maxAge: 0 });
        }
        await logout(client); destination = "/login"; break;
      }
      case "profile": await setNickname(client, form.get("nickname")); destination = "/account/profile?message=profile_saved" + (request.nextUrl.searchParams.has("next") ? "&next=" + encodeURIComponent(next) : ""); break;
      case "withdraw": {
        response.cookies.set("aichive-return", "", { path: "/", maxAge: 0 });
        if (form.get("confirm") !== "withdraw") throw new AuthError("invalid_input");
        await withdraw(client);
        const prefix = `sb-${new URL(config.url).hostname.split(".")[0]}-auth-token`;
        for (const { name } of request.cookies.getAll()) if (name === prefix || name.startsWith(`${prefix}.`) || name === recoveryCookie) response.cookies.set(name, "", { path: "/", sameSite: "lax", secure: origin.startsWith("https:"), maxAge: 0 });
        destination = "/login?message=withdrawn_done";
        break;
      }
    }
    if (op === "logout" || op === "withdraw") {
      // Shared browser marker for draft cleanup, independent of the authorization cookies.
      response.cookies.set(draftEpochCookie, randomUUID(), { path: "/", sameSite: "lax", secure: origin.startsWith("https:") });
    }
    if (["signup", "resend_signup", "recovery"].includes(op)) {
      const target = new URL(destination, origin); target.searchParams.set("next", next);
      destination = target.pathname + target.search;
    }
  } catch (error) {
    const target = new URL(destination, origin);
    target.searchParams.set("message", errorMessageCode(error));
    if (operation === "resend_signup") target.searchParams.set("view", "resend");
    if (["login", "signup", "resend_signup", "recovery"].includes(operation) || operation === "profile" && request.nextUrl.searchParams.has("next")) target.searchParams.set("next", next);
    destination = target.pathname + target.search;
  }
  response.headers.set("Location", new URL(destination, origin).href);
  return formResponse(request, response);
}
