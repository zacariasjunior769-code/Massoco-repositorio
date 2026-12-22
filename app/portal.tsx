"use client";
import {useCallback,useEffect,useRef,useState} from 'react';
import {X} from 'lucide-react';
import {Article,latest,updated} from '@/lib/model'
import {useMeter} from './audience'
import {pageKey} from '@/lib/views'
import {normalisePath} from '@/lib/access'
import {About,Home,Header,Footer,Archive,Authors,Reader,Library,Empty} from './ui'
import {Dashboard,Editor} from './editor'
import {Login} from './login'
import {Profiles} from './bylines'
const savedKey='massoco.leituras.v1';

export default function Massoco({publication,admin=false,independent=true}:{admin?:boolean,independent?:boolean,publication?:{items:Article[],source:string}}){
  const home=admin?'#/editorial':'#/';
  const [path,setPath]=useState(home);
  const [view,setView]=useState(0);
  const [items,setItems]=useState<Article[]>(publication?.items||[]);
  const [access,setAccess]=useState({canEdit:false,signedIn:false});
  const {canEdit}=access;
  const [ready,setReady]=useState(Boolean(publication)||!independent);
  const [warning,warn]=useState('');
  const [bookmarks,setBookmarks]=useState<string[]>([]);
  const [toast,setToast]=useState('');
  const timeout=useRef<number>(0)
  const notify=useCallback((text:string)=>{setToast(text);window.clearTimeout(timeout.current);timeout.current=window.setTimeout(()=>setToast(''),3600)},[])
  const fetchItems=useCallback(async()=>{
    try{
      const data=await fetch('/api/artigos',{cache:'no-store'});
      if(!data.ok)throw Error();
      const {items:articles,canEdit,signedIn}=await data.json() as typeof access & {items:Article[]};
      if(!Array.isArray(articles))throw Error();
      setAccess({canEdit,signedIn});
      setItems(articles);setReady(true);warn('');
    }catch{warn('Não foi possível abrir o acervo. Verifique a ligação e tente novamente.')}
  },[])
  useEffect(()=>{
    function navigate(){setView(v=>v+1);setPath(location.hash||home);window.scrollTo(0,0);}
    const direct=normalisePath(location.search)
    if(direct&&!location.hash)history.replaceState(history.state,'','/'+direct)
    navigate()
    window.addEventListener('hashchange',navigate)
    try{
     const ids=JSON.parse(localStorage.getItem(savedKey)||'[]');
     if(Array.isArray(ids))setBookmarks(ids.filter(s=>typeof s==='string'))
    }catch{}
    if(!publication&&independent)fetchItems()
    return ()=>{window.removeEventListener('hashchange',navigate);window.clearTimeout(timeout.current)}
  },[fetchItems,publication,home,independent])
  const [route,query='']=path.replace(/^#\/?/,'').split('?')
  const [page,id]=route.split('/');
  const live=latest(items);
  const managing=['editorial','novo','editar','gestao-autores'].includes(page);
  const active=items.find(a=>a.id===id)
  const counts=useMeter(ready?pageKey(route,active?.status==='published'):'',canEdit)
  const labels:Record<string,string>={acervo:'Acervo',autores:'Autores',sobre:'Sobre',guardados:'Artigos guardados',editorial:'Área editorial','gestao-autores':'Gerir autores',novo:'Novo artigo',editar:'Editar artigo',artigo:active?.title||'Artigo'}
  useEffect(()=>{document.title=labels[page]?labels[page]+' · Massoco':'Massoco · Comunicação, cultura e sociedade'},[page,active?.title])
  function toggle(id:string){
    const had=bookmarks.includes(id)
    const next=had?bookmarks.filter(i=>i!==id):[...bookmarks,id]
    setBookmarks(next);
    try{localStorage.setItem(savedKey,JSON.stringify(next));notify(had?'Artigo removido dos guardados.':'Artigo guardado neste dispositivo.')}
    catch{notify('Lista atualizada apenas nesta sessão.')}
  }
  async function save(a:Article):Promise<Article>{
    if(!canEdit)throw Error('A edição está reservada à conta responsável pela Massoco.')
    if(!ready)throw Error('A ligação está indisponível. Tente novamente.')
    const res=await fetch('/api/artigos',{method:'POST',headers:{'Content-Type':'application/json','X-Massoco':'editar'},body:JSON.stringify(a)}).catch(()=>null);
    const change=await res?.json().catch(()=>null) as (Article & {error?:string})|null
    if(!res?.ok||!change?.id)throw Error(change?.error||'Não foi possível guardar as alterações. Tente novamente.')
    setItems(prev=>updated(prev,[change]));return change
  }
  function content(){
    if(page==='sobre')return <About/>
    if((publication||!independent)&&managing)return <section className="wrap page">
      <Empty title="Área editorial">
        <p>Enquanto a nova conta editorial está a ser configurada, faça a gestão na Massoco original.</p>
        <div className="access-links">
          <a className="button outline" href="/#/acervo">Ler artigos</a>
          <a className="button" href="https://massoco.carefulseal128.chatgpt.site/?editar=1">Abrir área editorial</a>
        </div>
      </Empty>
    </section>
    if(publication?.source==='restricted')return <section className="wrap page">
      <Empty title="Acesso ao acervo restrito"><p>Consulte a publicação de origem para verificar o acesso.</p>
        <a className="button" href="https://massoco.carefulseal128.chatgpt.site/">Abrir Massoco</a></Empty>
    </section>
    if(!ready&&warning)return <section className="wrap page"><Empty title="Acervo indisponível"><p>{warning}</p><button className="button" onClick={fetchItems}>Tentar novamente</button></Empty></section>
    if(!ready)return <div className="wrap page" role="status">A abrir o acervo…</div>
    if(page==='')return <Home/>
    if(page==='acervo'||page==='guardados')return <Archive query={query} saved={page==='guardados'}/>
    if(page==='autores')return <Authors/>
    if(managing&&!canEdit)return <section className="wrap page"><Login/></section>
    if(page==='gestao-autores')return <Profiles refresh={fetchItems}/>
    if(page==='editorial')return <Dashboard author={new URLSearchParams(query).get('autor')||''}/>
    if(page==='artigo'&&active?.status==='published')return <Reader a={active}/>
    if(page==='novo'||(page==='editar'&&active))return <Editor original={active}/>
    return <section className="wrap page"><Empty title="Página indisponível"><p>O conteúdo pode ter sido retirado do acervo.</p><a className="button" href="#/acervo">Ver acervo</a></Empty></section>
  }
  return <Library.Provider value={{items,live,ready,bookmarks,toggle,notify,save,canEdit,counts}}>
    <Header page={page}/>
    <main key={view}>
      {publication?.source==='snapshot'&&<div className="wrap"><p className="notice" role="status">A mostrar a última edição guardada. <button className="textbtn" onClick={()=>location.reload()}>Atualizar</button></p></div>}
      {content()}
    </main>
    <Footer/>
    {toast&&<div className="toast" role="status">{toast}<button className="icon" aria-label="Fechar" onClick={()=>setToast('')}><X size={16}/></button></div>}
  </Library.Provider>
}
