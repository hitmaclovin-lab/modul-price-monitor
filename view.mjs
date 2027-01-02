export function ui(data,root,offline){
 const {models,types,features,sections,pages,seasons,styles,styleNames}=data
 const esc=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'})[c])
 const url=p=>root+p.slice(1)+(offline&&p.endsWith('/')?'index.html':'')
 const link=(p,t,cls='')=>`<a class="${cls}" href="${url(p)}">${t}</a>`
 const num=n=>Number(n).toLocaleString('ru-RU'), money=n=>num(n)+' ₽'
 const count=n=>num(n)+' '+(n%100>=11&&n%100<=14?'проектов':n%10===1?'проект':[2,3,4].includes(n%10)?'проекта':'проектов')
 const dimensions=m=>m.fact||m.size.replace('x',' × ').replaceAll('.',',')+' м'
 const icons={
  phone:'M21 16.5v3a2 2 0 0 1-2.2 2A19 19 0 0 1 2.5 5.2 2 2 0 0 1 4.5 3h3a2 2 0 0 1 2 1.7c.1 1 .4 1.9.7 2.8a2 2 0 0 1-.4 2.1l-1.3 1.3a15 15 0 0 0 4.7 4.7l1.3-1.3a2 2 0 0 1 2.1-.4c.9.3 1.8.6 2.8.7a2 2 0 0 1 1.6 1.9Z',
  grid:'M3 3h7v7H3z M14 3h7v7h-7z M3 14h7v7H3z M14 14h7v7h-7z',
  search:'M18 10.5a7.5 7.5 0 1 1-15 0 7.5 7.5 0 0 1 15 0ZM16 16l5 5',
  pin:'M20 10c0 5-8 12-8 12S4 15 4 10a8 8 0 0 1 16 0ZM15 10a3 3 0 1 1-6 0 3 3 0 0 1 6 0Z',
  arrow:'M4 12h16m-7-7 7 7-7 7',diag:'M5 19 19 5M6 5h13v13',close:'M5 5l14 14M5 19 19 5',
  down:'M6 9l6 6 6-6',filter:'M3 7h3m4 0h11M3 17h11m4 0h3M10 7a2 2 0 1 1-4 0 2 2 0 1 1 4 0ZM18 17a2 2 0 1 1-4 0 2 2 0 1 1 4 0Z',
  sort:'M8 20V4m-4 4 4-4 4 4m4-4v16m-4-4 4 4 4-4',check:'m4 12 5 5L20 6',back:'M20 12H4m7-7-7 7 7 7',menu:'M3 6h18M3 12h18M3 18h18'
 }
 const icon=k=>`<svg class="ico ${k}" width="21" height="21" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="${icons[k]}"/></svg>`
 function picture(pic,alt='',style='card',eager=false){
   if(pic.startsWith("https://lenkarkas.ru/img/"))return `<picture><img width="720" height="480" loading="${eager?"eager":"lazy"}" src="${esc(pic)}" alt="${esc(alt)}"></picture>`
   const w=data.widths[pic]
   const sizes=style==='full'?'(max-width:760px) 100vw, 680px':style==='section'?'(max-width:760px) 52vw, (max-width:1200px) 21vw, 270px':style==='rail'?'(max-width:560px) 80vw, (max-width:760px) 42vw, (max-width:959px) 34vw, (max-width:1460px) 24vw, 344px':'(max-width:760px) 48vw, (max-width:1000px) 32vw, 320px'
   const src=root+'assets/pics/'+pic+'-'
   return `<picture><source type="image/avif" srcset="${src}320.avif 320w, ${src}${w}.avif ${w}w" sizes="${sizes}"><img width="${w}" height="${w*2/3}" alt="${esc(alt)}" src="${src}${w}.webp" srcset="${src}320.webp 320w, ${src}${w}.webp ${w}w" sizes="${sizes}" ${eager?'loading="eager"':'loading="lazy"'} ${eager==='high'?'fetchpriority="high"':''} decoding="async"></picture>`
 }
 const kind=m=>types.find(t=>t.type===m.type)
 const styleOf=m=>Object.keys(styles).find(s=>m.tags.includes(s))
 const name=m=>m.title||(styleNames[styleOf(m)]||kind(m).one)+' «'+m.name+'»'
 function card(m,i=4,placement){
   const rail=placement==='rail'
   const extra=m.title?"":m.params.capacity?m.params.capacity+' '+(m.params.capacity>4?'мест':'места'):m.params.bedrooms?m.params.bedrooms+' '+(m.params.bedrooms===1?'спальня':'спальни'):m.params.rooms?m.params.rooms+' '+(m.params.rooms===1?'комната':'комнаты'):m.cat==='doma'?(m.tags.includes('winter')?'Утеплённый':m.tags.includes('summer')?'Летний':''):m.tags.includes('turnkey')?'С монтажом':''
   return `<article class="card"><a href="${url(m.path)}"><div class="visual">${picture(m.pic,name(m),rail?'rail':'card',i<4)}</div><div class="meta">${dimensions(m)}${extra?' · '+extra:''}</div><h3>${name(m)}</h3><b>${m.price?(m.title?"от ":"")+money(m.price):"Цена по запросу"}</b></a></article>`
 }
 const norm=s=>String(s).toLowerCase().replaceAll('ё','е').replace(/[aа][\s‐‑–-]?(?:frame|фрейм)/g,'а-фрейм').replace(/(\d)\s*[xх×*]\s*(?=\d)/g,'$1x').replaceAll(',','.').replace(/[«»]/g,'').trim()
 const aliases={aframe:'а-фреймы шалаш треугольный треугольные',fachwerk:'фахверки фахверковые фахверковый fachwerk',barn:'барнхаусы в стиле барнхаус barnhouse',winter:'утеплённый утеплённые зимние для зимы',summer:'летние летний для дачи',glazed:'застеклённые застекленная с остеклением веранды',floor:'неостеклённые без остекления'}
 const keywords=m=>[name(m),m.fact,m.size,kind(m).label,sections.find(s=>s.cat===m.cat).label,aliases[m.type],...m.tags.flatMap(t=>[features[t],aliases[t]]),m.type==='wood'?'дровенники дровяники дровник':'',m.cat==='doma'?'домик домики дачный дачные садовые загородный загородные для дачи':'',m.cat==='hozbloki'?'хозпостройки хозяйственные постройки':'',m.type==='cover'?'для автомобиля машины':'',m.cat==='bani'||m.type==='tub'?'уличная уличные для бани':'',m.tags.includes('turnkey')?'с монтажом с установкой':''].join(' ')
 const matches=(m,f)=> (!f.cat||m.cat===f.cat)&&(!f.type||f.type===m.type||f.type==='summer'&&m.tags.includes('guest'))&&(!f.size||m.size===f.size)&&
 (!f.deck||['floor','glazed'].includes(m.type))&&(!f.style||m.tags.includes(f.style))&&(!f.season||m.tags.includes(f.season))&&
 (!f.tag||m.tags.includes(f.tag))&&(!f.max||m.price>0&&m.price<=Number(f.max))&&(!f.min||m.price>=Number(f.min))&&
 (!f.area||m.area>0&&m.area<=Number(f.area))&&(!f.method||['module','modhouse'].includes(m.type))&&
 (!f.rooms||m.params.rooms===Number(f.rooms))&&(!f.bedrooms||m.params.bedrooms===Number(f.bedrooms))&&
 (!f.q||norm(f.q).split(/\s+/).every(word=>norm(keywords(m)).includes(word)))
 const select=f=>{
  const selected=models.filter(m=>matches(m,f))
  if(f.catalogOrder){
   const rank=m=>['floor','glazed'].includes(m.type)?0:1
   selected.sort((a,b)=>rank(a)-rank(b))
  }
  return selected
 }
 const pageFor=f=>pages.find(p=>Object.keys({...f,...p.filter}).every(k=>f[k]===p.filter[k]))
 function heading(f){
  const found=pageFor(f)
  if(found) return found.h1||found.label
  const label=types.find(t=>t.type===f.type)?.label||sections.find(s=>s.cat===f.cat)?.label||'Все проекты'
  const house=f.style||f.season
  const title=house?[seasons[f.season],styles[f.style]||label].filter(Boolean).map((w,i)=>i&&f.style!=='aframe'?w.toLowerCase():w).join(' '):label
  return [f.q?'Поиск «'+f.q+'»':title,f.q&&(f.type||f.cat)?title:'',f.method?'Модульные':'',f.tag?features[f.tag]:'',f.size?.replace('x','×').replaceAll('.',','),f.min?'от '+money(f.min):'',f.max?'до '+money(f.max):'',f.area?'до '+num(f.area)+' м²':''].filter(Boolean).join(' · ')
 }
 return {url,link,icon,esc,card,picture,matches,select,pageFor,heading,num,money,count,name,dimensions,kind,norm}
}

