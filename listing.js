function initListing(){
 const node=$('#facets')
 if(!node)return
 const initial=select(base.filter)
 const controls=facets(base.filter.cat,initial,esc)
 const grid=$('#products'),sort=$('#sort'),clear=$('#reset')
 const lead=$('#lead',grid)
 const toggle=$('#filterToggle'),drawer=$('#filterPanel'),show=$('#showProjects')
 function expand(open){
  drawer.hidden=!open
  toggle.setAttribute('aria-expanded',String(open))
  if(!open){
   toggle.focus({preventScroll:true})
   if(toggle.getBoundingClientRect().top<0)$('#results').scrollIntoView({block:'start'})
  }
 }
 if(toggle){
  toggle.addEventListener('click',()=>expand(drawer.hidden))
  show.addEventListener('click',()=>expand(false))
  drawer.addEventListener('keydown',e=>{if(e.key==='Escape')expand(false)})
 }
 // Match keyboard order to the actual row on every screen.
 const widths=[matchMedia('(min-width:761px)'),matchMedia('(min-width:1001px)')]
 function placeForm(){
  const cards=$$('.card',grid)
  const columns=widths[1].matches?4:widths[0].matches?3:2
  const previous=cards[Math.min(cards.length,columns)-1]
  if(previous&&previous.nextElementSibling!==lead)previous.after(lead)
 }
 for(const mq of widths)mq.addEventListener('change',placeForm)
 placeForm()
 const params=()=>new URLSearchParams(location.hash.slice(1))
 const sorts={cheap:(a,b)=>(a.price??Infinity)-(b.price??Infinity),expensive:(a,b)=>(b.price??-1)-(a.price??-1),small:(a,b)=>(a.area||Infinity)-(b.area||Infinity)}
 function render(){
  const p=params()
  let results=controls.filter(p)
  const query=p.get('q')?.trim().slice(0,64)
  const found=query?new Set(select({cat:base.filter.cat,q:query})):null
  if(found){
   results=results.filter(item=>found.has(item))
  }
  const queryChip=$('#queryChip')
  queryChip.hidden=!query
  queryChip.textContent=query?'«'+query+'» ×':''
  sort.value=Object.hasOwn(sorts,p.get('sort'))?p.get('sort'):''
  if(sort.value)results.sort(sorts[sort.value])
  for(const group of $$('.facet',node)){
   const key=group.dataset.group
   for(const button of $$('[data-option]',group)){
    const selected=p.get(key)===button.dataset.option
    button.setAttribute('aria-pressed',String(selected))
    const next=new URLSearchParams(p)
    next.set(key,button.dataset.option)
    button.disabled=!selected&&!controls.filter(next).some(item=>!found||found.has(item))
    button.title=button.disabled?'Нет проектов с таким сочетанием параметров':''
   }
  }
  const active=$$('[aria-pressed=true]',node).length
  if(toggle){
   const badge=$('#filterCount')
   badge.hidden=!active
   badge.textContent=active?String(active):''
   toggle.classList.toggle('selected',active>0)
  }
  clear.hidden=!active&&!query
  show.textContent='Показать '+count(results.length)
  $('#amount').textContent=count(results.length)
  const template=document.createElement('template')
  template.innerHTML=results.length?results.map(card).join(''):'<div class="no-hits">Нет проектов с такими параметрами. <button type="button" data-reset>Сбросить фильтры</button></div>'
  grid.replaceChildren(template.content,lead)
  placeForm()
 }
 function change(p){
  const value=p.toString()
  const path=location.href.split('#')[0]+(value?'#'+value:'')
  try{history.pushState(null,'',path)}catch{location.hash=value}
  render()
 }
 node.addEventListener('click',e=>{
  const button=e.target.closest('[data-option]')
  if(!button)return
  const key=button.closest('[data-group]').dataset.group
  const p=params(),value=button.dataset.option
  if(p.get(key)===value)p.delete(key)
  else p.set(key,value)
  change(p)
 })
 $('#queryChip').onclick=()=>{const p=params();p.delete('q');change(p)}
 $('#resultsList').addEventListener('click',e=>{
  if(e.target.closest('[data-reset]')){
   const p=new URLSearchParams()
   if(sort.value)p.set('sort',sort.value)
   change(p)
   if(!drawer.hidden)show.focus({preventScroll:true})
  }
 })
 sort.onchange=()=>{
  const p=params()
  if(sort.value)p.set('sort',sort.value)
  else p.delete('sort')
  change(p)
 }
 window.addEventListener('prices-updated',render)
 window.addEventListener('hashchange',render)
 window.addEventListener('pageshow',()=>{if(sort.value||location.hash)render()})
 if(location.hash)render()
}
initListing()
const footerLayout=matchMedia('(min-width:900px)')
function arrangeFooter(){for(const item of $$('.footer-group'))item.open=footerLayout.matches}
arrangeFooter()
footerLayout.addEventListener('change',arrangeFooter)
for(const form of $$('[data-lead]')){
 const tel=form.elements.phone,status=$('[role=status]',form)
 tel.oninput=()=>{tel.setCustomValidity('');status.hidden=true}
 form.addEventListener('submit',event=>{
  event.preventDefault()
  const phone=tel.value.replace(/\D/g,'')
  if(!/^\+?[0-9() .-]+$/.test(tel.value.trim())||!/^(?:[78])?\d{10}$/.test(phone)){
   tel.setCustomValidity('Проверьте номер телефона')
   tel.reportValidity()
   return
  }
  status.hidden=false
  status.textContent='Отправка пока недоступна. Номер отдела продаж указан в шапке сайта.'
 })
}

function initLeadSheet(){
 const bar=$('#leadBar')||$('#homeLead'),sheet=$('#leadSheet')
 if(!bar||!sheet)return
 const slot=$('#lead'),form=$('[data-lead]',slot),phone=form.elements.phone
 const mobile=matchMedia('(max-width: 820px), (pointer: coarse) and (max-width: 1024px)')
 const viewport=window.visualViewport
 function fit(){
  if(!sheet.open||!viewport)return
  sheet.style.setProperty('--visible',viewport.height+'px')
  sheet.style.bottom=Math.max(0,innerHeight-viewport.height-viewport.offsetTop)+'px'
 }
 function layout(){
  if(sheet.open)sheet.close()
  slot.hidden=mobile.matches
  bar.hidden=!mobile.matches
  document.documentElement.classList.toggle('hasLeadBar',mobile.matches&&mode!=='home')
  ;(mobile.matches?sheet:slot).append(form)
 }
 layout()
 mobile.addEventListener('change',layout)
 $('button',bar).onclick=()=>{
  menu.open=false
  document.documentElement.classList.add('locked')
  sheet.showModal()
  fit()
  phone.focus({preventScroll:true})
  viewport?.addEventListener('resize',fit)
  viewport?.addEventListener('scroll',fit)
 }
 $('.sheetClose',sheet).onclick=()=>sheet.close()
 sheet.onclick=e=>{
  if(e.target!==sheet)return
  const box=sheet.getBoundingClientRect()
  if(e.clientY<box.top||e.clientX<box.left||e.clientX>box.right||e.clientY>box.bottom)sheet.close()
 }
 sheet.addEventListener('close',()=>{
  viewport?.removeEventListener('resize',fit)
  viewport?.removeEventListener('scroll',fit)
  if(!panel.open)document.documentElement.classList.remove('locked')
  if(!bar.hidden)$('button',bar).focus({preventScroll:true})
 })
}
initLeadSheet()
