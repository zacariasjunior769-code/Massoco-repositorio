import {usesSupabase} from '@/lib/server'
import Massoco from '../portal'

export const dynamic='force-dynamic'
export const metadata={title:'Área editorial · Massoco',referrer:'no-referrer' as const}

export default function Administration(){
  return <Massoco admin independent={usesSupabase()}/>
}
