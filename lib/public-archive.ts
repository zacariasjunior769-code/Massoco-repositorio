import {readFile} from 'node:fs/promises'
import path from 'node:path'
import {demos} from './demos'
import {publicCopy,publicFeed} from './public-feed'

async function localPublication(){
  try {
    const data=await readFile(path.join(process.cwd(),'lib','acervo-publico.json'),'utf8')
    return publicCopy(JSON.parse(data))
  } catch {
    return demos
  }
}
export async function getPublicArchive(){
  return {...await publicFeed(localPublication),canEdit:false,signedIn:false}
}
