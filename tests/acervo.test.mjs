import test from 'node:test'
import assert from 'node:assert/strict'
import {latest,updated,search,newArticle,coverSrc} from '../lib/model.ts'
import {demos} from '../lib/demos.ts'
import {existsSync} from 'node:fs'
test('Os sete exemplos são identificados e têm capas',()=>{
 assert.equal(demos.length,7)
 assert.ok(demos.every(a=>a.demo&&a.author&&a.body&&existsSync('public'+coverSrc(a.cover))))
})
test('Pesquisa sem acentos e no interior dos textos',()=>{
 assert.equal(search(demos,"INDICO")[0]?.cover,'maputo')
 assert.equal(search(demos,"tesoura alfaiate")[0]?.cover,'maputo')
 assert.equal(search(demos,"expressaoimpossivel").length,0)
})
test('Tema, autor e palavras combinam-se',()=>{
 assert.equal(search(demos,'','','Tomás Sequeira').length,2)
 assert.equal(search(demos,'sacola','Cultura','Tomás Sequeira')[0]?.cover,'escrita')
 assert.equal(search(demos,'sacola','Sociedade','Tomás Sequeira').length,0)
 assert.equal(search(demos,'','Comunicação').length,2)
})
test('Um rascunho fica fora do acervo até estar pronto e a revisão substitui o registo',()=>{
 const first={...newArticle(), title:'Primeiro texto'}
 let rows=updated(demos,[first])
 assert.equal(latest(rows).length,7)
 const second={...first,status:'published',title:'Segundo texto',body:'Palavra única',author:'Exemplo',date:'2026-12-16'}
 rows=updated(rows,[second])
 assert.equal(latest(rows).length,8)
 assert.equal(latest(rows)[0].title,'Segundo texto')
 assert.equal(search(rows,'primeiro texto').filter(a=>!a.demo).length,0)
 assert.deepEqual(updated(rows,[{...second,status:'deleted'}]),demos)
 assert.equal(updated(demos,[{...demos[1],status:'deleted'}]).length,6)
})
