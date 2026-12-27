-- Optional "First comment" text on any capture (for example, a short caption + link posted as
-- the first comment under a social post whose main caption lives in `content`).
--
-- Safe to run more than once. Older app builds ignore the column.

alter table public.captures
  add column if not exists first_comment text;

-- Editing the first comment counts as a user edit and moves updated_at.
drop trigger if exists captures_set_updated_at on public.captures;

create trigger captures_set_updated_at
before update on public.captures
for each row
when (
  (
    old.kind,
    old.status,
    old.title,
    old.content,
    old.first_comment,
    old.source_url,
    old.is_favorite,
    old.archived_at
  )
  is distinct from
  (
    new.kind,
    new.status,
    new.title,
    new.content,
    new.first_comment,
    new.source_url,
    new.is_favorite,
    new.archived_at
  )
)
execute function public.set_updated_at();
