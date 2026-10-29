export interface Account {
  account_id: string;
  lifecycle: "active" | "withdrawn";
  member_verification: "unverified" | "verified" | "revoked";
  verified_cohort: number | null;
}

export interface Profile { account_id: string; nickname: string; }
export interface PublicIdentity { nickname: string; cohort: number | null; withdrawn: boolean; }

export type AuthErrorCode = "unavailable" | "unauthenticated" | "withdrawn" | "invalid_input" | "nickname_taken" | "invalid_recovery" | "forbidden" | "stale_admin_form" | "email_rate_limited" | "email_delivery_unavailable";
export class AuthError extends Error {
  constructor(public readonly code: AuthErrorCode) { super(code); }
}
