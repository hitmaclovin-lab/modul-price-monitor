const $=(s,el=document)=>el.querySelector(s)
const $$=(s,el=document)=>[...el.querySelectorAll(s)]
const {path:route,root,mode,offline}=document.body.dataset
const {models,sections,types,features,pages,seasons,styles,terraceTypes}=DATA
const {url,link,icon,esc,card,select,pageFor,heading,num,money,count,name,dimensions,norm}=ui(DATA,root,offline==='true')
const menu=$('#menu'),panel=$('#panel')
const base=pages.find(p=>p.path===route)||pages[0]
function initShelf(rail){
 const controls=$('.railNav',rail.closest('.shelf'))
 const [prev,next]=$$('button',controls)
 const items=$$('.card',rail)
 const span=()=>items.length<2?0:items[1].offsetLeft-items[0].offsetLeft
 const behavior=()=>matchMedia('(prefers-reduced-motion: reduce)').matches?'instant':'smooth'
 function update(){
  const end=rail.scrollWidth-rail.clientWidth
  controls.hidden=end<2
  prev.disabled=rail.scrollLeft<2
  next.disabled=rail.scrollLeft>=end-2
 }
 function move(n){
  rail.scrollBy({left:n*span(),behavior:behavior()})
 }
 for(const b of [prev,next])b.addEventListener('click',()=>move(Number(b.dataset.move)))
 rail.addEventListener('keydown',e=>{
  if(e.target!==rail||!['ArrowLeft','ArrowRight','Home','End'].includes(e.key))return
  e.preventDefault()
  move(({ArrowLeft:-1,ArrowRight:1,Home:-items.length,End:items.length})[e.key])
 })
 // На сенсорном экране и трекпаде прокрутку выполняет браузер.
 let drag,blockClick=false
 rail.addEventListener('dragstart',e=>e.preventDefault())
 rail.addEventListener('pointerdown',e=>{
  blockClick=false
  if(e.pointerType!=='mouse'||e.button!==0||e.target.closest('button'))return
  drag={id:e.pointerId,x:e.clientX,left:rail.scrollLeft}
 })
 rail.addEventListener('pointermove',e=>{
  if(!drag||drag.id!==e.pointerId||!(e.buttons&1))return
  const delta=drag.x-e.clientX
  if(!blockClick){
   if(Math.abs(delta)<6)return
   blockClick=true
   rail.setPointerCapture(e.pointerId)
   rail.classList.add('dragging')
  }
  rail.scrollLeft=drag.left+delta
 })
 function finish(e){
  if(!drag||drag.id!==e.pointerId)return
  const start=drag.left
  drag=null
  if(!blockClick)return
  const width=span(),diff=rail.scrollLeft-start
  const steps=Math.abs(diff)>26?Math.sign(diff)*Math.max(1,Math.round(Math.abs(diff)/width)):0
  rail.classList.remove('dragging')
  rail.scrollTo({left:start+steps*width,behavior:behavior()})
 }
 for(const type of ['pointerup','pointercancel','lostpointercapture'])rail.addEventListener(type,finish)
 rail.addEventListener('click',e=>{
  if(blockClick&&e.detail){e.preventDefault();e.stopPropagation();blockClick=false}
 },true)
 rail.addEventListener('scroll',update,{passive:true})
 new ResizeObserver(update).observe(rail)
 rail.classList.add('ready')
 update()
}
$$('.rail').forEach(initShelf)
let previous
function show(k,title,body,foot=''){
 menu.open=false
 panel.dataset.kind=k
 panel.innerHTML=`<div class="dh"><h2 id="dialogTitle">${title}</h2><button class="round" data-close aria-label="Закрыть">${icon('close')}</button></div><div class="db">${body}</div>${foot?'<div class="df">'+foot+'</div>':''}`
 if(!panel.open){previous=document.activeElement;panel.showModal()}
 document.documentElement.classList.add('locked')
}
panel.addEventListener('close',()=>{
 document.documentElement.classList.remove('locked')
 previous?.focus({preventScroll:true})
})
panel.addEventListener('click',e=>{if(e.target===panel)panel.close()})
document.addEventListener('keydown',e=>{if(e.key==='Escape'&&menu.open){menu.open=false;$('summary',menu).focus()}})
/* listing */
function search(){
 show('search','Поиск по каталогу','<form id="searchBox"><input autofocus type="search" name="q" maxlength="64" aria-label="Запрос" placeholder="Баня, пергола или 6×3"><button class="btn">Найти</button></form><div id="hits" aria-live="polite"></div>')
 const form=$('#searchBox'),q=form.elements.q
 const common={
  aframe:['а-фрейм','а-фреймы','дом а-фрейм','дома шалаши','треугольные дома'],
  fachwerk:['фахверк','фахверки','фахверковый дом','дома фахверк','fachwerk'],
  barn:['барнхаус','барнхаусы','дом барнхаус','дома барнхаус','barnhouse'],
  winter:['утеплённые','утеплённые дома','утеплённые дачные дома'],
  summer:['летние','летние дома','летние домики'],
  glazed:['остеклённые террасы','застеклённые террасы','террасы с остеклением','остеклённые веранды'],
  floor:['открытые террасы','неостеклённые террасы','террасы без остекления']
 }
 function keywordPage(phrase){
  return pages.find(({filter:f})=>Object.keys(f).length===2&&common[f.style||f.season||(f.cat==='terrasy'&&f.type)]?.some(s=>norm(s)===phrase))
 }
 function suggested(phrase){
  const first=keywordPage(phrase)
  return [first,...pages.filter(p=>p!==first&&norm(p.label).includes(phrase))].filter(Boolean)
 }
 function update(){
  const phrase=norm(q.value)
  const matches=suggested(phrase).filter(p=>!sections.some(s=>s.path===p.path)).slice(0,5)
  const list=phrase?select({q:phrase}):[]
  const byCategory=sections.map(s=>[s,list.filter(m=>m.cat===s.cat).length]).filter(([,n])=>n)
  const results=byCategory.map(([s,n])=>`<a href="${url(s.path)}#q=${encodeURIComponent(phrase)}">${esc(s.label)} · ${count(n)}</a>`).join('')
  $('#hits').innerHTML=`<div class="maplinks">${(phrase?matches:sections).map(p=>link(p.path,p.label)).join('')}</div>`+(phrase?(list.length?'<div class="maplinks">'+results+'</div>':matches.length?'':'<p>Ничего не найдено. Попробуйте другое название или размер.</p>'):'')
 }
 form.oninput=update
 form.onsubmit=e=>{
   e.preventDefault()
   const v=norm(q.value)
   const matched=v?suggested(v):[]
   const exact=keywordPage(v)||matched.find(p=>norm(p.label)===v)||(!select({q:v}).length&&matched[0])
   const hits=select({q:v})
   const cats=new Set(hits.map(m=>m.cat))
   if(exact||!v||cats.size===1){
    panel.close()
    location.href=exact?url(exact.path):!v?url('/'):url(sections.find(s=>s.cat===hits[0].cat).path)+'#q='+encodeURIComponent(v)
   }else update()
 }
 update();q.focus()
}
document.addEventListener('click',e=>{
 if(!menu.contains(e.target)||e.target.closest('[data-close-menu]'))menu.open=false
 const node=e.target.closest('button')
 if(!node)return
 const d=node.dataset
 if('plan' in d){
  const img=$('img',node)
  show('plan','Планировка','<img class="planFull" src="'+esc(img.getAttribute('src'))+'" alt="'+esc(img.alt)+'">')
  return
 }
 if(d.open==='search'){menu.open=false;$('summary',menu).focus({preventScroll:true});search()}
 if('close' in d)panel.close()
})

