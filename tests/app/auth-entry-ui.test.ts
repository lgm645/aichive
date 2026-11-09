import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { runInNewContext } from "node:vm";
import test from "node:test";
import { load } from "cheerio";
import * as jsx from "react/jsx-runtime";
import { renderToStaticMarkup } from "react-dom/server";
import ts from "typescript";
import { uiFixtureDependency } from "./ui-fixture-dependencies";
import * as validation from "../../src/auth/validation";
import { messages } from "../../src/app/auth/messages";

function component(file: string, dependencies: Record<string, unknown> = {}) {
  const exports: Record<string, any> = {};
  runInNewContext(ts.transpileModule(readFileSync(file, "utf8"), { compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022, jsx: ts.JsxEmit.ReactJSX } }).outputText, {
    exports,
    require(name: string) {
      if (Object.hasOwn(dependencies, name)) return dependencies[name];
      const shared = uiFixtureDependency(name); if (shared !== undefined) return shared;
      if (name === "react/jsx-runtime") return jsx;
      if (name === "next/link") return { default: ({ children, ...props }: any) => jsx.jsx("a", { ...props, children }) };
      if (name.endsWith(".module.css")) return { default: {} };
      assert.fail(`Unexpected UI dependency: ${name}`);
    },
  });
  return exports;
}
const frame = component("src/app/(auth)/form.tsx", { "../auth/context": { authConfigured: () => true }, "../auth/messages": { messages } });
const emailForm = component("src/app/(auth)/email-request-form.tsx");
const login = component("src/app/(auth)/login/page.tsx", { "../form": frame }).default;
const signup = component("src/app/(auth)/signup/page.tsx", { "../form": frame, "../email-request-form": emailForm }).default;
const page = async (render: typeof login, params: Record<string, string>) => load(renderToStaticMarkup(await render({ searchParams: Promise.resolve(params) })));

test("login keeps native submission, safe next and password-manager semantics with contextual recovery", async () => {
  for (const next of ["/qna/new", "https://outside.invalid/", "//outside.invalid/"]) {
    const $ = await page(login, { next });
    const form = $("form").first();
    assert.equal(form.attr("action"), "/auth/actions"); assert.equal(form.attr("method"), "post");
    assert.equal(form.find('[name="operation"]').val(), "login");
    assert.equal(form.find('[name="next"]').val(), validation.returnPath(next));
    assert.equal(form.find('[name="email"]').attr("autocomplete"), "username");
    assert.equal(form.find('[name="email"]').attr("inputmode"), "email");
    const password = form.find('[name="password"]');
    assert.equal(password.attr("autocomplete"), "current-password");
    assert.equal($(`label[for="${password.attr("id")}"]`).text(), "비밀번호");
    assert.equal(form.find('button[aria-label="비밀번호 표시"]').attr("aria-controls"), password.attr("id"));
    assert.equal(form.find('button[aria-label="비밀번호 표시"]').attr("aria-pressed"), undefined);
    const recovery = new URL(form.find('a[href^="/forgot-password"]').attr("href")!, "https://aichive.invalid");
    assert.equal(recovery.searchParams.get("next"), validation.returnPath(next));
    const nav = $('nav[aria-label="계정 메뉴"]');
    assert.equal(nav.find('a[href^="/login"],a[href="/account/profile"]').length, 0);
    assert.equal(new URL(nav.find('a[href^="/signup"]').attr("href")!, "https://aichive.invalid").searchParams.get("next"), validation.returnPath(next));
  }
});

test("the login help link opens the resend form with the validated task destination", async () => {
  for (const next of ["/qna/new", "//outside.invalid/"]) {
    const loginPage = await page(login, { next });
    const target = new URL(loginPage('details a[href^="/signup"]').attr("href")!, "https://aichive.invalid");
    assert.equal(target.pathname, "/signup");
    assert.equal(target.searchParams.get("next"), validation.returnPath(next));
    assert.equal(target.hash, "#resend-signup");
    const $ = await page(signup, Object.fromEntries(target.searchParams));
    const disclosure = $(target.hash).parent();
    assert.notEqual(disclosure.attr("open"), undefined);
    const form = disclosure.find('form:has(input[value="resend_signup"])');
    assert.equal(form.attr("method"), "post");
    assert.equal(new URL(form.attr("action")!, target.origin).searchParams.get("next"), validation.returnPath(next));
  }
});

test("signup accepts general email and retains signup/resend boundaries and new-password constraints", async () => {
  const $ = await page(signup, { next: "/qna/new" });
  const form = $('form:has(input[value="signup"])');
  assert.equal(form.attr("method"), "post");
  assert.equal(new URL(form.attr("action")!, "https://aichive.invalid").searchParams.get("next"), "/qna/new");
  assert.equal(form.find('[name="email"]').attr("type"), "email");
  assert.equal(form.find('[name="email"]').attr("pattern"), undefined);
  assert.equal(form.find('[name="password"]').attr("autocomplete"), "new-password");
  assert.equal(form.find('[name="password"]').attr("minlength"), "8");
  assert.equal(form.find('[name="password"]').attr("maxlength"), "128");
  assert.equal($('form:has(input[value="resend_signup"]) [name="password"]').length, 0);
  assert.equal($("#resend-signup").parent().attr("open"), undefined);
  assert.match($.text(), /학교 이메일이 아니어도 가입할 수 있습니다/);
  assert.equal(form.closest("details").length, 0);
});

test("email feedback names the specific action during submission and on failure", () => {
  for (const [operation, description] of [
    ["signup", "가입 확인 이메일을 요청"],
    ["resend_signup", "가입 확인 이메일을 다시 요청"],
    ["recovery", "비밀번호 재설정 이메일을 요청"],
  ]) {
    const { props } = emailForm.EmailRequestForm({ operation, label: "이메일 요청" });
    assert(props.pendingMessage.startsWith(description));
    assert(props.errorTitle.startsWith(description));
  }
});

test("mail waiting remains privacy-preserving and puts a new signup behind explicit disclosure", async () => {
  const $ = await page(signup, { message: "signup_sent", next: "/qna/new" });
  assert.equal($("h1").text(), "가입 메일 확인");
  assert.equal($('[role="status"]').text(), messages.signup_sent);
  assert.equal($('section[aria-label="이메일 확인 대기"] ol li').length, 3);
  const alternative = $('form:has(input[value="signup"])').closest("details");
  assert.equal(alternative.length, 1); assert.equal(alternative.attr("open"), undefined);
  assert.equal($('nav[aria-label="계정 메뉴"] a[href^="/signup"]').length, 0);
});
