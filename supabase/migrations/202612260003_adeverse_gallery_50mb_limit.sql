-- ADEVERSE Personal Gallery: enforce a 50 MB maximum per uploaded media file.
-- Safe to run even if the original Personal Gallery migration was already applied.
update storage.buckets
set file_size_limit = 52428800,
    public = false,
    allowed_mime_types = array[
      'image/jpeg','image/png','image/webp','image/gif','image/heic',
      'video/mp4','video/webm','video/quicktime'
    ]
where id = 'adeverse-personal-gallery';
