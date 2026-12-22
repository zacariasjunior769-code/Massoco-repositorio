import {z} from 'zod'
import {sameSite} from '@/lib/access'
import {config,endpoint,post,reply,service,ServiceError,usesSupabase} from '@/lib/server'
import {sessionCookies,verify} from '@/lib/session'

const request=z.object({email:z.string().trim().email().max(254)}).strict()
const reset=z.object({
  access:z.string().min(1).max(8192).regex(/^[A-Za-z0-9._~-]+$/),
  password:z.string().min(12).max(128)
}).strict()

// Nunca construir o destino da recuperação com base em cabeçalhos do visitante.
const callback='https://massoco-edition.vercel.app/admin/recuperar'

export const POST=endpoint(async req=>{
  if(!usesSupabase()||!sameSite(req))return reply({},403)
  const data=await req.json().catch(()=>null)
  const start=request.safeParse(data)
  const {editor}=config()
  if(start.success){
    // O projeto pode ter outros utilizadores. Só contactar o proprietário.
    const lookup=await service('/auth/v1/admin/users/'+editor)
    if(!lookup.ok)throw new ServiceError('editor-'+lookup.status)
    const owner=await lookup.json()
    if(owner.id===editor && owner.email_confirmed_at &&
      owner.email?.toLowerCase()===start.data.email.toLowerCase()){
      const mail=await service('/auth/v1/recover?redirect_to='+encodeURIComponent(callback),post({email:owner.email}))
      // A resposta pública não permite distinguir endereços registados de outros.
      if(!mail.ok)console.warn('Massoco: recuperação',mail.status)
    }
    return reply({ok:true},202)
  }
  const input=reset.safeParse(data)
  if(!input.success)return reply({},400)
  const {access,password}=input.data
  if(await verify(access)!==editor)return reply({},403)
  const result=await service('/auth/v1/user',{...post({password}),method:'PUT'},access)
  if(!result.ok)return reply({},[400,422].includes(result.status)?422:403)
  await service('/auth/v1/logout?scope=global',{method:'POST'},access).catch(()=>null)
  const jar=await sessionCookies()
  jar.update()
  return reply({ok:true})
})
