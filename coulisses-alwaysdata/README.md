# Coulisses du gala sur Alwaysdata

Cette copie Next.js utilise Node.js 24 et une base SQLite dans le dossier data.
La consultation est publique. L’accès du bureau utilise un mot de passe généré
pour l’association. Les fiches des bénévoles sont réservées à cette session.

## Installation

1. Extraire le dossier dans /home/esadanse/coulisses-alwaysdata, hors du dossier www.
2. En SSH, entrer dans le dossier et exécuter `export NODEJS_VERSION=24`, puis
   `npm ci` et `npm run build`.
3. Créer `alwaysdata.env` à côté du script de démarrage avec ces deux variables.
   Générer la valeur du mot de passe avec `openssl rand -hex 32`.

       GALA_ORIGIN=https://coulisses-esadanse.alwaysdata.net
       GALA_EDITOR_PASSWORD=VALEUR_GENEREE

   Protéger ce fichier avec `chmod 600 alwaysdata.env`.
4. Dans Alwaysdata, ajouter un site Node.js pour coulisses-esadanse.alwaysdata.net.
   Renseigner la commande `/home/esadanse/coulisses-alwaysdata/start-alwaysdata.sh`
   et activer la redirection HTTPS. Si le dossier a été extrait ailleurs, adapter
   le chemin dans la commande. Alwaysdata fournit IP et PORT au processus.
5. Ouvrir le site et vérifier la consultation publique, la connexion du bureau
   et l’enregistrement d’une modification. Confier le mot de passe au bureau
   via son gestionnaire de mots de passe.

## Données

La base livrée correspond à l’export du bureau à la révision 61. Elle
contient 60 tâches. Les listes de bénévoles, de documents et de produits
étaient vides dans cet export. La base est prête pour la première mise en ligne.

Pour reprendre un export plus récent, connectez-vous comme éditrice aux
Coulisses actuelles et enregistrez la réponse de /api/state en JSON.
Vérifiez que canEdit vaut true dans le fichier obtenu.

Pour tester l’import sans toucher à la base livrée, exécuter
`GALA_DATA_DIR=data-complet node import-gala.mjs /chemin/vers/export.json`.
Pour utiliser cette base, ajouter `GALA_DATA_DIR=data-complet` à alwaysdata.env
avant la première mise en ligne. L’import refuse d’écraser une base remplie.
Conserver la base utilisée pour les mises à jour du code. Une copie du répertoire
de données, effectuée lorsque le site est arrêté, sert de sauvegarde.
