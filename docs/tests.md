# Tests du 17 décembre 2026

| Suite | Résultat |
| --- | --- |
| Règles métier (`npm test`) | 18 sur 18 |
| Navigateur (`npm run test:e2e`) | 32 sur 32 |

**Navigateur.** Chrome, sur l'application Next.js et sur la démonstration en un fichier. 17 pages à 375, 390, 430, 768, 1024, 1440 et 1920 px sans débordement. Contrôle automatique d'accessibilité WCAG 2.2 AA sur les pages publiques et onze écrans d'administration. Recherche, filtres, sélection, prix, création et suppression de fiche, import d'image et de vidéo, remplacement du hero, campagne, import CSV, rôles, absence de session.

**Appwrite en ligne (17 décembre 2026).** Connexion administrateur, modification d'un prix visible sur le site puis annulée, import d'une photographie dans le stockage (fichier de test supprimé ensuite), pages publiques, vidéos servies depuis le stockage.

**Performance.** Téléphone simulé (connexion 1,6 Mbit/s, processeur ralenti 4 fois), avec les films et les photographies en place :

| Page | Affichage principal (LCP) | Décalage (CLS) | JavaScript transféré |
| --- | --- | --- | --- |
| Accueil | 0,9 s | 0,021 | 156 Ko |
| Catalogue | 1,7 s | 0 | 162 Ko |
| Fiche produit | 1,0 s | 0 | 162 Ko |

Mesures prises sur un serveur local. L'hébergement réel ajoutera son propre délai.

La boucle du hero pèse 2,4 Mo sur ordinateur et 1,1 Mo sur téléphone. Le film entier (12,4 Mo) ne se charge qu'à la demande.

## Non testé

- La réception réelle des e-mails d'invitation et de mot de passe oublié envoyés par Appwrite.
- L'envoi d'une demande client sur le site en ligne (pour ne pas créer de fausse demande).
- Safari, iPhone et le navigateur intégré à Instagram. Le site suit leurs contraintes connues, mais un essai sur téléphone reste nécessaire.
- Un lecteur d'écran. Le contrôle automatique ne détecte pas tous les problèmes.
- Le chargement des publications Instagram depuis la démonstration. L'adresse du lecteur a été ouverte avec succès dans Chrome.
