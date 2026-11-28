# ESA Danse — Gala 2027

Code source du site « Coulisses · Organisation du gala ».

Site actuel : https://gala-esa-justine.ovalmanta1.chatgpt.site/

Ce dépôt contient les fichiers du site. Les données enregistrées dans la base du site ne sont pas incluses. Le site utilise actuellement l'hébergement Sites, une base Cloudflare D1 et l'authentification ChatGPT. Le déposer sur GitHub ne le publie pas sur GitHub Pages et ne synchronise pas automatiquement les modifications avec le site actuel.

L'accès partagé aux tâches est configuré sur le site : consultation publique et modification réservée aux deux comptes autorisés après connexion ChatGPT. Les changements sont partagés et actualisés toutes les 15 secondes hors formulaire ouvert. Les données des bénévoles restent réservées aux coordinatrices. La publication automatique depuis GitHub n'est pas configurée.

Onglets : vue d’ensemble, rétro-planning (retards, semaine en cours puis mois par mois, avec repères J-… par rapport à la date du gala), toutes les tâches (filtre « À relancer »), tâches réalisées, documents utiles et bénévoles par pôle (Bar, Restauration, Coulisses, Billetterie, Mambos — la monnaie du gala) avec leurs responsables et, avec leur accord, leurs coordonnées (effaçables en un clic après le gala). Chaque tâche ouverte propose un bouton « Relancer » qui prépare un message à envoyer par SMS ou e-mail quand le responsable est inscrit avec ses coordonnées, et note la relance.

Organisation du code : `app/page.tsx` assemble la page ; chaque onglet est dans `components/gala/` ; les types, constantes et outils partagés sont dans `lib/gala.ts`. Le lien « Billetterie » ouvre l’espace de vente des places dans un nouvel onglet, pour les coordinatrices.

## Version en service sur Alwaysdata

Le site en service est https://esadanse.alwaysdata.net/coulisses (entièrement réservé au bureau, par mot de passe, onglet « Ventes du gala », base SQLite). Son code est dans le dossier `coulisses-alwaysdata/`, avec sa procédure de mise en ligne. Le reste du dépôt est l’ancienne version hébergée sur Sites.

La documentation technique se trouve dans `DEVELOPMENT.md`.
