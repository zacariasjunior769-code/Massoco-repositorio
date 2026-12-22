-- Executar uma vez num projeto Supabase dedicado e vazio.
-- Um acervo por projeto. Apenas as funções no servidor utilizam a chave secreta.
begin;
create schema massoco_private;
revoke all on schema massoco_private from public, anon, authenticated;
grant usage on schema massoco_private to service_role;
create table massoco_private.artigos (
  id text primary key,
  revisao integer not null check (revisao > 0),
  item jsonb not null,
  ordem bigint generated always as identity,
  check (id = item->>'id' and revisao = (item->>'revision')::integer),
  check (item->>'status' in ('published','draft','deleted'))
);
create table massoco_private.visualizacoes (
  dia date not null,
  pagina text not null,
  quantidade bigint not null check (quantidade >= 0),
  primary key (pagina,dia)
);
alter table massoco_private.artigos enable row level security;
alter table massoco_private.visualizacoes enable row level security;
revoke all on all tables in schema massoco_private from public, anon, authenticated;
grant select, insert, update on all tables in schema massoco_private to service_role;
grant usage on all sequences in schema massoco_private to service_role;
insert into storage.buckets(id,name,public,file_size_limit,allowed_mime_types)
values ('massoco-capas','massoco-capas',false,2200000,array['image/webp']);

-- Uma versão privada de um exemplo também deve ocultar a versão de demonstração.
create function public.massoco_listar(p_editor boolean)
returns jsonb language sql stable security invoker set search_path = '' as $$
  select coalesce(jsonb_agg(case
    when p_editor or item->>'status'='published' then item
    else jsonb_build_object('id',id,'status','deleted')
  end order by ordem desc),'[]'::jsonb)
  from massoco_private.artigos
  where p_editor or item->>'status'='published' or id ~ '^exemplo-[1-7]$'
$$;

create function public.massoco_guardar(p_item jsonb,p_revisao integer)
returns boolean language plpgsql security invoker set search_path = '' as $$
begin
  if p_revisao=0 then
    insert into massoco_private.artigos(id,revisao,item)
    values(p_item->>'id',1,p_item) on conflict(id) do nothing;
  else
    update massoco_private.artigos set revisao=p_revisao+1,item=p_item
    where id=p_item->>'id' and revisao=p_revisao;
  end if;
  return found;
end;
$$;

create function public.massoco_capa_publica(p_nome text)
returns boolean language sql stable security invoker set search_path = '' as $$
  select exists(select 1 from massoco_private.artigos
     where item->>'status'='published' and item->>'cover'=p_nome)
$$;

create function public.massoco_contar(p_dia date,p_pagina text,p_id text,p_demo boolean,p_somar boolean)
returns jsonb language plpgsql security invoker set search_path = '' as $$
declare
  visivel boolean;
  resultado jsonb;
begin
  select p_id='' or coalesce((select item->>'status'='published'
    from massoco_private.artigos where id=p_id),p_demo) into visivel;
  if p_somar and visivel then
    insert into massoco_private.visualizacoes as v(dia,pagina,quantidade)
    values(p_dia,p_pagina,1)
    on conflict(pagina,dia) do update set quantidade=v.quantidade+1;
  end if;
  select jsonb_build_object('total',coalesce(sum(quantidade),0),
    'artigo',coalesce(sum(quantidade) filter (where visivel and p_id<>'' and pagina=p_pagina),0))
  into resultado from massoco_private.visualizacoes where dia<=p_dia;
  return resultado;
end;
$$;

create function public.massoco_resumo(p_dia date)
returns jsonb language sql stable security invoker set search_path = '' as $$
  select coalesce(jsonb_agg(to_jsonb(r)),'[]'::jsonb) from (
    select pagina,sum(quantidade) as total,
      coalesce(sum(quantidade) filter(where dia=p_dia),0) as hoje,
      coalesce(sum(quantidade) filter(where dia>=p_dia-6),0) as semana,
      coalesce(sum(quantidade) filter(where dia>=p_dia-29),0) as mes
    from massoco_private.visualizacoes where dia<=p_dia group by pagina
  ) r
$$;

revoke all on function public.massoco_listar(boolean),public.massoco_guardar(jsonb,integer),
 public.massoco_capa_publica(text),public.massoco_contar(date,text,text,boolean,boolean),
 public.massoco_resumo(date) from public,anon,authenticated;
grant execute on function public.massoco_listar(boolean),public.massoco_guardar(jsonb,integer),
 public.massoco_capa_publica(text),public.massoco_contar(date,text,text,boolean,boolean),
 public.massoco_resumo(date) to service_role;
notify pgrst,'reload schema';
commit;
