export const intervalMs=30*60*1000
const sections=['inicio','acervo','autores','sobre']
const articlePattern=/^artigo\/(exemplo-[1-7]|[a-f0-9]{8}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{12})$/
export function pageKey(route:string,published=false){
  if(route==='')return 'inicio'
  if(sections.includes(route)&&route!=='inicio')return route
  return published && articlePattern.test(route)?route:''
}
export function identify(page:string){
  if(sections.includes(page))return {id:'',demo:false}
  const id=articlePattern.exec(page)?.[1]
  return id?{id,demo:id.startsWith('exemplo-')}:null
}
export function eligible(req:Request,editor:boolean){
  if(editor || req.method!=='POST' || req.headers.get('x-massoco')!=='visualizar')return false
  if((req.headers.get('sec-fetch-site')||'same-origin')!=='same-origin')return false
  return !/bot\b|crawler|spider|facebookexternalhit|preview|slurp|headlesschrome/i.test(req.headers.get('user-agent')||'') &&
    !/prefetch|prerender/i.test((req.headers.get('sec-purpose')||'')+(req.headers.get('purpose')||''))
}
export const shouldCount=(previous:number, now:number)=>!previous || previous>now || now-previous>=intervalMs
export function maputoDay(now=Date.now(),daysAgo=0){
  // Maputo follows Central Africa Time year round (UTC+02:00).
  return new Date(now+7200000-daysAgo*86400000).toISOString().slice(0,10)
}
export type Totals={total:number,artigo:number}
export type Period='total'|'hoje'|'semana'|'mes'
export type Series=Record<Period,number>
export type Summary={portal:Series,artigos:Series,porArtigo:Record<string,Series>}
export function summarise(rows:({pagina:string}&Series)[]):Summary{
  const empty=()=>({total:0,hoje:0,semana:0,mes:0})
  const result:Summary={portal:empty(),artigos:empty(),porArtigo:{}}
  for(const {pagina,...values} of rows){
    const id=identify(pagina)?.id
    if(id)result.porArtigo[id]=values
    for(const k of Object.keys(result.portal) as Period[]){
      result.portal[k]+=values[k]
      if(id)result.artigos[k]+=values[k]
    }
  }
  return result
}
export function numberLabel(n:number){return new Intl.NumberFormat('pt-PT').format(n)}
export function viewsLabel(n:number){return numberLabel(n)+(n===1?' visualização':' visualizações')}
