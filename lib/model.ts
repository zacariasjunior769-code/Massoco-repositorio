export const topics = ["Comunicação","Cultura","Sociedade"] as const;
export const covers: Record<string,string> = {
  maputo:"Maputo e a baía", microfone:"Microfone", capulana:"Capulana", rua:"Rua de Luanda",
  radio:"Rádio", barco:"Barco de papel", escrita:"Caderno"
};
export type Article = {
  id:string; revision:number; title:string; summary:string; author:string; country:string;
  topic:typeof topics[number]; cover:string; date:string; body:string;
  demo:boolean; featured:boolean; status:"draft"|"published"|"deleted";
};
export const asText=(s:string)=>s.normalize("NFD").replace(/[\u0300-\u036f]/g,"").toLowerCase().trim();
export function search(list:Article[],query="",topic="",author=""){
  const terms=asText(query).split(/\s+/).filter(Boolean);
  return list.filter(a=>{
    if((topic && topic!==a.topic)||(author && author!==a.author))return false;
    const hay=asText([a.title,a.author,a.country,a.topic,a.summary,a.body].join(" "));
    return terms.every(t=>hay.includes(t))
  })
}
export function latest(list:Article[]){
  return list.filter(a=>a.status==="published").sort((a,b)=>b.date.localeCompare(a.date)||Number(a.demo)-Number(b.demo));
}
export function updated(base:Article[],changes:Article[]){
  const map=new Map(base.map(a=>[a.id,a]));
  changes.forEach(a=>map.set(a.id,a));
  return [...map.values()].filter(a=>a.status!=="deleted");
}
export function coverSrc(cover:string){return Object.hasOwn(covers,cover)?'/artes/'+cover+'.webp':'/api/capa?id='+encodeURIComponent(cover)}
export function newArticle():Article {
  const d=new Date();
  return {id:crypto.randomUUID(),title:"",author:"",country:"",date:new Date(d.getTime()-d.getTimezoneOffset()*60000).toISOString().slice(0,10),summary:"",body:"",topic:topics[0],status:"draft",featured:false,cover:"escrita",demo:false,revision:0};
}
