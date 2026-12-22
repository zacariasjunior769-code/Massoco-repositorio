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
