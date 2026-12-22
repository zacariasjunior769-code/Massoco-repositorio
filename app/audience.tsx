"use client";
import {useEffect,useState} from 'react'
import {ChartNoAxesColumn,Eye,RefreshCw} from 'lucide-react'
import {numberLabel,Period,shouldCount,Summary,Totals,viewsLabel} from '@/lib/views'
import type {Article} from '@/lib/model'

const memory=new Map<string,number>()
function lastSeen(page:string){
  try{return Number(sessionStorage.getItem('massoco.vista.'+page))||memory.get(page)||0}
  catch{return memory.get(page)||0}
}
function remember(page:string,value:number){
  memory.set(page,value)
  try{sessionStorage.setItem('massoco.vista.'+page,String(value))}catch{}
}

// A tab only sends a page name. Searches, viewer IDs and timestamps stay out of the request.
export function useMeter(page:string,editor:boolean){
  const [shown,setShown]=useState<(Totals & {page:string})|null>(null)
  useEffect(()=>{
    if(!page)return
    let disposed=false, sent=false, timer=0
    async function count(){
      if(sent || disposed || document.visibilityState!=='visible')return
      sent=true
      const now=Date.now(),previous=lastSeen(page)
      const add=!editor && shouldCount(previous,now)
      if(add)remember(page,now)
      try{
        const res=await fetch('/api/visualizacoes?pagina='+encodeURIComponent(page),{
          method:add?'POST':'GET',headers:{'X-Massoco':'visualizar'},cache:'no-store',keepalive:true
        })
        if(!res.ok || res.status===204){
          if(add && lastSeen(page)===now)remember(page,previous)
          return
        }
        const totals=await res.json() as Totals
        if(!disposed&&Number.isSafeInteger(totals.total)&&Number.isSafeInteger(totals.artigo))setShown({...totals,page})
      }catch{ /* The reader always remains available if metrics are offline. */ }
    }
    function onVisibility(){
      window.clearTimeout(timer)
      if(!sent && document.visibilityState==='visible')timer=window.setTimeout(count,editor?0:600)
    }
    onVisibility()
    document.addEventListener('visibilitychange',onVisibility)
    return ()=>{disposed=true;window.clearTimeout(timer);document.removeEventListener('visibilitychange',onVisibility)}
  },[page,editor])
  return shown?.page===page?shown:null
}

export function Counter({value,footer=false}:{value:number,footer?:boolean}){
  return <span className="viewcount" title={footer?'Aberturas das páginas públicas da Massoco':'Aberturas deste artigo'}><Eye aria-hidden size={16}/>{viewsLabel(value)}{footer?' no portal':''}</span>
}
const choices:{id:Period,label:string}[]=[
  {id:'total',label:'Todo o período'},{id:'hoje',label:'Hoje'},{id:'semana',label:'7 dias'},{id:'mes',label:'30 dias'}
]
export function useSummary(){
 const [summary,setSummary]=useState<Summary|null>(null)
 const [period,setPeriod]=useState<Period>('total')
 const [retry,setRetry]=useState(0)
 const [busy,setBusy]=useState(true)
 const [failed,setFailed]=useState(false)
 useEffect(()=>{
   let active=true
   const controller=new AbortController()
   setBusy(true);setFailed(false)
   fetch('/api/visualizacoes?resumo=1',{cache:'no-store',signal:controller.signal})
     .then(async r=>{if(!r.ok)throw Error();return await r.json() as Summary})
     .then(v=>{if(active)setSummary(v)})
     .catch(()=>{if(active)setFailed(true)})
     .finally(()=>{if(active)setBusy(false)})
   return ()=>{active=false;controller.abort()}
 },[retry])
 return {summary,period,setPeriod,refresh:()=>setRetry(n=>n+1),busy,failed}
}

export function Audience({meter,articles}:{meter:ReturnType<typeof useSummary>,articles:Article[]}){
 const {summary,period,setPeriod,refresh,busy,failed}=meter
 const values=summary?.porArtigo
 const top=articles.filter(a=>a.status==='published'&&(values?.[a.id]?.[period]||0)>0)
   .sort((a,b)=>(values?.[b.id]?.[period]||0)-(values?.[a.id]?.[period]||0))[0]
 return <section className="audience" aria-labelledby="estatisticas">
   <div className="audiencehead">
     <h2 id="estatisticas"><ChartNoAxesColumn size={25} aria-hidden/>Visualizações</h2>
     <div className="periods" role="group" aria-label="Período das visualizações">
       {choices.map(c=><button type="button" className="pill" key={c.id} onClick={()=>setPeriod(c.id)} aria-pressed={period===c.id}>{c.label}</button>)}
       <button className="icon" type="button" disabled={busy} title="Atualizar contagem" aria-label="Atualizar contagem" onClick={refresh}><RefreshCw size={17}/></button>
     </div>
   </div>
   {failed&&<p role="alert" className="notice">Não foi possível atualizar as visualizações. Tente novamente.</p>}
   {summary?<div className="audiencestats" aria-live="polite">
      <div><span>Total do portal</span><strong>{numberLabel(summary.portal[period])}</strong></div>
      <div><span>Nos artigos</span><strong>{numberLabel(summary.artigos[period])}</strong></div>
      <div><span>Artigo mais visto</span>
      {top?<><a href={'#/artigo/'+top.id}>{top.title}</a><Counter value={summary.porArtigo[top.id][period]}/></>:<p>Ainda não há artigos vistos neste período.</p>}</div>
   </div>:busy?<p role="status">A consultar visualizações…</p>:null}
   <p className="meterhelp">O total inclui as páginas do portal e os artigos. Cada página conta uma vez por separador em 30 minutos. As suas visitas como editor ficam de fora. Horário de Maputo.</p>
 </section>
}
