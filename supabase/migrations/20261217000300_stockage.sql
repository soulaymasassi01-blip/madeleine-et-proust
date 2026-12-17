-- Médiathèque : lecture publique par adresse, dépôt réservé à l'équipe. 80 Mo par fichier.
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types) values ('medias', 'medias', true, 83886080, array['image/webp','image/jpeg','image/png','image/avif','video/mp4','video/webm']) on conflict (id) do nothing;
create policy "equipe depose" on storage.objects for insert to authenticated with check (bucket_id = 'medias' and app.is_staff());
create policy "equipe consulte" on storage.objects for select to authenticated using (bucket_id = 'medias' and app.is_staff());
create policy "admin supprime" on storage.objects for delete to authenticated using (bucket_id = 'medias' and app.is_admin());
