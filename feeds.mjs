import fs from 'node:fs'
import path from 'node:path'
import {setTimeout as delay} from 'node:timers/promises'
const write=(file,body)=>{fs.mkdirSync(path.dirname(file),{recursive:true});fs.writeFileSync(file,body)}
const money=n=>n.toLocaleString('ru-RU')+' ₽'
const esc=s=>String(s).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;')
function parse(html,item){
 const plain=html.replace(/<(script|style)\b[^>]*>[\s\S]*?<\/\1>/gi,' ').replace(/<[^>]*>/g,' ').replace(/&(?:nbsp|thinsp|#160|#8239);/gi,' ').replace(/\s+/g,' ')
 const chunks=plain.split(/код решения\s*[:№]?\s*/i).slice(1)
 const values=[]
 for(const section of chunks){
   const code=section.match(/^[\wА-Яа-я-]+/)?.[0]
   const matches=section.matchAll(/(\d[\d ]{4,})\s*(?:руб\.?|₽)|стоимость по запросу/gi)
   let offset=0
   for(const hit of matches){
     const intro=section.slice(offset,hit.index)
     offset=hit.index+hit[0].length
     const label=intro.match(/Стандарт Плюс|Стандарт|Базовая|Премиум\s*\+?/i)?.[0].trim()
     if(!label||label.includes('+'))break
     if(!hit[1])continue
     const price=Number(hit[1].replaceAll(' ',''))
     if(price<100000)break
     values.push([code,label,price])
   }
 }
 return item.variants.map(([code,label,old])=>{
   const found=values.filter(v=>v[0]===code&&v[1]===label)
   const prices=[...new Set(found.map(v=>v[2]))]
   if(prices.length!==1||Math.abs(prices[0]/old-1)>.25)throw Error('Проверить '+code+' '+label)
   return [code,label,prices[0]]
 })
}
const suppliers={lenkarkas:{name:'Ленкаркас',markup:0,parse}}
const css='body{margin:auto;padding:30px 5%;max-width:1180px;background:#faf9f5;color:#1b332b;font:16px/1.5 system-ui}a{color:inherit;text-underline-offset:4px}nav,header{display:flex;align-items:center;gap:20px;flex-wrap:wrap}header{justify-content:space-between;border-bottom:1px solid #ccd3cb;padding-bottom:20px}strong{font-size:25px;letter-spacing:.13em}h1{font-size:clamp(30px,4vw,48px);letter-spacing:-.04em;line-height:1.1}h2{font-size:19px;line-height:1.3;margin:10px 0}main{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,310px),1fr));gap:36px 22px;margin:26px 0}main a{text-decoration:none}img{width:100%;aspect-ratio:3/2;object-fit:cover;background:#e4e6df;border-radius:14px}small,p{color:#53675d}b{font-size:21px}table{width:100%;border-collapse:collapse;font-size:clamp(13px,2vw,16px)}td{border-bottom:1px solid #d5dad3;padding:12px 4px}td:last-child{text-align:right;white-space:nowrap}main a:hover h2{text-decoration:underline}'
const page=(title,body,desc=title)=>'<!doctype html><html lang="ru"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="robots" content="noindex,follow"><title>'+esc(title)+' | ДРЕВО</title><meta name="description" content="'+esc(desc)+'"><style>'+css+'</style><body>'+body+'</body></html>'
let links=''
for(const [id,s] of Object.entries(suppliers)){
 const db=JSON.parse(fs.readFileSync(id+'.json','utf8'))
 const markup=Number(process.env['MARKUP_'+id.toUpperCase()]??s.markup)
 if(!Number.isFinite(markup)||markup<0)throw Error('Наценка')
 const retail=p=>Math.round(p*(1+markup/100))
 const items=db.items
 if(!items.length||new Set(items.map(x=>x.id)).size!==items.length)throw Error('Дубли')
 if(process.argv.includes('--refresh')){
   let ok=0
   for(const m of items){
     try{
       const res=await fetch(m.url,{signal:AbortSignal.timeout(12000),headers:{'User-Agent':'DrevoCatalog/1.0'}})
       if(!res.ok)throw Error('HTTP '+res.status)
       m.variants=s.parse(await res.text(),m)
       m.price=Math.min(...m.variants.map(v=>v[2]))
       m.checked=new Date().toISOString().slice(0,10)
       ok++
     }catch(e){console.warn('::warning::'+m.id+' '+e.message+' — сохранены предыдущие цены')}
     await delay(700)
   }
   console.log('Обновлено',ok,'из',items.length)
   write(id+'.json',JSON.stringify(db,null,2)+'\n')
 }
 const dir='_site/feeds/'+id+'/'
 const link='Фиды от '+(id==='lenkarkas'?'Ленкаркаса':s.name)
 links+='<h2><a href="'+id+'/">'+link+'</a></h2>'
 const header='<header><strong>ДРЕВО</strong><a href="../">Все бани</a></header>'
 let xml='<?xml version="1.0" encoding="UTF-8"?>\n<catalog supplier="'+id+'" currency="RUB">\n'
 let cards='',rows=''
 for(const m of items){
   const date=m.checked||db.checked
   if(m.price!==Math.min(...m.variants.map(v=>v[2]))||!m.price)throw Error(m.id)
   const price=money(retail(m.price))
   const photo='<img loading="lazy" src="'+esc(m.photo)+'" alt="'+esc(m.title)+'">'
   xml+='<offer id="'+m.id+'" category="'+m.group+'" checked="'+date+'"><name>'+esc(m.title)+'</name><sourceName>'+esc(m.source)+'</sourceName><url>'+esc(m.url)+'</url><picture>'+esc(m.photo)+'</picture><description>'+esc(m.description)+'</description><priceFrom>'+retail(m.price)+'</priceFrom>'
   let table=''
   for(const [code,label,p] of m.variants){
     xml+='<variant code="'+esc(code)+'" name="'+esc(label)+'"><sourcePrice>'+p+'</sourcePrice><price>'+retail(p)+'</price></variant>'
     table+='<tr><td>'+esc(code)+'</td><td>'+esc(label)+'</td><td>'+money(retail(p))+'</td></tr>'
   }
   xml+='</offer>\n'
   cards+='<a data-type="'+m.group+'" href="'+m.id+'/">'+photo+'<h2>'+esc(m.title)+'</h2><b>от '+price+'</b></a>'
   rows+='<tr><td><a href="bani/'+m.id+'/">'+esc(m.title)+'</a><br><small><a href="'+m.url+'">'+esc(m.source)+'</a> · '+date+'</small></td><td>от '+price+'</td></tr>'
   write(dir+'bani/'+m.id+'/index.html',page(m.title+' — от '+price+' в СПб',header+'<main><div>'+photo+'<small>Фото <a href="'+m.url+'">'+s.name+'</a></small></div><div><h1>'+esc(m.title)+'</h1><b>от '+price+'</b><p>'+esc(m.description[0].toUpperCase()+m.description.slice(1))+'</p><h2>Планировки и цены</h2><table>'+table+'</table></div></main>',m.title+'. Варианты комплектации от '+price+'. Доставка по Санкт-Петербургу и Ленинградской области.'))
 }
 xml+='</catalog>\n'
 write(id+'.xml',xml)
 write(dir+id+'.xml',xml)
 write(dir+'index.html',page(link,'<a href="../">Фиды</a><h1>'+link+'</h1><nav><a href="bani/">Открыть витрину ДРЕВО</a><a href="'+id+'.xml">XML</a></nav><p>'+items.length+' моделей. Под названием указаны оригинал и дата проверки.</p><table>'+rows+'</table>'))
 write(dir+'bani/index.html',page('Мобильные бани и бани-бочки в СПб','<header><strong>ДРЕВО</strong>Санкт-Петербург и Ленобласть</header><h1>Бани</h1><nav><a href="#all">Все бани</a><a href="#mobile">Мобильные и модульные</a><a href="#barrel">Бани-бочки</a></nav><main>'+cards+'</main><small>Фото <a href="'+items[0].url+'">'+s.name+'</a></small><script>function show(){for(const a of document.querySelectorAll("main a"))a.hidden=["#mobile","#barrel"].includes(location.hash)&&location.hash!=="#"+a.dataset.type}onhashchange=show;show()</script>'))
}
write('_site/feeds/index.html',page('Фиды','<a href="../">Мониторинг цен</a><h1>Фиды</h1>'+links))

