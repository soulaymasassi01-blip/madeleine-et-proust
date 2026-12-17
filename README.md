# Madeleine et Proust

Site vitrine et administration pour la maison de haute pâtisserie de la cheffe Kawther Hattab.

**Droits d'image : accord obtenu.** La maison autorise l'utilisation de tous les films, du logo, des portraits et des photographies (`public/film`). Ils sont marqués « Autorisé » dans la médiathèque et s'affichent aussi sur le site public. En ligne sur https://madeleine-et-proust.appwrite.network, démonstration sur https://madeleine-et-proust-demo.appwrite.network (Appwrite Sites + base, comptes et médias Appwrite, voir `docs/deploiement.md`). Sans Appwrite configuré, le site démarre en mode démonstration (aucune donnée envoyée, pas d'indexation).

## Démarrer

```bash
npm install
npm run dev        # http://localhost:3000, administration sur /admin
```

Il faut Node.js 20.9 ou plus récent. Sans configuration, aucun identifiant n'est demandé et rien n'est envoyé. Les changements sont gardés dans `.demo-data/` ; supprimez ce dossier pour repartir du contenu initial.

`npm run demo:html` produit la même démonstration dans un seul fichier HTML, à ouvrir d'un double-clic.

## Documentation

| Document | Contenu |
| --- | --- |
| [docs/missing-information.md](docs/missing-information.md) | Ce que la maison doit fournir ou confirmer |
| [docs/guide-presentation.md](docs/guide-presentation.md) | Déroulé conseillé pour présenter la démonstration |
| [docs/guide-administrateur.md](docs/guide-administrateur.md) | Utiliser l'administration |
| [docs/deploiement.md](docs/deploiement.md) | Mettre en ligne la démonstration, puis la production |
| [docs/brand-audit.md](docs/brand-audit.md), [docs/chef-profile.md](docs/chef-profile.md) | Audit de la marque et parcours de la cheffe, avec sources |
| [docs/design-system.md](docs/design-system.md) | Couleurs, typographies, composants |
| `docs/*-inventory.json` | Inventaires des produits, photographies et vidéos |
| [docs/tests.md](docs/tests.md) | Ce qui a été testé, et ce qui ne l'a pas été |

## Organisation

- `src/domain` : types, règles métier et contenu initial. Aucune dépendance à l'interface.
- `src/views`, `src/components` : le site public.
- `src/admin` : l'administration.
- `src/server` : accès aux données, actions, authentification.
- `src/app` : routes Next.js.
- `scripts/appwrite-setup.ts` : prépare un projet Appwrite (base, stockage, contenu initial, premier administrateur).
- `standalone` : assemblage de la démonstration en un fichier.

Next.js 16, React 19, TypeScript, Tailwind CSS 4 (administration), Zod, Appwrite. Trois bibliothèques proposées au départ ne sont pas utilisées : Motion, car les animations tiennent en CSS ; React Hook Form et TanStack Table, car les formulaires et les listes sont générés depuis une description unique dans `src/admin/app.tsx`.

## Vérifier

```bash
npm run typecheck && npm test
npm run demo:html && npm run build && npm run test:e2e
```
