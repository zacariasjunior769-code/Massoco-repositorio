import {originCover} from '@/lib/public-feed'
import {usesSupabase,endpoint,photoName,reply,rpc,service,ServiceError} from '@/lib/server'
import {access} from '@/lib/session'
import {writeAllowed} from '@/lib/access'
export const dynamic='force-dynamic'
export const GET=endpoint(async req=>{
  const name=new URL(req.url).searchParams.get('id')||''
  if(!photoName.test(name))return reply({},404)
  if(!usesSupabase())return originCover(name)
  if(!(await access()).canEdit && !(await rpc<boolean>('capa_publica',{p_nome:name})))return reply({},404)
  const file=await service('/storage/v1/object/authenticated/massoco-capas/'+name)
  if(file.status===404||file.status===400)return reply({},404)
  if(!file.ok)throw new ServiceError('download-'+file.status)
  return new Response(file.body,{headers:{'Content-Type':'image/webp','Cache-Control':'private, no-store','X-Content-Type-Options':'nosniff'}})
})
export const POST=endpoint(async req=>{
  if(!usesSupabase())return reply({error:'Utilize a área editorial da Massoco para gerir os artigos.'},403)
  if(!writeAllowed(req,(await access()).canEdit))return reply({error:'Sem autorização para editar.'},403)
  const b=Buffer.from(await req.arrayBuffer())
  if(b.byteLength>2200000 || b.length<20 || b.toString('ascii',0,4)!=='RIFF' ||
      b.readUInt32LE(4)!==b.length-8 || b.toString('ascii',8,12)!=='WEBP' ||
      !['VP8 ','VP8L','VP8X'].includes(b.toString('ascii',12,16)))return reply({error:'Capa inválida.'},400)
  const name=crypto.randomUUID()+'.webp'
  const upload=await service('/storage/v1/object/massoco-capas/'+name,{
    method:'POST',headers:{'Content-Type':'image/webp'},body:new Uint8Array(b)
  })
  if(!upload.ok)throw new ServiceError('upload-'+upload.status)
  return reply({name})
})
