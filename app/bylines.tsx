"use client"
import {useCallback,useEffect,useState} from 'react'
import {Pencil,Plus,Trash2} from 'lucide-react'
import {asText} from '@/lib/model'
import {countArticles,Empty,Kicker,useLibrary} from './ui'

type Profile={id:string|null,name:string,country:string,revision:number}
const blank:Profile={id:null,name:'',country:'',revision:0}
export function useProfiles(){
  const [profiles,set]=useState<Profile[]>([])
  const [problem,warn]=useState('')
  const [pending,wait]=useState(true)
  const reload=useCallback(async()=>{
    warn('');wait(true)
    try{
      const res=await fetch('/api/autores',{cache:'no-store'})
      if(!res.ok)throw Error()
      const result=await res.json()
      if(!Array.isArray(result.authors))throw Error()
      set(result.authors)
    }catch{warn('Não foi possível consultar os autores. Verifique a sessão e a configuração da base de dados.')}
    finally{wait(false)}
  },[])
  useEffect(()=>{void reload()},[reload])
  return {profiles,problem,pending,reload}
}

export function Profiles({refresh}:{refresh:()=>Promise<void>}){
  const {items,notify}=useLibrary()
  const {profiles,pending,problem,reload}=useProfiles()
  const [form,set]=useState<Profile|null>(null)
  const [query,search]=useState('')
  const [busy,wait]=useState(false)
  const [error,warn]=useState('')
  const linked=(name:string)=>items.filter(a=>!a.demo&&a.author===name)
  const original=profiles.find(p=>p.id===form?.id)
  const related=original?linked(original.name):[]
  const found=profiles.filter(p=>asText(p.name+' '+p.country).includes(asText(query)))
  function edit(value:Profile|null){set(value);warn('')}
  async function save(profile:Profile,remove=false){
    if(busy)return
    if(remove&&!window.confirm('Eliminar a ficha de «'+profile.name+'»?'))return
    wait(true);warn('')
    try{
      const res=await fetch('/api/autores',{method:'POST',
        headers:{'X-Massoco':'editar','Content-Type':'application/json'},
        body:JSON.stringify({...profile,remove})})
      const data=await res.json()
      if(!res.ok)throw Error(data.error||'A sessão expirou. Volte a entrar.')
      edit(null)
      await Promise.all([reload(),refresh()])
      notify(remove?'Ficha eliminada.':'Ficha de autor guardada.')
    }catch(e){warn(e instanceof TypeError?'Verifique a sua ligação.':(e as Error).message)}
    finally{wait(false)}
  }
  return <section className="wrap page profiles">
    <div className="crumb"><a href="#/editorial">Área editorial</a><span>/</span>Autores</div>
    <div className="sectionbar"><h1>Gerir autores</h1>
      {!form&&<button className="button" disabled={busy||pending||!!problem} onClick={()=>edit(blank)}><Plus size={18}/>Novo autor</button>}
    </div>
    <p className="priv">Cada ficha corresponde a uma assinatura. Criar uma ficha não dá acesso à gestão. Os exemplos fictícios ficam de fora.</p>
    {problem&&<p role="alert" className="notice">{problem} <button className="textbtn" onClick={reload}>Tentar novamente</button></p>}
    {error&&<p className="notice" role="alert">{error}</p>}
    {form?<div className="edit">
      <form onSubmit={e=>{e.preventDefault();void save(form)}}>
        <Kicker>{form.id?'Editar ficha':'Nova ficha'}</Kicker>
        <fieldset disabled={busy}>
          <label>Nome do autor<input required maxLength={110} value={form.name} onChange={e=>set({...form,name:e.target.value})}/></label>
          <label>País (opcional)<input maxLength={90} value={form.country} onChange={e=>set({...form,country:e.target.value})}/></label>
          {!!related.length&&<p className="wide notice">Ao guardar, o nome e o país serão atualizados em {countArticles(related.length)}, incluindo eventuais rascunhos.</p>}
        </fieldset>
        <div className="rowbtn"><button className="button" disabled={busy}>Guardar autor</button>
          <button type="button" className="button outline" disabled={busy} onClick={()=>edit(null)}>Cancelar</button></div>
      </form>
    </div>:!problem&&<>
      <input type="search" aria-label="Pesquisar autores" placeholder="Pesquisar por nome ou país" value={query} onChange={e=>search(e.target.value)}/>
      {pending?<p role="status">A consultar autores…</p>:found.length===0?<Empty title={query?'Nenhum resultado.':'Ainda não há autores.'}/>:found.map(p=>{
        const articles=linked(p.name)
        return <div key={p.id} className="profileRow">
          <div className="info"><h2>{p.name}</h2><span>{[p.country,countArticles(articles.length)].filter(Boolean).join(' · ')}</span></div>
          <div className="rowbtn">
            <button disabled={busy} aria-label={'Editar autor '+p.name} className="button outline" onClick={()=>edit(p)}><Pencil size={15}/>Editar</button>
            {articles.length===0?<button disabled={busy} aria-label={'Eliminar autor '+p.name} className="icon" onClick={()=>save(p,true)}><Trash2 size={17}/></button>:<a className="textbtn" href={'#/editorial?autor='+encodeURIComponent(p.name)}>Ver textos</a>}
          </div>
        </div>
      })}
    </>}
  </section>
}
