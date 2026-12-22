-- Executar no SQL Editor de um projeto de ensaio vazio, depois de 001_massoco.sql.
-- A transação é revertida no fim.
begin;
set local role service_role;
do $$
declare
  a jsonb := '{"id":"exemplo-1","revision":1,"status":"draft","cover":"teste.webp"}'::jsonb;
  v jsonb;
begin
  if has_function_privilege('anon','public.massoco_listar(boolean)','EXECUTE') or
     has_function_privilege('authenticated','public.massoco_guardar(jsonb,integer)','EXECUTE')
    then raise exception 'Privilégios indevidos'; end if;
  if not public.massoco_guardar(a,0) then raise exception 'Falha ao criar'; end if;
  if public.massoco_guardar(a,0) then raise exception 'Falha ao detetar conflito'; end if;
  if public.massoco_listar(false)->0->>'status' is distinct from 'deleted' or
     public.massoco_listar(true)->0->>'status' is distinct from 'draft' or
     public.massoco_capa_publica('teste.webp')
    then raise exception 'Falha ao ocultar o rascunho'; end if;
  v:=public.massoco_contar(current_date,'artigo/exemplo-1','exemplo-1',true,true);
  if (v->>'total')::integer <> 0 then raise exception 'Rascunho contado'; end if;
  if not public.massoco_guardar(a||'{"revision":2,"status":"published"}'::jsonb,1)
    then raise exception 'Falha ao publicar'; end if;
  v:=public.massoco_contar(current_date,'artigo/exemplo-1','exemplo-1',true,true);
  if (v->>'artigo')::integer<>1 or not public.massoco_capa_publica('teste.webp') or
     public.massoco_resumo(current_date)->0->>'hoje' is distinct from '1'
    then raise exception 'Falha na contagem ou imagem'; end if;
end;
$$;
rollback;

-- Isolamento, atualização das assinaturas e conservação das revisões.
begin;
set local role service_role;
do $$
declare
  a jsonb := '{"id":"a","revision":1,"status":"draft","author":"Teste","country":"MZ","demo":false}'::jsonb;
  perfil uuid;
begin
  if has_function_privilege('anon','public.massoco_listar_autores()','EXECUTE')
    or has_function_privilege('authenticated','public.massoco_autor(uuid,text,text,integer,boolean)','EXECUTE')
    then raise exception 'Acesso a perfis indevido'; end if;
  perform public.massoco_guardar(a,0);
  perform public.massoco_guardar(a||'{"id":"b","status":"published"}'::jsonb,0);
  if jsonb_array_length(public.massoco_listar_autores())<>1 then raise exception 'Assinatura duplicada'; end if;
  perfil:=(public.massoco_listar_autores()->0->>'id')::uuid;
  if public.massoco_autor(perfil,'Teste','MZ',1,true)<>'linked' then raise exception 'Autor com textos apagado'; end if;
  if public.massoco_autor(perfil,'Novo','PT',1,false)<>'ok' then raise exception 'Falha ao editar'; end if;
  if (select count(*) from massoco_private.artigos where item->>'author'='Novo' and item->>'country'='PT' and revisao=2)<>2
    then raise exception 'Assinaturas divergentes'; end if;
  if public.massoco_autor(perfil,'Antigo','MZ',1,false)<>'conflict' then raise exception 'Revisão ignorada'; end if;
  if public.massoco_autor(null,'Novo','PT',0,false)<>'duplicate' then raise exception 'Duplicado aceite'; end if;
  perform public.massoco_autor(null,'Livre','',0,false);
  select id into perfil from massoco_private.autores where nome='Livre';
  if public.massoco_autor(perfil,'Livre','',1,true)<>'ok' then raise exception 'Remoção falhou'; end if;
end $$;
rollback;
