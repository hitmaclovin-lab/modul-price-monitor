import {createHash} from 'node:crypto'

// Only compare the specification cells. Source pages repeat headings and prices.
export function specificationKey(html){
 const table=html.split('id="complect"')[1]?.split('</section>')[0]||''
 const cells=[...table.matchAll(/class="(?:desc|accordion-body)"[^>]*>([\s\S]*?)<\/div>/g)]
 const texts=cells.filter(x=>x[0].includes('accordion-body')||table.slice(Math.max(0,x.index-520),x.index).includes('sets-table-el')).map(x=>x[1].replace(/<[^>]+>/g,' ').replace(/\s+/g,' ').trim())
 if(texts.length<5)throw Error('Нет таблицы комплектаций')
 return createHash('sha256').update(JSON.stringify(texts)).digest('hex').slice(0,20)
}

// Reviewed supplier specification tables, identified independently of price and plan code.
const tables=[
 ['full','56869827a10bdfe0b73b',["lk-273","lk-274","lk-275","lk-282","lk-283","lk-284","lk-222","lk-254"]],
 ['frame','01dc95788c70ea7a99c7',["lk-214","lk-87","lk-262","lk-215","lk-201"]],
 ['compact','fa7707fc5f301a28d9f3',["lk-260","lk-263","lk-261","lk-259"]],
 ['barn','7536d4c1c1665f8b980a',["lk-barnoptima","lk-barnsmart","lk-barnbasis"]],
 ['korund','111b9e4ed6f8d7fdb63e',["lk-korundsmart","lk-korundoptima","lk-korundclassik","lk-korundclassikplus","lk-korundmodul","lk-korundbasis"]],
 ['round','1f4c222748942a3b471f',["lk-bochka2ko","lk-bochka2k","lk-bochka3ko","lk-bochka3k","lk-bochka4ko","lk-bochka4k","lk-bochka5ko","lk-bochka5k"]],
 ['quadro','863004ed3965da2fcc31',["lk-quadro3k","lk-quadro3ko","lk-quadro4ko","lk-quadro4k","lk-quadro4b","lk-quadro5ko","lk-quadro5b","lk-quadro5k","lk-quadro6b"]],
 ['oval','c945d29ada076f5e1343',["lk-quadrooval2ko"]],
 ['sonata','f1bdac5ab5c7f67ab79d',["lk-268","lk-266","lk-267","lk-269","lk-270"]],
 ['viking','deb28d1f7957db8f55c1',["lk-140","lk-142","lk-145","lk-146","lk-144","lk-147"]],
]
const profiles=new Map(tables.flatMap(([kind,key,ids])=>ids.map(id=>[id,{key,kind}])))
export function specMatches(m,html){
 try{return profiles.get(m.id)?.key===specificationKey(html)}catch{return false}
}
export function packageFor(m,label){
 const kind=profiles.get(m.id)?.kind
 if(!kind)return null
 label=label.replace('Тёплый','Теплый')
 if(['full','frame','compact','sonata'].includes(kind)){
  if(!['Теплый контур','Под ключ','Под ключ Плюс'].includes(label))return null
  const bath=m.group==='stationary',small=['compact','sonata'].includes(kind)
  const plus=label==='Под ключ Плюс',walls=(small?150:200)+(plus?50:0)
  const base=plus?(small?'Утеплённая плита':'Плита 250 мм')+' с водяным тёплым полом':(small?'Винтовые сваи':'Забивные железобетонные сваи')
  const warm='Утепление стен '+walls+' мм, кровли и перекрытий '+(plus&&kind==='frame'?250:200)+' мм'
  if(label==='Теплый контур')return {
   included:[base+' и деревянный каркас',warm,'Кровля, фасад, окна и входная дверь','Черновой пол и закладные под коммуникации'],
   excluded:bath?'Чистовая отделка, электрика, печь и полки':'Чистовая отделка, межкомнатные двери и электрика'
  }
  return {
   included:[base,warm,'Отделка стен и потолков, чистовые полы и двери',
    'Электрика, водопровод, канализация и водонагреватель на 100 л',
    ...(bath?['Парная с осиновыми полками и дровяной печью «Везувий Легенда»']:small?[]:['Сантехника по планировке'])],
   excluded:plus?null:'Электрические конвекторы'
  }
 }
 if(['barn','korund'].includes(kind)){
  if(![kind==='barn'?'Стандарт':'Базовая','Премиум','Премиум +'].includes(label))return null
  const premium=label.startsWith('Премиум')
  return {
   included:['Каркас с утеплением '+(label==='Премиум +'?150:100)+' мм',
    premium?'Окна и входная дверь из тёплого алюминия':'Окна и входная дверь из ПВХ',
    premium?'Керамогранит и электрический тёплый пол':'Пол из хвойной доски и розетки для конвекторов',
    'Скрытая проводка и стеклянные межкомнатные двери',
    'Осиновые полки и дровяная печь «Везувий Легенда»'],
   excluded:premium?null:'Электрические конвекторы'
  }
 }
 if(!['Стандарт','Стандарт Плюс'].includes(label)||label==='Стандарт Плюс'&&!['round','quadro'].includes(kind))return null
 const dim=kind==='oval'?'400 × 260':kind==='viking'?'240 × 260':label==='Стандарт'?'210 × 210':'230 × 230'
 return {included:[
  'Корпус из хвойной доски, ширина и высота '+dim+' см',
  'Гибкая черепица и окраска в два слоя',
  'Дровяная печь «Везувий», 40 кг камней и бак на 55 л',
  kind==='oval'?'Г-образные полки и два окна 60 × 60 см':'Два полка и окно в парной',
  'Электропроводка и влагозащищённые светильники'
 ]}
}
