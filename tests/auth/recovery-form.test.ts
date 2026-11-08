import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { runInNewContext } from "node:vm";
import test from "node:test";
import * as jsxRuntime from "react/jsx-runtime";
import ts from "typescript";
import * as authValidation from "../../src/auth/validation";

test("mail forms retain native fallback and shared resilient submission without new body fields", () => {
  const exported: Record<string, any> = {}, resilient = Symbol("shared form");
  const code = ts.transpileModule(readFileSync("src/app/(auth)/email-request-form.tsx", "utf8"), { compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022, jsx: ts.JsxEmit.ReactJSX } }).outputText;
  runInNewContext(code, { exports: exported, require(name: string) {
    if (name === "react/jsx-runtime") return jsxRuntime;
    if (name === "../../auth/validation") return authValidation;
    assert.equal(name, "../../ui/resilient-form"); return { ResilientForm: resilient };
  } });
  for (const operation of ["signup", "resend_signup", "recovery"]) for (const next of [undefined, "/qna/new", "https://elsewhere.example"]) {
    const tree = exported.EmailRequestForm({ operation, label: "이메일 받기", next, children: jsxRuntime.jsx("input", { name: "email" }) });
    assert.equal(tree.type, resilient); assert.equal(tree.props.method, "post");
    const action = new URL(tree.props.action, "https://aichive.example");
    assert.equal(action.pathname, "/auth/actions"); assert.equal(action.origin, "https://aichive.example");
    assert.equal(action.searchParams.get("next"), next === undefined ? null : next === "/qna/new" ? next : "/account/profile");
    assert.deepEqual(Array.from(tree.props.children as any[], (node: any) => node).filter(node => node.type === "input").map(node => [node.props.name, node.props.value]), [["operation", operation], ["email", undefined]]);
  }
});
