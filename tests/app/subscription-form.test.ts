import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { runInNewContext } from "node:vm";
import test from "node:test";
import * as jsx from "react/jsx-runtime";
import ts from "typescript";

type Element = { type: any; props: Record<string, any> };
function mount(fetcher: (url: string, init: RequestInit) => Promise<Response>, overrides = {}) {
  const slots: any[] = [], cleanups: (() => void)[] = [], timers = new Map<number, () => void>();
  let cursor = 0, timerId = 0, refreshes = 0, effectsMounted = false;
  const props = { sourceId: "한글,e\u0301:%/😀", sourceName: "합성 출처", initiallySubscribed: false, canSubscribe: true, ...overrides };
  const exported = {} as { SubscriptionForm: (input: typeof props) => Element };
  const dependencies: Record<string, unknown> = {
    "../../ui/navigation-context": {useListContext:()=>undefined},
    "../../ui/list-context": {withListContext:(path:string)=>path},
    "react/jsx-runtime": jsx,
    "react": {
      useState(initial: unknown) { const slot = cursor++; if (!(slot in slots)) slots[slot] = initial; return [slots[slot], (value: unknown) => { slots[slot] = value; }]; },
      useRef(initial: unknown) { return slots[cursor++] ??= { current: initial }; },
      useEffect(effect: () => () => void) { if (!effectsMounted) cleanups.push(effect()); },
    },
    "next/navigation": { useRouter: () => ({ refresh: () => { refreshes++; } }) },
    "./message": { Message: () => null }, "./notices.module.css": { default: {} },
  };
  runInNewContext(ts.transpileModule(readFileSync("src/app/notices/subscription-form.tsx", "utf8"), { compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022, jsx: ts.JsxEmit.ReactJSX } }).outputText, {
    exports: exported, URLSearchParams, AbortController, fetch: fetcher,
    setTimeout(callback: () => void) { timers.set(++timerId, callback); return timerId; }, clearTimeout(id: number) { timers.delete(id); },
    require(name: string) { assert(Object.hasOwn(dependencies, name), name); return dependencies[name]; },
  });
  return {
    props,
    render() { cursor = 0; const tree = exported.SubscriptionForm(props); effectsMounted = true; return tree; },
    refreshes: () => refreshes,
    timeout() { for (const callback of timers.values()) callback(); },
    unmount() { for (const cleanup of cleanups) cleanup(); },
    timers: () => timers.size,
  };
}
const form = (tree: Element): Element => tree.props.children[0];
const button = (tree: Element): Element => form(tree).props.children.find((child: Element) => child?.type === "button");
const message = (tree: Element): string => tree.props.children[1].props.children.props.code;
const submit = (tree: Element) => form(tree).props.onSubmit({ preventDefault() {} }) as Promise<void>;

test("one request per pending control, exact IDs, confirmed toggles and in-place cache refresh", async () => {
  let resolve!: (response: Response) => void;
  const requests: RequestInit[] = [];
  const ui = mount(async (url, init) => {
    assert.equal(url, "/notices/actions"); requests.push(init);
    return new Promise<Response>(done => { resolve = done; });
  });
  const initial = ui.render();
  assert.equal(form(initial).props.method, "post"); assert.equal(form(initial).props.action, "/notices/actions");
  const first = submit(initial); await submit(initial);
  assert.equal(requests.length, 1, "same-render Enter/click is locked before React updates");
  const pending = ui.render();
  assert.equal(button(pending).props.disabled, true); assert.equal(form(pending).props["aria-busy"], true);
  assert.equal(pending.props.children[1].props.role, "status");
  assert.equal(requests[0].redirect, "error"); assert.equal(requests[0].credentials, "same-origin");
  assert.equal((requests[0].headers as any).Accept, "application/json");
  assert.equal((requests[0].body as URLSearchParams).get("source_id"), ui.props.sourceId);
  resolve(Response.json({ message: "subscribed", subscribed: true })); await first;
  let tree = ui.render();
  assert.equal(button(tree).props.children, "구독 해제"); assert.equal(message(tree), "subscribed");
  assert.equal(ui.refreshes(), 1); assert.equal(ui.timers(), 0);
  const second = submit(tree);
  assert.equal((requests[1].body as URLSearchParams).get("operation"), "unsubscribe");
  resolve(Response.json({ message: "unsubscribed", subscribed: false })); await second;
  tree = ui.render(); assert.equal(button(tree).props.children, "구독하기"); assert.equal(ui.refreshes(), 2);
  ui.unmount();
});

test("server, network and malformed-response failures retain the prior state and allow retry", async () => {
  for (const failure of [Response.json({ message: "rate_limited" }, { status: 429 }), Response.json({ message: "unknown" }, { status: 500 }), Response.json({ message: "subscribed", subscribed: false }), new Response("<html>login</html>"), new Error("offline")]) {
    let failed = true;
    const ui = mount(async () => { if (failed) { if (failure instanceof Error) throw failure; return failure; } return Response.json({ message: "subscribed", subscribed: true }); });
    await submit(ui.render());
    const tree = ui.render();
    assert.equal(button(tree).props.children, "구독하기"); assert.equal(button(tree).props.disabled, false);
    assert.equal(message(tree), failure instanceof Response && failure.status === 429 ? "rate_limited" : "subscription_failed");
    assert.equal(ui.refreshes(), 0); assert.equal(ui.timers(), 0);
    failed = false; await submit(tree); assert.equal(button(ui.render()).props.children, "구독 해제");
    ui.unmount();
  }
});

test("timeout unlocks retry and unmount aborts without accepting a late response", async () => {
  const ui = mount(async (_url, init) => new Promise((_resolve, reject) => init.signal!.addEventListener("abort", () => reject(new Error("aborted")))));
  const pending = submit(ui.render()); ui.timeout(); await pending;
  assert.equal(button(ui.render()).props.disabled, false); assert.equal(message(ui.render()), "subscription_failed");
  assert.equal(ui.timers(), 0); ui.unmount();
  let resolve!: (response: Response) => void, signal!: AbortSignal;
  const removed = mount(async (_url, init) => { signal = init.signal!; return new Promise(done => { resolve = done; }); });
  const late = submit(removed.render()); removed.unmount(); assert.equal(signal.aborted, true);
  resolve(Response.json({ message: "subscribed", subscribed: true })); await late;
  assert.equal(removed.refreshes(), 0); assert.equal(removed.timers(), 0);
});

test("inactive sources allow unsubscribe then close resubscribe, and refreshed props resynchronize state", async () => {
  const ui = mount(async () => Response.json({ message: "unsubscribed", subscribed: false }), { initiallySubscribed: true, canSubscribe: false });
  await submit(ui.render()); assert.equal(form(ui.render()).type, "p"); ui.unmount();
  const refreshed = mount(async () => Response.json({})); refreshed.render();
  refreshed.props.initiallySubscribed = true; refreshed.render();
  assert.equal(button(refreshed.render()).props.children, "구독 해제"); refreshed.unmount();
});
