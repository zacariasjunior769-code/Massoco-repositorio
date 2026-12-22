// Verificação da versão sem Supabase. Usa somente pedidos públicos de leitura.
import {spawn} from 'node:child_process'
import {createServer} from 'node:http'
import {once} from 'node:events'
import {readFileSync} from 'node:fs'
import {setTimeout as delay} from 'node:timers/promises'
import assert from 'node:assert/strict'
import {publicCopy} from '../lib/public-feed.ts'

const expected=publicCopy(JSON.parse(readFileSync('lib/acervo-publico.json')))
const temp=createServer()
temp.listen(0,'127.0.0.1')
await once(temp,'listening')
const port=String(temp.address().port)
temp.close()
const url='http://127.0.0.1:'+port
const app=spawn(process.execPath,['node_modules/next/dist/bin/next','start','-H','127.0.0.1','-p',port],{
  stdio:'inherit',
  env:{...process.env,NODE_ENV:'production',NEXT_TELEMETRY_DISABLED:'1',
    SUPABASE_URL:'',SUPABASE_PUBLISHABLE_KEY:'',SUPABASE_SECRET_KEY:'',MASSOCO_EDITOR_ID:''}
})
try {
  for(let i=0;i<80;i++){
    if((await fetch(url+'/favicon.svg').catch(()=>null))?.ok)break
    await delay(200)
  }
  const admin=await fetch(url+'/admin')
  assert.equal(admin.status,200)
  assert.ok((await admin.text()).includes('Abrir área editorial'))
  assert.equal((await fetch(url+'/api/autores')).status,403)
  const [home,articles,metrics]=await Promise.all(['/', '/api/artigos', '/api/visualizacoes?pagina=inicio'].map(p=>fetch(url+p)))
  assert.equal(home.status,200)
  assert.equal(articles.status,200)
  const html=await home.text()
  const data=await articles.json()
  assert.equal(data.canEdit,false)
  assert.equal(data.signedIn,false)
  assert.deepEqual(data.items,expected)
  const lead=expected.find(a=>!a.demo)
  assert.ok(lead && html.includes(lead.title))
  assert.ok(!html.includes('Acervo indisponível'))
  for(const a of expected)assert.ok(html.includes('href="#/artigo/'+a.id+'"'))
  for(const path of ['capa','artigos','sessao','autores','recuperar']){
    const res=await fetch(url+'/api/'+path,{method:'POST',headers:{'x-massoco':'editar'},body:'{}'})
    assert.equal(res.status,403)
  }
  assert.equal((await fetch(url+'/api/visualizacoes?resumo=1')).status,403)
  assert.equal((await fetch(url+'/api/visualizacoes?pagina=editorial')).status,400)
  console.log('Página e API verificadas. Artigos',data.items.length,'Fonte',data.source,'Contador HTTP',metrics.status)
} finally {app.kill()}
