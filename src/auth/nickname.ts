import { AuthError } from "./public";
import { nicknameNfkc, nicknameCharactersAllowed } from "./nickname-unicode";

export function normalizeNickname(value: unknown): string {
  // Bound raw code points consistently with PostgreSQL char_length(), while
  // avoiding unbounded iteration. The approved display length remains 2-20.
  if (typeof value !== "string" || value.length > 512 || [...value].length > 256) throw new AuthError("invalid_input");
  const nickname = nicknameNfkc(value.trim());
  const length = [...nickname].length;
  if (length < 2 || length > 20 || !nicknameCharactersAllowed(nickname)) throw new AuthError("invalid_input");
  return nickname;
}

// Migration 007 executes the same pinned Unicode 16 algorithm inside the atomic
// user-scoped DB mutation. No write path accepts a client comparison key.
