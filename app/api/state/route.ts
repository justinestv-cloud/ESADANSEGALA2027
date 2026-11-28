import { env } from 'cloudflare:workers';

// Keep the existing gala record so the shared board retains all saved tasks.
const GALA_KEY = 'nWOFERISRWhCvNvI0CDvNjRd6BfNf2f9EN4QTH7SKJB5QECYbMPbhG';
const EDITORS = new Set(['justine.stv@gmail.com', 'kemie.stv@gmail.com']);
export const dynamic = 'force-dynamic';

type Body = { revision: number; data: { tasks: unknown[]; volunteers: unknown[]; documents?: unknown[]; poleLeads?: unknown } };
const isRecord = (x: unknown): x is Record<string, unknown> => typeof x === 'object' && x !== null && !Array.isArray(x);
const shortText = (x: unknown, max: number) => typeof x === 'string' && x.length <= max;
const optionalText = (x: unknown, max: number) => x === undefined || shortText(x, max);
function invalidDocument(x: unknown) {
  if (!isRecord(x) || typeof x.id !== 'string' || !shortText(x.title, 200) || !(x.title as string).trim()
    || typeof x.url !== 'string' || typeof x.category !== 'string' || !shortText(x.notes, 2000)) return true;
  try { const u = new URL(x.url); return !['https:', 'http:'].includes(u.protocol) || Boolean(u.username || u.password); } catch { return true; }
}
function invalidVolunteer(x: unknown) {
  if (!isRecord(x)) return true;
  const email = typeof x.email === 'string' ? x.email.trim() : '';
  return !optionalText(x.pole, 100) || !optionalText(x.phone, 30) || !optionalText(x.email, 200)
    || (typeof x.phone === 'string' && /[^\d\s+().-]/.test(x.phone))
    || (email !== '' && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email))
    || (x.consent !== undefined && typeof x.consent !== 'boolean');
}
function identity(req: Request) {
  const signedIn = Boolean(req.headers.get('oai-authenticated-user-id'));
  const email = (req.headers.get('oai-authenticated-user-email') || '').trim().toLowerCase();
  return { signedIn, canEdit: signedIn && EDITORS.has(email) };
}
const headers = { 'Cache-Control': 'private, no-store' };
export async function GET(req: Request) {
  const access = identity(req);
  const row = await env.DB!.prepare('SELECT data, revision FROM gala_state WHERE owner = ?').bind(GALA_KEY).first();
  const data = row ? JSON.parse(row.data as string) : null;
  // Volunteer availability and personal notes remain visible to coordinators only.
  if (data && !access.canEdit) { data.volunteers = []; delete data.poleLeads; }
  return Response.json({data, revision: row?.revision || 0, ...access}, {headers});
}
export async function PUT(req: Request) {
  const access = identity(req);
  if (!access.signedIn) return new Response('Connectez-vous pour modifier le gala.', {status:401, headers});
  if (!access.canEdit) return new Response('La modification est réservée à Justine et Kémie.', {status:403, headers});
  if (req.headers.get('origin') !== new URL(req.url).origin) return new Response('Origine refusée', {status:403, headers});
  let body: Body;
  try { body = await req.json(); } catch { return new Response('Données invalides', {status:400, headers}); }
  const d = body?.data;
  if (!d || !Array.isArray(d.tasks) || !Array.isArray(d.volunteers) || !Number.isInteger(body.revision) || body.revision < 0)
    return new Response('Données invalides', {status:400, headers});
  if (d.documents !== undefined && (!Array.isArray(d.documents) || d.documents.some(invalidDocument)))
    return new Response('Document invalide : vérifiez le titre et le lien http ou https.', {status:400, headers});
  if (d.poleLeads !== undefined && (!isRecord(d.poleLeads) || Object.values(d.poleLeads).some(v => !shortText(v, 300))))
    return new Response('Responsables de pôle invalides.', {status:400, headers});
  if (d.volunteers.some(invalidVolunteer))
    return new Response('Bénévole invalide : vérifiez le pôle, le téléphone et l’e-mail.', {status:400, headers});
  // Older open clients do not send documents or pole leads: preserve them when saving tasks.
  if (d.documents === undefined || d.poleLeads === undefined) {
    const existing = await env.DB!.prepare('SELECT data, revision FROM gala_state WHERE owner = ?').bind(GALA_KEY).first();
    const previous = existing ? JSON.parse(existing.data as string) : {};
    if (d.documents === undefined) d.documents = previous.documents || [];
    if (d.poleLeads === undefined) d.poleLeads = previous.poleLeads || {};
  }
  const data = JSON.stringify(d);
  if (data.length > 1000000) return new Response('Données trop volumineuses', {status:413, headers});
  const statement = body.revision === 0
    ? env.DB!.prepare('INSERT OR IGNORE INTO gala_state (owner,data,revision) VALUES (?,?,1)').bind(GALA_KEY,data)
    : env.DB!.prepare('UPDATE gala_state SET data=?, revision=revision+1 WHERE owner=? AND revision=?').bind(data,GALA_KEY,body.revision);
  const result = await statement.run();
  if (!result.meta.changes) return new Response('Kémie ou Justine a modifié le projet entre-temps. Fermez cette fenêtre puis rechargez avant de reprendre votre modification.', {status:409, headers});
  return Response.json({revision:body.revision+1}, {headers});
}
