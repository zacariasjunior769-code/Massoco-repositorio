import type {Article} from './model'

// A identidade é obtida no servidor através do Supabase Auth.
export function account(verifiedId: string | null, editor?: string) {
  return {canEdit: Boolean(editor && verifiedId === editor), signedIn: Boolean(verifiedId)}
}
export function permitted(items: Article[], canEdit: boolean) {
  return canEdit ? items : items.filter(a => a.status === 'published')
}
export function sameSite(req: Request) {
  const origin = req.headers.get('origin')
  const site = req.headers.get('sec-fetch-site')
  const url = new URL(req.url)
  const host = req.headers.get('host') || url.host
  return (!site || site === 'same-origin') &&
    (!origin || origin === url.protocol + '//' + host) &&
    req.headers.get('x-massoco') === 'editar'
}
export function writeAllowed(req: Request, canEdit: boolean) {
  return req.method === 'POST' && canEdit && sameSite(req)
}
export function normalisePath(query:string){
  const params=new URLSearchParams(query)
  const id=params.get("artigo")||""
  if(/^(?:exemplo-[1-7]|[a-f0-9-]{36})$/.test(id))return '#/artigo/'+id
  if(params.get('editar')==='1')return '#/editorial'
  return ''
}
