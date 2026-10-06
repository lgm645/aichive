import { AuthError } from "./public";

export function normalizeNickname(value: unknown): string {
  if (typeof value !== "string" || value.length > 256) throw new AuthError("invalid_input");
  const nickname = value.trim().normalize("NFKC");
  const length = [...nickname].length;
  if (length < 2 || length > 20 || !/^[\p{L}\p{N}_-]+$/u.test(nickname)) throw new AuthError("invalid_input");
  return nickname;
}

// The database computes its authoritative NFKC case-insensitive key; never accept a client key.
