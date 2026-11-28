// Données, types et outils partagés du site « Coulisses ».
import type { SaleItem } from './gala-sales';

export type Task = {
  id: string; title: string; pole: string; status: string; owner: string; due: string;
  priority: string; notes: string; boardPole?: string; followUp?: string; lastFollowUp?: string;
  completionComment?: string;
};
export type Volunteer = {
  id: string; name: string; role: string; start: string; end: string; notes: string;
  pole?: string; phone?: string; email?: string; consent?: boolean;
};
export type UsefulDocument = { id: string; title: string; url: string; category: string; notes: string };
export type Data = {
  name: string; date: string; place: string; tasks: Task[]; volunteers: Volunteer[];
  documents?: UsefulDocument[]; poleLeads?: Record<string, string>; sales?: SaleItem[];
};

export const TICKETING_URL = 'https://esadanse.alwaysdata.net/admin';
export const volunteerPoles = ['Bar', 'Restauration', 'Coulisses', 'Billetterie', 'Mambos'];
export const poleDescriptions: Record<string, string> = {
  Bar: 'Boissons et service au comptoir',
  Restauration: 'Préparation et vente des repas',
  Coulisses: 'Encadrement des danseurs et des loges',
  Billetterie: 'Accueil du public et contrôle des billets',
  Mambos: 'Vente des mambos, la monnaie du gala (1 € = 1 mambo)',
};
export const boardPoles = ['Trésorière', 'Secrétaire', 'Vice-président', 'Président', 'Communication', 'Évènementiel', 'Costume'];
export const taskStatuses = ['À faire', 'En cours', 'Terminé'];
export const documentCategories = ['Organisation', 'Communication', 'Technique', 'Costumes', 'Administratif', 'Autre'];

export const taskGroups:Record<string,string[]>={
  'Organisation':['Confirmer la date et réserver la salle','Définir le budget prévisionnel','Nommer les responsables de chaque pôle','Préparer le déroulé du jour J','Confirmer les horaires d’accès à la salle'],
  'Spectacle':['Valider le thème et l’ordre des chorégraphies','Vérifier les temps de changement de costumes','Recenser les costumes et accessoires','Centraliser les musiques et leur copie de secours','Préparer la conduite son et lumières','Planifier les répétitions et le filage','Organiser le final et les remerciements'],
  'Coulisses':['Lister les danseurs par groupe','Recueillir les contacts des responsables des enfants','Envoyer les consignes aux familles','Attribuer les loges et afficher les groupes','Nommer les référents des groupes d’enfants','Préparer le pointage des arrivées et départs','Définir la remise des enfants aux personnes autorisées','Prévoir les relais, toilettes, eau et activités calmes','Préparer le kit couture et coiffure'],
  'Salle & technique':['Dessiner le plan de salle et les circulations','Vérifier la capacité et les conditions d’utilisation','Recenser tables, chaises, portants et matériel','Tester le son, les lumières et les micros','Préparer la signalétique et l’accueil accessible','Anticiper chaleur, eau et ventilation','Vérifier le sol, la scène et les câbles'],
  'Accueil & billetterie':['Définir les tarifs et ouvrir la réservation','Suivre la jauge par représentation','Préparer le contrôle des billets et sa solution de secours','Préparer le fond de caisse et les paiements','Organiser le placement et les retardataires'],
  'Buvette':['Fixer les produits, prix et quantités','Répartir les courses et préparations','Prévoir conservation et informations allergènes','Prévoir consommables et affichage des prix','Organiser le service et le réapprovisionnement','Prévoir les repas et boissons des bénévoles'],
  'Communication':['Créer et diffuser l’affiche','Programmer les rappels aux familles','Préparer le programme du spectacle','Organiser photos, vidéo et autorisations d’image','Préparer les remerciements aux partenaires'],
  'Bénévoles':['Recueillir les disponibilités et préférences','Affecter les bénévoles aux postes et créneaux','Prévoir les pauses et les remplaçants','Permettre aux parents de voir leur enfant danser','Envoyer les fiches de mission','Préparer le briefing, les badges et les contacts'],
  'Sécurité & démarches':['Vérifier assurances et démarches applicables','Vérifier les démarches pour la musique et la buvette','Repérer les sorties et le point de rassemblement','Identifier les secours et la trousse de premiers soins','Définir les procédures en cas de malaise ou enfant introuvable'],
  'Après le gala':['Confirmer l’équipe de rangement','Vérifier le départ de tous les enfants','Récupérer les objets oubliés','Ranger, nettoyer et restituer le matériel','Compter les caisses à deux et établir le bilan','Remercier l’équipe et organiser le débrief']};

export const initialData: Data = {
  name: 'Gala de danse', date: '', place: '', volunteers: [],
  tasks: Object.entries(taskGroups).flatMap(([pole, titles]) =>
    titles.map((title, i) => ({ id: pole + i, title, pole, status: 'À faire', owner: '', due: '', priority: 'Normale', notes: '' }))),
};

/** Date du jour à Paris, au format AAAA-MM-JJ. */
export function parisToday() {
  return new Intl.DateTimeFormat('en-CA', { timeZone: 'Europe/Paris', year: 'numeric', month: '2-digit', day: '2-digit' }).format(new Date());
}
export const dateLabel = (s: string) =>
  s ? new Date(s + 'T12:00:00').toLocaleDateString('fr-FR', { day: 'numeric', month: 'short' }) : 'Sans échéance';
export const longDate = (s: string) => new Date(s + 'T12:00:00').toLocaleDateString('fr-FR', { day: 'numeric', month: 'long' });
export const dayDiff = (from: string, to: string) =>
  Math.round((Date.parse(to + 'T12:00:00Z') - Date.parse(from + 'T12:00:00Z')) / 86400000);

/** Repère par rapport au jour du gala : « J-12 », « Jour J » ou « J+2 ». */
export function jLabel(galaDate: string, due: string) {
  if (!galaDate || !due) return '';
  const n = dayDiff(due, galaDate);
  return n > 0 ? 'J-' + n : n === 0 ? 'Jour J' : 'J+' + -n;
}
export function galaCountdown(galaDate: string, today: string) {
  if (!galaDate) return 'Date du gala à renseigner';
  const n = dayDiff(today, galaDate);
  return n > 0 ? 'J-' + n + ' · gala le ' + dateLabel(galaDate) : n === 0 ? 'C’est le jour J !' : 'Gala passé (' + dateLabel(galaDate) + ')';
}

export const isFollowUpDue = (t: Task, today: string) => t.status !== 'Terminé' && !!t.followUp && t.followUp <= today;

export function slotLabel(v: Volunteer) {
  if (!v.start) return 'Créneau à définir';
  const start = new Date(v.start).toLocaleString('fr-FR', { weekday: 'short', day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' });
  return v.end ? start + ' → ' + new Date(v.end).toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' }) : start;
}

export function followMessage(t: Task) {
  return 'Bonjour' + (t.owner ? ' ' + t.owner.split(' ')[0] : '') + ', je reviens vers toi au sujet de « ' + t.title + ' »'
    + (t.due ? ', prévu pour le ' + longDate(t.due) : '')
    + '. Où en es-tu ? N’hésite pas à me dire si tu as besoin d’un coup de main. Merci !';
}

/** Bénévole dont le nom correspond exactement, s'il a un téléphone ou un e-mail. */
export function findContact(volunteers: Volunteer[], name: string) {
  const wanted = name.trim().toLowerCase();
  if (!wanted) return undefined;
  return volunteers.find(v => v.name.trim().toLowerCase() === wanted && (v.phone || v.email));
}
export const telHref = (phone: string) => 'tel:' + phone.replace(/[^\d+]/g, '');
export const smsHref = (phone: string, body: string) => 'sms:' + phone.replace(/[^\d+]/g, '') + '?&body=' + encodeURIComponent(body);
export const mailHref = (email: string, subject: string, body: string) =>
  'mailto:' + email.trim() + '?subject=' + encodeURIComponent(subject) + '&body=' + encodeURIComponent(body);

export function download(text: string, name: string, type: string) {
  const url = URL.createObjectURL(new Blob([text], { type }));
  const a = document.createElement('a');
  a.href = url; a.download = name; a.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

/** Fichier .ics d'un rappel, en heure de Paris. */
export function calendarFile(r: { id: string; title: string; owner: string; notes: string; due: string; time: string; alarm: string }, galaName: string) {
  const escape = (s: string) => s.replace(/\\/g, '\\\\').replace(/\n/g, '\\n').replace(/,/g, '\\,').replace(/;/g, '\\;');
  const start = r.due.replaceAll('-', '') + 'T' + r.time.replace(':', '') + '00';
  return ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Coulisses//Gala//FR',
    'BEGIN:VTIMEZONE', 'TZID:Europe/Paris',
    'BEGIN:DAYLIGHT', 'DTSTART:19700329T020000', 'RRULE:FREQ=YEARLY;BYMONTH=3;BYDAY=-1SU', 'TZOFFSETFROM:+0100', 'TZOFFSETTO:+0200', 'END:DAYLIGHT',
    'BEGIN:STANDARD', 'DTSTART:19701025T030000', 'RRULE:FREQ=YEARLY;BYMONTH=10;BYDAY=-1SU', 'TZOFFSETFROM:+0200', 'TZOFFSETTO:+0100', 'END:STANDARD',
    'END:VTIMEZONE', 'BEGIN:VEVENT', 'UID:' + r.id + '@coulisses',
    'DTSTAMP:' + new Date().toISOString().replace(/[-:]/g, '').split('.')[0] + 'Z',
    'DTSTART;TZID=Europe/Paris:' + start, 'DURATION:PT15M', 'SUMMARY:' + escape(r.title),
    'DESCRIPTION:' + escape('Gala : ' + galaName + '\nResponsable : ' + (r.owner || 'À attribuer') + '\n' + r.notes),
    'BEGIN:VALARM', 'TRIGGER:-PT' + r.alarm + 'M', 'ACTION:DISPLAY', 'DESCRIPTION:Rappel du gala', 'END:VALARM',
    'END:VEVENT', 'END:VCALENDAR'].join('\r\n');
}
