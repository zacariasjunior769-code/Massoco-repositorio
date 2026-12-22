import {originViews} from '@/lib/public-feed'
import {usesSupabase,endpoint,reply,rpc} from '@/lib/server'
import {access} from '@/lib/session'
import {identify,maputoDay,eligible,Series,summarise,Totals} from '@/lib/views'
export const dynamic='force-dynamic'
const metrics=endpoint(async req=>{
  const params=new URL(req.url).searchParams
  const now=Date.now()
  if(!usesSupabase()){
    if(params.get('resumo')==='1')return reply({},403)
    const page=params.get('pagina')||''
    if(!identify(page))return reply({},400)
    try{
      const data=await originViews(page,eligible(req,false))
      return data?reply(data):new Response(null,{status:204})
    }catch{return new Response(null,{status:204})}
  }
  const {canEdit}=await access()
  if(params.get('resumo')==='1'){
    if(!canEdit || req.method!=='GET')return reply({},403)
    const rows=await rpc<Array<Series & {pagina:string}>>('resumo',{p_dia:maputoDay(now)})
    return reply(summarise(rows))
  }
  const page=params.get('pagina')||''
  const target=identify(page)
  if(!target)return reply({},400)
  return reply(await rpc<Totals>('contar',{
    p_dia:maputoDay(now),p_pagina:page,p_id:target.id,p_demo:target.demo,p_somar:eligible(req,canEdit)
  }))
})
export const GET=metrics
export const POST=metrics
