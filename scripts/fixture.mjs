// Simulador HTTP para os testes. Não usa contas, dados ou chaves do alojamento.
import {createServer} from 'node:http'
import {once} from 'node:events'
import {randomUUID} from 'node:crypto'
import {spawn} from 'node:child_process'
import {setTimeout as delay} from 'node:timers/promises'

export async function fixture(publicMode=false){
  const editor=randomUUID(),key=randomUUID(),secret=randomUUID(),password=randomUUID()
  const email='editor@example.test'
  let currentPassword=password
  const recovery={token:randomUUID(),sent:0,callback:''}
  const profiles=new Map()
  const articles=new Map(),files=new Map(),views=new Map(),tokens=new Map(),refresh=new Map()
  const fake=createServer(async (req,res)=>{
    const url=new URL(req.url,'http://127.0.0.1')
    const send=(value,status=200)=>{
      res.writeHead(status,{'Content-Type':Buffer.isBuffer(value)?'image/webp':'application/json'})
      res.end(Buffer.isBuffer(value)?value:JSON.stringify(value))
    }
    const chunks=[]
    for await(const part of req)chunks.push(part)
    const raw=Buffer.concat(chunks)
    const p=req.headers['content-type']==='application/json' && raw.length?JSON.parse(raw):{}
    const path=url.pathname
    if(path==='/auth/v1/admin/users/'+editor&&req.headers.apikey===secret){
      return send({email,id:editor,email_confirmed_at:new Date().toISOString()})
    }
    if(path.startsWith('/auth/')){
      if(req.headers.apikey!==key)return send({},403)
      const current=req.headers.authorization?.slice(7)
      if(path==='/auth/v1/token'){
        const user=p.refresh_token?refresh.get(p.refresh_token):
          p.password===currentPassword?(p.email===email?editor:randomUUID()):null
        if(!user)return send({},400)
        const access_token=randomUUID(),refresh_token=randomUUID()
        tokens.set(access_token,user)
        refresh.set(refresh_token,user)
        return send({access_token,refresh_token,expires_in:3600})
      }
      if(path==='/auth/v1/recover'&&p.email===email&&req.method==='POST'){
        recovery.sent++
        recovery.callback=url.searchParams.get('redirect_to')
        if(recovery.sent>1)recovery.token=randomUUID()
        tokens.set(recovery.token,editor)
        return send({})
      }
      if(!tokens.has(current))return send({},401)
      if(path==='/auth/v1/user'&&req.method==='PUT'){
        if(!p.password||tokens.get(current)!==editor)return send({},403)
        currentPassword=p.password
        return send({id:editor})
      }
      if(path==='/auth/v1/user')return send({id:tokens.get(current),email_confirmed_at:new Date().toISOString()})
      if(path==='/auth/v1/logout'){
        if(url.searchParams.get('scope')==='global'){tokens.clear();refresh.clear()}
        else tokens.delete(current)
        return send({})
      }
    }
    if(req.headers.apikey!==secret)return send({},403)
    if(path.startsWith('/storage/v1/object/')){
      const name=path.split('/').pop()
      if(req.method==='POST' && path==='/storage/v1/object/massoco-capas/'+name){
        files.set(name,raw);return send({Key:name})
      }
      return files.has(name)&&path==='/storage/v1/object/authenticated/massoco-capas/'+name
        ?send(files.get(name)):send({},404)
    }
    const items=[...articles.values()]
    switch(path){
      case '/rest/v1/rpc/massoco_listar_autores':
        return send([...profiles.values()])
      case '/rest/v1/rpc/massoco_autor': {
        const {p_id:id,p_nome:name,p_pais:country,p_revisao:revision,p_remover:remove}=p
        const old=profiles.get(id)
        if(id&&old?.revision!==revision)return send('conflict')
        const attached=id?items.filter(a=>!a.demo&&a.author===old.name&&a.status!=='deleted'):[]
        if(remove){
          if(attached.length)return send('linked')
          profiles.delete(id)
        }else{
          if([...profiles.values()].some(p=>p.name===name&&p.id!==id))return send('duplicate')
          const next={id:id||randomUUID(),revision:revision+1,name,country}
          profiles.set(next.id,next)
          for(const a of attached)articles.set(a.id,{...a,author:name,country,revision:a.revision+1})
        }
        return send('ok')
      }
      case '/rest/v1/rpc/massoco_listar':
        return send(items.map(a=>p.p_editor||a.status==='published'?a:{id:a.id,status:'deleted'}))
      case '/rest/v1/rpc/massoco_guardar': {
        const a=p.p_item
        if((articles.get(a.id)?.revision||0)!==p.p_revisao)return send(false)
        if(!a.demo&&a.author&&a.status!=='deleted'&&![...profiles.values()].some(p=>p.name===a.author)){
          const id=randomUUID()
          profiles.set(id,{id,name:a.author,country:a.country,revision:1})
        }
        articles.set(a.id,a);return send(true)
      }
      case '/rest/v1/rpc/massoco_capa_publica':
        return send(items.some(a=>a.cover===p.p_nome&&a.status==='published'))
      case '/rest/v1/rpc/massoco_contar': {
        const visible=!p.p_id||(articles.has(p.p_id)?articles.get(p.p_id).status==='published':p.p_demo)
        if(visible && p.p_somar)views.set(p.p_pagina,(views.get(p.p_pagina)||0)+1)
        return send({total:[...views.values()].reduce((a,b)=>a+b,0),artigo:p.p_id&&visible?views.get(p.p_pagina)||0:0})
      }
      case '/rest/v1/rpc/massoco_resumo':
        return send([...views].map(([pagina,total])=>({pagina,total,hoje:total,semana:total,mes:total})))
      default:return send({},404)
    }
  })
  fake.listen(0,'127.0.0.1')
  await once(fake,'listening')
  const temp=createServer()
  temp.listen(0,'127.0.0.1')
  await once(temp,'listening')
  const port=String(temp.address().port)
  temp.close()
  const base='http://127.0.0.1:'+port
  const preload=publicMode?['--import','./scripts/public-fixture.mjs']:[]
  const child=spawn(process.execPath,[...preload,'node_modules/next/dist/bin/next','start','-H','127.0.0.1','-p',port],{
    stdio:['ignore','inherit','inherit'],
    env:{PATH:process.env.PATH,NODE_ENV:'production',NEXT_TELEMETRY_DISABLED:'1',
      SUPABASE_URL:publicMode?'':'http://127.0.0.1:'+fake.address().port,SUPABASE_SECRET_KEY:secret,
      SUPABASE_PUBLISHABLE_KEY:key,MASSOCO_EDITOR_ID:editor}
  })
  function close(){child.kill();fake.close();fake.closeAllConnections()}
  for(let i=0;i<100;i++){
    if(child.exitCode!==null)break
    if((await fetch(base).catch(()=>null))?.ok)return {base,email,password,editor,close,recovery}
    await delay(150)
  }
  close()
  throw Error('Falha ao iniciar a compilação local.')
}
