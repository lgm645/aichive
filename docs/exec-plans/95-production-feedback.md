# Production feedback fixes

[Task #95](../../harness/tasks/95-production-feedback.md) owns acceptance and checkpoints.

1. Diagnose production using sanitized Auth log categories and deployment configuration names. Use fixtures for account, proof and database tests.
2. Reuse the auth form submission lock for signup and confirmation resend. Use the pinned Supabase client's PKCE resend flow. Keep SMTP and throttling configuration.
3. Normalize source candidate URLs at the server boundary before the existing SQL validation and duplicate check. Keep collector configuration independent.
4. Keep the existing private Storage authorization RPC and short signed URL. Allow an isolated production key for proof signing and distinguish missing Storage or configuration from denied access. The legacy key remains supported for existing environments.
5. Replace the notice and Q&A read functions in a forward migration. Add whitespace-insensitive matching before pagination. On Q&A retain existing token-prefix search and match title and body separately to avoid matching across their boundary. This fallback scans matching candidate fields and adds no write cost. Evaluate indexing separately if production search volume warrants it.
6. Run focused regression checks and required PR CI. For an approved release apply the backwards-compatible read migration before the app rolls out. Reverting the app is independent of reverting the read functions. Restore the prior function bodies with a reviewed forward migration if SQL rollback is needed.
