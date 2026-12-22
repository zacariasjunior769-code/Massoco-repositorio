// Cria um ficheiro local só para uma base vazia. Não contacta nenhum serviço.
import {mkdirSync,readFileSync,writeFileSync} from 'node:fs'
import {createHash} from 'node:crypto'
import {z} from 'zod'
import {schema,photoName} from '../lib/article-schema.ts'
import {identify} from '../lib/views.ts'
import {pathToFileURL} from 'node:url'

const deleted=z.object({id:z.string().regex(/^(exemplo-[1-7]|[a-f0-9-]{36})$/),revision:z.number().int().positive(),status:z.literal('deleted')})
const snapshot=z.object({
  artigos:z.array(z.object({id:z.string(),revision:z.number().int().positive(),item:z.string()})).min(1),
  visualizacoes:z.array(z.object({dia:z.string().date(),pagina:z.string().refine(p=>Boolean(identify(p))),quantidade:z.number().int().nonnegative().safe()}))
}).strict()
export function prepare(input){
  const source=snapshot.parse(input)
  const ids=new Set(), views=new Set(), covers=new Set()
  const artigos=source.artigos.map(row=>{
    const item=JSON.parse(row.item)
    const parsed=(item.status==='deleted'?deleted:schema).parse(item)
    if(parsed.id!==row.id || parsed.revision!==row.revision || ids.has(row.id))throw Error('Artigo inconsistente')
    if(photoName.test(parsed.cover||''))covers.add(parsed.cover)
    ids.add(row.id)
    return item
  })
  for(const v of source.visualizacoes){
    const key=v.pagina+'|'+v.dia
    if(views.has(key))throw Error('Métrica repetida')
    views.add(key)
  }
  // Codificação hexadecimal para nunca interpolar texto editorial em SQL.
  const json=rows=>"convert_from(decode('"+Buffer.from(JSON.stringify(rows)).toString('hex')+"','hex'),'UTF8')::jsonb"
  return {covers:[...covers],total:source.visualizacoes.reduce((a,v)=>a+v.quantidade,0),sql:`begin;
lock table massoco_private.artigos, massoco_private.visualizacoes in access exclusive mode;
do $$
begin
  if exists(select from massoco_private.artigos) or exists(select from massoco_private.visualizacoes)
    then raise exception 'O destino já contém dados'; end if;
end; $$;
insert into massoco_private.artigos (id,revisao,item)
select a->>'id',(a->>'revision')::integer,a from jsonb_array_elements(${json(artigos)}) as itens(a);
insert into massoco_private.visualizacoes (dia,pagina,quantidade)
select * from jsonb_to_recordset(${json(source.visualizacoes)}) as linhas(dia date,pagina text,quantidade bigint);
commit;
`}
}

if(process.argv[1] && import.meta.url===pathToFileURL(process.argv[1]).href){
  try{
    const bytes=readFileSync('backups/origem.json')
    const data=JSON.parse(bytes)
    const prepared=prepare(data)
    for(const name of prepared.covers){
      const cover=readFileSync('backups/capas/'+name)
      if(cover.toString('ascii',8,12)!=='WEBP'||cover.length>2200000)throw Error('Capa inválida')
    }
    mkdirSync('exports',{recursive:true,mode:0o700})
    writeFileSync('exports/importar.sql',prepared.sql,{flag:'wx',mode:0o600})
    console.log('SHA-256',createHash('sha256').update(bytes).digest('hex'))
    console.log('Artigos',data.artigos.length,'Capas',prepared.covers.length,'Visualizações',prepared.total)
    console.log('SQL local criado. Confirme a integridade da origem antes de importar.')
  }catch{
    console.error('Importação interrompida. Verifique a exportação, as capas e se exports/importar.sql já existe.')
    process.exitCode=1
  }
}
