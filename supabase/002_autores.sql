-- Requer a estrutura 001 da Massoco. Transação aditiva. Não repetir se já instalada.
begin;
set local lock_timeout='5s';
do $$
begin
  if to_regclass('massoco_private.artigos') is null or
     to_regprocedure('public.massoco_guardar(jsonb,integer)') is null or
     to_regprocedure('public.massoco_listar(boolean)') is null then
    raise exception 'Estrutura da Massoco não reconhecida. Verificar o diagnóstico.';
  end if;
end $$;
lock table massoco_private.artigos in share row exclusive mode;
create table massoco_private.autores (
  id uuid primary key default gen_random_uuid(),
  nome text not null unique check (length(btrim(nome)) between 1 and 110),
  pais text not null default '' check (length(pais)<=90),
  revisao integer not null default 1 check(revisao>0)
);
alter table massoco_private.autores enable row level security;
revoke all on massoco_private.autores from public,anon,authenticated;
grant select,insert,update,delete on massoco_private.autores to service_role;

-- Uma assinatura por nome exato, sem atribuir contas nem alterar textos antigos.
insert into massoco_private.autores(nome,pais)
select distinct on (item->>'author') item->>'author',coalesce(item->>'country','')
  from massoco_private.artigos
  where item->>'status' in ('draft','published') and item->>'demo'='false'
    and length(btrim(item->>'author'))>0
  order by item->>'author',item->>'date' desc,ordem desc;

create function massoco_private.registar_assinatura()
returns trigger language plpgsql security invoker set search_path='' as $$
begin
  if new.item->>'status' in ('draft','published') and new.item->>'demo'='false'
    and length(btrim(new.item->>'author'))>0 then
    insert into massoco_private.autores(nome,pais)
      values(new.item->>'author',coalesce(new.item->>'country',''))
      on conflict(nome) do nothing;
  end if;
  return new;
end $$;
revoke all on function massoco_private.registar_assinatura() from public,anon,authenticated;
grant execute on function massoco_private.registar_assinatura() to service_role;
create trigger massoco_assinatura after insert or update of item on massoco_private.artigos
for each row execute function massoco_private.registar_assinatura();

create function public.massoco_listar_autores()
returns jsonb language sql stable security invoker set search_path='' as $$
  select coalesce(jsonb_agg(jsonb_build_object('id',id,'name',nome,'country',pais,
    'revision',revisao) order by nome),'[]'::jsonb) from massoco_private.autores
$$;

create function public.massoco_autor(p_id uuid,p_nome text,p_pais text,p_revisao integer,p_remover boolean)
returns text language plpgsql security invoker set search_path='' as $$
declare anterior text;
begin
  lock table massoco_private.artigos in share row exclusive mode;
  if p_id is null then
    if p_remover or p_revisao<>0 then return 'conflict'; end if;
    insert into massoco_private.autores(nome,pais) values(p_nome,p_pais);
    return 'ok';
  end if;
  select nome into anterior from massoco_private.autores
    where id=p_id and revisao=p_revisao for update;
  if not found then return 'conflict'; end if;
  if p_remover then
    if exists(select from massoco_private.artigos where item->>'author'=anterior
      and item->>'demo'='false' and item->>'status' in ('draft','published')) then
      return 'linked';
    end if;
    delete from massoco_private.autores where id=p_id;
  else
    update massoco_private.autores set nome=p_nome,pais=p_pais,revisao=revisao+1 where id=p_id;
    update massoco_private.artigos
      set revisao=revisao+1,item=item||jsonb_build_object('author',p_nome,'country',p_pais,'revision',revisao+1)
      where item->>'author'=anterior and item->>'demo'='false'
        and item->>'status' in ('draft','published');
  end if;
  return 'ok';
exception when unique_violation then return 'duplicate';
end $$;
revoke all on function public.massoco_listar_autores(),public.massoco_autor(uuid,text,text,integer,boolean)
  from public,anon,authenticated;
grant execute on function public.massoco_listar_autores(),public.massoco_autor(uuid,text,text,integer,boolean)
  to service_role;
notify pgrst,'reload schema';
commit;
