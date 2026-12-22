import {test} from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {DatabaseSync} from 'node:sqlite'
import {pageKey,identify,eligible,shouldCount,intervalMs,maputoDay,summarise,viewsLabel} from '../lib/views.ts'
import {increment,totals,breakdown} from '../lib/view-queries.ts'
const owner='editor'
const article='e9c598da-2d53-4bfc-9184-36c66cc6f733'
function counter(){
 const db=new DatabaseSync(':memory:')
 for(const migration of ['0000_acervo','0001_visualizacoes']){
   db.exec(readFileSync('drizzle/'+migration+'.sql','utf8'))
 }
 const stmt=db.prepare(increment)
 const read=db.prepare(totals)
 const tabulate=db.prepare(breakdown)
 function record(id,status,who=owner){
   db.prepare('INSERT OR REPLACE INTO artigos (owner,id,revision,item) VALUES (?,?,1,?)').run(who,id,JSON.stringify({id,status}))
 }
 function hit(page,day='2026-12-16',add=true){
   const {id,demo}=identify(page)
   const params={'?1':day,'?2':page,'?3':id,'?4':owner,'?5':demo?1:0}
   if(add)stmt.run(params)
   return {...read.get(params)}
 }
 function summary(){
   return summarise(tabulate.all({'?1':'2026-12-16','?2':'2026-12-10','?3':'2026-11-17'}))
 }
 return {record,hit,summary}
}
test('Apenas páginas públicas e artigos publicados são elegíveis',()=>{
  assert.equal(pageKey(''),'inicio')
  for(const name of ['acervo','autores','sobre'])assert.equal(pageKey(name),name)
  for(const name of ['editorial','novo','editar/'+article,'guardados','artigo/falso'])assert.equal(pageKey(name,true),'')
  assert.equal(pageKey('artigo/'+article,false),'')
  assert.equal(pageKey('artigo/'+article,true),'artigo/'+article)
  assert.equal(identify('artigo/exemplo-8'),null)
})
test('Editores, pré-carregamentos, consultas e robôs reconhecidos ficam de fora',()=>{
 const req=(method='POST',h={})=>new Request('https://example.test',{method,headers:{'x-massoco':'visualizar',...h}})
 assert.ok(eligible(req(),false))
 assert.ok(!eligible(req(),true))
 assert.ok(!eligible(req('GET'),false))
 for (const h of [{'sec-fetch-site':'cross-site'},{'x-massoco':'editar'},{'purpose':'prefetch'},{'user-agent':'Googlebot/2.1'}])assert.ok(!eligible(req('POST',h),false))
})
test('Um recarregamento não duplica o valor na janela de 30 minutos',()=>{
 const last=Date.now()
 assert.ok(shouldCount(0,last))
 assert.ok(!shouldCount(last,last+300))
 assert.ok(!shouldCount(last,last+intervalMs-1))
 assert.ok(shouldCount(last,last+intervalMs))
 assert.equal(viewsLabel(0),'0 visualizações')
 assert.equal(viewsLabel(1),'1 visualização')
})
test('As consultas não somam e uma visualização de artigo contribui uma vez para o portal',()=>{
 const {record,hit}=counter()
 const page='artigo/'+article
 record(article,'published')
 assert.deepEqual(hit(page,undefined,false),{total:0,artigo:0})
 assert.deepEqual(hit('inicio'),{total:1,artigo:0})
 assert.deepEqual(hit(page),{total:2,artigo:1})
 assert.deepEqual(hit(page,undefined,false),{total:2,artigo:1})
 assert.deepEqual(hit(page),{total:3,artigo:2})
 assert.deepEqual(hit('artigo/exemplo-2'),{total:4,artigo:1})
 assert.deepEqual(hit(page,undefined,false),{total:4,artigo:2})
})
test('Rascunhos, exemplos retirados, artigos inexistentes e de outra conta não contam',()=>{
 const {record,hit}=counter()
 const page='artigo/'+article
 assert.equal(hit(page).total,0)
 record(article,'published','outro')
 assert.equal(hit(page).total,0)
 record(article,'draft')
 assert.equal(hit(page).total,0)
 record(article,'published')
 assert.equal(hit(page).total,1)
 record(article,'deleted')
 assert.deepEqual(hit(page),{artigo:0,total:1})
 record('exemplo-1','draft')
 assert.equal(hit('artigo/exemplo-1').total,1)
 record('exemplo-2','deleted')
 assert.equal(hit('artigo/exemplo-2').total,1)
})
test('Os períodos incluem o dia de hoje e usam a mudança de dia em Maputo',()=>{
 assert.equal(maputoDay(Date.parse('2026-12-15T21:59:59Z')),'2026-12-15')
 assert.equal(maputoDay(Date.parse('2026-12-15T22:00:00Z')),'2026-12-16')
 const {hit,summary}=counter()
 for (const day of ['2026-11-16','2026-11-17','2026-12-09','2026-12-10','2026-12-16'])hit('artigo/exemplo-1',day)
 hit('acervo')
 const s=summary()
 assert.deepEqual(s.portal,{total:6,hoje:2,semana:3,mes:5})
 assert.deepEqual(s.artigos,{total:5,hoje:1,semana:2,mes:4})
 assert.deepEqual(s.porArtigo['exemplo-1'],s.artigos)
})
