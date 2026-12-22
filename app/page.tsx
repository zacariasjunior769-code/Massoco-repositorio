import {usesSupabase} from '@/lib/server'
import {getPublicArchive} from '@/lib/public-archive'
import Massoco from './portal'

export const dynamic='force-dynamic'

export default async function Page(){
  // O primeiro HTML já contém o acervo público na fase de transição.
  if(!usesSupabase()){
    const {items,source}=await getPublicArchive()
    return <Massoco publication={{items,source}}/>
  }
  return <Massoco/>
}
