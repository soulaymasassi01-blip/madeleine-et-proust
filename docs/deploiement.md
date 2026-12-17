# Mise en ligne (Appwrite)

Le site et l'administration sont hébergés sur **Appwrite Sites**, avec la base, les comptes et les médias dans le même projet Appwrite (région Frankfurt).

- Adresse : https://madeleine-et-proust.appwrite.network
- Administration : https://madeleine-et-proust.appwrite.network/admin
- Démonstration : https://madeleine-et-proust-demo.appwrite.network (site `madeleine-et-proust-demo`, variable `DEMO_MODE=true` : administration sans identifiant, aucune donnée réelle, non indexée ; les modifications sont temporaires et partagées entre visiteurs)
- Projet Appwrite : « Madeleine et Proust », ID `6b24162800221937abdc`, site `madeleine-et-proust`

## Comment c'est organisé

- **Base** `madeleine`, table `lignes` : chaque contenu (création, média, demande, compte…) est une ligne avec sa table d'origine et son JSON. Aucune permission publique : seul le serveur du site y accède.
- **Clé** : aucune clé stockée. Appwrite Sites fournit au site une clé éphémère sur chaque requête (droits : rows, users, sessions.write).
- **Stockage** `medias` : imports de l'administration (50 Mo maximum par fichier) et les six vidéos de `public/film`, servies par redirection depuis `/film/*.mp4`. Les photos de `public/film` font partie du site.
- **Comptes** : utilisateurs Appwrite. Le rôle (administrateur ou éditeur) est dans la fiche « profil » et en libellé de l'utilisateur. Invitation et « mot de passe oublié » passent par l'e-mail de récupération d'Appwrite.
- **Plateformes Web** déclarées : `madeleine-et-proust.appwrite.network` et `localhost`. Ajoutez votre futur nom de domaine ici aussi.

## Redéployer

Console Appwrite > Sites > Madeleine et Proust > Deployments > Create deployment > Manual, avec une archive du dépôt **sans** `node_modules`, `.next` ni les `.mp4` de `public/film` (limite de taille du plan gratuit) :

```bash
tar --exclude=./node_modules --exclude=./.next --exclude=./dist-demo --exclude=./.git --exclude=./tests --exclude=./docs/captures --exclude="./public/film/*.mp4" -czf code.tar.gz .
```

Réglages du site : framework Next.js, Node 22, SSR, `npm ci`, `npm run build`, sortie `./.next`. Variables : `NEXT_PUBLIC_APPWRITE_ENDPOINT`, `NEXT_PUBLIC_APPWRITE_PROJECT_ID`, `NEXT_PUBLIC_SITE_URL`, `RATE_LIMIT_SALT`.

## Nouveau projet Appwrite

Créez la table `lignes` (colonnes `table` varchar 40, `rid` varchar 120, `cle` varchar 64, `data` mediumtext ; index `par_table` sur `table, cle`) ou laissez le script le faire avec une clé ayant les droits tables, puis :

```bash
NEXT_PUBLIC_APPWRITE_ENDPOINT=https://fra.cloud.appwrite.io/v1 NEXT_PUBLIC_APPWRITE_PROJECT_ID=… APPWRITE_API_KEY=… ADMIN_EMAIL=… ADMIN_PASSWORD=… npm run appwrite:setup
```

## Domaine personnalisé

Sites > Madeleine et Proust > Domains > Add domain, puis ajoutez le domaine en plateforme Web et changez `NEXT_PUBLIC_SITE_URL`, et redéployez.

## En local

Sans variables Appwrite, `npm run dev` démarre en démonstration (données dans `.demo-data/`, rien n'est envoyé).
