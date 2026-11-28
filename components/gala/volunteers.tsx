'use client';
import { Mail, MessageSquare, Phone, ShieldCheck, UserPlus, Users } from 'lucide-react';
import { findContact, poleDescriptions, slotLabel, smsHref, telHref, volunteerPoles, type Volunteer } from '../../lib/gala';
import { useActions, useGala } from './context';

function ContactLinks({ v }: { v: Volunteer }) {
  if (!v.phone && !v.email) return null;
  return <span className="contact-links">
    {v.phone && <a href={telHref(v.phone)} aria-label={'Appeler ' + v.name} title={v.phone}><Phone size={15} /></a>}
    {v.phone && <a href={smsHref(v.phone, '')} aria-label={'Envoyer un SMS à ' + v.name} title="SMS"><MessageSquare size={15} /></a>}
    {v.email && <a href={'mailto:' + v.email.trim()} aria-label={'Écrire à ' + v.name} title={v.email}><Mail size={15} /></a>}
  </span>;
}

export function Volunteers() {
  const { data, busy, ready, save, setNotice } = useGala();
  const { openVolunteer, openLead } = useActions();
  const leads = data.poleLeads || {};
  const unassigned = data.volunteers.some(v => !volunteerPoles.includes(v.pole || ''));
  const withContacts = data.volunteers.filter(v => v.phone || v.email).length;

  async function eraseContacts() {
    if (!confirm('Effacer le téléphone et l’e-mail de tous les bénévoles ? Les noms, pôles et créneaux sont conservés.')) return;
    if (await save({ ...data, volunteers: data.volunteers.map(v => ({ ...v, phone: '', email: '', consent: false })) }))
      setNotice('Coordonnées des bénévoles effacées.');
  }

  return <>
    <div className="tip"><Users size={22} /><div><strong>Une équipe par pôle</strong>
      <p>Indiquez le ou les responsables de chaque pôle, puis ajoutez les bénévoles engagés avec leur téléphone ou leur e-mail s’ils sont d’accord. Ces informations ne sont visibles que par les coordinatrices.</p></div></div>

    <div className="pole-grid">{[...volunteerPoles, ...(unassigned ? ['Sans pôle'] : [])].map(pole => {
      const team = data.volunteers.filter(v => pole === 'Sans pôle' ? !volunteerPoles.includes(v.pole || '') : v.pole === pole);
      const leadNames = (leads[pole] || '').split(',').map(s => s.trim()).filter(Boolean);
      return <section className="panel pole-card" key={pole}>
        <div className="pole-head"><div><h2>{pole}</h2>{poleDescriptions[pole] && <small>{poleDescriptions[pole]}</small>}</div>
          <span className="tag">{team.length} bénévole(s)</span></div>
        {pole !== 'Sans pôle'
          ? <div className="pole-lead">
            <button onClick={() => openLead(pole)}><small>RESPONSABLE(S)</small><strong>{leadNames.join(', ') || 'À désigner'}</strong></button>
            {leadNames.map(name => { const c = findContact(data.volunteers, name); return c && <ContactLinks key={name} v={c} />; })}
          </div>
          : <p className="muted pole-empty">Bénévoles à rattacher à un pôle.</p>}
        {team.map(v => <div className="volunteer compact" key={v.id}>
          <div className="avatar">{(v.name.slice(0, 1) || '?').toUpperCase()}</div>
          <button className="volunteer-main" onClick={() => openVolunteer(v)}>
            <strong>{v.name}</strong><p>{v.role || 'Mission à préciser'}</p>{v.notes && <small>{v.notes}</small>}
          </button>
          <ContactLinks v={v} />
          <span className="slot">{slotLabel(v)}</span>
        </div>)}
        {!team.length && <p className="muted pole-empty">Aucun bénévole engagé pour l’instant.</p>}
        {pole !== 'Sans pôle' && <button className="pole-add" disabled={!ready || busy} onClick={() => openVolunteer(undefined, pole)}><UserPlus size={16} /> Ajouter un bénévole</button>}
      </section>;
    })}</div>

    <div className="tip supervision privacy">
      <ShieldCheck size={22} />
      <div><strong>Coordonnées : {withContacts} bénévole(s)</strong>
        <p>Elles servent uniquement à l’organisation du gala. Pensez à les effacer après l’évènement.</p></div>
      <button disabled={!ready || busy || !withContacts} onClick={eraseContacts}>Effacer toutes les coordonnées</button>
    </div>
  </>;
}
