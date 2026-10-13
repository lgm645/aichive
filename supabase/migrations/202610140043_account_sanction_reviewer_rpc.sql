begin;

-- The 041 authorization gate locks the account/restriction/capability rows.
-- PostgREST executes STABLE RPCs in a read-only transaction, including POST.
-- Keep the existing signature/grants/Boolean DTO, but permit its required locks.
alter function public.has_verification_reviewer() volatile;

commit;
