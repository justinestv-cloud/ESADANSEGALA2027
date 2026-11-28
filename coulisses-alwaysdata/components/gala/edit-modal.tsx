'use client';
import { useState, type FormEvent, type ReactNode } from 'react';
import { Copy, Mail, MessageSquare, X } from 'lucide-react';
import {
  boardPoles, calendarFile, dateLabel, documentCategories, download, findContact, followMessage, mailHref,
  smsHref, taskGroups, taskStatuses, volunteerPoles, type Task, type UsefulDocument, type Volunteer,
} from '../../lib/gala';
import { safeDocumentUrl } from '../../lib/gala-week';
import { saleError, type SaleItem } from '../../lib/gala-sales';
import { SaleFields } from '../gala-sales';
import { useGala, type Editing, type FollowUpDraft, type ReminderDraft } from './context';

const titles: Record<Editing['kind'], string> = {
  task: 'Une tâche, un pas de plus', followup: 'Relancer', reminder: 'Créer un rappel', document: 'Document utile',
  volunteer: 'Mission bénévole', sale: 'Produit du gala', lead: 'Responsable(s) du pôle', settings: 'Mon gala',
};

export function EditModal({ editing }: { editing: Editing }) {
  const { busy, open } = useGala();
  const close = () => { if (!busy) open(null); };
  return <div className="overlay" onClick={close}>
    <section className="modal" role="dialog" aria-modal="true" aria-label={titles[editing.kind]} onClick={e => e.stopPropagation()}>
      <div className="sectiontitle"><h2>{titles[editing.kind]}</h2><button className="icon" aria-label="Fermer" onClick={close}><X /></button></div>
      {editing.kind === 'task' && <TaskForm initial={editing.value} />}
      {editing.kind === 'followup' && <FollowUpForm initial={editing.value} />}
      {editing.kind === 'reminder' && <ReminderForm initial={editing.value} />}
      {editing.kind === 'document' && <DocumentForm initial={editing.value} />}
      {editing.kind === 'volunteer' && <VolunteerForm initial={editing.value} />}
      {editing.kind === 'sale' && <SaleForm initial={editing.value} />}
      {editing.kind === 'lead' && <LeadForm initial={editing.value} />}
      {editing.kind === 'settings' && <SettingsForm initial={editing.value} />}
    </section>
  </div>;
}

/** Cadre commun : erreur, bouton Supprimer facultatif et bouton principal. */
function Form({ onSubmit, onDelete, submitLabel, children, readOnly }: {
  onSubmit: () => void; onDelete?: () => void; submitLabel?: string; children: ReactNode; readOnly?: boolean;
}) {
  const { busy, ready, canEdit, error } = useGala();
  const submit = (e: FormEvent) => { e.preventDefault(); onSubmit(); };
  return <form onSubmit={submit}>
    {children}
    {error && <p role="alert" className="error">{error}</p>}
    <div className="modalactions">
      {canEdit && onDelete && <button type="button" className="danger" disabled={busy || !ready}
        onClick={() => { if (confirm('Supprimer cet élément ?')) onDelete(); }}>Supprimer</button>}
      {!readOnly && <button className="primary" disabled={busy || !ready} type="submit">{busy ? 'Enregistrement…' : submitLabel || 'Enregistrer'}</button>}
    </div>
  </form>;
}

function upsert<T extends { id: string }>(list: T[], item: T) {
  return list.some(x => x.id === item.id) ? list.map(x => x.id === item.id ? item : x) : [...list, item];
}

function owners(tasks: Task[], volunteers: Volunteer[]) {
  return Array.from(new Set([...tasks.map(t => t.owner), ...volunteers.map(v => v.name)].filter(Boolean))).sort((a, b) => a.localeCompare(b, 'fr'));
}

function TaskForm({ initial }: { initial: Task }) {
  const { data, canEdit, save } = useGala();
  const [t, setT] = useState(initial);
  const set = (patch: Partial<Task>) => setT({ ...t, ...patch });
  return <Form readOnly={!canEdit} onSubmit={() => save({ ...data, tasks: upsert(data.tasks, t) })}
    onDelete={data.tasks.some(x => x.id === t.id) ? () => save({ ...data, tasks: data.tasks.filter(x => x.id !== t.id) }) : undefined}>
    <fieldset disabled={!canEdit} style={{ border: 0, padding: 0, margin: 0 }}>
      <label>Intitulé<input required value={t.title} onChange={e => set({ title: e.target.value })} /></label>
      <div className="formgrid">
        <label>Catégorie de la tâche<select value={t.pole} onChange={e => set({ pole: e.target.value })}>{Object.keys(taskGroups).map(p => <option key={p}>{p}</option>)}</select></label>
        <label>Statut<select value={t.status} onChange={e => set({ status: e.target.value })}>{taskStatuses.map(p => <option key={p}>{p}</option>)}</select></label>
        <label>Pôle du bureau<select value={t.boardPole || ''} onChange={e => set({ boardPole: e.target.value })}><option value="">À attribuer</option>{boardPoles.map(p => <option key={p}>{p}</option>)}</select></label>
        <label>Responsable de la tâche<input placeholder="Prénom et nom" list="names" value={t.owner} onChange={e => set({ owner: e.target.value })} />
          <datalist id="names">{owners(data.tasks, data.volunteers).map(n => <option key={n}>{n}</option>)}</datalist></label>
        <label>Échéance<input type="date" value={t.due} onChange={e => set({ due: e.target.value })} /></label>
        <label>Prochaine relance<input type="date" value={t.followUp || ''} onChange={e => set({ followUp: e.target.value })} /></label>
        <label>Priorité<select value={t.priority} onChange={e => set({ priority: e.target.value })}><option>Normale</option><option>Haute</option></select></label>
      </div>
      <label>Notes et informations<textarea value={t.notes} onChange={e => set({ notes: e.target.value })} /></label>
      {(t.status === 'Terminé' || t.completionComment) && <label className="completion-field">Commentaire de réalisation (facultatif)
        <textarea maxLength={4000} rows={4} placeholder="Ex. : Salle réservée, confirmation reçue par mail." value={t.completionComment || ''} onChange={e => set({ completionComment: e.target.value })} />
        <small>Visible par les personnes qui consultent cette tâche.</small></label>}
    </fieldset>
  </Form>;
}

function FollowUpForm({ initial }: { initial: FollowUpDraft }) {
  const { data, save } = useGala();
  const [f, setF] = useState(initial);
  const [message, setMessage] = useState(followMessage(initial));
  const [copied, setCopied] = useState(false);
  const contact = findContact(data.volunteers, f.owner);
  const set = (patch: Partial<FollowUpDraft>) => setF({ ...f, ...patch });
  function submit() {
    const { didFollowUp, followDate, ...task } = f;
    save({ ...data, tasks: data.tasks.map(x => x.id === task.id ? { ...task, lastFollowUp: didFollowUp ? followDate : task.lastFollowUp } : x) });
  }
  return <Form onSubmit={submit}>
    <p><strong>{f.title}</strong><br />{f.owner || f.boardPole || 'Non attribuée'}{f.lastFollowUp && ' · dernière relance le ' + dateLabel(f.lastFollowUp)}</p>
    <div className="follow-message">
      <label>Message de relance<textarea rows={4} value={message} onChange={e => { setMessage(e.target.value); setCopied(false); }} /></label>
      <div className="follow-send">
        {contact?.phone && <a href={smsHref(contact.phone, message)}><MessageSquare size={15} /> Envoyer par SMS</a>}
        {contact?.email && <a href={mailHref(contact.email, 'Gala : ' + f.title, message)}><Mail size={15} /> Envoyer par e-mail</a>}
        <button type="button" onClick={() => navigator.clipboard?.writeText(message).then(() => setCopied(true), () => setCopied(false))}>
          <Copy size={15} /> {copied ? 'Message copié' : 'Copier'}</button>
      </div>
      {!contact && <small>{f.owner ? 'Ajoutez « ' + f.owner + ' » dans Bénévoles avec son téléphone ou son e-mail pour l’envoyer en un clic.' : 'Indiquez un responsable sur la tâche pour pouvoir le relancer en un clic.'}</small>}
    </div>
    <label className="inline-check"><input type="checkbox" checked={f.didFollowUp} onChange={e => set({ didFollowUp: e.target.checked })} /> J’ai relancé cette personne</label>
    {f.didFollowUp && <label>Date de la relance<input required type="date" value={f.followDate} onChange={e => set({ followDate: e.target.value })} /></label>}
    <label>Prochaine relance (facultatif)<input type="date" min={f.didFollowUp ? f.followDate : undefined} value={f.followUp || ''} onChange={e => set({ followUp: e.target.value })} /></label>
    <label>Notes et retour du responsable<textarea value={f.notes} onChange={e => set({ notes: e.target.value })} /></label>
    <p className="muted">Le SMS ou l’e-mail s’ouvre dans votre application : c’est vous qui l’envoyez.</p>
  </Form>;
}

function ReminderForm({ initial }: { initial: ReminderDraft }) {
  const { data, open, setNotice } = useGala();
  const [r, setR] = useState(initial);
  const set = (patch: Partial<ReminderDraft>) => setR({ ...r, ...patch });
  function submit() {
    download(calendarFile(r, data.name), 'rappel-gala.ics', 'text/calendar;charset=utf-8');
    open(null);
    setNotice('Fichier téléchargé : ouvre-le dans ton calendrier et confirme l’importation.');
  }
  return <Form onSubmit={submit} submitLabel="Télécharger le rappel">
    <p>{r.title}</p>
    <label>Date du rappel<input type="date" required value={r.due} onChange={e => set({ due: e.target.value })} /></label>
    <label>Heure (France)<input type="time" required value={r.time} onChange={e => set({ time: e.target.value })} /></label>
    <label>Alerte<select value={r.alarm} onChange={e => set({ alarm: e.target.value })}>
      <option value="0">À l’heure prévue</option><option value="60">1 heure avant</option><option value="1440">1 jour avant</option><option value="10080">1 semaine avant</option></select></label>
    <p className="muted">Ouvre le fichier .ics téléchargé dans ton calendrier et valide l’importation. Ce rappel est indépendant de l’échéance enregistrée dans l’outil.</p>
  </Form>;
}

function DocumentForm({ initial }: { initial: UsefulDocument }) {
  const { data, save, setError } = useGala();
  const [d, setD] = useState(initial);
  const documents = data.documents || [];
  const set = (patch: Partial<UsefulDocument>) => setD({ ...d, ...patch });
  function submit() {
    if (!safeDocumentUrl(d.url)) { setError('Indique un lien http ou https valide.'); return; }
    save({ ...data, documents: upsert(documents, { ...d, url: d.url.trim() }) });
  }
  return <Form onSubmit={submit} onDelete={documents.some(x => x.id === d.id) ? () => save({ ...data, documents: documents.filter(x => x.id !== d.id) }) : undefined}>
    <label>Titre du document<input required maxLength={200} value={d.title} onChange={e => set({ title: e.target.value })} /></label>
    <label>Lien du document<input required type="url" placeholder="https://…" value={d.url} onChange={e => set({ url: e.target.value })} /></label>
    <label>Catégorie<select value={d.category} onChange={e => set({ category: e.target.value })}>{documentCategories.map(c => <option key={c}>{c}</option>)}</select></label>
    <label>Description (facultatif)<textarea maxLength={2000} value={d.notes} onChange={e => set({ notes: e.target.value })} /></label>
    <p className="muted">Le titre, la description et le lien seront visibles aux visiteurs du site.</p>
  </Form>;
}

function VolunteerForm({ initial }: { initial: Volunteer }) {
  const { data, save } = useGala();
  const [v, setV] = useState(initial);
  const set = (patch: Partial<Volunteer>) => setV({ ...v, ...patch });
  const hasContact = Boolean(v.phone?.trim() || v.email?.trim());
  function submit() {
    const clean = { ...v, phone: v.phone?.trim() || '', email: v.email?.trim() || '' };
    save({ ...data, volunteers: upsert(data.volunteers, { ...clean, consent: hasContact && !!v.consent }) });
  }
  return <Form onSubmit={submit} onDelete={data.volunteers.some(x => x.id === v.id) ? () => save({ ...data, volunteers: data.volunteers.filter(x => x.id !== v.id) }) : undefined}>
    <label>Prénom et nom<input required maxLength={120} value={v.name} onChange={e => set({ name: e.target.value })} /></label>
    <div className="formgrid">
      <label>Pôle<select value={v.pole || ''} onChange={e => set({ pole: e.target.value })}><option value="">Sans pôle</option>{volunteerPoles.map(p => <option key={p}>{p}</option>)}</select></label>
      <label>Mission précise (facultatif)<input placeholder="Ex. : service des boissons" value={v.role} onChange={e => set({ role: e.target.value })} /></label>
      <label>Téléphone (facultatif)<input type="tel" autoComplete="off" maxLength={30} placeholder="06 12 34 56 78" value={v.phone || ''} onChange={e => set({ phone: e.target.value })} /></label>
      <label>E-mail (facultatif)<input type="email" autoComplete="off" maxLength={200} value={v.email || ''} onChange={e => set({ email: e.target.value })} /></label>
    </div>
    {hasContact && <label className="inline-check"><input type="checkbox" required checked={!!v.consent} onChange={e => set({ consent: e.target.checked })} />
      La personne est d’accord pour que ses coordonnées soient utilisées pour l’organisation du gala</label>}
    <div className="formgrid">
      <label>Début du créneau<input type="datetime-local" value={v.start} onChange={e => set({ start: e.target.value })} /></label>
      <label>Fin du créneau<input type="datetime-local" min={v.start} value={v.end} onChange={e => set({ end: e.target.value })} /></label>
    </div>
    <label>Disponibilités, relais et contraintes<textarea value={v.notes} onChange={e => set({ notes: e.target.value })} /></label>
  </Form>;
}

function SaleForm({ initial }: { initial: SaleItem }) {
  const { data, save, setError } = useGala();
  const [s, setS] = useState(initial);
  const sales = data.sales || [];
  function submit() {
    const message = saleError(s);
    if (message) { setError(message); return; }
    save({ ...data, sales: upsert(sales, s) });
  }
  return <Form onSubmit={submit} onDelete={sales.some(x => x.id === s.id) ? () => save({ ...data, sales: sales.filter(x => x.id !== s.id) }) : undefined}>
    <SaleFields item={s} onChange={setS} />
  </Form>;
}

function LeadForm({ initial }: { initial: { pole: string; leads: string } }) {
  const { data, save } = useGala();
  const [leads, setLeads] = useState(initial.leads);
  return <Form onSubmit={() => save({ ...data, poleLeads: { ...(data.poleLeads || {}), [initial.pole]: leads.trim() } })}>
    <label>Responsable(s) du pôle {initial.pole}<input list="names" placeholder="Ex. : Marie Dupont, Karim B." maxLength={300} value={leads} onChange={e => setLeads(e.target.value)} />
      <datalist id="names">{owners(data.tasks, data.volunteers).map(n => <option key={n}>{n}</option>)}</datalist></label>
    <p className="muted">Séparez plusieurs noms par une virgule. Si le responsable est aussi inscrit comme bénévole avec ses coordonnées, vous pourrez le joindre en un clic.</p>
  </Form>;
}

function SettingsForm({ initial }: { initial: { name: string; date: string; place: string } }) {
  const { data, save } = useGala();
  const [s, setS] = useState(initial);
  return <Form onSubmit={() => save({ ...data, ...s })}>
    <label>Nom du gala<input required value={s.name} onChange={e => setS({ ...s, name: e.target.value })} /></label>
    <label>Date<input type="date" value={s.date} onChange={e => setS({ ...s, date: e.target.value })} /></label>
    <label>Lieu<input value={s.place} onChange={e => setS({ ...s, place: e.target.value })} /></label>
    <p className="muted">Les dates des tâches se règlent individuellement.</p>
  </Form>;
}
