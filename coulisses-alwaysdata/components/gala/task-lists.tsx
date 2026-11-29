'use client';
import { useState } from 'react';
import { Check, Search, SlidersHorizontal } from 'lucide-react';
import { boardPoles, isFollowUpDue, taskGroups, taskStatuses } from '../../lib/gala';
import { defaultFilters, useGala } from './context';
import { TaskRows } from './task-rows';

export function AllTasks() {
  const { data, today, canEdit, filters, setFilters } = useGala();
  const set = (patch: Partial<typeof filters>) => setFilters({ ...filters, ...patch });
  // Sur téléphone, les menus de filtre sont repliés derrière un bouton qui indique combien sont actifs.
  const active = (['category', 'boardPole', 'owner', 'status'] as const).filter(k => filters[k] !== defaultFilters[k]).length;
  const [open, setOpen] = useState(active > 0);
  const owners = Array.from(new Set([...data.tasks.map(t => t.owner), ...data.volunteers.map(v => v.name)].filter(Boolean))).sort((a, b) => a.localeCompare(b, 'fr'));
  const visible = data.tasks.filter(t =>
    (filters.category === 'Toutes les catégories' || t.pole === filters.category)
    && (filters.boardPole === 'Tous les pôles' || (filters.boardPole === 'Sans pôle' ? !t.boardPole : t.boardPole === filters.boardPole))
    && (filters.owner === 'Tous les responsables' || (filters.owner === 'Sans responsable' ? !t.owner : t.owner === filters.owner))
    && (filters.status === 'Tous les statuts' || (filters.status === 'À relancer' ? isFollowUpDue(t, today) : t.status === filters.status))
    && (t.title + ' ' + t.owner).toLowerCase().includes(filters.query.toLowerCase()));
  return <section className="panel">
    <div className="filters">
      <div className="search"><Search size={17} /><input aria-label="Rechercher une tâche" placeholder="Rechercher une tâche, un responsable…" value={filters.query} onChange={e => set({ query: e.target.value })} /></div>
      <button type="button" className="filter-toggle" aria-expanded={open} onClick={() => setOpen(!open)}><SlidersHorizontal size={16} />Filtres{active > 0 && ' (' + active + ')'}</button>
      {active > 0 && <button type="button" className="filter-reset" onClick={() => setFilters({ ...defaultFilters, query: filters.query })}>Effacer les filtres</button>}
      <div className={'filter-selects' + (open ? ' open' : '')}>
      <select aria-label="Filtrer par catégorie" value={filters.category} onChange={e => set({ category: e.target.value })}>
        {['Toutes les catégories', ...Object.keys(taskGroups)].map(p => <option key={p}>{p}</option>)}</select>
      <select aria-label="Filtrer par pôle du bureau" value={filters.boardPole} onChange={e => set({ boardPole: e.target.value })}>
        {['Tous les pôles', ...boardPoles, 'Sans pôle'].map(p => <option key={p}>{p}</option>)}</select>
      <select aria-label="Filtrer par responsable" value={filters.owner} onChange={e => set({ owner: e.target.value })}>
        {['Tous les responsables', 'Sans responsable', ...owners].map(p => <option key={p}>{p}</option>)}</select>
      <select aria-label="Filtrer par statut" value={filters.status} onChange={e => set({ status: e.target.value })}>
        {['Tous les statuts', ...taskStatuses, 'À relancer'].map(p => <option key={p}>{p}</option>)}</select>
      </div>
    </div>
    <div className="listlabel">{visible.length} tâche{visible.length > 1 ? 's' : ''} · {canEdit ? 'choisis une tâche pour la modifier' : 'choisis une tâche pour la consulter'}</div>
    <TaskRows tasks={visible} />
    {!visible.length && <div className="empty">Aucune tâche ne correspond à ces filtres.</div>}
  </section>;
}

export function CompletedTasks() {
  const { data, canEdit } = useGala();
  const [query, setQuery] = useState('');
  const done = data.tasks.filter(t => t.status === 'Terminé');
  const shown = done.filter(t => (t.title + ' ' + t.owner + ' ' + t.pole + ' ' + (t.completionComment || '')).toLowerCase().includes(query.toLowerCase()));
  return <section className="panel">
    <div className="filters"><div className="search"><Search size={17} />
      <input aria-label="Rechercher dans les tâches réalisées" placeholder="Rechercher une tâche, un responsable, un commentaire…" value={query} onChange={e => setQuery(e.target.value)} /></div></div>
    <div className="sectiontitle"><h2>Tâches réalisées</h2><span>{shown.length} sur {done.length} terminée(s)</span></div>
    <TaskRows tasks={shown} />
    {!shown.length && <div className="empty"><Check />
      <h3>{done.length ? 'Aucun résultat' : 'Aucune tâche terminée'}</h3>
      <p>{done.length ? 'Essaie un autre mot dans ta recherche.' : 'Les tâches apparaîtront ici dès qu’elles seront enregistrées avec le statut « Terminé ».'}</p></div>}
    {canEdit && done.length > 0 && <p className="muted" style={{ padding: '16px' }}>Clique sur une tâche pour ajouter ou modifier son commentaire. Décoche-la pour la remettre à faire.</p>}
  </section>;
}
