'use client';
import { CalendarDays } from 'lucide-react';
import { dateLabel, galaCountdown, type Task } from '../../lib/gala';
import { weekBounds } from '../../lib/gala-week';
import { taskLists, useGala } from './context';
import { TaskRows } from './task-rows';

type Section = { title: string; tasks: Task[]; empty: string };

export function RetroPlanning() {
  const { data, today, setView } = useGala();
  const week = weekBounds(today);
  const lists = taskLists(data, today, week.end);
  const months: Section[] = Array.from(new Set(lists.later.map(t => t.due.slice(0, 7)))).map(month => {
    const label = new Date(month + '-15T12:00:00').toLocaleDateString('fr-FR', { month: 'long', year: 'numeric' });
    return { title: label.charAt(0).toUpperCase() + label.slice(1), tasks: lists.later.filter(t => t.due.startsWith(month)), empty: '' };
  });
  const sections: Section[] = [
    { title: 'En retard · à reprendre en priorité', tasks: lists.late, empty: 'Aucune tâche en retard.' },
    { title: 'Cette semaine · du ' + dateLabel(week.start) + ' au ' + dateLabel(week.end), tasks: lists.thisWeek, empty: 'Aucune échéance cette semaine.' },
    ...months,
  ];
  return <>
    <div className="tip"><CalendarDays size={22} /><div>
      <strong>{galaCountdown(data.date, today)}</strong>
      <p>{data.date ? 'Chaque tâche affiche son repère J-… par rapport au gala. ' : 'Renseignez la date dans « Paramètres du gala » pour afficher les repères J-… sur chaque tâche. '}
        Les tâches terminées disparaissent de cette liste. La cloche crée un rappel à importer dans votre agenda.</p>
    </div></div>
    {sections.map(section => <section className="panel followpanel" key={section.title}>
      <div className="sectiontitle"><h2>{section.title}</h2><span>{section.tasks.length} tâche(s)</span></div>
      <TaskRows tasks={section.tasks} />
      {!section.tasks.length && <div className="empty">{section.empty}</div>}
    </section>)}
    <div className="tip supervision">
      <div><strong>{lists.unscheduled} tâche(s) sans échéance</strong><p>Ajoutez une date à une tâche pour la placer dans le rétro-planning.</p></div>
      <button onClick={() => setView('Toutes les tâches')}>Voir toutes les tâches →</button>
    </div>
  </>;
}
