import * as authValidation from "../../src/auth/validation";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import { runInNewContext } from "node:vm";
import * as jsxRuntime from "react/jsx-runtime";
import ts from "typescript";

type Element = { type: string; props: Record<string, any> };
const code = ts.transpileModule(readFileSync("src/app/(auth)/email-request-form.tsx", "utf8"), {
  compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022, jsx: ts.JsxEmit.ReactJSX },
}).outputText;

function mountedForm(operation = "recovery") {
  const slots: any[] = [], listeners = new Map<string, (event: { persisted: boolean }) => void>();
  let cursor = 0, cleanup: (() => void) | undefined, mounted = false, tree: Element;
  const exported = {} as { EmailRequestForm: (props: { children: unknown; operation: string; label: string }) => Element };
  runInNewContext(code, {
    exports: exported,
    require(name: string) {
      if (name === "../../auth/validation") return authValidation;
      if (name === "react/jsx-runtime") return jsxRuntime;
      assert.equal(name, "react");
      return {
        useRef(value: unknown) { const i = cursor++; return slots[i] ??= { current: value }; },
        useState(initial: unknown) {
          const i = cursor++; if (!(i in slots)) slots[i] = initial;
          return [slots[i], (value: unknown) => { slots[i] = value; }];
        },
        useEffect(effect: () => () => void) { if (!mounted) { cleanup = effect(); mounted = true; } },
      };
    },
    window: {
      addEventListener(name: string, fn: (event: { persisted: boolean }) => void) { listeners.set(name, fn); },
      removeEventListener(name: string, fn: (event: { persisted: boolean }) => void) { assert.equal(listeners.get(name), fn); listeners.delete(name); },
    },
  });
  const children = jsxRuntime.jsx("input", { type: "email", name: "email", required: true });
  return {
    render() {
      cursor = 0; tree = exported.EmailRequestForm({ children, operation, label: "확인 이메일 받기" });
      return tree.props.children.find((node: Element) => node?.type === "form") as Element;
    },
    status() { return tree.props.children.find((node: Element) => node?.props.role === "status") as Element; },
    restore(persisted = true) { listeners.get("pageshow")?.({ persisted }); },
    unmount() { cleanup?.(); assert.equal(listeners.size, 0); },
  };
}
function submit(form: Element) {
  let prevented = false;
  form.props.onSubmit({ preventDefault() { prevented = true; } });
  return !prevented;
}
const button = (form: Element) => form.props.children.find((node: Element) => node?.type === "button") as Element;

test("recovery form keeps the native POST contract and admits exactly one submit before React rerenders", () => {
  const ui = mountedForm(), form = ui.render();
  assert.equal(form.props.action, "/auth/actions"); assert.equal(form.props.method, "post");
  assert.equal(form.props.children[0].props.name, "operation");
  assert.equal(form.props.children[0].props.value, "recovery");
  assert.equal(button(form).props.disabled, false);
  assert.equal(ui.status().props.children, "", "the live region exists before submission outside the busy form");
  assert.equal(ui.status().props["aria-atomic"], "true");
  assert.equal(submit(form), true);
  assert.equal(submit(form), false, "same-render click or Enter cannot submit again");
  const pending = ui.render();
  assert.equal(button(pending).props.disabled, true); assert.equal(pending.props["aria-busy"], true);
  assert.match(button(pending).props.children, /요청 중/);
  assert.match(ui.status().props.children, /서버 응답을 기다리고 있습니다/);
  assert(!pending.props.children.some((node: Element) => node?.props.role === "status"), "the busy subtree must not defer the pending announcement");
  assert.equal(submit(pending), false, "a delayed response must not unlock another request");
  ui.restore(false);
  assert.equal(submit(ui.render()), false, "a late initial pageshow must not unlock an in-flight POST");
  ui.unmount();
});

test("back/forward restoration clears the pending state and removes its listener on unmount", () => {
  const ui = mountedForm(); submit(ui.render()); ui.restore();
  const restored = ui.render(); assert.equal(button(restored).props.disabled, false);
  assert.equal(ui.status().props.children, "");
  assert.equal(restored.props["aria-busy"], false); assert.equal(submit(restored), true);
  ui.unmount();
});

test("a fresh document after a native success or error response has an enabled form", () => {
  const outgoing = mountedForm(); submit(outgoing.render()); outgoing.unmount();
  const incoming = mountedForm(), form = incoming.render();
  assert.equal(button(form).props.disabled, false); assert.equal(form.props["aria-busy"], false);
  assert.equal(incoming.status().props.children, "");
  assert.equal(submit(form), true); incoming.unmount();
});

test("signup and confirmation resend use the same duplicate submission lock", () => {
  for (const operation of ["signup", "resend_signup"]) {
    const ui = mountedForm(operation), form = ui.render();
    assert.equal(form.props.children[0].props.value, operation);
    assert.equal(submit(form), true);
    assert.equal(submit(form), false);
    ui.unmount();
  }
});
