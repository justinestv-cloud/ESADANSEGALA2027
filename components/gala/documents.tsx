'use client';
import { useState } from 'react';
import { ArrowUpRight, FolderOpen, Search } from 'lucide-react';
import { documentCategories } from '../../lib/gala';
import { safeDocumentUrl } from '../../lib/gala-week';
import { useActions, useGala } from './context';

export function Documents() {
  const { data, canEdit } = useGala();
  const { openDocument } = useActions();
  const [query, setQuery] = useState('');
  const [category, setCategory] = useState('Tous les documents');
  const documents = data.documents || [];
  const shown = documents.filter(d => (category === 'Tous les documents' || d.category === category) && (d.title + ' ' + d.notes).toLowerCase().includes(query.toLowerCase()));
  return <>
    <div className="tip"><FolderOpen size={22} /><div><strong>Vos documents à portée de main</strong>
      <p>Ajoutez un lien vers un fichier ou un dossier : Drive, Canva, programme, plan de salle… Le lien est visible par tous ; les droits d’accès au fichier se règlent auprès du service qui l’héberge.</p></div></div>
    <section className="panel">
      <div className="filters">
        <div className="search"><Search size={17} /><input aria-label="Rechercher un document" placeholder="Rechercher un document…" value={query} onChange={e => setQuery(e.target.value)} /></div>
        <select aria-label="Catégorie des documents" value={category} onChange={e => setCategory(e.target.value)}>
          {['Tous les documents', ...documentCategories].map(c => <option key={c}>{c}</option>)}</select>
      </div>
      <div className="document-grid">{shown.map(d => <article className="document-card" key={d.id}>
        <span className="tag">{d.category}</span><h2>{d.title}</h2>{d.notes && <p>{d.notes}</p>}
        <div className="document-actions">
          {safeDocumentUrl(d.url) && <a href={d.url} target="_blank" rel="noopener noreferrer">Ouvrir le document <ArrowUpRight size={16} /></a>}
          {canEdit && <button onClick={() => openDocument(d)}>Modifier</button>}
        </div>
      </article>)}</div>
      {!shown.length && <div className="empty"><FolderOpen />
        <h3>{documents.length ? 'Aucun document ne correspond' : 'Les documents du gala, au même endroit'}</h3>
        <p>{documents.length ? 'Essaie une autre recherche ou catégorie.' : canEdit ? 'Clique sur « Ajouter un document » puis colle son lien.' : 'Justine et Kémie ajouteront ici les liens utiles au gala.'}</p></div>}
    </section>
  </>;
}
