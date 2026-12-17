# Mise en ligne

## Démonstration privée

1. Importez le dépôt dans Vercel.
2. Ajoutez `DEMO_MODE=true` et un `DEMO_PASSWORD`. Le navigateur demandera ce mot de passe (le nom d'utilisateur est libre).
3. Déployez. La démonstration n'est pas indexée.

Sur Vercel, les modifications de la démonstration sont temporaires et peuvent disparaître à tout moment. Pour un rendez-vous, préférez le fichier HTML ou un ordinateur local.

## Production

L’accord de la maison sur les images est acquis ; reste à traiter les points de `missing-information.md`.

1. **Supabase.** Créez un projet, puis :
   ```bash
   npx supabase link --project-ref VOTRE_PROJET
   npx supabase db push --include-seed
   ```
2. **Connexion.** Dans Authentication, désactivez l'inscription libre, ajoutez `https://VOTRE_DOMAINE/auth/confirm` aux adresses de redirection et configurez un serveur d'envoi d'e-mails.
3. **Premier administrateur.** Créez le compte dans Authentication, puis exécutez :
   ```sql
   insert into public.profiles (id, email, full_name, role)
   select id, email, 'Prénom Nom', 'admin' from auth.users where email = 'adresse@exemple.tn';
   ```
   Les suivants s'invitent depuis l'administration.
4. **Vercel.** Renseignez les variables de `.env.example` avec `DEMO_MODE=false`. `SUPABASE_SERVICE_ROLE_KEY` est un secret : jamais de préfixe `NEXT_PUBLIC_`.
5. **Domaine.** Ajoutez-le dans Vercel ; le HTTPS est automatique.
6. **Recette.** Connexion, invitation, import d'une image et d'une vidéo, envoi d'une demande, réinitialisation du mot de passe.

## Après la mise en ligne

- **Sauvegardes** : activez celles de Supabase selon l'offre choisie. La base et les fichiers se sauvegardent séparément.
- **Conservation** : fixez une durée pour les demandes clients et supprimez les plus anciennes.
- **Fichiers sans autorisation** : le site ne les affiche pas, mais leur adresse directe reste accessible à qui la connaît. N'importez rien de confidentiel.
- **Mises à jour** : `npm audit` et `npm outdated` chaque mois.
