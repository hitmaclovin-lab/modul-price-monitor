import fs from 'node:fs'
import path from 'node:path'
import {setTimeout as delay} from 'node:timers/promises'
import {execFileSync} from 'node:child_process'
const write=(file,body)=>{fs.mkdirSync(path.dirname(file),{recursive:true});fs.writeFileSync(file,body)}
const money=n=>n===null?'По запросу':n.toLocaleString('ru-RU')+' ₽'
const esc=s=>String(s).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;')
const minimum=v=>v.some(a=>a[2]!=null)?Math.min(...v.map(a=>a[2]??Infinity)):null
function readPrice(html){
 const value=html.replace(/<[^>]+>/g,' ').replace(/&(?:nbsp|thinsp|#160|#8239);/g,' ').replace(/\s+/g,' ').trim()
 if(/^стоимость по запросу$/i.test(value))return null
 const n=Number(value.match(/^(?:от )?([\d ]+) *(?:руб\.?|₽)$/i)?.[1].replaceAll(' ',''))
 if(!Number.isSafeInteger(n)||n<100000||n>100000000)throw Error('Не удалось прочитать цену')
 return n
}
export function parse(html,item){
 if(item.listingOnly){
  const card=html.split('class="element"').find(b=>b.includes('>'+item.source+'</a>'))
  const p=readPrice(card?.match(/class="price [^>]+>([\s\S]*?)<svg/)?.[1]||'')
  return p===null?[]:[['271','Базовая',p]]
 }
 const rows=new Map()
 for(const block of html.replace(/<!--[\s\S]*?-->/g,'').split(/код решения\s*[:№]?\s*/i).slice(1)){
  const code=block.match(/^[\wА-Яа-яЁё-]+/)?.[0]
  if(!code)continue
  for(const match of block.matchAll(/class="attribute-item_label col"><div class="title">([^<]+)<[^]*?class="price">([^]*?)<\/div>/g)){
   const label=match[1].trim()
   if(!/^(Т[её]плый контур|Под ключ( Плюс)?|Базовая|Стандарт( Плюс)?|Премиум( \+)?)$/i.test(label))continue
   const p=readPrice(match[2]),key=code+' '+label
   if(rows.has(key)&&rows.get(key)[2]!==p)throw Error('Конфликт цен')
   rows.set(key,[code,label,p])
  }
 }
 if(!rows.size)throw Error('Нет комплектаций')
 for(const [code,label,old] of item.variants){
  const found=rows.get(code+' '+label)
  if(!found || old && found[2] && Math.abs(found[2]/old-1)>.25)throw Error('Проверить '+code+' '+label)
 }
 return [...rows.values()]
}
const suppliers={lenkarkas:{name:'Ленкаркас',markup:0,parse}}
const css='body{margin:auto;padding:30px 5%;max-width:1180px;background:#faf9f5;color:#1b332b;font:16px/1.5 system-ui}a{color:inherit;text-underline-offset:4px}nav,header{display:flex;align-items:center;gap:20px;flex-wrap:wrap}header{justify-content:space-between;border-bottom:1px solid #ccd3cb;padding-bottom:20px}strong{font-size:25px;letter-spacing:.13em}h1{font-size:clamp(30px,4vw,48px);letter-spacing:-.04em;line-height:1.1}h2{font-size:19px;line-height:1.3;margin:10px 0}main{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,310px),1fr));gap:36px 22px;margin:26px 0}main a{text-decoration:none}img{width:100%;aspect-ratio:3/2;object-fit:cover;background:#e4e6df;border-radius:14px}small,p{color:#53675d}b{font-size:21px}table{width:100%;border-collapse:collapse;font-size:clamp(13px,2vw,16px)}td{border-bottom:1px solid #d5dad3;padding:12px 4px}td:last-child{text-align:right;white-space:nowrap}main a:hover h2{text-decoration:underline}'
const page=(title,body,desc=title)=>'<!doctype html><html lang="ru"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="robots" content="noindex,follow"><title>'+esc(title)+' | ДРЕВО</title><meta name="description" content="'+esc(desc)+'"><style>'+css+'</style><body>'+body+'</body></html>'
let links=''
for(const [id,s] of Object.entries(suppliers)){
 const db=JSON.parse(fs.readFileSync(id+'.json','utf8'))
 const markup=Number(process.env['MARKUP_'+id.toUpperCase()]??s.markup)
 if(!Number.isFinite(markup)||markup<0)throw Error('Наценка')
 const retail=p=>p===null?null:Math.round(p*(1+markup/100))
 const items=db.items
 if(!items.length||new Set(items.map(x=>x.id)).size!==items.length)throw Error('Дубли')
 const groups={house:'Дома для круглогодичного проживания',guest:'Гостевые и дачные дома',stationary:'Стационарные бани и дома-бани',mobile:'Мобильные бани',barrel:'Бани-бочки'}
 if(process.argv.includes('--refresh')){
   let ok=0,index=0
   async function refresh(){
    while(index<items.length){
     const m=items[index++]
     try{
       const res=await fetch(m.url,{signal:AbortSignal.timeout(14000),headers:{'User-Agent':'DrevoCatalog/1.0'},redirect:'error'})
       if(!res.ok)throw Error('HTTP '+res.status)
       m.variants=s.parse(await res.text(),m)
       m.price=minimum(m.variants)
       m.checked=new Date().toLocaleDateString('sv-SE',{timeZone:'Europe/Moscow'})
       ok++
     }catch(e){console.warn('::warning::'+m.id+' '+e.message+' — сохранены предыдущие цены')}
     await delay(1100)
    }
   }
   await Promise.all([refresh(),refresh()])
   console.log('Обновлено',ok,'из',items.length)
   if(ok===items.length)db.checked=items[0].checked
   write(id+'.json',JSON.stringify(db,null,2)+'\n')
 }
 const dir='_site/feeds/'+id+'/'
 const link='Фиды от '+(id==='lenkarkas'?'Ленкаркаса':s.name)
 links+='<h2><a href="'+id+'/">'+link+'</a></h2>'
 let xml='<?xml version="1.0" encoding="UTF-8"?>\n<catalog supplier="'+id+'" currency="RUB">\n'
 let rows='',nav=''
 for(const [group,caption] of Object.entries(groups)){
   const list=items.filter(m=>m.group===group)
   if(!list.length)continue
   nav+='<a href="#'+group+'">'+caption+' · '+list.length+'</a> '
   rows+='<tr><th id="'+group+'" colspan="2" style="text-align:left;padding-top:32px">'+caption+' · '+list.length+'</th></tr>'
   for(const m of list){
     if(m.price!==minimum(m.variants)||!/^lk-[a-z0-9-]+$/.test(m.id)||!m.url.startsWith('https://lenkarkas.ru/catalog/')||!m.photo.startsWith('https://lenkarkas.ru/img/'))throw Error(m.id)
     const date=m.checked||db.checked
     const href='https://drevo.spb.ru/project/'+m.id+'/'
     const tag=(k,v)=>'<'+k+'>'+esc(v)+'</'+k+'>'
     xml+='<offer id="'+m.id+'" category="'+group+'" checked="'+date+'">'+tag('name',m.title)+tag('sourceName',m.source)+tag('url',m.url)+tag('siteUrl',href)+tag('picture',m.photo)+tag('description',m.description)
     if(m.area)xml+=tag('area',m.area)
     for(const t of m.tags||[])xml+=tag('tag',t)
     for(const plan of m.plans||[])xml+=tag('plan',plan)
     if(m.listingOnly)xml+='<listingOnly/>'
     xml+=m.price==null?'<priceOnRequest/>':tag('priceFrom',retail(m.price))
     let options=''
     for(const [code,label,p] of m.variants){
       if(p!==null&&(!Number.isSafeInteger(p)||p<=0))throw Error(m.id)
       options+='<div>'+esc(code)+' · '+esc(label)+' — '+money(retail(p))+'</div>'
       xml+='<variant code="'+esc(code)+'" name="'+esc(label)+'">'+(p===null?'<priceOnRequest/>':tag('sourcePrice',p)+tag('price',retail(p)))+'</variant>'
     }
     xml+='</offer>\n'
     rows+='<tr data-id="'+m.id+'"><td><a href="'+href+'">'+esc(m.title)+'</a><br><small><a href="'+esc(m.url)+'">'+esc(m.source)+'</a> · '+date+'</small>'+(m.listingOnly?'<br><small>Только в списке поставщика. Фото совпадает с 500+, комплектацию уточнить.</small>':'')+(options?'<details><summary style="cursor:pointer">Комплектации и цены ('+m.variants.length+')</summary>'+options+'</details>':'')+'</td><td>'+(m.price?'от ':'')+money(retail(m.price))+'</td></tr>'
   }
 }
 xml+='</catalog>\n'
 if(xml.split('<offer ').length-1!==items.length)throw Error('Пропущена группа')
 write(id+'.xml',xml)
 write(dir+id+'.xml',xml)
 const priced=items.filter(m=>m.price).length
 write(dir+'index.html',page(link,'<a href="../../">Цены конкурентов</a> · <a href="../">Фиды</a><h1>'+link+'</h1><nav><a href="'+id+'.xml">Открыть XML-фид</a><a href="'+id+'.xml" download>Скачать XML</a></nav><p>Всего '+items.length+' · С ценой '+priced+' · По запросу '+(items.length-priced)+'</p><p>Под названием — оригинал и дата проверки.</p><nav>'+nav+'</nav><table>'+rows+'</table>'))
}
write('_site/feeds/index.html',page('Фиды','<a href="../">Мониторинг цен</a><h1>Фиды</h1>'+links))
if(fs.existsSync('publish.py'))execFileSync('python3',['publish.py'],{stdio:'inherit'})
