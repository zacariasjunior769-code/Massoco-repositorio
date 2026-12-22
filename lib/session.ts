import {cookies} from 'next/headers'
import {account} from './access'
import {config,post,service,ServiceError} from './server'

type Credentials={access_token:string,refresh_token:string,expires_in:number}
export async function sessionCookies() {
  const jar=await cookies()
  const secure=!config().local || Boolean(process.env.VERCEL)
  const prefix=secure?'__Host-massoco-':'massoco-'
  const options={httpOnly:true,secure,sameSite:'lax' as const,path:'/'}
  return {
    access:jar.get(prefix+'access')?.value,
    refresh:jar.get(prefix+'refresh')?.value,
    update(tokens?:Credentials){
      jar.set(prefix+'access',tokens?.access_token||'',{...options,maxAge:tokens?Math.min(tokens.expires_in,3600):0})
      jar.set(prefix+'refresh',tokens?.refresh_token||'',{...options,maxAge:tokens?8*3600:0})
    }
  }
}
export async function verify(token:string) {
  const res=await service('/auth/v1/user',{},token)
  if([400,401,403].includes(res.status))return null
  if(!res.ok)throw new ServiceError('auth-'+res.status)
  const user=await res.json()
  return user.email_confirmed_at && typeof user.id==='string' ? user.id : null
}
export async function login(grant:'password'|'refresh_token',body:Record<string,string>) {
  const jar=await sessionCookies()
  const res=await service('/auth/v1/token?grant_type='+grant,post(body))
  if([400,401,403,422,429].includes(res.status))return false
  if(!res.ok)throw new ServiceError('login-'+res.status)
  const data:Credentials=await res.json()
  if(!data.access_token||!data.refresh_token||!Number.isFinite(data.expires_in))return false
  if(!account(await verify(data.access_token),config().editor).canEdit)return false
  jar.update(data)
  return true
}
export async function access() {
  const jar=await sessionCookies()
  // Um token inválido nunca dá permissões e os cabeçalhos do navegador são ignorados.
  if(jar.access) {
    const id=await verify(jar.access)
    if(id)return account(id,config().editor)
  }
  if(jar.refresh && await login('refresh_token',{refresh_token:jar.refresh}))
    return account(config().editor,config().editor)
  return account(null)
}
