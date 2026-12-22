import {getPublicArchive} from '@/lib/public-archive'
import {usesSupabase,endpoint,rpc,schema,reply} from '@/lib/server'
import {permitted,writeAllowed} from '@/lib/access'
import {access} from '@/lib/session'
import {updated,type Article} from '@/lib/model'
import {demos} from '@/lib/demos'

export const dynamic='force-dynamic'
export const GET=endpoint(async ()=>{
  if(!usesSupabase())return reply(await getPublicArchive())
  const {canEdit,signedIn}=await access()
  const changes=await rpc<Article[]>('listar',{p_editor:canEdit})
  return reply({items:permitted(updated(demos,changes),canEdit),canEdit,signedIn})
})
export const POST=endpoint(async req=>{
  if(!usesSupabase())return reply({error:'Utilize a área editorial da Massoco para gerir os artigos.'},403)
  if(!writeAllowed(req,(await access()).canEdit))return reply({error:'Sem autorização para editar.'},403)
  const parsed=schema.safeParse(await req.json().catch(()=>null))
  if(!parsed.success)return reply({error:'Verifique os campos do artigo e a data.'},400)
  const a=parsed.data
  const revision=a.revision+1
  const next=a.status==='deleted'?{id:a.id,status:a.status,revision}:{...a,revision}
  const saved=await rpc<boolean>('guardar',{p_item:next,p_revisao:a.revision})
  if(!saved)return reply({error:'Este artigo foi alterado noutra janela. Copie o seu texto antes de recarregar a página.'},409)
  return reply(next)
})
