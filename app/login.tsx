"use client"
import {useEffect,useRef,useState,type FormEvent} from 'react'
import {ArrowRight,KeyRound,LockKeyhole} from 'lucide-react'

async function requestSession(data:Record<string,string|boolean>,recovery=false) {
  const res=await fetch(recovery?'/api/recuperar':'/api/sessao',{
    method:'POST',headers:{'Content-Type':'application/json','X-Massoco':'editar'},body:JSON.stringify(data)
  }).catch(()=>null)
  if(res?.ok)return
  if(recovery && res?.status===403)throw Error('A ligação é inválida ou expirou. Peça uma nova ligação.')
  if(recovery && res?.status===422)throw Error('Escolha outra palavra-passe que cumpra os requisitos da conta.')
  if(res?.status===401)throw Error('Verifique o email e a palavra-passe da conta editorial.')
  throw Error('Serviço de autenticação indisponível. Tente novamente.')
}
export async function logout() {
  await requestSession({logout:true})
  window.location.replace('/')
}
export function Login(){
  const [reset,setReset]=useState(false)
  const [busy,setBusy]=useState(false)
  const [sent,setSent]=useState(false)
  const [error,setError]=useState('')
  async function submit(e:FormEvent<HTMLFormElement>) {
    e.preventDefault()
    if(busy)return
    const form=new FormData(e.currentTarget)
    setBusy(true)
    setError('')
    try{
      const email=String(form.get('email'))
      if(reset){await requestSession({email},true);setSent(true)}
      else {await requestSession({email,password:String(form.get('password'))});window.location.replace('/admin')}
    }catch(error){setError((error as Error).message)}
    finally{setBusy(false)}
  }
  return <div className="entry">
    <div className="entrymark">{reset?<KeyRound size={20}/>:<LockKeyhole size={19}/>} Massoco</div>
    <h1>{reset?'Recuperar acesso':'Área editorial'}</h1>
    <p>{sent?'Se o email corresponder à conta editorial, receberá uma ligação. Consulte também a pasta de correio não solicitado.':reset?'Indique o email da conta editorial para receber uma ligação de recuperação.':'Entre com a conta de proprietário para gerir a publicação.'}</p>
    {!sent&&<form className="edit login" method="post" onSubmit={submit}>
      <label>Email<input name="email" type="email" autoComplete="username" required/></label>
      {!reset&&<label>Palavra-passe<input name="password" type="password" autoComplete="current-password" required/></label>}
      {error&&<p role="alert">{error}</p>}
      <button className="button" disabled={busy}>{busy?'A aguardar…':reset?'Enviar ligação':'Entrar'} <ArrowRight size={17}/></button>
    </form>}
    <button className="textbtn" type="button" disabled={busy} onClick={()=>{setReset(!reset);setSent(false);setError('')}}>{reset?'Voltar à entrada':'Esqueci-me da palavra-passe'}</button>
    <a className="backreading" href="/">Voltar à Massoco</a>
  </div>
}

export function ResetPassword(){
  const token=useRef('')
  const [stage,setStage]=useState<'loading'|'form'|'invalid'|'done'>('loading')
  const [busy,setBusy]=useState(false)
  const [error,setError]=useState('')
  useEffect(()=>{
    if(token.current)return
    const values=new URLSearchParams(location.hash.slice(1))
    history.replaceState(null,'','/admin/recuperar')
    if(values.get('type')==='recovery')token.current=values.get('access_token')||''
    setStage(token.current?'form':'invalid')
  },[])
  async function submit(e:FormEvent<HTMLFormElement>){
    e.preventDefault()
    if(busy)return
    const form=new FormData(e.currentTarget)
    const password=String(form.get('password'))
    if(password!==form.get('confirm'))return setError('As palavras-passe são diferentes.')
    setBusy(true);setError('')
    try{
      await requestSession({access:token.current,password},true)
      token.current=''
      setStage('done')
    }catch(e){setError((e as Error).message)}
    finally{setBusy(false)}
  }
  return <main className="wrap page">
    <div className="entry">
      <div className="entrymark"><KeyRound size={18}/> Massoco</div>
      <h1>Nova palavra-passe</h1>
      {stage==='loading'&&<p>A verificar a ligação…</p>}
      {stage==='invalid'&&<p role="alert">Ligação inválida. Peça uma nova ligação na entrada editorial.</p>}
      {stage==='done'&&<p role="status">Palavra-passe alterada. Volte a entrar com os novos dados.</p>}
      {stage==='form'&&<form className="edit login" method="post" onSubmit={submit}>
        <label>Nova palavra-passe<input type="password" name="password" required minLength={12} maxLength={128} autoComplete="new-password"/></label>
        <p className="hint">Use pelo menos 12 caracteres.</p>
        <label>Confirmar palavra-passe<input type="password" name="confirm" required minLength={12} maxLength={128} autoComplete="new-password"/></label>
        {error&&<p role="alert">{error}</p>}
        <button className="button" disabled={busy}>{busy?'A guardar…':'Guardar palavra-passe'}</button>
      </form>}
      <a className="backreading" href="/admin">Voltar à entrada editorial</a>
    </div>
  </main>
}
