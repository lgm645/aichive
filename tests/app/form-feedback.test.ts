import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { runInNewContext } from "node:vm";
import test from "node:test";
import * as jsxRuntime from "react/jsx-runtime";
import ts from "typescript";
import * as validation from "../../src/ui/field-validation";

function field(name: string, value = "", type = "text") {
  const attributes = new Map<string, string>([["aria-describedby", name + "-help"]]);
  return {
    name, value, type, id: "", required: true, willValidate: true,
    labels: [{ childNodes: [{ nodeType: 3, textContent: name }] }],
    ...(type === "file" ? { files: [] } : {}),
    get validity(): { valueMissing: boolean } { return { valueMissing: this.required && !this.value }; },
    getAttribute(name: string) { return attributes.get(name) ?? null; },
    setAttribute(name: string, value: string) { attributes.set(name, value); },
    removeAttribute(name: string) { attributes.delete(name); },
  };
}

function feedback(initial: ReturnType<typeof field>[]) {
  const slots: any[] = [];
  let cursor = 0, dirty = false, effects: Array<() => void> = [], controls = initial;
  const form = { current: { querySelectorAll: () => controls } };
  const exported: Record<string, any> = {};
  const code = ts.transpileModule(readFileSync("src/ui/form-feedback.tsx", "utf8"), {
    compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022, jsx: ts.JsxEmit.ReactJSX },
  }).outputText;
  runInNewContext(code, {
    exports: exported, Node: { TEXT_NODE: 3 }, document: { getElementById: () => null },
    HTMLDetailsElement: class {}, requestAnimationFrame: () => 1, cancelAnimationFrame() {},
    require(name: string) {
      if (name === "react/jsx-runtime") return jsxRuntime;
      if (name === "./field-validation") return validation;
      assert.equal(name, "react");
      return {
        createContext: () => ({ Provider: () => null }), useContext: () => ({}),
        useId: () => "feedback-test",
        useRef(initial: unknown) { return slots[cursor++] ??= { current: initial }; },
        useState(initial: unknown) {
          const index = cursor++;
          if (!(index in slots)) slots[index] = initial;
          return [slots[index], (value: any) => {
            const next = typeof value === "function" ? value(slots[index]) : value;
            if (!Object.is(next, slots[index])) dirty = true;
            slots[index] = next;
          }];
        },
        useEffect(effect: () => unknown, dependencies: unknown[]) {
          const index = cursor++, previous = slots[index];
          if (!previous || dependencies.some((value, i) => !Object.is(value, previous.dependencies[i]))) {
            effects.push(() => {
              previous?.cleanup?.();
              slots[index] = { dependencies, cleanup: effect() };
            });
          }
        },
      };
    },
  });
  let children = {};
  return {
    replace(next: typeof controls) { controls = next; children = {}; },
    render() {
      let value: ReturnType<typeof import("../../src/ui/form-feedback").useFormFeedback>, renders = 0;
      do {
        assert(++renders < 5, "field reconciliation must settle without a render loop");
        cursor = 0; dirty = false; effects = [];
        value = exported.useFormFeedback(form, children);
        effects.forEach(effect => effect());
      } while (dirty);
      return value!;
    },
  };
}

test("removing conditional controls clears only their errors and retains the body error and help association", () => {
  const body = field("body"), source = field("source_description"), evidence = field("evidence", "", "file");
  const ui = feedback([body, source, evidence]);
  assert.equal(ui.render().validate(), false);
  assert.deepEqual(Object.keys(ui.render().context).sort(), ["body", "evidence", "source_description"]);

  ui.replace([body]);
  const opinion = ui.render();
  assert.deepEqual(Object.keys(opinion.context), ["body"]);
  assert.equal(body.getAttribute("aria-invalid"), "true");
  assert.match(body.getAttribute("aria-describedby")!, /body-help/);
  assert.equal(source.getAttribute("aria-invalid"), null);
  assert.equal(source.getAttribute("aria-describedby"), "source_description-help");
  assert.equal(evidence.getAttribute("aria-invalid"), null);
});

test("answer-type changes preserve written content and enforce newly mounted required fields", () => {
  const body = field("body", "보존할 답변 본문"), source = field("source_description"), evidence = field("evidence", "", "file");
  const ui = feedback([body, source, evidence]);
  ui.render().validate(); ui.render();
  ui.replace([body]);
  assert.equal(Object.keys(ui.render().context).length, 0);
  assert.equal(body.value, "보존할 답변 본문");
  assert.equal(ui.render().validate(), true);

  const experience = field("experience_period");
  ui.replace([body, experience]); ui.render();
  assert.equal(ui.render().validate(), false);
  assert.deepEqual(Object.keys(ui.render().context), ["experience_period"]);
  ui.replace([body, source, evidence]); ui.render();
  assert.equal(ui.render().validate(), false);
  assert.deepEqual(Object.keys(ui.render().context).sort(), ["evidence", "source_description"]);
  assert.equal(body.value, "보존할 답변 본문");
});

test("reconciliation preserves server errors when mounted controls are temporarily disabled", () => {
  const nickname = field("nickname", "사용중인닉네임"), ui = feedback([nickname]);
  ui.render().server("nickname_taken", "이미 사용 중입니다."); ui.render();
  nickname.willValidate = false;
  ui.replace([nickname]);
  assert.equal(ui.render().context.nickname.message, "이미 사용 중입니다.");
  assert.equal(nickname.getAttribute("aria-invalid"), "true");
  assert.match(nickname.getAttribute("aria-describedby")!, /nickname-help/);
});
