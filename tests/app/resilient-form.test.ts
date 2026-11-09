import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { runInNewContext } from "node:vm";
import test from "node:test";
import * as jsxRuntime from "react/jsx-runtime";
import ts from "typescript";
import * as feedback from "../../src/ui/action-result";
import { messages } from "../../src/app/auth/messages";

function mountedForm(currentPath = "/forgot-password", props: Record<string, unknown> = {}) {
  const slots: any[] = [], listeners = new Map<string, (event: any) => void>();
  let cursor = 0, calls = 0, resolve!: (value: any) => void, reject!: (error: Error) => void;
  const response = new Promise((yes, no) => { resolve = yes; reject = no; });
  const navigations: string[] = [], replaced: string[] = [], sent: URLSearchParams[] = [], origin = "https://aichive.example";
  const current = new URL(currentPath, origin);
  let reloads = 0;
  const exported: Record<string, any> = {}, buttons = [{ disabled: false }, { disabled: true }];
  const fields = [{ disabled: false }, { disabled: true }];
  const values = new Map([["operation", "recovery"], ["email", "synthetic@example.edu"]]);
  const dom = { action: origin + "/auth/actions", enctype: "application/x-www-form-urlencoded", querySelectorAll: () => [...fields,...buttons], values };
  const code = ts.transpileModule(readFileSync("src/ui/resilient-form.tsx", "utf8"), { compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022, jsx: ts.JsxEmit.ReactJSX } }).outputText;
  runInNewContext(code, { exports: exported, URL, URLSearchParams, AbortSignal,AbortController,setTimeout,clearTimeout,
    FormData: class { data: Map<string,string>; constructor(form: typeof dom) { this.data = new Map(form.values); } get(key: string) { return this.data.get(key); } [Symbol.iterator]() { return this.data[Symbol.iterator](); } },
    fetch: (_url: URL, options: { body: URLSearchParams }) => { calls++; sent.push(options.body); return response; },
    location: { origin, pathname: current.pathname, search: current.search, assign: (path: string) => navigations.push(path), reload: () => { reloads++; } },
    history: { state: null, replaceState: (_state: unknown, _title: string, path: string) => replaced.push(path) },
    window: { addEventListener: (name: string, fn: (event: any) => void) => listeners.set(name, fn), removeEventListener: (name: string) => listeners.delete(name) },
    require(name: string) {
      if (name === "react/jsx-runtime") return jsxRuntime;
      if (name === "./action-result") return feedback;
      if (name === "./form-feedback") return {FormFeedbackProvider:jsxRuntime.Fragment,FieldErrorSummary:()=>null,useFormFeedback:()=>({context:{},summaryId:"test-summary",validate:()=>true,server(){},invalid(){},input(){}})};
      if (name === "./navigation-context") return {useListContext:()=>undefined};
      if (name === "./list-context") return {withListContext:(path:string)=>path};
      if (name === "./draft-store") return { clearDrafts() {} };
      if (name === "next/navigation") return { useRouter: () => ({ refresh() {} }) };
      assert.equal(name, "react");
      return {
        useRef(initial: any) { const i=cursor++; return slots[i] ??= { current: initial }; },
        useState(initial: any) { const i=cursor++; if (!(i in slots)) slots[i]=initial; return [slots[i], (value: any) => { slots[i]=value; }]; },
        useId: () => "test-feedback",
        useEffect(effect: () => void, dependencies: any[]) { const i=cursor++; const prior=slots[i]; if (!prior || dependencies.some((v,j) => v!==prior[j])) { effect(); slots[i]=dependencies; } },
      };
    },
  });
  const render = () => { cursor=0; return exported.ResilientForm({ action: "/auth/actions", method: "post", children: jsxRuntime.jsx("button", { type: "submit", children: "이메일 받기" }), ...props }).props.children; };
  return { render, buttons, fields, values, sent, navigations, replaced, reloads: () => reloads, calls: () => calls,
    submit: (form: any) => form.props.onSubmit({ preventDefault() {}, currentTarget: dom, nativeEvent: { submitter: null } }),
    restore: (persisted: boolean) => listeners.get("pageshow")?.({ persisted }),
    resolve: (code: string) => resolve({ ok: true, redirected: true, headers: new Headers(), url: origin + "/forgot-password?message=" + code }),
    resolveJson: (destination: unknown) => resolve({ ok: true, headers: new Headers({ "Content-Type": "application/json" }), json: async () => ({ destination }) }), reject,
  };
}

test("one synchronous submit, external live status and coded failure preserve input and button states", async () => {
  const ui=mountedForm(), [form,status]=ui.render();
  assert.equal(form.props.method,"post"); assert.equal(status.props.role,"status"); assert.equal(status.props["aria-atomic"],"true");
  const pending=ui.submit(form); await ui.submit(form); assert.equal(ui.calls(),1);
  assert.equal(ui.buttons[0].disabled,true); assert.equal(ui.render()[0].props["aria-busy"],true);
  assert.deepEqual(ui.fields.map(field=>field.disabled),[true,true],"editing cannot diverge from the submitted snapshot while pending");
  ui.restore(false); await ui.submit(form); assert.equal(ui.calls(),1,"initial pageshow cannot unlock the request");
  assert.equal(ui.sent[0].get("email"),"synthetic@example.edu");
  ui.resolve("invalid_input"); await pending;
  assert.equal(ui.values.get("email"),"synthetic@example.edu"); assert.deepEqual(ui.buttons.map(b=>b.disabled),[false,true]);
  assert.deepEqual(ui.fields.map(field=>field.disabled),[false,true],"failed submission restores prior disabled states exactly");
  assert.equal(ui.navigations.length,0); const [failed]=ui.render();
  assert.equal(failed.props.children[0].props.role,"alert"); assert.equal(failed.props["aria-busy"],false);
});

test("task-specific pending and failure copy stays outside native form attributes", async () => {
  const ui = mountedForm("/login", { pendingMessage: "로그인 중입니다.", errorTitle: "로그인하지 못했습니다" });
  const [form] = ui.render(), pending = ui.submit(form);
  const [busy, status] = ui.render();
  assert.equal(status.props.children, "로그인 중입니다.");
  assert.equal(busy.props.pendingMessage, undefined);
  assert.equal(busy.props.errorTitle, undefined);
  ui.reject(new Error("synthetic network failure")); await pending;
  const [failed] = ui.render();
  assert.equal(failed.props.children[0].props.children[0].props.children, "로그인하지 못했습니다");
  assert.equal(ui.calls(), 1);
  assert.equal(ui.values.get("email"), "synthetic@example.edu");
});

test("a network failure never retries a mutation or clears input", async () => {
  const ui=mountedForm(), [form]=ui.render(), pending=ui.submit(form);
  ui.reject(new Error("synthetic network failure")); await pending;
  assert.equal(ui.calls(),1); assert.equal(ui.values.get("email"),"synthetic@example.edu"); assert.equal(ui.navigations.length,0);
  assert.equal(ui.buttons[0].disabled,false);
});

test("enhanced signup displays the same actionable delivery error as native signup", async () => {
  const ui = mountedForm("/signup");
  const [form, status] = ui.render();
  assert.equal(status.props.role, "status");
  assert.equal(status.props.children, "");
  const pending = ui.submit(form);
  ui.resolve("email_delivery_unavailable");
  await pending;
  const [failed] = ui.render();
  assert.match(messages.email_delivery_unavailable, /잠시 후 다시 시도해 주세요/);
  assert.equal(failed.props.children[0].props.children[1].props.children, messages.email_delivery_unavailable);
  assert.equal(ui.values.get("email"), "synthetic@example.edu");
  assert.equal(ui.buttons[0].disabled, false);
  assert.deepEqual(ui.navigations, []);
});

test("a recognized mail success stays locked until the page leaves, even if the next GET stalls", async () => {
  const ui=mountedForm(), [form]=ui.render(), pending=ui.submit(form);
  ui.resolve("recovery_sent"); await pending;
  assert.deepEqual(ui.navigations,["/forgot-password?message=recovery_sent"]);
  assert.deepEqual(ui.fields.map(field => field.disabled), [true, true]);
  assert.equal(ui.buttons[0].disabled, true);
  await ui.submit(form);
  assert.equal(ui.calls(), 1);
  ui.restore(true);
  assert.deepEqual(ui.fields.map(field => field.disabled), [false, true]);
  assert.equal(ui.buttons[0].disabled, false);
  assert.equal(ui.render()[0].props["aria-busy"], false);
});

test("the enhanced response retains page and fragment and rejects unsafe or malformed destinations", async () => {
  for (const destination of ["https://aichive.example/qna/a?answers=2&message=answer_created#answer-b", "https://elsewhere.example/?message=answer_created", null]) {
    const ui=mountedForm(), [form]=ui.render(), pending=ui.submit(form); ui.resolveJson(destination); await pending;
    assert.deepEqual(ui.navigations, typeof destination==="string"&&destination.startsWith("https://aichive.example/") ? ["/qna/a?answers=2&message=answer_created#answer-b"] : []);
    assert.equal(ui.calls(),1); assert.equal(ui.values.get("email"),"synthetic@example.edu");
  }
});

test("success on the same route and query reloads instead of leaving a locked form after a fragment jump", async () => {
  const path = "/qna/a?answers=2&message=helpfulness_updated";
  const ui = mountedForm(path + "#answer-a"), [form] = ui.render();
  const pending = ui.submit(form);
  ui.resolveJson("https://aichive.example" + path + "#answer-b");
  await pending;
  assert.deepEqual(ui.replaced, [path + "#answer-b"]);
  assert.equal(ui.reloads(), 1);
  assert.deepEqual(ui.navigations, []);
  assert.equal(ui.buttons[0].disabled, true);
});

test("interrupted BFCache restore unlocks controls, retains values and ignores a late success without retrying",async()=>{
  const ui=mountedForm(),[form]=ui.render(),pending=ui.submit(form);
  assert.equal(ui.calls(),1);assert.equal(ui.fields[0].disabled,true);
  ui.restore(true);const [restored]=ui.render();
  assert.equal(restored.props["aria-busy"],false);assert.deepEqual(ui.fields.map(field=>field.disabled),[false,true]);
  assert.equal(ui.values.get("email"),"synthetic@example.edu");assert.equal(ui.calls(),1);
  ui.resolve("recovery_sent");await pending;
  assert.deepEqual(ui.navigations,[]);assert.equal(ui.calls(),1,"never replay an uncertain write");
});
