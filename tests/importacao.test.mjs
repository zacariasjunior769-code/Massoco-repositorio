import {test} from 'node:test'
import assert from 'node:assert/strict'
import {prepare} from '../scripts/prepare-import.mjs'
import {demos} from '../lib/demos.ts'

const article={...demos[0],revision:2,body:"A cidade d'água.\n## Novo capítulo\nUma segunda frase."}
const row={id:article.id,revision:2,item:JSON.stringify(article)}
const hit={dia:'2026-12-16',pagina:'inicio',quantidade:3}
test('A importação conserva o texto e as contagens sem inserir o texto diretamente em SQL',()=>{
  const {sql,total}=prepare({artigos:[row],visualizacoes:[hit]})
  assert.equal(total,3)
  assert.ok(!sql.includes(article.body))
  assert.ok(sql.includes(Buffer.from(JSON.stringify([article])).toString('hex')))
  assert.match(sql,/raise exception/)
})
test('Rejeita artigos truncados, revisões incorretas e duplicados',()=>{
  for(const artigos of [[{...row,item:row.item.slice(0,100)}],[{...row,revision:1}],[row,row]])
    assert.throws(()=>prepare({artigos,visualizacoes:[]}))
  assert.throws(()=>prepare({artigos:[row],visualizacoes:[hit,hit]}))
  assert.throws(()=>prepare({artigos:[row],visualizacoes:[{...hit,quantidade:-3}]}))
})
