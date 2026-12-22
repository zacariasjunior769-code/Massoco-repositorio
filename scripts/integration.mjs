import assert from 'node:assert/strict'
import {readFileSync,readdirSync} from 'node:fs'
import {randomUUID} from 'node:crypto'
import {fixture} from './fixture.mjs'
import {demos} from '../lib/demos.ts'

const {base,email,password,editor,close}=await fixture()
let cookie=''
function call(path,body,editorMode=false,headers={}){
  return fetch(base+'/api/'+path,{
    method:body===undefined?'GET':'POST',
    headers:{origin:base,'x-massoco':'editar','content-type':Buffer.isBuffer(body)?'image/webp':'application/json',
      ...(editorMode?{cookie}:{}),...headers},
    body:Buffer.isBuffer(body)?body:JSON.stringify(body)
  })
}
async function items(edit=false){return (await call('artigos',undefined,edit)).json()}
try{
  for(const path of ['/','/?artigo=exemplo-1','/?editar=1']){
    const res=await fetch(base+path)
    assert.equal(res.status,200)
    assert.match(await res.text(),/Massoco/)
  }
  for(const file of readdirSync('public',{recursive:true}).filter(x=>/\.(webp|woff|svg)$/.test(x))){
    const result=await fetch(base+'/'+file)
    assert.equal(result.status,200)
    assert.ok(readFileSync('public/'+file).equals(Buffer.from(await result.arrayBuffer())))
  }
  console.log('OK · rotas de entrada, capas, fontes e favicon')
  assert.equal((await items()).items.length,7)
  const fake={'oai-authenticated-user-id':editor}
  assert.equal((await call('artigos',demos[0],false,fake)).status,403)
  assert.equal((await call('visualizacoes?resumo=1')).status,403)
  assert.equal((await call('capa',Buffer.alloc(10))).status,403)
  assert.equal((await call('sessao',{email,password},false,{origin:'https://example.test'})).status,403)
  assert.equal((await call('sessao',{email,password:randomUUID()})).status,401)
  assert.equal((await call('sessao',{email:'leitor@example.test',password})).status,401)
  const login=await call('sessao',{email,password})
  assert.equal(login.status,200)
  const cookies=login.headers.getSetCookie()
  assert.equal(cookies.length,2)
  assert.ok(cookies.every(v=>/httponly/i.test(v)&&/samesite=lax/i.test(v)))
  cookie=cookies.map(c=>c.split(';')[0]).join('; ')
  assert.equal((await items(true)).canEdit,true)
  const refreshCookie=cookie.split('; ').find(x=>x.startsWith('massoco-refresh='))
  assert.equal((await (await call('artigos',undefined,false,{cookie:refreshCookie})).json()).canEdit,true)
  console.log('OK · leitura, autenticação simulada, renovação, permissões e origem')
  const file=readFileSync('public/artes/escrita.webp')
  assert.equal((await call('capa',Buffer.from('bad'),true)).status,400)
  const {name}=await (await call('capa',file,true)).json()
  assert.ok(name)
  assert.equal((await call('capa?id='+name)).status,404)
  const a={...demos[0],id:randomUUID(),revision:0,title:'Ensaio de teste',demo:false,cover:name,status:'draft'}
  assert.equal((await call('artigos',{...a,title:''},true)).status,400)
  assert.equal((await call('artigos',a,true)).status,200)
  assert.equal((await call('artigos',a,true)).status,409)
  assert.equal((await items()).items.length,7)
  assert.equal((await items(true)).items.length,8)
  const page='visualizacoes?pagina=artigo/'+a.id
  const hit=async editorMode=>(await call(page,null,editorMode,{'x-massoco':'visualizar'})).json()
  assert.equal((await hit(false)).artigo,0)
  assert.equal((await call('artigos',{...a,revision:1,status:'published'},true)).status,200)
  assert.equal((await items()).items.length,8)
  assert.ok(file.equals(Buffer.from(await (await call('capa?id='+name)).arrayBuffer())))
  assert.equal((await hit(true)).artigo,0)
  assert.equal((await hit(false)).artigo,1)
  assert.equal((await (await call('visualizacoes?resumo=1',undefined,true)).json()).portal.total,1)
  assert.equal((await call('artigos',{...a,revision:2,status:'deleted'},true)).status,200)
  assert.equal((await items()).items.length,7)
  assert.equal((await call('capa?id='+name)).status,404)
  assert.equal((await call('artigos',{...demos[0],status:'draft'},true)).status,200)
  assert.equal((await items()).items.length,6)
  assert.equal((await call('sessao',{logout:true},true)).status,200)
  assert.equal((await items()).canEdit,false)
  console.log('OK · capa, rascunho, revisão, publicação, medição, eliminação e saída')
} finally { close() }
