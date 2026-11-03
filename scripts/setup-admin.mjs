import {createClient} from '@supabase/supabase-js';

// Run only after the dedicated project's migration has been applied through MCP.
// Generates a private activation link; never sends an email or sets a shared password.
const ownerEmail = 'reza.nur.h45@gmail.com';
const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
const ref = process.env.SUPABASE_PROJECT_REF;
const secret = process.env.SUPABASE_SECRET_KEY;
const site = process.env.NEXT_PUBLIC_SITE_URL;
if (!ref || url !== `https://${ref}.supabase.co` || !secret || !site) {
  throw new Error('Configure the dedicated SUPABASE_PROJECT_REF, URL, server secret and NEXT_PUBLIC_SITE_URL first.');
}
const origin = new URL(site);
if (origin.protocol !== 'https:' && !['localhost','127.0.0.1'].includes(origin.hostname)) throw new Error('Use an HTTPS site URL.');
const db = createClient(url, secret, {auth: {persistSession: false, autoRefreshToken: false}});
const {error: migrationError} = await db.rpc('cctv_public_stats');
if (migrationError) throw new Error('CCTV migration is not available on this project. Apply it through the correct MCP connection first.');
const {data: account, error: lookupError} = await db.from('cctv_admins').select('user_id,email,is_owner,role').eq('email', ownerEmail).maybeSingle();
if (lookupError) throw new Error('Cannot inspect the CCTV access table.');
if (account && (!account.is_owner || account.role !== 'superadmin')) throw new Error('Existing account has different privileges. Resolve through the authorized MCP connection.');
// Recover gracefully if an earlier setup created Auth but failed before granting access.
let authExists = Boolean(account);
if (!authExists) {
  for (let page = 1; page <= 20; page++) {
    const {data: users, error: usersError} = await db.auth.admin.listUsers({page, perPage: 1000});
    if (usersError) throw new Error('Cannot inspect the owner Auth account.');
    if (users.users.some(user => user.email?.toLowerCase() === ownerEmail)) {authExists = true; break;}
    if (users.users.length < 1000) break;
  }
}
const {data, error} = await db.auth.admin.generateLink({type: authExists ? 'recovery' : 'invite', email: ownerEmail});
if (error || !data.user || !data.properties?.hashed_token) throw new Error('Could not generate the owner activation link. Check the project Auth configuration.');
if (!account) {
  const {error: roleError} = await db.from('cctv_admins').insert({user_id: data.user.id, email: ownerEmail, role: 'superadmin', active: true, is_owner: true});
  if (roleError) throw new Error('Owner Auth user exists but access could not be created. Resolve through MCP before retrying.');
  const {error: auditError} = await db.from('cctv_audit_log').insert({actor_id: data.user.id, target_email: ownerEmail, action: 'Setup pemilik utama'});
  if (auditError) throw new Error('Owner created; audit log could not be saved. Inspect through MCP.');
}
const link = new URL('/auth/confirm', origin.origin);
link.searchParams.set('token_hash', data.properties.hashed_token);
link.searchParams.set('type', authExists ? 'recovery' : 'invite');
console.log(`Private owner activation link for ${ownerEmail} (do not commit or share publicly):`);
console.log(link.toString());
