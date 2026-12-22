"use client";
import React, {useEffect,useRef,useState,createContext,useContext} from "react";
import { Bookmark, BookOpen, Check, ChevronDown, Clock3, Menu, Search, X, PenLine, LockKeyhole, Copy, Pencil } from 'lucide-react';
import {logout} from './login'
import {Counter} from './audience';
import type {Totals} from '@/lib/views';
import { Article,coverSrc,topics,search } from "@/lib/model";

export type Store={
  counts:Totals|null, canEdit:boolean, items:Article[], live:Article[], bookmarks:string[], toggle:(id:string)=>void,
  notify:(s:string)=>void,save:(a:Article)=>Promise<Article>, ready:boolean
}
export const Library=createContext<Store>(null!);
export const useLibrary=()=>useContext(Library)
export const linkFor=(a:Article)=>"#/artigo/"+a.id;
export const authorLink=(a:string)=>"#/acervo?autor="+encodeURIComponent(a);
export const countArticles=(n:number)=>n===1?"1 artigo":n+" artigos";
export const dateText=(value:string)=>{
  const [year,m,d]=value.split('-');
  return Number(d)+' '+['jan','fev','mar','abr','mai','jun','jul','ago','set','out','nov','dez'][Number(m)-1]+' '+year;
}
function Emblem(){
  return <svg className="emblem" width="36" height="20" viewBox="0 0 36 20" fill="none" stroke="currentColor" strokeLinejoin="miter" aria-hidden="true"><path d="M1.5 10 9 2l7.5 8L9 18zm9 0L18 2l7.5 8-7.5 8zm9 0L27 2l7.5 8-7.5 8z" strokeWidth="2.1"/></svg>
}
export function Kicker({children}:{children:React.ReactNode}){return <div className="kicker"><Emblem/>{children}</div>}
export function Mark(){return <a className="wordmark" href="#/" aria-label="Massoco — Início">Massoco<span>.</span></a>}
const nav=[['','Início'],['acervo','Acervo'],['autores','Autores'],['sobre','Sobre']];
export function Header({page}:{page:string}){
 const [menu,setMenu]=useState(false);
 const {bookmarks,live,canEdit}=useLibrary();
 useEffect(()=>{setMenu(false)},[page])
 useEffect(()=>{
   const esc=(e:KeyboardEvent)=>{if(e.key==='Escape')setMenu(false)}
   window.addEventListener("keydown",esc);return ()=>window.removeEventListener('keydown',esc)
 },[])
 const headerNav=nav.map(([route,name])=><a key={route} href={'#/'+route} aria-current={(page===route||route==='acervo'&&page==='artigo')?'page':undefined} onClick={()=>setMenu(false)}>{name}</a>)
 return <header className="mast"><div className="wrap top">
    <Mark/>
    <nav className="desktop" aria-label="Menu principal">{headerNav}</nav>
    <div className="tools">
      <a className="icon" aria-label="Pesquisar no acervo" title="Pesquisar" href="#/acervo?pesquisar=1"><Search size={22}/></a>
      <a className={'icon has-book'+(page==='guardados'?' selected':'')} aria-label="Artigos guardados" title="Guardados" href="#/guardados"><Bookmark size={22}/>{live.some(a=>bookmarks.includes(a.id))&&<i/>}</a>
      {canEdit&&<><span className="vr"/>
      <a className="button outline studio" href="#/editorial"><PenLine size={17}/>Área editorial</a></>}
      <button className="icon mobile" aria-label={menu?'Fechar menu':'Abrir menu'} aria-expanded={menu} onClick={()=>setMenu(!menu)}>{menu?<X/>:<Menu/>}</button>
    </div>
  </div>
  {menu&&<nav className="mininav wrap" aria-label="Menu móvel">{headerNav}<a href="#/guardados" onClick={()=>setMenu(false)}>Guardados</a><a href="#/editorial" onClick={()=>setMenu(false)}>Área editorial</a></nav>}</header>
}
export function Footer(){
 const {canEdit,notify,counts}=useLibrary();
 return <footer><div className="wrap"><div className="footrow"><div><Mark/><p>Comunicação, cultura e sociedade</p></div>
 <nav aria-label="Rodapé">{nav.slice(1).map(([p,n])=><a key={p} href={'#/'+p}>{n}</a>)}{canEdit&&<a href="#/editorial">Área editorial</a>}</nav></div>
 <div className="footbase"><span>© {new Date().getFullYear()} Massoco</span>{counts&&<Counter value={counts.total} footer/>}<span>{canEdit?<button type="button" onClick={()=>logout().catch(()=>notify('Não foi possível terminar a sessão. Tente novamente.'))}>Terminar sessão</button>:<a href="#/editorial"><LockKeyhole size={14}/> Entrada editorial</a>}</span></div></div></footer>
}
export function Save({article,small=false}:{article:Article,small?:boolean}){
  const {bookmarks,toggle}=useLibrary();
  const saved=bookmarks.includes(article.id);
  const label=saved?'Remover dos guardados':'Guardar artigo';
  return <button className={'icon save'+(small?" small":"")+(saved?" selected":"")} aria-label={label+' — '+article.title} title={label} aria-pressed={saved} onClick={()=>toggle(article.id)}><Bookmark size={small?18:20} fill={saved?'currentColor':'none'}/></button>
}
export function Byline({a,compact=false,views}:{a:Article,compact?:boolean,views?:number}){
 const minutes=Math.max(1,Math.ceil(a.body.trim().split(/\s+/).length/210));
 return <div className="byline"><span>{!compact&&"Por "}<a href={authorLink(a.author)}>{a.author}</a></span><i/><time dateTime={a.date}>{dateText(a.date)}</time>{!compact&&<><i/><span className="mins"><Clock3 size={15}/>{minutes} min</span></>}{views!==undefined&&<span className="viewgroup"><i/><Counter value={views}/></span>}</div>
}
export function Demo(){return <span className="demo" title="Texto e autoria fictícios">Demonstração</span>}
export function Tags({a}:{a:Article}){return <div className="tags"><a className="topic" href={'#/acervo?tema='+encodeURIComponent(a.topic)}>{a.topic}</a>{a.demo&&<Demo/>}</div>}
export function Card({a}:{a:Article}){
  return <article className="card">
   <div className="cover"><a href={linkFor(a)} aria-label={'Abrir '+a.title} tabIndex={-1}><img className={a.cover==='maputo'?'blend':''} src={coverSrc(a.cover)} alt="" loading="lazy"/></a><Save article={a} small/></div>
   <Tags a={a}/><h3><a href={linkFor(a)}>{a.title}</a></h3>
   <p>{a.summary}</p><Byline a={a} compact/>
  </article>
}
export function Grid({items}:{items:Article[]}){return <div className="grid">{items.map(a=><Card a={a} key={a.id}/>)}</div>}
export function Empty({title,children}:{title:string,children?:React.ReactNode}){return <div className="empty"><h2>{title}</h2>{children}</div>}
export function Home(){
  const {live,ready,canEdit}=useLibrary();
  const [filter,setFilter]=useState('');
  const a=live.find(a=>a.featured&&!a.demo)||live.find(a=>!a.demo)||live.find(a=>a.featured)||live[0];
  const rest=live.filter(o=>filter?o.topic===filter:o.id!==a?.id);
  if(!a)return <section className="wrap page"><Empty title={ready?"O acervo está vazio.":"A abrir o acervo…"}>{ready&&canEdit&&<a href="#/novo" className="button">Escrever o primeiro artigo</a>}</Empty></section>;
  return <div className="wrap">
    <section className="hero">
      <div className="featuretext">
        <div className="featurehead"><Kicker>Em destaque</Kicker><span className="sep"/><a className="topic" href={'#/acervo?tema='+encodeURIComponent(a.topic)}>{a.topic}</a></div>
        <h1 className={a.title.length>48?'smaller':''}><a href={linkFor(a)}>{a.title}</a></h1>
        <p className="intro">{a.summary}</p>
        <Byline a={a}/>
        <div className="featurebuttons"><a className="button primary" href={linkFor(a)}><BookOpen size={19}/>Ler artigo</a><Save article={a}/>{a.demo&&<Demo/>}</div>
      </div>
      <a className={'heroart'+(a.cover==='maputo'?' paper':'')} tabIndex={-1} aria-label={'Ler '+a.title} href={linkFor(a)}><img src={coverSrc(a.cover)} alt={a.cover==='maputo'?'Ilustração de uma mulher de capulana diante da cidade e da baía de Maputo':''} fetchPriority="high"/></a>
    </section>
    <section className="latest">
      <div className="sectionbar"><h2>Últimos artigos</h2>
      <div className="filters" role="group" aria-label="Filtrar por tema">{["",...topics].map(t=><button type="button" className="pill" aria-pressed={t===filter} key={t} onClick={()=>setFilter(t)}>{t||'Todos'}</button>)}</div></div>
      {rest.length?<Grid items={rest.slice(0,9)}/>:<Empty title={filter?'Ainda não há artigos neste tema.':'Ainda não há outros artigos.'}/>}
      <div className="center"><a className="button outline" href={'#/acervo'+(filter?'?tema='+encodeURIComponent(filter):'')}>Ver todo o acervo</a></div>
    </section>
  </div>
}
export function Dropdown({label,value,children,onChange}:{label:string,value:string,children:React.ReactNode,onChange:(v:string)=>void}){
  return <div className="dropdown"><select aria-label={label} value={value} onChange={e=>onChange(e.target.value)}>{children}</select><ChevronDown size={17}/></div>
}
export function SearchBox({value,set,focus=false,placeholder="Título, autor ou palavra…"}:{value:string,set:(v:string)=>void,focus?:boolean,placeholder?:string}){
 const input=useRef<HTMLInputElement>(null)
 useEffect(()=>{if(focus)input.current?.focus()},[focus])
 return <div className="searchbox"><Search size={20}/><input ref={input} type="search" aria-label="Pesquisar artigos" placeholder={placeholder} value={value} onChange={e=>set(e.target.value)}/>{value&&<button className="icon" aria-label="Limpar pesquisa" onClick={()=>{set("");input.current?.focus()}}><X size={17}/></button>}</div>
}
export function Archive({query,saved=false}:{query:string,saved?:boolean}){
  const params=new URLSearchParams(query)
  const {live,bookmarks}=useLibrary()
  const [q,setQ]=useState(params.get("q")||"")
  const [topic,setTopic]=useState(params.get("tema")||"")
  const [author,setAuthor]=useState(params.get("autor")||"")
  const [order,setOrder]=useState(params.get("ordem")||"recentes")
  const arr=saved?live.filter(a=>bookmarks.includes(a.id)):live;
  const authors=[...new Set(arr.map(a=>a.author))].sort((a,b)=>a.localeCompare(b,"pt"));
  const found=search(arr,q,topic,author);
  if(order==='antigos')found.reverse();
  if(order==='az')found.sort((a,b)=>a.title.localeCompare(b.title,"pt"));
  const reset=()=>{setQ('');setTopic('');setAuthor('');setOrder('recentes')}
  useEffect(()=>{
    const next=new URLSearchParams()
    if(q)next.set("q",q)
    if(topic)next.set("tema",topic)
    if(author)next.set("autor",author)
    if(order!=="recentes")next.set("ordem",order)
    history.replaceState(history.state,"","#/"+(saved?'guardados':'acervo')+(next.size?'?'+next:''))
  },[q,topic,author,order,saved])
  return <section className="wrap page">
    <Kicker>Massoco</Kicker><h1>{saved?'Artigos guardados':'Acervo'}</h1>
    {saved&&<p className="lead">A sua lista de leitura neste dispositivo.</p>}
    {saved&&!arr.length?<Empty title="Ainda não guardou artigos."><p>Use o marcador junto de um artigo para o encontrar aqui.</p><a className="button" href="#/acervo">Explorar o acervo</a></Empty>:<>
    <div className="searchline"><SearchBox value={q} set={setQ} focus={params.has('pesquisar')}/>
       <Dropdown label="Filtrar por tema" value={topic} onChange={setTopic}><option value="">Todos os temas</option>{topics.map(t=><option key={t}>{t}</option>)}</Dropdown>
       <Dropdown label="Filtrar por autor" value={author} onChange={setAuthor}><option value="">Todos os autores</option>{authors.map(t=><option key={t}>{t}</option>)}</Dropdown>
    </div>
    <div className="results"><span aria-live="polite">{countArticles(found.length)}</span>
    {(q||topic||author)&&<button className="textbtn" onClick={reset}>Limpar filtros</button>}
    <Dropdown value={order} onChange={setOrder} label="Ordenar por"><option value="recentes">Mais recentes</option><option value="antigos">Mais antigos</option><option value="az">Título de A a Z</option></Dropdown></div>
    {found.length?<Grid items={found}/>:<Empty title="Sem resultados"><p>Experimente outra palavra ou altere os filtros.</p></Empty>}</>}
  </section>
}
export function Authors(){
 const {live}=useLibrary();
 const authors=[...new Set(live.map(a=>a.author))].sort((a,b)=>a.localeCompare(b,"pt"))
 return <section className="wrap page authors"><Kicker>Massoco</Kicker><h1>Autores</h1>
 <p className="lead">Conheça quem escreve sobre comunicação, cultura e sociedade.</p>
 {authors.length?<div className="authorgrid">{authors.map(name=>{
  const list=live.filter(a=>a.author===name);
  return <a key={name} className="author" href={authorLink(name)}>
     <div className="initials">{name.split(/\s+/).slice(0,2).map(s=>s[0]?.toUpperCase()).join('')}</div>
     <div><h2>{name}</h2><p>{[list[0].country,countArticles(list.length)].filter(Boolean).join(" · ")}</p>{list.every(a=>a.demo)&&<Demo/>}</div>
  </a>})}</div>:<Empty title="Ainda não há autores no acervo."/>}
 {live.some(a=>a.demo)&&<p className="note">Os nomes e os perfis assinalados como demonstração são fictícios.</p>}</section>
}
export function About(){
 return <section className="wrap page about"><div><Kicker>Sobre a Massoco</Kicker><h1>Diferentes vozes.<br/>Novos olhares.</h1>
 <p className="lead">A Massoco é uma rubrica de comunicação, cultura e sociedade com raízes em Moçambique e espaço para autores de qualquer país.</p>
 <p>Uma conversa na paragem do chapa, a escolha de uma palavra na rádio ou o regresso a uma cidade podem dar origem a uma crónica. É a partir de experiências como estas que procuramos compreender como falamos, o que preservamos e o que muda na vida em comum.</p>
 <p>Reunimos artigos de opinião, ensaios e crónicas. Cada texto tem a voz de quem o assina. No acervo, pode seguir um autor, escolher um tema ou pesquisar uma palavra.</p>
 <a className="button" href="#/acervo">Explorar o acervo</a></div>
 <img className="blend" src="/artes/maputo.webp" alt="Colagem de uma mulher de capulana, edifícios e um barco na baía de Maputo"/></section>
}
export function Reader({a}:{a:Article}){
 const {live,notify,canEdit,counts}=useLibrary();
 const [large,setLarge]=useState(false);
 const more=live.filter(b=>b.id!==a.id).sort((b,c)=>Number(c.topic===a.topic)-Number(b.topic===a.topic)).slice(0,3)
 async function copy(){try{await navigator.clipboard.writeText(location.origin+'/?artigo='+encodeURIComponent(a.id));notify('Link do artigo copiado. Qualquer pessoa com o link pode ler.')}catch{notify('Copie o endereço na barra do navegador.')}}
 return <div className="wrap page">
    <article className="reader">
    <div className="crumb"><a href="#/acervo">Acervo</a><span>/</span><a href={'#/acervo?tema='+encodeURIComponent(a.topic)}>{a.topic}</a></div>
    <h1>{a.title}</h1>
    <p className="lead">{a.summary}</p>
    <div className="readtools"><Byline a={a} views={counts?.artigo}/><div>
    <button className="icon size" aria-pressed={large} onClick={()=>setLarge(!large)} title="Tamanho do texto" aria-label="Aumentar texto">Aa</button>
    <button className="icon" onClick={copy} title="Copiar link do artigo" aria-label="Copiar link do artigo"><Copy size={19}/></button>
    <Save article={a} small/>
    </div></div>
    {a.demo&&<p className="notice">Artigo de demonstração. O texto e a autoria são fictícios.</p>}
    <img className={'fullcover'+(a.cover==='maputo'?' blend':'')} src={coverSrc(a.cover)} alt=""/>
    <div className={'prose'+(large?' large':'')}>{a.body.split(/\n+/).map((s,i)=>s.startsWith("## ")?<h2 key={i}>{s.slice(3)}</h2>:s.trim()?<p key={i}>{s}</p>:null)}</div>
    <div className="signature"><div><a href={authorLink(a.author)}>{a.author}</a><span>{a.country}</span></div>{canEdit?<a href={'#/editar/'+a.id} className="button outline"><Pencil size={16}/>Editar artigo</a>:<button className="button outline" onClick={copy}><Copy size={16}/>Copiar link</button>}</div>
    </article>
    {more.length>0&&<section className="related"><h2>Continue a ler</h2><Grid items={more}/></section>}
 </div>
}
