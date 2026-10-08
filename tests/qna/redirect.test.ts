import assert from "node:assert/strict";
import test from "node:test";
import { returnPath } from "../../src/auth/validation";

test("Q&A login returns only to exact public routes/UUID detail and retains open-redirect denial", () => {
  const id = "11111111-1111-4111-8111-111111111111";
  for (const value of ["/", "/account/profile", "/account", "/qna", "/qna/new", `/qna/${id}`]) assert.equal(returnPath(value), value);
  for (const value of [undefined, null, ["/qna"], "https://evil.invalid/qna", "//evil.invalid/qna", "/qna//evil.invalid", "/qna/%2f%2fevil.invalid", "/qna/anything", `/qna/${id}/edit`, `/qna/${id}?next=https://evil.invalid`, "/qna#fragment", "/qna\n", "/qna\\evil"]) assert.equal(returnPath(value), "/account/profile");
});
