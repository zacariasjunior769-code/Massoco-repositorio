-- Só leitura. Não consulta artigos, emails ou chaves.
select
  to_regnamespace('massoco_private') is not null as esquema_massoco,
  to_regclass('massoco_private.artigos') is not null as artigos_massoco,
  to_regclass('massoco_private.visualizacoes') is not null as visitas_massoco,
  to_regclass('massoco_private.autores') is not null as autores_massoco,
  to_regprocedure('public.massoco_listar(boolean)') is not null as leitura_massoco,
  to_regprocedure('public.massoco_guardar(jsonb,integer)') is not null as escrita_massoco,
  to_regprocedure('public.massoco_listar_autores()') is not null as perfis_massoco,
  exists(select 1 from storage.buckets where id='massoco-capas') as capas_massoco,
  coalesce((select string_agg(table_name,', ' order by table_name)
    from information_schema.tables where table_schema='public' and table_type='BASE TABLE'
      and table_name in ('articles','authors','artigos','autores','visualizacoes','posts')),'') as tabelas_publicas_a_rever;
