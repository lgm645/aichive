# Collector network recovery plan

Task and acceptance authority: [Task #121](../../harness/tasks/121-collector-network.md). Observations: [evidence](../../harness/evidence/121-collector-network.md).

## Starting facts and interfaces

The hourly workflow checks out a reviewed SHA independently of its event SHA. Its private Undici dispatcher connects within 20 seconds; request-fetch owns request/source/batch deadlines and exact URL budgets. Existing shared database pacing/leases are unchanged. Six failing sources share two hosts. Public web refresh subsequently succeeded, but this is not a simultaneous network comparison.

## Approach and milestones

1. Add an explicit credential-free network-only dispatch mode to the existing hourly workflow, with standard Linux/Windows/macOS jobs. Probe DNS and one verified TLS socket for four fixed existing hosts, recording TCP establishment separately from TLS completion; no HTTP/database access. Run offline fixtures before dispatch.
2. Add connection progress to the existing scheduled-only transport using the pinned Undici connector/socket events. Preserve original errors internally; emit only fixed codes and bounded timing fields. Compare hosted environments and select a demonstrated working standard runner if the comparison supports it.
3. Add a second off-hour scheduled opportunity, with a bounded read-only guard that defers if an actual scheduled collection step started within50 minutes. Preserve roughly hourly source traffic, ignore skipped/diagnostic workflow successes, fail closed on API errors, and retain shared concurrency/policy/pin/enable gates. Run all safe checks, review the full PR range and verify exact-head CI.
4. Merge under the user's deployment instruction, observe linked Vercel production READY, update the approved operational pin, run read-only readiness and one bounded collection, and check public timestamps. Record partial failure honestly and continue a concrete remedy if one is observed.

## Alternatives and constraints

Hobby Vercel legacy cron cannot replace an hourly scheduler. New scheduler services, new runtime credentials or larger paid runners are excluded. Standard private-repository runner time consumes the existing Actions allowance. Simply increasing timeouts/retry counts does not repair a persistently unreachable route. A diagnostic success is a snapshot and cannot establish a sustained failure rate; the actual collection remains the operational acceptance check. Comparison 42729388455 succeeds on all three standard environments; retain Ubuntu because a permanent environment switch is not supported by this observation.

## Recovery and risks

Keep the previous reviewed pin 0a4b056317ce20d1c45619352779f2081dfd2fa8 for rollback. Disable scheduling before any pin transition if a live run is active; restore enable state only after the new pin is verified. Revert only this task's workflow changes if a new runner is incompatible. Do not change the runtime's manual credentials, roles, source IDs, data or adapter behavior. Network records must not print IPs, exception strings or secrets. No claim of punctual cron or zero future failures.
