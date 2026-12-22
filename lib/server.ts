import {z} from 'zod';
export {schema,photoName} from './article-schema'
export function reply(data:unknown,status=200){
  return Response.json(data,{status,headers:{'Cache-Control':'private, no-store','X-Content-Type-Options':'nosniff'}})
}

// Falhar sem divulgar o corpo dos erros do fornecedor, tokens ou dados editoriais.
export function endpoint(handler: (req:Request)=>Promise<Response>) {
  return async (req:Request) => {
    try { return await handler(req) }
    catch (error) {
      console.error('Massoco',new URL(req.url).pathname,error instanceof ServiceError ? error.code : 'internal')
      return reply({error:'Serviço temporariamente indisponível. Tente novamente.'},503)
    }
  }
}

export class ServiceError extends Error {
  constructor(public code: string){super(code)}
}

// Só mudar a fonte quando a configuração de destino estiver completa.
export function usesSupabase(){
  try { config(); return true }
  catch(e) { if(e instanceof ServiceError && e.code==='configuration')return false; throw e }
}

export function config(){
  const url=process.env.SUPABASE_URL?.replace(/\/$/,'')
  const secret=process.env.SUPABASE_SECRET_KEY
  const key=process.env.SUPABASE_PUBLISHABLE_KEY
  const editor=process.env.MASSOCO_EDITOR_ID
  const local=!process.env.VERCEL && /^http:\/\/127\.0\.0\.1:\d+$/.test(url||'')
  if(!url || (!local && !/^https:\/\/[a-z0-9-]+\.supabase\.co$/.test(url)) ||
      !secret || !key || secret===key || !editor || !z.string().uuid().safeParse(editor).success) {
    throw new ServiceError('configuration')
  }
  return {url,secret,key,editor,local}
}

export async function service(path:string, options:RequestInit={}, token?:string) {
  const {url,secret,key}=config()
  const headers=new Headers(options.headers)
  headers.set('apikey',path.startsWith('/auth/')&&!path.startsWith('/auth/v1/admin/')?key:secret)
  if(token) headers.set('authorization','Bearer '+token)
  return fetch(url+path,{...options,headers,cache:'no-store',redirect:'error',signal:AbortSignal.timeout(12000)})
}
export function post(payload:unknown) {
  return {method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(payload)}
}
export async function rpc<T>(fn:string, params:Record<string,unknown>={}):Promise<T> {
  const res=await service('/rest/v1/rpc/massoco_'+fn,post(params))
  if(!res.ok) throw new ServiceError(fn+'-'+res.status)
  return res.json()
}
