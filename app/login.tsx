"use client"
import {useState,type FormEvent} from 'react'

async function requestSession(data:Record<string,string|boolean>) {
  const res=await fetch('/api/sessao',{method:'POST',headers:{'Content-Type':'application/json','X-Massoco':'editar'},body:JSON.stringify(data)})
  if(!res.ok)throw Error(res.status===401?'Verifique o email e a palavra-passe da conta editorial.':'Serviço de autenticação indisponível. Tente novamente.')
}
export async function logout() {
  await requestSession({logout:true})
  window.history.replaceState(null,'','/')
  window.location.reload()
}
export function Login(){
  const [busy,setBusy]=useState(false)
  const [error,setError]=useState('')
  async function submit(e:FormEvent<HTMLFormElement>) {
    e.preventDefault()
    const form=new FormData(e.currentTarget)
    setBusy(true)
    setError('')
    try{
      await requestSession({email:String(form.get('email')),password:String(form.get('password'))})
      window.location.reload()
    }catch(error){
      setError((error as Error).message)
      setBusy(false)
    }
  }
  return <form className="edit login" method="post" onSubmit={submit}>
    <label>Email<input name="email" type="email" autoComplete="username" required/></label>
    <label>Palavra-passe<input name="password" type="password" autoComplete="current-password" required/></label>
    {error&&<p role="alert">{error}</p>}
    <div className="access-links">
      <a className="button outline" href="#/acervo">Ler artigos</a>
      <button className="button" disabled={busy}>{busy?'A entrar…':'Entrar'}</button>
    </div>
  </form>
}
