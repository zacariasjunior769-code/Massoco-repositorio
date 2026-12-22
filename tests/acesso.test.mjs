import test from 'node:test'
import assert from 'node:assert/strict'
import {account,permitted,writeAllowed,normalisePath} from '../lib/access.ts'
import {demos} from '../lib/demos.ts'
import {updated} from '../lib/model.ts'

const key='conta-editora'
const news={...demos[1],demo:false,id:'00000000-0000-4000-8000-000000000001',title:'Texto de teste'}
const req=(id,site='same-origin')=>new Request('https://example.test/api/artigos',{method:'POST',headers:{...(id?{'oai-authenticated-user-id':id}:{}),'x-massoco':'editar','sec-fetch-site':site}})
const items=updated(demos,[news,{...demos[0],status:'draft',body:'Reservado'}, {...demos[2],status:'deleted'}])

for(const id of [null,'outro-leitor']){
 test('Leitura sem edição para '+(id||'visitante anónimo'),()=>{
  const access=account(id,key)
  const articles=permitted(items,access.canEdit)
  assert.equal(access.canEdit,false)
  assert.equal(access.signedIn,!!id)
  assert.ok(articles.some(a=>a.id===news.id))
  assert.ok(articles.every(a=>a.status==='published'))
  assert.ok(!articles.some(a=>a.id===demos[0].id||a.id===demos[2].id))
  assert.ok(!JSON.stringify(articles).includes('Reservado'))
  assert.equal(writeAllowed(req(id),access.canEdit),false)
 })
}
test('Acesso editorial reservado à conta responsável',()=>{
 const access=account(key,key)
 assert.equal(access.canEdit,true)
 assert.equal(writeAllowed(req(key),access.canEdit),true)
 assert.equal(writeAllowed(req(key,'cross-site'),access.canEdit),false)
 assert.equal(writeAllowed(req(key),false),false)
 assert.ok(permitted(items,access.canEdit).some(a=>a.status==='draft'))
 assert.equal(permitted(items,access.canEdit).some(a=>a.status==='deleted'),false)
})
test('Partilha de ligação mantém o artigo, mesmo com parâmetros de redes sociais',()=>{
 assert.equal(normalisePath('?artigo='+news.id+'&origem=teste'),'#/artigo/'+news.id)
 assert.equal(normalisePath('?artigo=exemplo-4'),'#/artigo/exemplo-4')
 assert.equal(normalisePath('?editar=1'),'#/editorial')
 assert.equal(normalisePath('?artigo=inválido'),'')
})

test('Pedidos externos e identificadores do alojamento antigo não concedem edição',()=>{
 const fake=req(key)
 assert.equal(writeAllowed(fake,account(null,key).canEdit),false)
 fake.headers.set('origin','https://outra.example')
 assert.equal(writeAllowed(fake,true),false)
 assert.equal(writeAllowed(new Request('https://example.test',{method:'POST'}),true),false)
})
