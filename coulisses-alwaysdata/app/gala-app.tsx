'use client';
import { useEffect, useState } from 'react';
import { ArrowUpRight, CalendarDays, Check, Download, FolderOpen, LayoutDashboard, ListChecks, Plus, Settings, ShoppingBasket, Ticket, Users, X } from 'lucide-react';
import { download, initialData, parisToday, TICKETING_URL, type Data } from '../lib/gala';
import { withBase } from '../lib/base-path';
import { defaultFilters, GalaContext, useActions, useGala, type Editing, type Gala, type TaskFilters, type View } from '../components/gala/context';
import { Overview } from '../components/gala/overview';
import { RetroPlanning } from '../components/gala/retro-planning';
import { AllTasks, CompletedTasks } from '../components/gala/task-lists';
import { Documents } from '../components/gala/documents';
import { Volunteers } from '../components/gala/volunteers';
import { EditModal } from '../components/gala/edit-modal';
import { SalesPanel } from '../components/gala-sales';

const navigation: [typeof LayoutDashboard, View][] = [
  [LayoutDashboard, 'Vue d’ensemble'], [CalendarDays, 'Rétro-planning'], [ListChecks, 'Toutes les tâches'],
  [Check, 'Tâches réalisées'], [FolderOpen, 'Documents utiles'], [ShoppingBasket, 'Ventes du gala'], [Users, 'Bénévoles'],
];
const subtitles: Record<View, string> = {
  'Vue d’ensemble': 'Tout pour un gala qui se déroule en toute sérénité.',
  'Rétro-planning': 'Toutes les échéances jusqu’au jour J, de la plus urgente à la plus lointaine.',
  'Toutes les tâches': 'La préparation avance, une tâche à la fois.',
  'Tâches réalisées': 'Tout ce qui est terminé, avec les commentaires de réalisation.',
  'Documents utiles': 'Les liens du gala, réunis au même endroit.',
  'Ventes du gala': 'Les achats, les quantités et le bilan de la buvette.',
  'Bénévoles': 'Des responsables par pôle et une équipe engagée.',
};

type StateResponse = { data: Data | null; revision: number; canEdit: boolean; signedIn: boolean };

export default function GalaApp() {
  const [data, setData] = useState<Data>(initialData);
  const [revision, setRevision] = useState(0);
  const [canEdit, setCanEdit] = useState(false);
  const [signedIn, setSignedIn] = useState(false);
  const [ready, setReady] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [view, setView] = useState<View>('Vue d’ensemble');
  const [filters, setFilters] = useState<TaskFilters>(defaultFilters);
  const [editing, setEditing] = useState<Editing | null>(null);

  // Rechargement toutes les 15 secondes, sauf pendant une modification.
  useEffect(() => {
    let cancelled = false;
    async function load() {
      try {
        const r = await fetch(withBase('/api/state'), { cache: 'no-store' });
        // Session expirée : retour à la page de connexion.
        if (r.status === 401) { location.href = withBase('/connexion'); return; }
        if (!r.ok) throw Error('Impossible de charger le gala.');
        const x = await r.json() as StateResponse;
        if (cancelled) return;
        if (x.data) setData(x.data);
        setRevision(x.revision); setCanEdit(x.canEdit); setSignedIn(x.signedIn); setReady(true);
      } catch (e) { if (!cancelled) setError((e as Error).message); }
    }
    if (!editing && !busy) load();
    const timer = setInterval(() => { if (!editing && !busy) load(); }, 15000);
    return () => { cancelled = true; clearInterval(timer); };
  }, [editing, busy]);

  async function save(next: Data) {
    if (!canEdit || busy) return false;
    setBusy(true); setError('');
    try {
      const r = await fetch(withBase('/api/state'), { method: 'PUT', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ data: next, revision }) });
      if (!r.ok) throw Error(await r.text());
      const x = await r.json() as { revision: number };
      setData(next); setRevision(x.revision); setEditing(null); setNotice('Modifications enregistrées');
      return true;
    } catch (e) { setError((e as Error).message); return false; } finally { setBusy(false); }
  }

  const gala: Gala = {
    data, today: parisToday(), canEdit, busy, ready, error, setError, setNotice, save, setView, filters, setFilters,
    open: e => { setError(''); setEditing(e); },
  };
  const visibleNavigation = navigation.filter(([, label]) => canEdit || label !== 'Bénévoles');

  return <GalaContext.Provider value={gala}>
    <div className="shell">
      <aside>
        <div className="brand"><img src={withBase('/brand/esa-danse.png')} alt="ESA Danse" width="112" height="98" /><span>Coulisses<small>L’ESPACE DU GALA</small></span></div>
        <div className="project">ASSOCIATION DE DANSE<strong>{data.name}</strong><span>Organisation & bénévoles</span></div>
        <nav>
          {visibleNavigation.map(([Icon, label]) => <button key={label} className={view === label ? 'active' : ''} onClick={() => setView(label)}><Icon size={19} />{label}</button>)}
          {canEdit && <a className="navlink" href={TICKETING_URL} target="_blank" rel="noopener noreferrer"><Ticket size={19} />Billetterie<ArrowUpRight size={14} /></a>}
        </nav>
        <SidebarBottom />
      </aside>
      <main>
        <header>
          <span>ESA DANSE <i>/</i> LE GALA</span>
          <div className="saved">{busy ? 'Enregistrement…' : ready ? (canEdit ? '● Modifications partagées' : '● Lecture seule') : 'Chargement…'} · <a href={withBase(signedIn ? '/deconnexion' : '/connexion')} target="_top">{signedIn ? 'Se déconnecter' : 'Connexion du bureau'}</a></div>
        </header>
        <Heading view={view} />
        {error && <div role="alert" className="error">{error} <button onClick={() => location.reload()}>Recharger</button></div>}
        {notice && <div role="status" className="notice">{notice}<button className="icon" aria-label="Fermer" onClick={() => setNotice('')}><X size={15} /></button></div>}
        {view === 'Vue d’ensemble' && <Overview />}
        {view === 'Rétro-planning' && <RetroPlanning />}
        {view === 'Toutes les tâches' && <AllTasks />}
        {view === 'Tâches réalisées' && <CompletedTasks />}
        {view === 'Documents utiles' && <Documents />}
        {view === 'Ventes du gala' && <Sales />}
        {view === 'Bénévoles' && canEdit && <Volunteers />}
        <footer>
          <span>Coulisses · Chaque détail compte, chaque bénévole aussi.</span>
          <button onClick={() => download(JSON.stringify(data, null, 2), 'sauvegarde-gala.json', 'application/json')}><Download size={14} /> Exporter mes données</button>
        </footer>
      </main>
      {editing && <EditModal editing={editing} />}
    </div>
  </GalaContext.Provider>;
}

function SidebarBottom() {
  const { canEdit } = useGala();
  const { openSettings } = useActions();
  return <div className="asidebottom">
    <div className="private">{canEdit ? '● Accès modification' : '● Consultation publique'}</div>
    <p>Un peu d’organisation,<br />beaucoup de danse.</p>
    <button disabled={!canEdit} onClick={openSettings}><Settings size={17} /> Paramètres du gala</button>
  </div>;
}

function Heading({ view }: { view: View }) {
  const { canEdit, ready } = useGala();
  const { openTask, openDocument, openVolunteer, openSale } = useActions();
  const [label, onAdd] = view === 'Documents utiles' ? ['Ajouter un document', () => openDocument()]
    : view === 'Ventes du gala' ? ['Ajouter un produit', () => openSale()]
    : view === 'Bénévoles' ? ['Ajouter un bénévole', () => openVolunteer()]
    : ['Ajouter une tâche', () => openTask()];
  return <div className="heading">
    <div><div className="eyebrow">PRÉPARER, RÉPARTIR, PROFITER</div><h1>{view}</h1><p>{subtitles[view]}</p></div>
    <button className="primary" hidden={view === 'Tâches réalisées'} disabled={!ready || !canEdit} onClick={onAdd}><Plus size={18} />{label}</button>
  </div>;
}

function Sales() {
  const { data, canEdit, ready, busy } = useGala();
  const { openSale } = useActions();
  return <SalesPanel items={data.sales || []} canEdit={canEdit && ready && !busy} onEdit={openSale} onAdd={openSale} />;
}
