# Coulisses du gala sur Alwaysdata

Version en service : https://esadanse.alwaysdata.net/coulisses

Cette copie Next.js utilise Node.js 24 et une base SQLite dans le dossier `data`.
Le site entier est réservé au bureau : sans session, toute adresse renvoie vers
`/coulisses/connexion` et l’API répond 401. Le site demande aux moteurs de
recherche de ne pas l’indexer.

Le mot de passe est celui de `GALA_EDITOR_PASSWORD` dans `alwaysdata.env`
(8 caractères au minimum ; en dessous, toute connexion est refusée). La session
dure 8 heures. Après 5 mots de passe faux depuis la même adresse, la connexion
est bloquée 15 minutes. Les sessions sont signées par une clé aléatoire créée
automatiquement dans `data/session-secret` : elle ne se retient pas et ne se
partage pas.

Pour changer le mot de passe (après le gala ou si une personne quitte le
bureau) : modifier la ligne `GALA_EDITOR_PASSWORD=` (sans espace ni guillemets)
puis redémarrer le site. Toutes les sessions ouvertes sont alors fermées.

## Onglets

Vue d’ensemble, rétro-planning (retards, semaine en cours puis mois par mois,
repères J-…), toutes les tâches (filtre « À relancer »), tâches réalisées,
documents utiles, ventes du gala, bénévoles par pôle (Bar, Restauration,
Coulisses, Billetterie, Mambos) avec leurs responsables et, avec leur accord,
leurs coordonnées. Chaque tâche ouverte propose un bouton « Relancer » qui
prépare un SMS ou un e-mail quand le responsable est inscrit comme bénévole avec
ses coordonnées. Le lien « Billetterie » (bureau connecté) ouvre l’espace de
vente des places.

## Organisation du code

- `app/page.tsx` assemble la page ; chaque onglet est dans `components/gala/`,
  l’onglet des ventes dans `components/gala-sales.tsx`.
- `lib/gala.ts` : types, constantes et outils partagés ; `lib/gala-sales.ts` :
  calculs des ventes.
- `app/api/state/route.ts` : lecture publique et enregistrement par le bureau.
- `lib/editor-auth.ts`, `app/connexion`, `app/deconnexion` : connexion du bureau.
- `lib/storage.ts` : base SQLite (`GALA_DATA_DIR`, par défaut `data`).
- `lib/base-path.ts` : le chemin `/coulisses`. Les polices de `app/globals.css`
  le reprennent en dur.

## Vérifier

    npm ci
    npm test
    npm run build

## Mettre en ligne une nouvelle version

Le site tourne depuis `/home/esadanse/coulisses-production` avec
`start-alwaysdata.sh`, qui lance `node server.js` (build « standalone »).
Ne jamais remplacer `data/` ni `alwaysdata.env` dans ce dossier.

1. Dans ce dossier : `npm ci` puis `npm run build`.
2. Préparer la mise à jour : le contenu de `.next/standalone/` (`server.js`,
   `package.json`, `node_modules/`, `.next/`), plus `.next/static/` copié dans
   `.next/static/` et le dossier `public/`.
3. Arrêter le site dans Alwaysdata et sauvegarder `coulisses-production/data/`
   ainsi que `server.js` et `.next/` (pour pouvoir revenir en arrière).
4. Remplacer dans `coulisses-production` : `server.js`, `package.json`,
   `.next/`, `node_modules/` et `public/`. Garder `data/`, `alwaysdata.env` et
   `start-alwaysdata.sh`.
5. Redémarrer le site, puis vérifier que l’adresse renvoie vers la connexion,
   que le mot de passe du bureau ouvre le site et qu’une modification s’enregistre.

Les données existantes restent compatibles : les nouveaux champs (pôle,
téléphone, e-mail, accord des bénévoles, responsables de pôle) sont facultatifs,
et une page restée ouverte avec l’ancienne version ne peut pas effacer les
ventes, documents ou responsables de pôle en enregistrant.

## Données

`import-gala.mjs` crée la base à partir d’un export JSON de `/api/state`
(bureau connecté). Pour tester sans toucher à la base, exécuter
`GALA_DATA_DIR=data-complet node import-gala.mjs /chemin/vers/export.json`.
L’import refuse d’écraser une base remplie. Une copie du répertoire de données,
effectuée lorsque le site est arrêté, sert de sauvegarde. La base et
`alwaysdata.env` ne sont jamais versionnés.
