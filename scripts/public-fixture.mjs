// Apenas nos ensaios do navegador. Não faz pedidos nem altera o contador real.
import {demos} from '../lib/demos.ts'
import {originSite} from '../lib/public-feed.ts'
const article={...demos[1],demo:false,revision:1,id:'e9c598da-2d53-4bfc-9184-36c66cc6f733',
  title:'Crónica de ensaio',author:'Redação de teste',body:'Primeiro parágrafo.\n\nFim da crónica.'}
const original=globalThis.fetch
globalThis.fetch=async (input,init)=>{
  const url=new URL(input.url??input)
  if(url.origin!==originSite)return original(input,init)
  if(url.pathname==='/api/artigos')return Response.json({canEdit:false,signedIn:false,items:[...demos,article]})
  if(url.pathname==='/api/visualizacoes')return Response.json({total:11,artigo:3})
  throw Error('Pedido imprevisto à origem')
}
