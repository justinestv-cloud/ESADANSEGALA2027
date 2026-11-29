'use client';
import { useEffect, useState } from 'react';
import { ArrowUpRight, CalendarDays, Check, Download, FolderOpen, LayoutDashboard, ListChecks, LogOut, MoreHorizontal, Plus, Settings, ShoppingBasket, Ticket, Users, X } from 'lucide-react';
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
// Sur téléphone : quatre onglets toujours visibles en bas de l’écran, le reste dans « Plus ».
const tabs: [typeof LayoutDashboard, View, string][] = [
  [LayoutDashboard, 'Vue d’ensemble', 'Accueil'], [CalendarDays, 'Rétro-planning', 'Planning'],
  [ListChecks, 'Toutes les tâches', 'Tâches'], [Users, 'Bénévoles', 'Bénévoles'],
];
const subtitles: Partial<Record<View, string>> = {
  'Rétro-planning': 'Toutes les échéances jusqu’au jour J, de la plus urgente à la plus lointaine.',
  'Tâches réalisées': 'Tout ce qui est terminé, avec les commentaires de réalisation.',
  'Documents utiles': 'Les liens du gala, réunis au même endroit.',
  'Ventes du gala': 'Les achats, les quantités et le bilan de la buvette.',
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
  const [more, setMore] = useState(false);
  const go = (next: View) => { setView(next); setMore(false); window.scrollTo(0, 0); };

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
    data, today: parisToday(), canEdit, busy, ready, error, setError, setNotice, save, setView: go, filters, setFilters,
    open: e => { setError(''); setEditing(e); },
  };
  const visibleNavigation = navigation.filter(([, label]) => canEdit || label !== 'Bénévoles');

  return <GalaContext.Provider value={gala}>
    <div className="shell">
      <aside>
        <div className="brand"><img src={withBase('/brand/esa-danse.png')} alt="ESA Danse" width="112" height="98" /><span>Coulisses</span></div>
        <div className="project"><strong>{data.name}</strong></div>
        <nav>
          {visibleNavigation.map(([Icon, label]) => <button key={label} className={view === label ? 'active' : ''} onClick={() => go(label)}><Icon size={19} />{label}</button>)}
          {canEdit && <a className="navlink" href={TICKETING_URL} target="_blank" rel="noopener noreferrer"><Ticket size={19} />Billetterie<ArrowUpRight size={14} /></a>}
        </nav>
        <SidebarBottom />
      </aside>
      <main>
        <header>
          <div className="saved">{busy ? 'Enregistrement… · ' : !ready ? 'Chargement… · ' : ''}<a href={withBase(signedIn ? '/deconnexion' : '/connexion')} target="_top">{signedIn ? 'Se déconnecter' : 'Connexion du bureau'}</a></div>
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
          <button onClick={() => download(JSON.stringify(data, null, 2), 'sauvegarde-gala.json', 'application/json')}><Download size={14} /> Exporter mes données</button>
        </footer>
      </main>
      <nav className="tabbar" aria-label="Navigation">
        {tabs.filter(([, label]) => canEdit || label !== 'Bénévoles').map(([Icon, label, short]) =>
          <button key={label} className={view === label && !more ? 'active' : ''} aria-current={view === label ? 'page' : undefined} onClick={() => go(label)}><Icon size={22} /><span>{short}</span></button>)}
        <button className={more || !tabs.some(([, label]) => label === view) ? 'active' : ''} aria-expanded={more} onClick={() => setMore(!more)}><MoreHorizontal size={22} /><span>Plus</span></button>
      </nav>
      {more && <MoreSheet view={view} onClose={() => setMore(false)} />}
      {editing && <EditModal editing={editing} />}
    </div>
  </GalaContext.Provider>;
}

function SidebarBottom() {
  const { canEdit } = useGala();
  const { openSettings } = useActions();
  return <div className="asidebottom">
    <button disabled={!canEdit} onClick={openSettings}><Settings size={17} /> Paramètres du gala</button>
  </div>;
}

/** Menu « Plus » sur téléphone : les autres onglets, la billetterie, les paramètres et la déconnexion. */
function MoreSheet({ view, onClose }: { view: View; onClose: () => void }) {
  const { data, canEdit, setView } = useGala();
  const { openSettings } = useActions();
  const others = navigation.filter(([, label]) => !tabs.some(([, l]) => l === label));
  return <div className="sheet-overlay" onClick={onClose}>
    <div className="sheet" role="dialog" aria-label="Plus" onClick={e => e.stopPropagation()}>
      {others.map(([Icon, label]) => <button key={label} className={view === label ? 'active' : ''} onClick={() => setView(label)}><Icon size={20} />{label}</button>)}
      {canEdit && <a href={TICKETING_URL} target="_blank" rel="noopener noreferrer"><Ticket size={20} />Billetterie<ArrowUpRight size={15} /></a>}
      <hr />
      {canEdit && <button onClick={() => { onClose(); openSettings(); }}><Settings size={20} />Paramètres du gala</button>}
      <button onClick={() => download(JSON.stringify(data, null, 2), 'sauvegarde-gala.json', 'application/json')}><Download size={20} />Exporter mes données</button>
      <a href={withBase('/deconnexion')}><LogOut size={20} />Se déconnecter</a>
    </div>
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
    <div><h1>{view}</h1>{subtitles[view] && <p>{subtitles[view]}</p>}</div>
    <button className="primary" hidden={view === 'Tâches réalisées'} disabled={!ready || !canEdit} onClick={onAdd}><Plus size={18} /><span>{label}</span></button>
  </div>;
}

function Sales() {
  const { data, canEdit, ready, busy } = useGala();
  const { openSale } = useActions();
  return <SalesPanel items={data.sales || []} canEdit={canEdit && ready && !busy} onEdit={openSale} onAdd={openSale} />;
}
