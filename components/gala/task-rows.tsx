'use client';
import { Bell, Check, Megaphone } from 'lucide-react';
import { dateLabel, isFollowUpDue, jLabel, type Task } from '../../lib/gala';
import { useActions, useGala } from './context';

export function TaskRows({ tasks }: { tasks: Task[] }) {
  const { data, today, canEdit, busy, ready } = useGala();
  const { openTask, toggleDone, openFollowUp, openReminder } = useActions();
  return <>{tasks.map(t => {
    const done = t.status === 'Terminé';
    const repere = done ? '' : jLabel(data.date, t.due);
    return <div className="task" key={t.id}>
      <button className={'check ' + (done ? 'checked' : '')} disabled={busy || !ready || !canEdit}
        aria-label={(done ? 'Rouvrir : ' : 'Terminer : ') + t.title} onClick={() => toggleDone(t)}>
        {done && <Check size={14} />}
      </button>
      <button className="tasktitle" onClick={() => openTask(t)}>
        <strong>{t.title}</strong>
        <span>{t.boardPole || 'Pôle à attribuer'} <b>·</b> {t.owner || 'Responsable à attribuer'} <b>·</b> {t.pole} {t.priority === 'Haute' && ' · Priorité haute'}</span>
        {t.followUp && !done && <span className={t.followUp <= today ? 'red' : ''}>Relance : {dateLabel(t.followUp)}</span>}
        {t.lastFollowUp && <span>Dernière relance : {dateLabel(t.lastFollowUp)}</span>}
        {t.completionComment && <span className="completion-comment"><strong>Commentaire de réalisation :</strong> {t.completionComment}</span>}
        {done && !t.completionComment && canEdit && <span className="comment-invite">Ajouter un commentaire de réalisation</span>}
      </button>
      <span className={'tag ' + (done ? 'green' : t.status === 'En cours' ? 'amber' : '')}>{t.status}</span>
      <span className={'due ' + (t.due && t.due < today && !done ? 'red' : '')}>
        {dateLabel(t.due)}{repere && <small className="jlabel">{repere}</small>}
      </span>
      {canEdit && !done && <button className={'icon follow-btn' + (isFollowUpDue(t, today) ? ' follow-due' : '')} disabled={busy || !ready}
        onClick={() => openFollowUp(t)} aria-label={'Relancer : ' + t.title} title="Relancer"><Megaphone size={17} /></button>}
      <button className="icon" onClick={() => openReminder(t)} aria-label={'Créer un rappel : ' + t.title} title="Rappel dans mon agenda"><Bell size={17} /></button>
    </div>;
  })}</>;
}
