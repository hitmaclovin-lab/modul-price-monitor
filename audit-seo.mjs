import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {fileURLToPath} from 'node:url'
import {join} from 'node:path'
import {models} from './models.mjs'
import {sections,types} from './tree.mjs'
const root=fileURLToPath(new URL('../',import.meta.url))
const read=path=>readFileSync(join(root,path),'utf8')
const {sitePaths,redirects}=JSON.parse(read('src/routes.json'))
const xml=read('sitemap.xml')
const categories=new Map(models.map(m=>[m.id,types.find(t=>t.type===m.type).cat]))
const counts=new Map()
const unique={title:new Set(),description:new Set(),h1:new Set()}
const pages=new Set(sitePaths)
assert.ok(!pages.has('/catalog/'))
assert.equal(redirects['/catalog/'],'/')
const slug=href=>href.replace(/index\.html$/,'')
for(const path of pages){
 const doc=read(path+'index.html')
 assert.doesNotMatch(doc,/class="regionline"|data-open="quote"|Каталог построек/)
 assert.equal(doc.includes('id="leadBar"'),path!=='/')
 if(path!=='/')assert.doesNotMatch(doc.split('<body')[1],/Ленобласт|Санкт-Петербург|Ленинградск|от КАД/i)
 const origin='http://127.0.0.1:4173'
 const resolve=href=>slug(new URL(href,origin+path).pathname)
 assert.ok(doc.includes('<link rel="canonical" href="'+origin+path+'">'),path)
 assert.equal(doc.match(/<form data-lead/g)?.length,1,path)
 assert.equal(doc.match(/Отправить заявку/g)?.length,1,path)
 assert.doesNotMatch(doc,/демо|прототип|тестов|страница\s+\d+|data-open="filter"/iu)
 assert.equal(xml.includes('<loc>'+origin+path+'</loc>'),!['/politika/','/soglasie/','/reklama/'].includes(path),path)
 assert.doesNotMatch(doc,/href="[^"]*\/page\/[0-9]+\//)
 for(const [key,pattern] of Object.entries({h1:/<h1[^>]*>(.*?)<\/h1>/g,title:/<title>(.*?)<\/title>/g,description:/<meta name="description" content="([^"]+)"/g})){
  const values=[...doc.matchAll(pattern)]
  assert.equal(values.length,1,key+path)
  const v=values[0][1]
  assert.ok(v.trim()&&!unique[key].has(v),key+': '+path)
  unique[key].add(v)
 }
 for(const [,href] of doc.matchAll(/<a\b[^>]*href="([^"]+)"/g))assert.ok(models.some(m=>m.sourceUrl===href&&path==="/project/"+m.id+"/")||href==="tel:"+JSON.parse(read("site.config.json")).phone||pages.has(resolve(href)),path+' '+href)
 assert.match(doc,/<header>.*?class="call headerPhone" href="tel:\+7\d{10}"/s)
 assert.match(doc,/<footer>.*?class="call footerPhone" href="tel:\+7\d{10}"/s)
 assert.match(doc,/<input type="checkbox" name="marketing" value="yes" checked>/)
 assert.doesNotMatch(doc,/callLine|необязательно|pricePhone|menuPhone|class="search"/)
 assert.equal(doc.match(/<header>.*?<\/header>/s)[0].match(/href="tel:/g).length,1)
 assert.equal(doc.includes('id="homeLead"'),path==='/')
 const cards=[...doc.matchAll(/<article class="card"><a href="([^"]+)"/g)].map(m=>resolve(m[1]))
 assert.doesNotMatch(doc,/data-open="(?:save|compare)"|data-toggle=|class="(?:saved|actions)"|избранн|значком сравнения/iu)
 if(doc.includes('class="facet"')){
  assert.equal(doc.match(/id="filterToggle"/g)?.length,1,path)
  assert.match(doc,/aria-controls="filterPanel" aria-expanded="false"/)
  assert.match(doc,/id="filterPanel"[^>]+ hidden>/)
  assert.ok(doc.indexOf('id="filterPanel"')<doc.indexOf('id="products"'))
 }
 const graph=JSON.parse(doc.match(/<script type="application\/ld\+json">(.*?)<\/script>/s)[1])['@graph']
 const crumbs=graph.find(e=>e['@type']==='BreadcrumbList')
 if(path!=='/')assert.equal(crumbs.itemListElement.at(-1).item,origin+path)
 if(path==='/catalog/terrasy/pod-klyuch/'||path==='/catalog/terrasy/6x3/'||path==='/catalog/terrasy/pristroennye/'){
  const chosen=models.filter(m=>['floor','glazed'].includes(m.type)&&(path.endsWith('/6x3/')?m.size==='6x3':m.tags.includes(path.endsWith('/pod-klyuch/')?'turnkey':'join')))
  assert.deepEqual(new Set(cards),new Set(chosen.map(m=>'/project/'+m.id+'/')))
 }
 const group=sections.find(s=>path.startsWith(s.path))
 if(group){
  assert.ok(cards.length>0,path)
  for(const url of cards)assert.equal(categories.get(url.split('/')[2]),group.cat,path)
  assert.deepEqual(graph.find(e=>e['@type']==='CollectionPage').mainEntity.itemListElement.map(e=>resolve(e.url)),cards,path)
  if(group.path===path)counts.set(group.cat,cards.length)
 }else if(path==='/'){
  assert.equal(cards.length,models.length,path)
  assert.equal(new Set(cards).size,models.length,path)
  const shelves=doc.split('<section class="shelf"')
  const head=shelves.shift()
  assert.ok(head.indexOf('class="categories"')>=0&&head.indexOf('id="lead"')>head.indexOf('class="categories"'),path)
  assert.equal(shelves.length,sections.length,path)
  for(const [index,section] of sections.entries()){
   const shelf=shelves[index].split('</section>')[0]
   const links=[...shelf.matchAll(/<article class="card"><a href="([^"]+)"/g)].map(m=>resolve(m[1]))
   assert.ok(shelf.includes('class="rail" id="rail-'+section.cat+'"'),section.cat)
   assert.equal(resolve(shelf.match(/class="more" href="([^"]+)"/)[1]),section.path)
   assert.equal(links.length,[...categories.values()].filter(c=>c===section.cat).length,section.cat)
   for(const url of links)assert.equal(categories.get(url.split('/')[2]),section.cat,path)
  }
 }else if(path.startsWith('/catalog/'))assert.equal(cards.length,0,path)
 if(path==='/catalog/doma/')assert.deepEqual([...doc.matchAll(/data-group="(\w+)"/g)].map(m=>m[1]),['type','price','area','style','season'])
 if(path.startsWith('/project/')){
  const id=path.split('/')[2],m=models.find(m=>m.id===id)
  assert.equal(graph.find(e=>e['@type']==='Product').sku,id)
  assert.ok(doc.includes('class="productIntro"')&&doc.includes('class="deliveryCard"'),path)
  assert.doesNotMatch(doc,/class="plans"|Фото · /,path)
  const planCount=(m.plans||[]).filter(Boolean).length
  assert.equal((doc.match(/class="planTile"/g)||[]).length,planCount,path)
  if(planCount){
   assert.ok(doc.indexOf('class="hero')<doc.indexOf('class="productPlans'),path)
   assert.ok(doc.indexOf('class="productPlans')<doc.indexOf('class="productBody"'),path)
  }
 }
}
assert.equal([...counts.values()].reduce((a,b)=>a+b),models.length)
assert.equal(redirects['/catalog/doma/page/3/'],'/catalog/doma/')
for(const [path,target] of Object.entries(redirects))assert.ok(!pages.has(path)&&pages.has(target))
assert.doesNotMatch(read('assets/site.js'),/демо|прототип|тестов|страница\s+\d+|data-open="filter"/iu)
console.log('Проверено страниц',pages.size,'URL в sitemap',xml.match(/<loc>/g).length,'проектов по категориям',Object.fromEntries(counts))
