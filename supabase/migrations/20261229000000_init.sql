-- Moriba Agent : schéma initial. Chaque ligne appartient à un utilisateur (RLS partout).
create table public.settings (
  user_id uuid primary key default auth.uid() references auth.users on delete cascade,
  name text not null default '', currency text not null default 'MYR' check (currency ~ '^[A-Z]{3}$'),
  timezone text not null default 'Asia/Kuala_Lumpur', tone text not null default 'Chaleureux, clair et direct.'
);
create table public.products (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users on delete cascade,
  name text not null check (length(name) between 1 and 120), size text not null default '',
  stock int not null default 0 check (stock >= 0),
  cost numeric(12,2) not null default 0 check (cost >= 0),
  price numeric(12,2) not null default 0 check (price >= 0),
  created_at timestamptz not null default now()
);
create table public.sales (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users on delete cascade,
  product_id uuid references public.products on delete set null,
  product_name text not null default '', size text not null default '',
  qty int not null check (qty > 0),
  unit_price numeric(12,2) not null check (unit_price >= 0),
  unit_cost numeric(12,2) not null default 0,
  customer text not null default '', channel text not null default '',
  paid boolean not null default true, sold_at timestamptz not null default now()
);
create table public.events (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users on delete cascade,
  title text not null check (length(title) between 1 and 200), course text not null default '',
  kind text not null default 'autre' check (kind in ('evaluation','assignment','projet','cours','autre')),
  starts_at timestamptz not null, duration_min int not null default 60 check (duration_min between 1 and 10080),
  remind_minutes int[] not null default '{1440,60}', done boolean not null default false,
  notes text not null default '', source text not null default 'app' check (source in ('app','google')),
  gcal_id text, synced_at timestamptz, updated_at timestamptz not null default now(), deleted_at timestamptz,
  unique (user_id, gcal_id)
);
create table public.mails (
  user_id uuid not null default auth.uid() references auth.users on delete cascade,
  id text not null, thread_id text not null, from_name text not null default '', from_email text not null default '',
  subject text not null default '', received_at timestamptz not null,
  category text not null default 'autre' check (category in ('fac','ventes','perso','finance','promo','autre')),
  priority int not null default 2 check (priority between 1 and 3),
  summary text not null default '', action text not null default '', suggested_reply text not null default '',
  status text not null default 'nouveau' check (status in ('nouveau','traite')),
  primary key (user_id, id)
);
create table public.templates (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users on delete cascade,
  title text not null, keywords text not null default '', body text not null, created_at timestamptz not null default now()
);
create table public.messages (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users on delete cascade,
  role text not null check (role in ('user','assistant')), content text not null, created_at timestamptz not null default now()
);
create table public.sites (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users on delete cascade,
  title text not null, brief text not null, html text not null default '',
  status text not null default 'attente' check (status in ('attente','encours','pret','erreur')),
  error text not null default '', created_at timestamptz not null default now()
);
create table public.push_subscriptions (
  endpoint text primary key,
  user_id uuid not null default auth.uid() references auth.users on delete cascade,
  keys jsonb not null, created_at timestamptz not null default now()
);

-- Tables réservées au serveur : RLS activée sans aucune règle, donc invisibles depuis l'appli.
create table public.google_accounts (
  user_id uuid primary key references auth.users on delete cascade,
  refresh_token text not null, last_sync timestamptz, last_error text not null default ''
);
create table public.oauth_states (
  state text primary key, user_id uuid not null references auth.users on delete cascade,
  created_at timestamptz not null default now()
);
create table public.sent_reminders (
  event_id uuid not null references public.events on delete cascade,
  minutes int not null, starts_at timestamptz not null, primary key (event_id, minutes, starts_at)
);

create index on public.sales (user_id, sold_at desc);
create index on public.sales (product_id);
create index on public.products (user_id);
create index on public.events (user_id, starts_at);
create index on public.mails (user_id, received_at desc);
create index on public.templates (user_id);
create index on public.messages (user_id, created_at);
create index on public.sites (user_id);
create index on public.push_subscriptions (user_id);

do $$ declare t text; begin
  foreach t in array array['settings','products','sales','events','mails','templates','messages','sites','push_subscriptions'] loop
    execute format('alter table public.%I enable row level security', t);
    execute format('create policy "propriétaire" on public.%I for all to authenticated using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()))', t);
    execute format('revoke all on public.%I from anon', t);
    execute format('grant select, insert, update, delete on public.%I to authenticated, service_role', t);
  end loop;
  foreach t in array array['google_accounts','oauth_states','sent_reminders'] loop
    execute format('alter table public.%I enable row level security', t);
    execute format('revoke all on public.%I from anon, authenticated', t);
    execute format('grant select, insert, update, delete on public.%I to service_role', t);
  end loop;
end $$;

-- Une vente retire le stock ; supprimer la vente le rend.
create function public.sale_insert() returns trigger language plpgsql set search_path = '' as $$
declare p public.products; begin
  select * into p from public.products where id = new.product_id and user_id = new.user_id for update;
  if not found then raise exception 'Article introuvable'; end if;
  if p.stock < new.qty then raise exception 'Stock insuffisant : il reste % × %', p.stock, p.name; end if;
  update public.products set stock = stock - new.qty where id = p.id;
  new.product_name := p.name; new.size := p.size; new.unit_cost := p.cost;
  return new;
end $$;
create function public.sale_update() returns trigger language plpgsql set search_path = '' as $$ begin
  if new.qty <> old.qty or (new.product_id is not null and new.product_id is distinct from old.product_id) then
    raise exception 'Supprime la vente puis recrée-la pour changer l''article ou la quantité';
  end if;
  return new;
end $$;
create function public.sale_delete() returns trigger language plpgsql set search_path = '' as $$ begin
  update public.products set stock = stock + old.qty where id = old.product_id;
  return old;
end $$;
create trigger sale_insert before insert on public.sales for each row execute function public.sale_insert();
create trigger sale_update before update on public.sales for each row execute function public.sale_update();
create trigger sale_delete after delete on public.sales for each row execute function public.sale_delete();

-- Rappels dus et pas encore envoyés (fenêtre d'une heure pour rattraper une panne courte).
create function public.due_reminders() returns table (event_id uuid, user_id uuid, title text, course text, starts_at timestamptz, minutes int)
language sql stable set search_path = '' as $$
  select e.id, e.user_id, e.title, e.course, e.starts_at, m
  from public.events e cross join lateral unnest(e.remind_minutes) m
  where not e.done and e.deleted_at is null and e.starts_at > now()
    and e.starts_at - make_interval(mins => m) between now() - interval '1 hour' and now()
    and not exists (select 1 from public.sent_reminders s where s.event_id = e.id and s.minutes = m and s.starts_at = e.starts_at)
$$;
revoke execute on function public.due_reminders() from public, anon, authenticated;
grant execute on function public.due_reminders() to service_role;

-- Date de modification : seulement si le contenu change (la synchro Google ne doit pas la toucher).
create function public.event_touch() returns trigger language plpgsql set search_path = '' as $$ begin
  if (new.title, new.course, new.starts_at, new.duration_min, new.remind_minutes, new.notes, new.deleted_at)
     is distinct from (old.title, old.course, old.starts_at, old.duration_min, old.remind_minutes, old.notes, old.deleted_at)
  then new.updated_at := now(); else new.updated_at := old.updated_at; end if;
  return new;
end $$;
create trigger event_touch before update on public.events for each row execute function public.event_touch();
