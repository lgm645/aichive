import { uiFixtureDependency } from "./ui-fixture-dependencies";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import { runInNewContext } from "node:vm";
import { load } from "cheerio";
import { renderToStaticMarkup } from "react-dom/server";
import * as jsxRuntime from "react/jsx-runtime";
import ts from "typescript";
import type { Account, Profile } from "../../src/auth/public";
import { publicIdentity } from "../../src/auth/account";

function component(file: string, dependencies: Record<string, unknown> = {}) {
  const exports: Record<string, any> = {};
  runInNewContext(ts.transpileModule(readFileSync(file, "utf8"), {
    compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022, jsx: ts.JsxEmit.ReactJSX },
  }).outputText, { exports, require(name: string) {
      const ui = uiFixtureDependency(name); if (ui !== undefined) return ui;
    if (name === "react/jsx-runtime") return jsxRuntime;
    if (name === "next/link") return { default: ({ children, ...props }: any) => jsxRuntime.jsx("a", { ...props, children }) };
    if (name.endsWith(".module.css")) return { default: {} };
    assert(Object.hasOwn(dependencies, name), `Unexpected dependency: ${name}`);
    return dependencies[name];
  } });
  return exports;
}
const { ProfileGuide } = component("src/app/account/profile/guide.tsx");
const profileIcons = component("src/app/icons.tsx");
test("guide text and links have readable contrast in the actual light and dark palettes", () => {
  const css = readFileSync("src/app/account/profile/guide.module.css", "utf8");
  const frame = readFileSync("src/app/(auth)/form.module.css", "utf8");
  const roots = [...readFileSync("src/app/globals.css", "utf8").matchAll(/:root\s*\{([^}]+)\}/g)];
  assert.equal(roots.length, 2);
  const declaration = (block: string, property: string) => new RegExp(`(?:^|;)\\s*${property}:\\s*([^;]+)`).exec(block)?.[1]?.trim();
  const guide = /\.guide\s*\{([^}]+)\}/.exec(css)![1], links = /\.guide a\s*\{([^}]+)\}/.exec(css)?.[1] ?? "";
  const inherited = declaration(/\.frame\s*\{([^}]+)\}/.exec(frame)![1], "color")!;
  const luminance = (hex: string) => {
    assert.match(hex, /^#[\da-f]{6}$/i);
    const values = [1, 3, 5].map(i => parseInt(hex.slice(i, i + 2), 16) / 255)
      .map(n => n <= .04045 ? n / 12.92 : ((n + .055) / 1.055) ** 2.4);
    return values[0] * .2126 + values[1] * .7152 + values[2] * .0722;
  };
  const basePalette = Object.fromEntries([...roots[0][1].matchAll(/(--[\w-]+):\s*([^;]+);/g)].map(m => [m[1], m[2].trim()]));
  for (const [index, root] of roots.entries()) {
    const palette = { ...basePalette, ...Object.fromEntries([...root[1].matchAll(/(--[\w-]+):\s*([^;]+);/g)].map(m => [m[1], m[2].trim()])) };
    const resolve = (value: string) => {
      let previous;
      const seen = new Set<string>();
      do { assert(!seen.has(value), "CSS variable cycle"); seen.add(value); previous = value; value = value.replace(/var\((--[\w-]+)(?:,\s*(#[\da-f]{6}))?\)/gi, (_, key, fallback) => palette[key] ?? fallback ?? ""); } while (value !== previous);
      return value;
    };
    const background = luminance(resolve(declaration(guide, "background")!));
    assert.equal(declaration(/\.frame a\s*\{([^}]+)\}/.exec(frame)![1], "color"), "inherit");
    for (const [kind, value] of [["body", declaration(guide, "color") ?? inherited], ["link", declaration(links, "color") ?? ""], ["account frame", inherited]] as const) {
      const foreground = luminance(resolve(value)), contrast = (Math.max(foreground, background) + .05) / (Math.min(foreground, background) + .05);
      assert(contrast >= 4.5, `${index ? "dark" : "light"} ${kind} contrast ${contrast.toFixed(2)}:1 is below 4.5:1`);
    }
    palette["--fg"] = "#123456";
    assert.equal(resolve(inherited), "#123456", "existing reviewer foreground override remains supported");
  }
});
for (const verification of ["unverified", "verified", "revoked"] as const) for (const hasNickname of [false, true]) {
  test(`profile guidance: ${verification}, nickname=${hasNickname}`, () => {
    const $ = load(renderToStaticMarkup(jsxRuntime.jsx(ProfileGuide, { verification, hasNickname })));
    const guide = $('section[aria-labelledby="profile-guide-title"]');
    assert.equal(guide.find("ol > li").length, 3);
    assert.equal(guide.find('a[href="#nickname"]').length, hasNickname ? 0 : 1);
    assert.equal(guide.find("li").first().text().includes("완료"), hasNickname);
    const verificationStep = guide.find("li").eq(1);
    assert.equal(verificationStep.text().includes("완료"), verification === "verified");
    assert.match(verificationStep.text(), /이메일 확인과 별개/);
    assert.match(verificationStep.text(), /인공지능전공 재학생/);
    assert.equal(verificationStep.find('a[href="/account/verification"]').text(),
      verification === "unverified" ? "회원 인증 상태·신청" : "회원 인증 상태 확인");
    if (verification === "unverified") assert(!verificationStep.text().includes("신청하지"));
    if (verification === "revoked") { assert.match(verificationStep.text(), /취소/); assert(!verificationStep.text().includes("신청")); }
    for (const href of ["/notices/sources", "/notices", "/qna"]) assert.equal(guide.find(`a[href="${href}"]`).length, 1);
    assert.match(guide.text(), /회원 인증 전에도/);
    assert.match(guide.text(), /활동 제한/);
    assert.equal(guide.find('a[href="/qna/new"], form, input').length, 0, "guidance must not invent write eligibility or mutations");
  });
}

function profilePage({ profile, denied = false, admin = false, adminError = false }: { profile: Profile | null; denied?: boolean; admin?: boolean; adminError?: boolean }) {
  const calls: string[] = [], client = { rpc: async (name: string) => { assert.equal(name, "has_initial_admin_access"); calls.push("adminAccess");
    if (adminError) throw new Error("synthetic-admin-unavailable"); return { data: admin, error: null }; } };
  const account: Account = { account_id: "11111111-1111-4111-8111-111111111111", lifecycle: "active", member_verification: "unverified", verified_cohort: null };
  const { default: Page } = component("src/app/account/profile/page.tsx", {
    "../../(auth)/form": { AuthFrame: ({ title, message, children, signedIn }: any) => jsxRuntime.jsxs("main", { "data-signed-in": signedIn ? "true" : "false", children: [jsxRuntime.jsx("h1", { children: title }), message, children] }) },
    "../../auth/context": { pageAuth: async () => { calls.push("pageAuth"); return client; } },
    "../../auth/messages": { errorMessageCode: () => "unavailable" },
    "../../../auth/account": {
      requireAccount: async (value: unknown) => { assert.equal(value, client); calls.push("requireAccount"); if (denied) throw new Error("synthetic-private-failure"); return account; },
      ownProfile: async (value: unknown) => { assert.equal(value, client); calls.push("ownProfile"); return profile; },
      publicIdentity,
    },
    "./guide": { ProfileGuide },
    "../../icons": profileIcons,
  });
  return { Page, calls, account };
}
test("profile page uses already-read state and preserves native profile/logout forms", async () => {
  for (const profile of [null, { account_id: "11111111-1111-4111-8111-111111111111", nickname: "새회원" }]) {
    const { Page, calls, account } = profilePage({ profile });
    const html = renderToStaticMarkup(await Page({ searchParams: Promise.resolve({}) })), $ = load(html);
    assert.deepEqual(calls, ["pageAuth", "requireAccount", "ownProfile", "adminAccess"]);
    assert(!html.includes(account.account_id));
    assert.equal($("main").attr("data-signed-in"), "true");
    const shortcuts = $('nav[aria-label="내 활동 바로가기"]');
    assert.deepEqual(shortcuts.find("a").map((_, link) => $(link).attr("href")).get(), ["/qna/my-posts", "/notices", "/account/notifications"]);
    assert.equal($("#nickname").closest("details").is("[open]"), profile === null);
    assert.equal($("form").length, 2);
    assert.equal($('form[action="/auth/actions"][method="post"]').length, 2);
    assert.equal($('input[name="operation"][value="profile"]').length, 1);
    assert.equal($('input[name="operation"][value="logout"]').length, 1);
    assert.equal($('input#nickname[name="nickname"]').attr("value"), profile?.nickname ?? "");
    assert.equal($('input#nickname').attr("maxlength"), "256");
    assert.equal($('input#nickname').attr("autocomplete"), "nickname");
    assert.equal($('input#nickname[required]').length, 1);
  }
});

test("profile administrator entry requires confirmed server authority and optional rollout failure preserves profile", async () => {
  for (const [admin, adminError, expected] of [[true, false, 1], [false, false, 0], [true, true, 0]] as const) {
    const { Page } = profilePage({ profile: null, admin, adminError });
    const html = renderToStaticMarkup(await Page({ searchParams: Promise.resolve({}) })), $ = load(html);
    assert.equal($('a[href="/account/admin"]').length, expected);
    assert.equal($("main").attr("data-signed-in"), "true");
    assert(!html.includes("synthetic-admin"));
  }
});
test("denied account follows the existing safe error path without guidance or mutations", async () => {
  const { Page, calls } = profilePage({ profile: null, denied: true });
  const html = renderToStaticMarkup(await Page({ searchParams: Promise.resolve({}) })), $ = load(html);
  assert.deepEqual(calls, ["pageAuth", "requireAccount"]);
  assert.equal($("main").attr("data-signed-in"), "false");
  assert.equal($('section[aria-labelledby="profile-guide-title"], form').length, 0);
  assert(!html.includes("synthetic-private-failure"));
  assert.match($("main").text(), /로그인 상태를 확인/);
});
