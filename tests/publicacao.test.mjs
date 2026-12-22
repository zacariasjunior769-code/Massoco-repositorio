import test from 'node:test'
import assert from 'node:assert/strict'
import {publicFeed,publicCopy,originViews} from '../lib/public-feed.ts'
import {demos} from '../lib/demos.ts'

const article={...demos[1],demo:false,revision:4,id:'e9c598da-2d53-4bfc-9184-36c66cc6f733',title:'Artigo publicado'}
const items=[...demos,article]
const cached=async()=>items
const response={canEdit:false,signedIn:false,items}
test('Os oito textos são devolvidos sem dados de sessão ou acesso à gestão',async()=>{
  const feed=await publicFeed(cached,async url=>{
    assert.equal(url,'/api/artigos')
    return Response.json({...response,signIn:'/login',owner:'privado'})
  })
  assert.deepEqual(feed,{source:'origin',items})
})
test('Cópia de leitura disponível quando a origem demora ou devolve 503',async()=>{
  for(const source of [async()=>{throw Error('timeout')},async()=>new Response(null,{status:503})])
    assert.deepEqual(await publicFeed(cached,source),{source:'snapshot',items})
})
test('Uma interrupção durante a transferência também ativa a cópia local',async()=>{
  const stream=new ReadableStream({start(ctrl){ctrl.error(new TypeError('interrompido'))}})
  const interrupted=new Response(stream,{headers:{'Content-Type':'application/json'}})
  assert.deepEqual(await publicFeed(cached,async()=>interrupted),{source:'snapshot',items})
})
test('Uma resposta atual vazia ou com artigos retirados prevalece sempre sobre a cópia',async()=>{
  for(const visible of [[],demos,[article]]){
    const live=await publicFeed(cached,async()=>Response.json({...response,items:visible}))
    assert.deepEqual(live.items,visible)
  }
})
test('Privacidade, rascunhos, sessões, repetições e negação de acesso nunca são contornados',async()=>{
  for(const r of [{...response,canEdit:true},{...response,signedIn:true},{...response,items:[...items,article]},
    {...response,items:[{...article,status:'draft'}]},{...response,items:[{...article,status:'deleted'}]}]){
    assert.throws(()=>publicCopy(r))
    assert.deepEqual((await publicFeed(cached,async()=>Response.json(r))).items,[])
  }
  for(const status of [301,401,403,404]){
    const live=await publicFeed(cached,async()=>new Response(null,{status}))
    assert.equal(live.source,'restricted')
    assert.deepEqual(live.items,[])
  }
})
test('O contador só encaminha uma chave pública válida, sem sessões nem cabeçalhos do leitor',async()=>{
  const requests=[]
  const api=async (...params)=>{requests.push(params);return Response.json({total:11,artigo:1,private:true})}
  assert.equal(await originViews('editorial',true,api),null)
  assert.equal(await originViews('inicio&resumo=1',true,api),null)
  assert.deepEqual(await originViews('inicio',false,api),{total:11,artigo:1})
  await originViews('artigo/'+article.id,true,api)
  assert.deepEqual(requests,[['/api/visualizacoes?pagina=inicio','GET'],['/api/visualizacoes?pagina=artigo%2F'+article.id,'POST']])
})
