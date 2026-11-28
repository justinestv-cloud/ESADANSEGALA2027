'use client';
import { createContext, useContext } from 'react';
import type { Data, Task, UsefulDocument, Volunteer } from '../../lib/gala';
import type { SaleItem } from '../../lib/gala-sales';

export const views = ['Vue d’ensemble', 'Rétro-planning', 'Toutes les tâches', 'Tâches réalisées', 'Documents utiles', 'Ventes du gala', 'Bénévoles'] as const;
export type View = typeof views[number];

export type TaskFilters = { query: string; category: string; boardPole: string; owner: string; status: string };
export const defaultFilters: TaskFilters = {
  query: '', category: 'Toutes les catégories', boardPole: 'Tous les pôles', owner: 'Tous les responsables', status: 'Tous les statuts',
};

export type FollowUpDraft = Task & { didFollowUp: boolean; followDate: string };
export type ReminderDraft = { id: string; title: string; owner: string; notes: string; due: string; time: string; alarm: string };

/** Élément ouvert dans la fenêtre de modification. */
export type Editing =
  | { kind: 'task'; value: Task }
  | { kind: 'followup'; value: FollowUpDraft }
  | { kind: 'reminder'; value: ReminderDraft }
  | { kind: 'document'; value: UsefulDocument }
  | { kind: 'volunteer'; value: Volunteer }
  | { kind: 'sale'; value: SaleItem }
  | { kind: 'lead'; value: { pole: string; leads: string } }
  | { kind: 'settings'; value: { name: string; date: string; place: string } };

export type Gala = {
  data: Data;
  today: string;
  canEdit: boolean;
  busy: boolean;
  ready: boolean;
  error: string;
  setError: (message: string) => void;
  setNotice: (message: string) => void;
  save: (next: Data) => Promise<boolean>;
  setView: (view: View) => void;
  filters: TaskFilters;
  setFilters: (filters: TaskFilters) => void;
  open: (editing: Editing | null) => void;
};

export const GalaContext = createContext<Gala | null>(null);

export function useGala() {
  const gala = useContext(GalaContext);
  if (!gala) throw Error('Le contexte du gala est manquant.');
  return gala;
}

/** Actions communes à plusieurs onglets. */
export function useActions() {
  const g = useGala();
  return {
    openTask: (t?: Task) => g.open({ kind: 'task', value: t ? { ...t } : { id: crypto.randomUUID(), title: '', pole: 'Organisation', status: 'À faire', owner: '', due: '', priority: 'Normale', notes: '' } }),
    toggleDone: (t: Task) => t.status === 'Terminé'
      ? g.save({ ...g.data, tasks: g.data.tasks.map(x => x.id === t.id ? { ...x, status: 'À faire' } : x) })
      : g.open({ kind: 'task', value: { ...t, status: 'Terminé' } }),
    openFollowUp: (t: Task) => {
      if (g.canEdit) g.open({ kind: 'followup', value: { ...t, didFollowUp: true, followDate: g.today, followUp: t.followUp && t.followUp > g.today ? t.followUp : '' } });
    },
    openReminder: (t: Task) => g.open({ kind: 'reminder', value: { id: t.id, title: t.title, owner: t.owner, notes: t.notes, due: t.due, time: '09:00', alarm: '1440' } }),
    openVolunteer: (v?: Volunteer, pole = '') => {
      if (g.canEdit) g.open({ kind: 'volunteer', value: v ? { ...v, pole: v.pole || '' } : { id: crypto.randomUUID(), name: '', role: '', start: '', end: '', notes: '', pole } });
    },
    openLead: (pole: string) => {
      if (g.canEdit) g.open({ kind: 'lead', value: { pole, leads: g.data.poleLeads?.[pole] || '' } });
    },
    openDocument: (d?: UsefulDocument) => {
      if (g.canEdit) g.open({ kind: 'document', value: d ? { ...d } : { id: crypto.randomUUID(), title: '', url: '', category: 'Organisation', notes: '' } });
    },
    openSale: (value?: SaleItem | string) => {
      if (!g.canEdit) return;
      const crepes = value === 'Crêpes';
      g.open({ kind: 'sale', value: typeof value === 'object' ? { ...value } : {
        id: crypto.randomUUID(), name: value || '', category: crepes ? 'Restauration' : 'Boissons', unit: crepes ? 'crêpe' : '',
        quantity: null, remaining: null, loss: 0, cost: null, price: null, notes: '',
      } });
    },
    openSettings: () => {
      if (g.canEdit) g.open({ kind: 'settings', value: { name: g.data.name, date: g.data.date, place: g.data.place } });
    },
    showTasks: (patch: Partial<TaskFilters>) => {
      g.setFilters({ ...defaultFilters, ...patch });
      g.setView('Toutes les tâches');
    },
  };
}

/** Les listes de tâches calculées à partir des données et de la date du jour. */
export function taskLists(data: Data, today: string, weekEnd: string) {
  const open = data.tasks.filter(t => t.status !== 'Terminé');
  const upcoming = open.filter(t => t.due).sort((a, b) => a.due.localeCompare(b.due));
  return {
    done: data.tasks.length - open.length,
    late: upcoming.filter(t => t.due < today),
    upcoming,
    thisWeek: upcoming.filter(t => t.due >= today && t.due <= weekEnd),
    later: upcoming.filter(t => t.due > weekEnd),
    unscheduled: open.filter(t => !t.due).length,
    followUps: open.filter(t => t.followUp && t.followUp <= today).sort((a, b) => a.followUp!.localeCompare(b.followUp!)),
  };
}
