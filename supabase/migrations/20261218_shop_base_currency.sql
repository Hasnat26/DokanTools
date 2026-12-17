-- Shop-level base currency. Existing shops receive BDT without changing any amounts.
alter table public.shops
  add column if not exists currency_code text not null default 'BDT';

update public.shops
set currency_code = 'BDT'
where currency_code is null;

alter table public.shops
  alter column currency_code set default 'BDT',
  alter column currency_code set not null;

do $$
begin
  if not exists (
    select 1 from pg_constraint
    where conname = 'shops_currency_code_check'
      and conrelid = 'public.shops'::regclass
  ) then
    alter table public.shops
      add constraint shops_currency_code_check
      check (currency_code in ('BDT', 'INR', 'USD', 'EUR'));
  end if;
end $$;

-- Currency is selected at shop creation and is immutable afterward. The current
-- transaction records do not carry independent currency snapshots.
create or replace function public.prevent_shop_currency_change()
returns trigger
language plpgsql
set search_path = public
as $$
begin
  if new.currency_code is distinct from old.currency_code then
    raise exception 'Shop currency is locked after creation; create a new shop to use another base currency.';
  end if;
  return new;
end;
$$;

drop trigger if exists shops_currency_immutable on public.shops;
create trigger shops_currency_immutable
before update of currency_code on public.shops
for each row execute function public.prevent_shop_currency_change();

-- The shop creator may insert the selected currency, but authenticated users
-- do not receive UPDATE permission on this column.
grant insert (currency_code) on public.shops to authenticated;

-- Append the non-sensitive ISO code to the existing narrow, opt-in public view.
create or replace view public.public_shop_profiles with (security_barrier = true) as
select id, shop_name, owner_name, phone, address, map_link, logo_url, created_at, currency_code
from public.shops
where is_public = true;

grant select on public.public_shop_profiles to anon, authenticated;
