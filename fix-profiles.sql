-- Execute no Supabase SQL Editor para corrigir usuários sem perfil
insert into public.profiles (id, company_name)
select id, coalesce(raw_user_meta_data->>'company_name', '')
from auth.users
where id not in (select id from public.profiles);
