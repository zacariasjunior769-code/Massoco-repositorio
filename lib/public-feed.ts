import {z} from 'zod'
import {schema,photoName} from './article-schema.ts'
import type {Article} from './model.ts'
import {identify} from './views.ts'

export const originSite='https://massoco.carefulseal128.chatgpt.site'
const articles=z.array(schema.refine(item=>item.status==='published')).refine(
  list=>new Set(list.map(a=>a.id)).size===list.length
)
const anonymous=z.object({canEdit:z.literal(false),signedIn:z.literal(false),items:articles})
const counts=z.object({total:z.number().int().safe().nonnegative(),artigo:z.number().int().safe().nonnegative()})

export function publicCopy(data:unknown) {
  return anonymous.parse(data).items
}

// Nunca encaminhar cookies, credenciais, parâmetros livres ou cabeçalhos do visitante.
export async function originRequest(path:string,method:'GET'|'POST'='GET') {
  return fetch(originSite+path,{
    method,credentials:'omit',cache:'no-store',redirect:'manual',
    signal:AbortSignal.timeout(4500),
    headers:method==='POST'?{'X-Massoco':'visualizar'}:{}
  })
}
export async function publicFeed(backup:()=>Promise<Article[]>,request=originRequest) {
  let res:Response
  try {
    res=await request('/api/artigos')
  }catch{
    return {items:await backup(),source:'snapshot' as const}
  }
  if(res.status>=500 || res.status===429)return {items:await backup(),source:'snapshot' as const}
  // Respeitar uma retirada de acesso, um acervo vazio ou uma publicação retirada.
  if(!res.ok || !res.headers.get('content-type')?.includes('application/json'))
    return {items:[],source:'restricted' as const}
  let data:unknown
  try { data=await res.json() }
  catch(e) {
    if(e instanceof SyntaxError)return {items:[],source:'restricted' as const}
    return {items:await backup(),source:'snapshot' as const}
  }
  const parsed=anonymous.safeParse(data)
  return parsed.success?{items:parsed.data.items,source:'origin' as const}:{items:[],source:'restricted' as const}
}
export async function originCover(name:string){
  if(!photoName.test(name))return new Response(null,{status:404})
  const file=await originRequest('/api/capa?id='+encodeURIComponent(name))
  if(!file.ok || file.headers.get('content-type')?.split(';')[0]!=='image/webp')
    return new Response(null,{status:404})
  return new Response(file.body,{headers:{'Content-Type':'image/webp','Cache-Control':'private, no-store','X-Content-Type-Options':'nosniff'}})
}
export async function originViews(page:string,add:boolean,request=originRequest){
  if(!identify(page))return null
  const result=await request('/api/visualizacoes?pagina='+encodeURIComponent(page),add?'POST':'GET')
  if(!result.ok)return null
  return counts.parse(await result.json())
}
