# Design system

**Idée directrice : une publication de la maison, en grand.** Le site reprend la mise en page des carrousels Instagram : un fond crème, une image posée au centre, un nom de création en petit et une légende courte terminée par un point. Les trois bûches se présentent côte à côte, comme les cannelures de la coquille ; celle que l'on survole s'élargit et révèle sa composition.

## Couleurs, relevées à l'écran sur les publications

| Nom | Code | Emploi |
| --- | --- | --- |
| Crème | `#fef0de` | Fond principal |
| Papier | `#fff8ee` | Sections alternées, champs |
| Beige coffret | `#f0dcc2` | Aplats |
| Brun | `#45281d` | Sections sombres, fond de certaines photographies de la maison |
| Encre | `#46210f` | Textes et titres |
| Glaçage | `#24120c` | Hero, pied de page |
| Bordeaux | `#6b1d14` | Noms des créations |
| Or | `#a58430` | Le logo, rien d'autre |

Ces valeurs viennent de captures compressées. La maison peut fournir ses codes exacts.

## Typographie

**Lora**, sur tout le site public : c'est la lettre que l'on reconnaît sur les publications (identification visuelle, à confirmer par la maison). Les titres sont centrés, en petite taille et très serrés, comme dans les carrousels. L'administration utilise **Instrument Sans**, plus lisible en tableau. Les deux sont servies par le site, sans appel à Google.

## Règles

- Le logo est le fichier fourni, détouré de son fond, sans aucune modification de forme.
- Angles droits, pas d'ombre, pas de dégradé décoratif. Les dégradés ne servent qu'à rendre un texte lisible sur une image.
- Titres de 37 à 72 px selon l'écran. Textes à 17 px, 40 rem de large au maximum.
- Le texte ne recouvre pas le visage de la cheffe : il se place à côté sur ordinateur, dessous sur téléphone.
- Cibles tactiles d'au moins 44 px pour les commandes principales.
- Une ouverture pour le titre du hero, une révélation des images, et les réactions aux gestes. Tout s'arrête si l'appareil demande moins d'animations.

## Images

- `public/film` : films, logo et portrait fournis par le porteur du projet, images extraites des films, et photographies reprises des publications Instagram à sa demande (fichiers `ph-`, 513 px de large environ). Tous portent le statut « autorisation demandée » : visibles en démonstration, masqués sur un site public tant que le statut n'est pas « autorisé ».
- `public/matieres` : textures abstraites calculées pour ce projet. Elles servent de couverture, avec le nom de la création, quand aucune photographie n'est disponible. Elles disparaissent dès qu'une photographie est associée.
