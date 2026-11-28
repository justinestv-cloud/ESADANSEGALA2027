'use client';
import { ArrowUpRight, CalendarDays, Music2, Ticket } from 'lucide-react';
import { boardPoles, dateLabel, galaCountdown, TICKETING_URL } from '../../lib/gala';
import { weekBounds } from '../../lib/gala-week';
import { taskLists, useActions, useGala } from './context';
import { TaskRows } from './task-rows';

export function Overview() {
  const { data, today, canEdit, setView } = useGala();
  const { openSettings, showTasks } = useActions();
  const lists = taskLists(data, today, weekBounds(today).end);
  const total = data.tasks.length;
  return <>
    <section className="hero">
      <div>
        <span className="eyebrow">LE PROCHAIN RENDEZ-VOUS</span>
        <h2>{data.name}</h2>
        <p>{data.date ? dateLabel(data.date) : 'La date du gala reste à définir'} {data.place && ' · ' + data.place}</p>
        <button disabled={!canEdit} onClick={openSettings}>Renseigner mon gala <ArrowUpRight size={16} /></button>
      </div>
      <div className="heroart"><div>On entre<br /><em>en scène.</em></div><Music2 size={64} /></div>
    </section>

    <section className="stats">
      <article><span>Tâches terminées</span><strong>{lists.done}<small> / {total}</small></strong>
        <div className="progress"><i style={{ width: lists.done / Math.max(1, total) * 100 + '%' }} /></div></article>
      <article><span>En cours</span><strong>{data.tasks.filter(t => t.status === 'En cours').length}</strong><small>Les préparatifs avancent</small></article>
      <article><span>À attribuer</span><strong>{data.tasks.filter(t => !t.owner && t.status !== 'Terminé').length}</strong><small>Sans responsable désigné</small></article>
      <article><span>En retard</span><strong className={lists.late.length ? 'red' : ''}>{lists.late.length}</strong>
        <small>{lists.late.length ? 'Des échéances à revoir' : 'Tout est sous contrôle'}</small></article>
    </section>

    <div className="tip supervision weekly-summary">
      <div><strong>Rétro-planning · {galaCountdown(data.date, today)}</strong>
        <p>{lists.thisWeek.length} tâche(s) cette semaine · {lists.late.length} en retard</p></div>
      <button onClick={() => setView('Rétro-planning')}>Voir le rétro-planning →</button>
    </div>
    <div className="tip supervision">
      <div><strong>{lists.followUps.length} tâche(s) à relancer</strong>
        <p>Les relances prévues aujourd’hui ou dépassées. Le mégaphone sur chaque tâche permet de relancer.</p></div>
      <button onClick={() => showTasks({ status: 'À relancer' })}>Voir les tâches à relancer →</button>
    </div>
    {canEdit && <div className="tip supervision ticketing">
      <Ticket size={22} />
      <div><strong>Vente des places</strong><p>Suivez les réservations dans l’espace billetterie (connexion requise, nouvel onglet).</p></div>
      <a className="primary" href={TICKETING_URL} target="_blank" rel="noopener noreferrer">Ouvrir la billetterie <ArrowUpRight size={16} /></a>
    </div>}

    <div className="columns">
      <section className="panel">
        <div className="sectiontitle"><h2>Les prochaines étapes</h2><button onClick={() => setView('Rétro-planning')}>Tout voir ↗</button></div>
        {lists.upcoming.length ? <TaskRows tasks={lists.upcoming.slice(0, 5)} /> : <div className="empty"><CalendarDays />
          <h3>Posons les premières dates</h3>
          <p>Les tâches sont prêtes. Ajoute des échéances pour voir apparaître tes prochaines étapes.</p>
          <button onClick={() => setView('Toutes les tâches')}>Planifier les tâches →</button></div>}
      </section>
      <section className="panel poles"><h2>Les pôles du bureau</h2>
        {[...boardPoles, 'Sans pôle'].map(p => {
          const ts = data.tasks.filter(t => p === 'Sans pôle' ? !t.boardPole : t.boardPole === p);
          return <button key={p} onClick={() => showTasks({ boardPole: p })}>
            <span>{p}</span><small>{ts.filter(t => t.status === 'Terminé').length}/{ts.length}</small></button>;
        })}
      </section>
    </div>
  </>;
}
