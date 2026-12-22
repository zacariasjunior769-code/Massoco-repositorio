import {z} from 'zod'
import {usesSupabase,endpoint,reply,rpc} from '@/lib/server'
import {access} from '@/lib/session'
import {writeAllowed} from '@/lib/access'
export const dynamic='force-dynamic'

const profile=z.object({
  id:z.string().uuid().nullable(),revision:z.number().int().min(0).max(2147483646),
  name:z.string().trim().min(1).max(110),country:z.string().trim().max(90),
  remove:z.boolean()
}).strict().refine(v=>v.id?v.revision>0:v.revision===0&&!v.remove)

export const GET=endpoint(async ()=>{
  if(!usesSupabase()||!(await access()).canEdit)return reply({},403)
  return reply({authors:await rpc('listar_autores')})
})
export const POST=endpoint(async req=>{
  if(!usesSupabase()||!writeAllowed(req,(await access()).canEdit))return reply({},403)
  const data=profile.safeParse(await req.json().catch(()=>null))
  if(!data.success)return reply({error:'Verifique o nome e o país.'},400)
  const {id,revision,name,country,remove}=data.data
  const result=await rpc<string>('autor',{p_id:id,p_nome:name,p_pais:country,p_revisao:revision,p_remover:remove})
  if(result==='ok')return reply({ok:true})
  const error=result==='linked'?'Existem textos associados. Altere primeiro a assinatura desses textos.':
    result==='duplicate'?'Já existe um autor com esse nome.':'A ficha foi alterada. Atualize a página antes de continuar.'
  return reply({error},409)
})
