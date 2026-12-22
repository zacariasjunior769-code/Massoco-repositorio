// Grava apenas a resposta pública validada. A cópia não entra no Git.
import {readFile,writeFile,rename} from 'node:fs/promises'
import {publicCopy,originSite} from '../lib/public-feed.ts'
const src=process.argv[2]
let data
if(src) {
  data=JSON.parse(await readFile(src,'utf8'))
} else {
  const res=await fetch(originSite+'/api/artigos',{credentials:'omit',redirect:'error',signal:AbortSignal.timeout(25000)})
  if(!res.ok)throw Error('Não foi possível ler a publicação atual.')
  data=await res.json()
}
const items=publicCopy(data)
const path='lib/acervo-publico.json'
await writeFile(path+'.tmp',JSON.stringify({items,canEdit:false,signedIn:false})+'\n')
await rename(path+'.tmp',path)
console.log(items.length,'artigos publicados, incluindo',items.filter(a=>a.demo).length,'exemplos.')
