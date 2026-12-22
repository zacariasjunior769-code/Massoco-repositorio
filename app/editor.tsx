"use client";
import React, {useEffect,useRef,useState} from 'react';
import {Pencil,Plus,X,Eye,LockKeyhole,Upload,Check,Trash2,BookOpen} from 'lucide-react';
import {Article,coverSrc,covers,newArticle,search,topics} from '@/lib/model';
import {useProfiles} from './bylines';
import {Audience,Counter,useSummary} from './audience';
import {Demo,Dropdown,Empty,Kicker,SearchBox,dateText,linkFor,useLibrary} from './ui';

export function Dashboard({author=''}:{author?:string}){
 const meter=useSummary();
 const {items,save,ready,notify}=useLibrary();
 const [q,setQ]=useState(''), [filter,setFilter]=useState('');
 const [remove,setRemove]=useState<Article>();
 const [working,setWorking]=useState(false);
 const dialog=useRef<HTMLDialogElement>(null)
 const found=search(items,q,"",author).filter(a=>!filter||(filter==='demo'?a.demo:a.status===filter)).sort((a,b)=>Number(a.demo)-Number(b.demo)||b.date.localeCompare(a.date))
 async function destroy(){
    if(!remove)return;
    setWorking(true);
    try{await save({...remove,status:'deleted'});notify('Artigo eliminado.');dialog.current?.close();setRemove(undefined)}
    catch(e){dialog.current?.close();notify((e as Error).message)}
    finally{setWorking(false)}
 }
 return <div className="wrap page">
    <Kicker>Massoco</Kicker>
    <div className="sectionbar"><h1>Área editorial</h1><div className="rowbtn actions"><a className="button outline" href="#/gestao-autores">Gerir autores</a><a href="#/novo" className="button"><Plus size={19}/>Novo artigo</a></div></div>
    <p className="priv"><LockKeyhole size={16}/>Só a sua conta pode editar. Qualquer pessoa com o link pode ler os artigos do acervo. Os rascunhos são privados.</p>
    <div className="overview">
     <span><b>{items.filter(a=>!a.demo&&a.status==='published').length}</b> Publicados</span>
     <span><b>{items.filter(a=>a.status==='draft').length}</b> Rascunhos</span>
     <span><b>{items.filter(a=>a.demo&&a.status==='published').length}</b> Demonstrações</span>
     <a className="textbtn" href="/">Ver portal ↗</a>
    </div>
    <Audience meter={meter} articles={items}/>
    <h2>Artigos</h2>
    {author&&<p className="notice">Textos de {author} · <a className="textbtn" href="#/editorial">Mostrar todos</a></p>}
    <div className="searchline dash"><SearchBox value={q} set={setQ}/><Dropdown label="Filtrar artigos" value={filter} onChange={setFilter}><option value="">Todos os artigos</option><option value="published">No acervo</option><option value="draft">Rascunhos</option><option value="demo">Demonstrações</option></Dropdown></div>
    <div className="rows">
    {found.map(a=><div key={a.id} className="adminrow">
     <img src={coverSrc(a.cover)} alt="" className={a.cover==='maputo'?'blend':''}/>
     <div className="info"><h3><a href={'#/editar/'+a.id}>{a.title}</a></h3><span>{[a.author,a.topic,dateText(a.date)].filter(Boolean).join(" · ")}</span>{meter.summary&&<div className="articlemetric"><Counter value={meter.summary.porArtigo[a.id]?.[meter.period]||0}/></div>}</div>
     <div className="status"><span>{a.status==='draft'?'Rascunho':a.featured?'Em destaque':'No acervo'}</span>{a.demo&&<Demo/>}</div>
     <div className="rowbtn">
     {a.status==="published"&&<a href={linkFor(a)} className="icon" aria-label={'Ler '+a.title} title="Ler"><BookOpen size={19}/></a>}
     <a className="button outline" aria-label={'Editar '+a.title} href={'#/editar/'+a.id}><Pencil size={15}/>Editar</a>
     <button type="button" className="icon" aria-label={'Eliminar '+a.title} title="Eliminar artigo" disabled={!ready} onClick={()=>{setRemove(a);dialog.current?.showModal()}}><Trash2 size={18}/></button>
     </div>
    </div>)}
    {!found.length&&<Empty title={items.length?"Nenhum artigo encontrado.":"Ainda não há artigos."}/>}</div>
    <dialog ref={dialog} aria-labelledby="apagar" onCancel={e=>{if(working)e.preventDefault()}}>
     <h2 id="apagar">Eliminar artigo?</h2><p>«{remove?.title}» será eliminado do portal. Esta ação é definitiva.</p>
     <div className="rowbtn"><button disabled={working} className="button outline" onClick={()=>dialog.current?.close()}>Cancelar</button>
     <button disabled={working} className="button danger" onClick={destroy}>{working?'A eliminar…':'Eliminar'}</button></div>
    </dialog>
 </div>
}
async function prepareCover(file:File){
 if(!['image/jpeg','image/webp','image/png'].includes(file.type)||file.size>15000000)throw new Error('Escolha uma imagem JPEG, PNG ou WebP até 15 MB.');
 const img=await createImageBitmap(file).catch(()=>{throw new Error('Não foi possível ler a imagem.')});
 const ratio=Math.min(1,1800/img.width,1500/img.height)
 const c=document.createElement('canvas');c.width=Math.round(img.width*ratio); c.height=Math.round(img.height*ratio);
 c.getContext('2d')!.drawImage(img,0,0,c.width,c.height);img.close()
 const blob=await new Promise<Blob|null>(resolve=>c.toBlob(resolve,'image/webp',.86));
 if(!blob||blob.size>2200000)throw new Error('Escolha uma imagem mais pequena.');
 return blob
}
export function Editor({original}:{original?:Article}){
  const {items,save,notify,ready}=useLibrary()
  const [a,set]=useState<Article>(()=>original||newArticle());
  const [draft,setDraft]=useState(a.status==='draft')
  const [busy,setBusy]=useState(false), [error,setError]=useState(""), [preview,show]=useState(false);
  const [cover,setCover]=useState<Blob|null>(null),[url,setUrl]=useState('');
  const [dirty,setDirty]=useState(false)
  const file=useRef<HTMLInputElement>(null)
  const {profiles,problem}=useProfiles()
  const authors=[...new Set([...profiles.map(p=>p.name),...items.filter(t=>!t.demo).map(t=>t.author).filter(Boolean)])]
  function change(p:Partial<Article>){setDirty(true);set(v=>({...v,...p}));setError('')}
  useEffect(()=>{
    if(!cover){setUrl('');return}
    const u=URL.createObjectURL(cover);setUrl(u);return ()=>URL.revokeObjectURL(u)
  },[cover])
  useEffect(()=>{
    if(!dirty)return;
    function leave(e:BeforeUnloadEvent){e.preventDefault();e.returnValue=true}
    function guard(e:MouseEvent){
      if(e.defaultPrevented||e.metaKey||e.ctrlKey||e.shiftKey||e.altKey||!(e.target as Element)?.closest('a[href]'))return;
      if(!window.confirm('Sair sem guardar as alterações?')){e.preventDefault();e.stopPropagation()}
    }
    window.addEventListener('beforeunload',leave);
    document.addEventListener('click',guard,true);
    return ()=>{window.removeEventListener('beforeunload',leave);document.removeEventListener('click',guard,true)}
  },[dirty])
  async function submit(e:React.FormEvent){
    e.preventDefault();
    if(!a.title.trim())return setError("Indique o título do artigo.");
    if(!draft&&(!a.body.trim()||!a.author.trim()||!a.summary.trim()))return setError('Preencha o autor, o resumo e o texto para colocar o artigo no acervo.')
    setBusy(true);setError('')
    try{
       let image=a.cover
       if(cover){
         const res=await fetch('/api/capa',{method:'POST',headers:{'X-Massoco':'editar'},body:cover});
         if(!res.ok)throw new Error("Não foi possível guardar a capa. Tente novamente.");
         image=(await res.json() as {name:string}).name;
       }
       const stored=await save({...a,cover:image,status:draft?'draft':'published'});
       setDirty(false)
       notify(draft?'Rascunho guardado.':original?'Alterações guardadas.':'Artigo publicado no acervo.');
       location.replace(draft?'#/editorial':linkFor(stored))
    }catch(err){setError((err as Error).message)}
    finally{setBusy(false)}
  }
  return <section className="wrap page edit">
    <div className="crumb"><a href="#/editorial">Área editorial</a><span>/</span>{original?'Editar':'Novo artigo'}</div>
    <div className="sectionbar"><h1>{original?'Editar artigo':'Novo artigo'}</h1>
    <button className="button outline" type="button" onClick={()=>show(!preview)}>{preview?<><Pencil size={16}/>Voltar à edição</>:<><Eye size={18}/>Pré-visualizar</>}</button></div>
    {a.demo&&<p className="notice">Este artigo mantém a identificação de demonstração. Para um texto real, escolha «Novo artigo».</p>}
    {preview&&<article className="reader pre"><div className="topic">{a.topic}</div><h1>{a.title||'Sem título'}</h1><p className="lead">{a.summary}</p><p>{a.author} · {a.date&&dateText(a.date)}</p><img className="fullcover" src={url||coverSrc(a.cover)} alt=""/><div className="prose">{a.body.split(/\n+/).map((s,i)=>s.startsWith("## ")?<h2 key={i}>{s.slice(3)}</h2>:<p key={i}>{s}</p>)}</div><button className="button" onClick={()=>{show(false);window.scrollTo(0,0)}}>Voltar à edição</button></article>}
    <form onSubmit={submit} hidden={preview}>
    <fieldset disabled={busy}>
    <label className="wide">Título<input maxLength={190} required placeholder="Título do artigo" value={a.title} onChange={e=>change({title:e.target.value})}/></label>
    <label>Autor<input list="nomes" maxLength={110} required={!draft} value={a.author} onChange={e=>{const author=e.target.value;const item=profiles.find(p=>p.name===author)||items.find(v=>!v.demo&&v.author===author);change({author,country:item?.country??a.country})}} placeholder="Nome de quem assina"/></label>
    {problem&&<p className="wide hint">Fichas indisponíveis. Pode escrever a assinatura manualmente.</p>}
    <datalist id="nomes">{authors.map(s=><option key={s}>{s}</option>)}</datalist>
    <label>País do autor (opcional)<input maxLength={90} value={a.country} onChange={e=>change({country:e.target.value})} placeholder="País"/></label>
    <label>Tema<Dropdown label="Tema" value={a.topic} onChange={t=>change({topic:t as Article["topic"]})}>{topics.map(v=><option key={v}>{v}</option>)}</Dropdown></label>
    <label>Data do artigo<input required type="date" value={a.date} onChange={e=>change({date:e.target.value})}/></label>
    <label className="wide">Resumo<textarea rows={3} maxLength={500} required={!draft} value={a.summary} onChange={e=>change({summary:e.target.value})} placeholder="Apresente o artigo em poucas linhas."/></label>
    <label className="wide">Texto do artigo<textarea rows={12} maxLength={250000} required={!draft} value={a.body} onChange={e=>change({body:e.target.value})} placeholder="Escreva ou cole o seu texto aqui…"/><span className="hint">Separe os parágrafos com Enter. Para um subtítulo, comece a linha com «## ».</span></label>
    <div className="wide"><strong>Imagem de capa</strong>
    <div className="picker">{Object.entries(covers).map(([id,name])=><button type="button" key={id} title={name} aria-label={name} aria-pressed={!cover&&a.cover===id} onClick={()=>{setCover(null);change({cover:id})}}><img src={coverSrc(id)} alt=""/>{!cover&&a.cover===id&&<Check size={18}/>}</button>)}
    {(url||!Object.hasOwn(covers,a.cover))&&<button aria-label="Imagem escolhida" aria-pressed="true" type="button" onClick={()=>file.current?.click()}><img src={url||coverSrc(a.cover)} alt=""/><Check size={18}/></button>}</div>
    <button className="button outline" type="button" onClick={()=>file.current?.click()}><Upload size={15}/>Carregar imagem</button><input hidden type="file" accept="image/jpeg,image/png,image/webp" ref={file} onChange={async e=>{
      const picked=e.target.files?.[0];e.target.value='';if(!picked)return;
      setBusy(true);setError('');
      try{setCover(await prepareCover(picked));setDirty(true)}catch(err){setError((err as Error).message)}
      finally{setBusy(false)}
    }}/>
    </div>
    <div className="wide options">
    <label><input type="checkbox" checked={draft} onChange={e=>{setDraft(e.target.checked);setDirty(true);setError('')}}/>Guardar como rascunho</label>
    <label><input type="checkbox" checked={a.featured} onChange={e=>change({featured:e.target.checked})}/>Destacar na página inicial</label>
    <p className="hint">{draft?'Os rascunhos ficam apenas na área editorial.':'Ao guardar, qualquer pessoa com o link poderá ler este artigo.'} Entre os destaques, o artigo real mais recente tem prioridade.</p></div>
    </fieldset>
    {error&&<p className="error" role="alert">{error}</p>}
    <div className="submitrow"><a className="button outline" href="#/editorial">Cancelar</a>
      <button className="button" disabled={busy||!ready} type="submit">{busy?'A guardar…':draft?'Guardar rascunho':original&&original.status==='published'?'Guardar alterações':'Publicar no acervo'}</button>
    </div>
    </form>
  </section>
}
