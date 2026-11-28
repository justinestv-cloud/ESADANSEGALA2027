import { database } from '@/lib/storage';
import { isEditor, originMatches } from '@/lib/editor-auth';
export const dynamic = 'force-dynamic';

type Body = { revision: number; data: { tasks: unknown[]; volunteers: unknown[]; documents?: unknown[]; poleLeads?: unknown; sales?: unknown[] } };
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
function invalidSale(s: unknown) {
  if (!isRecord(s) || typeof s.id !== 'string' || !shortText(s.name, 200) || !(s.name as string).trim()
    || !shortText(s.unit, 80) || !(s.unit as string).trim() || typeof s.category !== 'string' || !shortText(s.notes, 2000)) return true;
  const amount = (v: unknown) => typeof v === 'number' && Number.isFinite(v) && v >= 0;
  if (['quantity', 'remaining', 'cost', 'price'].some(k => s[k] !== null && !amount(s[k])) || !amount(s.loss)) return true;
  const quantity = s.quantity as number | null, remaining = s.remaining as number | null, loss = s.loss as number;
  return (remaining !== null && quantity === null) || (quantity !== null && (remaining ?? 0) + loss > quantity);
}
function identity(req: Request) {
  const canEdit = isEditor(req);
  return { signedIn: canEdit, canEdit };
}
const headers = { 'Cache-Control': 'private, no-store' };
const current = () => database().prepare('SELECT data, revision FROM gala_state WHERE id = 1').get();

export async function GET(req: Request) {
  const access = identity(req);
  const row = current();
  const data = row ? JSON.parse(row.data as string) : null;
  // Les fiches des bénévoles (coordonnées, disponibilités) et les responsables de pôle restent réservés au bureau.
  if (data && !access.canEdit) { data.volunteers = []; delete data.poleLeads; }
  return Response.json({data, revision: row?.revision || 0, ...access}, {headers});
}
export async function PUT(req: Request) {
  const access = identity(req);
  if (!access.signedIn) return new Response('Connectez-vous pour modifier le gala.', {status:401, headers});
  if (!access.canEdit) return new Response('La modification est réservée aux personnes autorisées.', {status:403, headers});
  if (!originMatches(req)) return new Response('Origine refusée', {status:403, headers});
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
  if (d.sales !== undefined && (!Array.isArray(d.sales) || d.sales.some(invalidSale)))
    return new Response('Produit invalide : vérifiez les quantités et les montants.', {status:400, headers});
  // Une page restée ouverte avec l’ancienne version n’envoie pas tous les champs : on conserve ceux déjà enregistrés.
  if (d.documents === undefined || d.poleLeads === undefined || d.sales === undefined) {
    const existing = current();
    const previous = existing ? JSON.parse(existing.data as string) : {};
    if (d.documents === undefined) d.documents = previous.documents || [];
    if (d.poleLeads === undefined) d.poleLeads = previous.poleLeads || {};
    if (d.sales === undefined) d.sales = previous.sales || [];
  }
  const data = JSON.stringify(d);
  if (data.length > 1000000) return new Response('Données trop volumineuses', {status:413, headers});
  const result = database().prepare(
    'UPDATE gala_state SET data = ?, revision = revision + 1 WHERE id = 1 AND revision = ?',
  ).run(data, body.revision);
  if (!result.changes) return new Response('Le projet a été modifié entre-temps. Rechargez la page avant de reprendre votre modification.', {status:409, headers});
  return Response.json({revision:body.revision+1}, {headers});
}
