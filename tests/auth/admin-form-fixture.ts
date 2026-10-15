import type { SupabaseClient } from '@supabase/supabase-js';

/** Simulate a NEW form for ordinary regression setup. ABA/bypass tests call
 * client.rpc directly with saved or missing tokens. Never use this in routes. */
export async function freshAdminArgs(client: Pick<SupabaseClient, 'rpc'>, name: string, args: Record<string, unknown> = {}) {
  let context: any;
  if (['decide_verification', 'revoke_verification'].includes(name)) {
    const r = await client.rpc('reviewer_verifications', { p_application_id: args.p_application_id }); context = r.data?.[0]?.management;
  } else if (name === 'manage_notice_source') {
    const r = await client.rpc('get_my_notice_source', { p_source_id: args.p_source_id }); context = r.data?.management;
  } else if (name === 'set_notice_default_sources') {
    const r = await client.rpc('my_notice_access'); context = r.data?.management;
  } else if (name === 'review_notice_source_request') {
    for (let page = 1; page <= 100; page++) {
      const r = await client.rpc('list_notice_source_requests', { p_page: page, p_limit: 50, p_manage: true });
      context = r.data?.requests?.find((v: any) => v.request_id === args.p_request_id)?.management;
      if (context || r.error || !r.data?.has_more) break;
    }
  } else if (['moderate_qna_report', 'finalize_qna_hide', 'review_qna_reconsideration'].includes(name)) {
    const r = await client.rpc('get_qna_moderation_queue', { p_page: 1, p_limit: 1 }); context = r.data?.management;
  } else return {};
  return { p_expected_grant_version: context?.grant_version ?? null, p_expected_restriction_version: context?.restriction_version ?? null,
    ...(!name.includes('qna') ? { p_expected_resource_version: context?.resource_version ?? null } : {}) };
}
export async function freshAdminForm(client: Pick<SupabaseClient, 'rpc'>, name: string, args: Record<string, unknown> = {}): Promise<Record<string,string>> {
  return Object.fromEntries(Object.entries(await freshAdminArgs(client, name, args)).map(([k, v]) => [k.slice(2), typeof v === 'string' ? v : '']));
}
export async function freshAdminRPC(client: Pick<SupabaseClient, 'rpc'>, name: string, args: Record<string, unknown> = {}) {
  return client.rpc(name, { ...await freshAdminArgs(client, name, args), ...args });
}

/** Explicit opt-in for legacy memory-model regression SQL. Reads the same
 * private form DTO as the browser. Original SQL is retained in bypass tests. */
export function freshAdminSQL(sql: string): string {
  const match = /(?:public\.)?(decide_verification|revoke_verification|review_notice_source_request|manage_notice_source|set_notice_default_sources|moderate_qna_report|finalize_qna_hide|review_qna_reconsideration)\(/.exec(sql);
  if (!match) throw Error('Expected an administrator mutation');
  const start = match.index + match[0].length; let depth = 1, quoted = false, firstEnd = -1, end = start, arity = 1;
  for (; end < sql.length; end++) {
    const c = sql[end];
    if (c === "'") { if (quoted && sql[end + 1] === "'") { end++; continue; } quoted = !quoted; }
    if (quoted) continue;
    if (c === '(') depth++; if (c === ')') depth--;
    if (depth === 1 && c === ',') { arity++; if (firstEnd < 0) firstEnd = end; }
    if (!depth) break;
  }
  const first = sql.slice(start, firstEnd < 0 ? end : firstEnd), name = match[1];
  let context: string;
  if (['decide_verification', 'revoke_verification'].includes(name)) context = `(public.reviewer_verifications(${first})->0->'management')`;
  else if (name === 'manage_notice_source') context = `(public.get_my_notice_source(${first})->'management')`;
  else if (name === 'review_notice_source_request') context = `(case when (public.my_notice_access()->>'can_manage')::boolean then (select x->'management' from jsonb_array_elements(public.list_notice_source_requests(1,50,true)->'requests') x where (x->>'request_id')::uuid=(${first})::uuid) end)`;
  else if (name === 'set_notice_default_sources') context = `(public.my_notice_access()->'management')`;
  else context = `(public.get_qna_moderation_queue(1,1)->'management')`;
  const tokens = ['grant_version', 'restriction_version', ...(!name.includes('qna') ? ['resource_version'] : [])].map(k => `(${context}->>'${k}')::uuid`);
  const required = { decide_verification: 4, revoke_verification: 2, review_notice_source_request: 4, manage_notice_source: 7, set_notice_default_sources: 2, moderate_qna_report: 7, finalize_qna_hide: 2, review_qna_reconsideration: 5 }[name]!;
  return sql.slice(0, end) + ',null'.repeat(Math.max(0, required - arity)) + ',' + tokens.join(',') + sql.slice(end);
}
