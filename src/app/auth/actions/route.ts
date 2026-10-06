import { NextRequest, NextResponse } from "next/server";
import { routeAuth } from "../context";
import { errorMessageCode } from "../messages";
import { AuthError } from "../../../auth/public";
import { sameOriginMutation } from "../../../auth/validation";
import { login, logout, requestRecovery, signup, updateRecoveredPassword, recoveryCookie } from "../../../auth/flows";
import { setNickname } from "../../../auth/account";
import { withdraw } from "../../../auth/withdrawal";

export async function POST(request: NextRequest) {
  const response = new NextResponse(null, { status: 303 });
  response.headers.set("Cache-Control", "private, no-store, max-age=0");
  let destination = "/login", origin = request.nextUrl.origin;
  try {
    const { config, client } = routeAuth(request, response); origin = config.origin;
    sameOriginMutation(request.headers.get("origin"), origin);
    if (!request.headers.get("content-type")?.startsWith("application/x-www-form-urlencoded") || Number(request.headers.get("content-length")) > 8192) throw new AuthError("invalid_input");
    const form = await request.formData(), op = form.get("operation");
    const fields: Record<string, string[]> = { signup: ["email", "password"], login: ["email", "password", "next"], recovery: ["email"], password: ["password"], logout: [], profile: ["nickname"], withdraw: ["confirm"] };
    if (typeof op !== "string" || !Object.hasOwn(fields, op)) throw new AuthError("invalid_input");
    for (const key of form.keys()) if ((key !== "operation" && !fields[op].includes(key)) || form.getAll(key).length !== 1) throw new AuthError("invalid_input");
    destination = op === "signup" ? "/signup" : op === "recovery" ? "/forgot-password" : op === "password" ? "/account/reset-password" : op === "profile" ? "/account/profile" : op === "withdraw" ? "/account/withdraw" : "/login";
    switch (op) {
      case "signup": await signup(client, origin, form.get("email"), form.get("password")); destination += "?message=signup_sent"; break;
      case "login": destination = await login(client, form.get("email"), form.get("password"), form.get("next")); break;
      case "recovery": await requestRecovery(client, origin, form.get("email")); destination += "?message=recovery_sent"; break;
      case "password": {
        const token = request.cookies.get(recoveryCookie)?.value;
        response.cookies.set(recoveryCookie, "", { path: "/", httpOnly: true, sameSite: "lax", secure: origin.startsWith("https:"), maxAge: 0 });
        await updateRecoveredPassword(client, token, form.get("password")); destination = "/login?message=password_updated"; break;
      }
      case "logout": await logout(client); destination = "/login"; break;
      case "profile": await setNickname(client, form.get("nickname")); destination = "/account/profile?message=profile_saved"; break;
      case "withdraw": {
        if (form.get("confirm") !== "withdraw") throw new AuthError("invalid_input");
        await withdraw(client);
        const prefix = `sb-${new URL(config.url).hostname.split(".")[0]}-auth-token`;
        for (const { name } of request.cookies.getAll()) if (name === prefix || name.startsWith(`${prefix}.`) || name === recoveryCookie) response.cookies.set(name, "", { path: "/", sameSite: "lax", secure: origin.startsWith("https:"), maxAge: 0 });
        destination = "/login?message=withdrawn_done";
        break;
      }
    }
  } catch (error) { destination += `?message=${errorMessageCode(error)}`; }
  response.headers.set("Location", new URL(destination, origin).href);
  return response;
}
