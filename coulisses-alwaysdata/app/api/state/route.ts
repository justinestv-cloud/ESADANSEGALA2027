import { database } from '@/lib/storage';
import { isEditor, originMatches } from '@/lib/editor-auth';
export const dynamic = 'force-dynamic';
function identity(req: Request) {
  const canEdit = isEditor(req);
  return { signedIn: canEdit, canEdit };
}
const headers = { 'Cache-Control': 'private, no-store' };
export async function GET(req: Request) {
  const access = identity(req);
  const row = database().prepare('SELECT data, revision FROM gala_state WHERE id = 1').get();
  const data = row ? JSON.parse(row.data as string) : null;
  // Volunteer availability and personal notes remain visible to coordinators only.
  if (data && !access.canEdit) data.volunteers = [];
  return Response.json({data, revision: row?.revision || 0, ...access}, {headers});
}
export async function PUT(req: Request) {
  const access = identity(req);
  if (!access.signedIn) return new Response('Connectez-vous pour modifier le gala.', {status:401, headers});
  if (!access.canEdit) return new Response('La modification est réservée aux personnes autorisées.', {status:403, headers});
  if (!originMatches(req)) return new Response('Origine refusée', {status:403, headers});
  let body: any;
  try { body = await req.json(); } catch { return new Response('Données invalides', {status:400, headers}); }
  if (!body?.data || !Array.isArray(body.data.tasks) || !Array.isArray(body.data.volunteers) || !Number.isInteger(body.revision) || body.revision < 0)
    return new Response('Données invalides', {status:400, headers});
  if (body.data.documents !== undefined && (!Array.isArray(body.data.documents) || body.data.documents.some((d:any)=>{
    if (!d || typeof d.id!=='string' || typeof d.title!=='string' || !d.title.trim() || d.title.length>200 || typeof d.url!=='string' || typeof d.category!=='string' || typeof d.notes!=='string' || d.notes.length>2000) return true;
    try {const u=new URL(d.url);return !['https:','http:'].includes(u.protocol)||Boolean(u.username||u.password);} catch {return true;}
  }))) return new Response('Document invalide : vérifiez le titre et le lien http ou https.', {status:400, headers});
  // Older open clients do not send documents: preserve them when saving tasks.
  if (body.data.documents === undefined) {
    const existing = database().prepare('SELECT data, revision FROM gala_state WHERE id = 1').get();
    body.data.documents = existing ? (JSON.parse(existing.data as string).documents || []) : [];
  }
  if(body.data.sales!==undefined && (!Array.isArray(body.data.sales)||body.data.sales.some((s:any)=>{
    if(!s||typeof s.id!=='string'||typeof s.name!=='string'||!s.name.trim()||s.name.length>200||typeof s.unit!=='string'||!s.unit.trim()||s.unit.length>80||typeof s.category!=='string'||typeof s.notes!=='string'||s.notes.length>2000)return true;
    if(['quantity','remaining','cost','price'].some(k=>s[k]!==null&&(typeof s[k]!=='number'||!Number.isFinite(s[k])||s[k]<0))||typeof s.loss!=='number'||!Number.isFinite(s.loss)||s.loss<0)return true;
    return (s.remaining!==null&&s.quantity===null)||(s.quantity!==null&&(s.remaining??0)+s.loss>s.quantity);
  })))return new Response('Produit invalide : vérifiez les quantités et les montants.',{status:400,headers});
  if(body.data.sales===undefined){
    const existing=database().prepare('SELECT data, revision FROM gala_state WHERE id = 1').get();
    body.data.sales=existing?(JSON.parse(existing.data as string).sales||[]):[];
  }
  const data = JSON.stringify(body.data);
  if (data.length > 1000000) return new Response('Données trop volumineuses', {status:413, headers});
  const result = database().prepare(
    'UPDATE gala_state SET data = ?, revision = revision + 1 WHERE id = 1 AND revision = ?',
  ).run(data, body.revision);
  if (!result.changes) return new Response('Le projet a été modifié entre-temps. Rechargez la page avant de reprendre votre modification.', {status:409, headers});
  return Response.json({revision:body.revision+1}, {headers});
}
