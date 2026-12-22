import {z} from 'zod'
import {sameSite} from '@/lib/access'
import {login,sessionCookies} from '@/lib/session'
import {usesSupabase,endpoint,reply,service} from '@/lib/server'

const credentials=z.object({email:z.string().trim().email().max(254),password:z.string().min(1).max(1024)})
export const POST=endpoint(async req=>{
  if(!usesSupabase())return reply({error:'Utilize a área editorial da Massoco para gerir os artigos.'},403)
  if(!sameSite(req))return reply({},403)
  const data=await req.json().catch(()=>null)
  if(data?.logout===true){
    const jar=await sessionCookies()
    jar.update()
    if(jar.access)await service('/auth/v1/logout?scope=local',{method:'POST'},jar.access).catch(()=>null)
    return reply({ok:true})
  }
  const parsed=credentials.safeParse(data)
  if(!parsed.success || !await login('password',parsed.data))
    return reply({error:'Não foi possível iniciar sessão. Verifique os dados da conta editorial.'},401)
  return reply({ok:true})
})
