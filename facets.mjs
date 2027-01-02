// Shared by the static renderer and the browser. Category is fixed by the page.
export function facets(cat, items, esc){
 const type=(values)=>['type','Тип',Object.entries(values).map(([key,label])=>[key,label,m=>m.type===key||key==='summer'&&m.tags.includes('guest')])]
 const tags=(key,label,values)=>[key,label,Object.entries(values).map(([id,text])=>[id,text,m=>m.tags.includes(id)])]
 const price=(a,b,unit='тыс. ₽')=>{
  const scale=unit==='млн ₽'?1e6:1e3
  return ['price','Цена, '+unit,[
   ['low','До '+a,m=>m.price>0&&m.price<a*scale],
   ['mid',a+'–'+b,m=>m.price>=a*scale&&m.price<=b*scale],
   ['request','По запросу',m=>m.price==null],['high','Свыше '+b,m=>m.price>b*scale]]]
 }
 const size=['area','Площадь, м²',[['small','До 10',m=>m.area<10],['mid','10–18',m=>m.area>=10&&m.area<=18],['big','Свыше 18',m=>m.area>18]]]
 const groups={
  doma:[type({frame:'Каркас',modhouse:'Модуль',log:'Брус',summer:'Дача'}),
    price(1,2,'млн ₽'),['area','Площадь, м²',[['compact','До 40',m=>m.area>0&&m.area<=40],['medium','41–70',m=>m.area>40&&m.area<=70],['large','Свыше 70',m=>m.area>70]]],tags('style','Архитектура',{aframe:'А-фрейм',barn:'Барнхаус',fachwerk:'Фахверк'}),
    tags('season','Сезон',{summer:'Летние',winter:'Утеплённые'})],
  bani:[type({module:'Модульные',sauna:'Каркасные',barrel:'Бани-бочки'}),price(600,900),
    tags('layout','Планировка',{rest:'Комната отдыха',terrace:'Терраса'}),
    ['length','Длина',[3,4,6].map(n=>[String(n),n+' м',m=>m.lengths?.includes(n)])]],
  hozbloki:[type({cabin:'Бытовки',store:'Хозблоки',shop:'Мастерские',wood:'Дровники',wc:'Туалеты'}),price(100,250),size,
    tags('options','Особенности',{winter:'С утеплением',woodpile:'С дровником',turnkey:'С монтажом'})],
  terrasy:[type({floor:'Открытые',glazed:'Остеклённые',pergola:'Перголы',gazebo:'Беседки',cover:'Навесы'}),price(200,400),size,
    tags('install','Установка',{join:'К дому',piles:'На сваях',turnkey:'С монтажом'})],
  aksessuary:[tags('heat','Подогрев',{hot:'С печью',cold:'Без подогрева'}),
    price(180,230),['seats','Мест в купели',[2,3,4,6].map(n=>[String(n),String(n),m=>m.params?.capacity===n])]]
 }[cat]||[]
 // Only show meaningful choices on narrower landing pages.
 const rows=groups.map(([key,label,choices])=>[key,label,choices.filter(([,t,test])=>items.some(test)&&!items.every(test))]).filter(row=>row[2].length)
 const markup=rows.map(([key,label,choices])=>`<div class="facet" role="group" aria-label="${esc(label)}" data-group="${key}"><span class="facet-label">${esc(label)}</span><div class="options">${choices.map(([id,text])=>`<button type="button" data-option="${id}" aria-pressed="false">${esc(text)}</button>`).join('')}</div></div>`).join('')
 function filter(params){
  const tests=rows.map(([key,,choices])=>choices.find(([id])=>params.get(key)===id)?.[2]).filter(Boolean)
  return items.filter(item=>tests.every(test=>test(item)))
 }
 return {markup,rows,filter}
}
