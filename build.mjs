import {facets} from './src/facets.mjs'
import {parameters} from './src/parameters.mjs'
import {footerLinks} from './src/footer.mjs'
import fs from 'node:fs'
import path from 'node:path'
import {fileURLToPath,domainToASCII} from 'node:url'
import {models,demo} from './src/models.mjs'
import {sections,types,features,seasons,styles,styleNames,terraceTypes} from './src/tree.mjs'
import {pages as candidates} from './src/collections.mjs'
import {ui} from './src/view.mjs'
const dir=path.dirname(fileURLToPath(import.meta.url))
const read=p=>fs.readFileSync(path.join(dir,p),'utf8')
const config=JSON.parse(read('site.config.json').replace(/^\uFEFF/,''))
const phone=config.phone
if(!/^\+7\d{10}$/.test(phone))throw Error('Проверьте телефон')
const formatted=phone.replace(/^(\+7)(\d{3})(\d{3})(\d{2})(\d{2})$/,'$1 ($2) $3-$4-$5')
const arg=process.argv.indexOf('--url')
const online=arg!==-1||process.argv.includes('--release')
const dev='http://127.0.0.1:4173'
const base=new URL(online?(arg>0?process.argv[arg+1]:config.siteUrl):dev)
if(online&&(base.protocol!=='https:'||base.pathname!=='/'||base.username||base.password||base.search||base.hash||!domainToASCII(base.hostname).includes('.')))throw Error('Нужен основной HTTPS-домен без пути')
const origin=base.origin
const live=online&&!demo&&config.indexingEnabled===true
const out=online?path.join(dir,'release',Date.now().toString()):dir
function write(file,txt){
 const full=path.join(out,file)
 fs.mkdirSync(path.dirname(full),{recursive:true})
 fs.writeFileSync(full,txt)
}
const routeFile=p=>p.slice(1)+'index.html'
const lookup=cat=>sections.find(s=>s.cat===cat)
for(const m of models){
 const t=types.find(t=>t.type===m.type)
 m.cat=t.cat
 m.params=parameters(m)
 m.area=m.area||+m.size.split('x').reduce((a,b)=>a*b,1).toFixed(2)
 m.path='/project/'+m.id+'/'
}

const widths=Object.fromEntries([...models,...sections].map(({pic})=>[pic,large(pic)]))
const data={models,sections,types,features,seasons,styles,styleNames,terraceTypes,pages:candidates,widths}
const {select,name,dimensions,count,money,num,icon,esc,kind}=ui(data,'/',false)
const pages=candidates.filter(p=>select(p.filter).length)
data.pages=pages
const productType=m=>pages.find(p=>p.type===m.type)
const findPage=p=>pages.find(x=>x.path===p)
const getPath=(cat,slug)=>'/catalog/'+cat+'/'+slug+'/'
// Короткие подписи в меню и уточнения на поисковых страницах.
const searchCopy={
 'aksessuary':['Аксессуары для бани','Аксессуары для бани в Санкт-Петербурге','Подберите купель для участка по вместимости, цене и способу нагрева. Размеры и комплектация каждой модели.'],
 'doma/karkasnye':['Каркасные дома','Каркасные дома в СПб — проекты и планировки','Каркасные дома для дачи и постоянного проживания в Ленобласти. Сравните планировки, площадь и варианты отделки. Запросите расчёт для своего участка.'],
 'doma/iz-brusa':['Дачные дома из бруса','Дома из бруса для дачи в СПб — проекты и цены','Проекты летних домов из бруса с одной комнатой, отдельной прихожей или мансардой. Сравните комплектации и цены с учётом доставки по Ленобласти.'],
 'doma/a-frame':['Дома А-фрейм (A-frame)','Дома А-фрейм в СПб — планировки и комплектации','Проект двухэтажного А-фрейма «Склон» с тёплой площадью 43 м². Посмотрите планировки и сравните варианты комплектации для участка в Ленинградской области.'],
 'doma/fahverk':['Фахверковые дома','Фахверковые дома в СПб — проекты и цены','Дома в стиле фахверк с открытыми балками и панорамными окнами. Сравните летний и утеплённый проекты, размеры и стоимость монтажа в Ленобласти.'],
 'doma/barnhaus':['Дома в стиле барнхаус','Барнхаусы в СПб — проекты и планировки','Сравните дачный барнхаус «Сиверский» на 33 м² и дом «Мыс» на 74 или 84 м² для круглогодичного проживания. Планировки и комплектации для строительства в Ленобласти.'],
 'doma/uteplennye':['Утеплённые дома для дачи','Утеплённые дачные дома в СПб — проекты и цены','Каркасные и модульные дома с утеплением. Посмотрите, что входит в комплект, и оцените стоимость монтажа и доставки по Санкт-Петербургу и области.'],
 'doma/letnie-domiki':['Летние дома для дачи','Летние дома для дачи в СПб — проекты и цены','Дачные домики для тёплого сезона, от компактных студий до домов с террасой. Сравните размеры и стоимость сборки на участке в Ленинградской области.'],
 'terrasy/osteklennye':['Веранды к дому и остеклённые террасы','Веранды к дому с остеклением в СПб','Террасы с раздвижным и панорамным остеклением для дачи. Сравните варианты кровли, размеры и цены с монтажом в Санкт-Петербурге и Ленобласти.'],
 'terrasy/otkrytye':['Открытые террасы — проекты и цены','Открытые террасы к дому и для дачи в СПб','Деревянные террасы без остекления вдоль фасада и отдельные площадки в саду. Выберите настил, ступени и габариты, запросите расчёт монтажа и доставки.']
}
// Distinct purchase scenarios share a page when the inventory is identical.
const commercial={
 'doma':['Загородные дома — проекты и цены','Загородные дома в СПб и Ленобласти','Сравните модульные, каркасные и дачные дома из бруса по планировке и комплектации. Цены на проекты, условия доставки и сборки на участке.'],
 'doma/modulnye':['Модульные дома — проекты и цены','Модульные дома с доставкой в СПб','Готовые модули для дачи и зимних поездок. Сравните студии и дома с террасой, проверьте стоимость установки и условия разгрузки.'],
 'doma/pod-klyuch':['Загородные дома под ключ — цены с монтажом','Дома под ключ в СПб с монтажом','Проекты, в которых сборка входит в цену. Сравните размеры и отделку. Стоимость фундамента, доставки и подключения коммуникаций уточняйте отдельно.'],
 'doma/modulnye-s-montazhom':['Модульные дома под ключ — цены с установкой','Модульные дома под ключ в СПб','Сравните готовые модули с установкой на участке. В карточках указаны габариты, утепление и базовая комплектация. Доставка и основание оплачиваются отдельно.'],
 'doma/karkasnye-s-montazhom':['Каркасные дома под ключ — цены со сборкой','Каркасные дома под ключ в СПб','Выберите проект каркасного дома с монтажом. Изучите состав комплекта, сравните габариты и узнайте, что учесть в смете на участок.'],
 'bani':['Бани для дачи — проекты и цены','Бани для дачи с доставкой в СПб','Сравните готовые модульные и каркасные бани для участка. Выберите размер, комнату отдыха и террасу. Проверьте стоимость печи и сборки.'],
 'bani/modulnye':['Модульные бани — цены и комплектации','Модульные бани с доставкой в СПб','Купить готовую баню для дачи. Сравните размеры парной, варианты с душевой и террасой. Уточните стоимость разгрузки и сборки по адресу.'],
 'bani/pod-klyuch':['Бани под ключ — цены с печью и монтажом','Бани под ключ в СПб с установкой','Модульные и каркасные бани с печью и установкой. Сравните планировки парной и комнаты отдыха. Доставка и подключение согласуются отдельно.'],
 'bani/modulnye-pod-klyuch':['Модульные бани под ключ с печью и установкой','Модульные бани под ключ в СПб','Готовые модули с печью и установкой. Сравните компактную парную и баню с отдельной душевой. Узнайте, какие работы оплачиваются отдельно.'],
 'hozbloki':['Бытовки и хозблоки с доставкой — цены','Бытовки и хозблоки с доставкой в СПб','Для хранения инвентаря, отдыха и работы на даче. Сравните размеры, расположение входа и комплектацию. Доставку рассчитают по адресу участка.'],
 'hozbloki/bytovki':['Купить бытовку для дачи с доставкой','Купить бытовку для дачи в СПб','Деревянные бытовки для дачи и стройки. Цены, размеры, проекты с тамбуром и перегородками. Проверьте, где установка уже входит в цену.'],
 'hozbloki/bytovki-6x3':['Бытовки 6×3 для дачи — цены и комплектации','Купить бытовку 6×3 в СПб','Сравните утеплённую бытовку и проект с двумя комнатами. Посмотрите, как устроен вход, что включено в стоимость и как заказать доставку.'],
 'hozbloki/sadovye':['Садовые хозблоки для дачи с доставкой','Купить садовый хозблок для дачи в СПб','Подберите хозблок для хранения садового инвентаря. Сравните варианты с дровником, двумя входами и распашными дверями, цены и условия установки.'],
 'aksessuary/kupeli':['Купели для бани — размеры и цены','Купить уличную купель для бани в СПб','Сравните уличные купели на 2–6 человек. В каталоге есть модели с печью и без подогрева, со ступенями и сливом. Доставка рассчитывается отдельно.'],
 'aksessuary/kupeli-s-podogrevom':['Купели с подогревом для улицы','Купить купель с подогревом в СПб','Уличные купели на троих и четверых с боковой или наружной печью. Сравните размеры чаши, базовую комплектацию и стоимость установки.'],
 'terrasy':['Террасы и веранды — проекты и цены','Строительство террас в СПб — цены','Открытые террасы и остеклённые веранды к дому. Сравните проекты по размерам, материалу настила и цене. Есть варианты с монтажом, доставка отдельно.'],
 'terrasy/pod-klyuch':['Террасы под ключ — цены с монтажом','Террасы под ключ в СПб с монтажом','Открытые террасы и веранды с остеклением, где сборка входит в цену. Сравните настил, ступени и кровлю. Доставка и основание считаются отдельно.'],
 'terrasy/pristroennye':['Террасы к дому — цены на пристройку','Пристройка террасы к дому в СПб','Выберите открытую или остеклённую террасу вдоль фасада. Сравните проекты по ширине, расположению ступеней и стоимости сборки.'],
 'terrasy/6x3':['Террасы 6×3 — открытые и с остеклением','Террасы 6×3 к дому в СПб','Два проекта по 18 м² с монтажом. Сравните настил из лиственницы со ступенями и террасу с раздвижным остеклением и крышей.'],
 'terrasy/besedki':['Садовые беседки для дачи — проекты и цены','Купить беседку для дачи в СПб','Открытые и застеклённые беседки 3×3 и 4×4. Сравните каркас, кровлю и настил, проверьте наличие сборки в цене.'],
 'terrasy/navesy':['Навесы для машины — размеры и цены','Навесы для авто в СПб','Сравните навесы 6×4 и 6×6 по габаритам, опорам и составу кровли. Посмотрите, входит ли сборка в стоимость.']
}
Object.assign(searchCopy,commercial)
const popular={
 doma:['modulnye','karkasnye','pod-klyuch','do-1000000','6x6'],
 bani:['bochki','modulnye','karkasnye'],
 hozbloki:['bytovki','sadovye','bytovki-6x3','bytovki-s-ustanovkoy'],
 terrasy:['pod-klyuch','pristroennye','osteklennye','otkrytye','6x3'],
 aksessuary:['kupeli','kupeli-s-podogrevom','holodnye-kupeli']
}
const focusLinks={
 'doma/modulnye':['modulnye-s-montazhom','uteplennye-modulnye','modulnye-s-terrasoy'],
 'doma/karkasnye':['uteplennye-karkasnye','dachnye-domiki','a-frame','barnhaus'],
 'bani/modulnye':['modulnye-pod-klyuch','modulnye-6x3','modulnye-s-terrasoy'],
 'bani/karkasnye':['karkasnye-pod-klyuch','karkasnye-na-svayah'],
 'hozbloki/bytovki':['bytovki-s-ustanovkoy','bytovki-6x3'],
 'terrasy/besedki':['besedki-3x3','zasteklennye-besedki']
}
const bundleNotes={
 doma:'В карточке проверьте, входит ли в комплект внутренняя отделка. Основание, ввод воды и подключение электричества согласуйте до заказа.',
 bani:'Сверьте комплектацию печи, полков и душевой. Для итоговой сметы уточните стоимость разгрузки, основания, подключения воды и слива.',
 terrasy:'Для пристройки измерьте длину фасада и высоту от земли до порога. Основание и подготовку площадки согласуйте отдельно.',
 hozbloki:'Для разгрузки уточните ширину ворот и место установки. Подготовку площадки и опоры согласуйте отдельно.',
 aksessuary:'Перед заказом проверьте место для ступеней, печи и слива. Подготовку площадки и подключение воды согласуйте отдельно.'
}
findPage('/catalog/terrasy/').filter.catalogOrder=true
for(const p of pages){
 const copy=searchCopy[p.path.slice('/catalog/'.length,-1)]
 if(copy)[p.h1,p.seoTitle,p.description]=copy
}
const homePage={path:'/',label:'Главная'}
const delivery={path:'/dostavka-i-montazh/',label:'Доставка и монтаж'}
const guide={path:'/podbor/',label:'Как выбрать проект'}
const mapPage={path:'/karta-sayta/',label:'Карта сайта'}
const across={doma:['terrasy/pristroennye','hozbloki/sadovye','bani/modulnye'],bani:['aksessuary/kupeli','hozbloki/drovniki','terrasy/otkrytye'],hozbloki:['doma/letnie-domiki','terrasy/navesy','bani/karkasnye'],terrasy:['doma/s-terrasoy','aksessuary/kupeli','hozbloki/s-drovnikom'],aksessuary:['bani/s-terrasoy','bani/karkasnye','terrasy/na-svayah']}
// Preserve URLs from the previous 8-item pagination.
const perPage=8
const listPath=(p,n)=>p.path+(n>1?'page/'+n+'/':'')
const entries=[{...homePage,mode:'home',title:'Модульные дома, бани и бытовки в СПб — проекты и цены',desc:'Подберите дом, баню, хозблок, террасу или купель. Сравните размеры и цены, запросите расчёт доставки и монтажа для своего участка.'}]
for(const p of pages){
 const list=select(p.filter)
 if(!p.cat){
  const links=['doma','bani'].map(cat=>findPage(getPath(cat,'modulnye-na-svayah'))).filter(Boolean)
  entries.push({...p,mode:'hub',base:p,links,title:p.label+' в СПб и Ленобласти',desc:p.tip})
  continue
 }
 const price=Math.min(...list.map(m=>m.price??Infinity))
 const cost=Number.isFinite(price)?' от '+money(price):''
 entries.push({...p,mode:'list',base:p,slice:list,total:list.length,
  title:(p.seoTitle||p.label+' в СПб')+cost,
  desc:p.description||p.label+' в Санкт-Петербурге и Ленобласти. В подборке '+count(list.length)+cost+'. '+(list.length>1?'Сравните «'+list[0].name+'» и «'+list.at(-1).name+'» по размерам, комплектации и монтажу.':list[0].description)})
}
for(const [path,label,content] of [
 ['/politika/','Политика конфиденциальности','Параметры подбора проектов сохраняются в адресе страницы. Форма проверяет номер телефона в браузере. Сейчас сайт не отправляет и не сохраняет введённый номер.'],
 ['/soglasie/','Согласие на обработку данных','Я даю согласие на обработку моего номера телефона для обратного звонка по выбранному проекту. Для рекламных звонков и сообщений предусмотрено отдельное согласие.'],
 ['/reklama/','Согласие на получение рекламы','Я согласен получать от ДРЕВО рекламные звонки, СМС и сообщения в мессенджерах на указанный номер, в том числе повторные предложения о проектах и акциях. Я могу оставить заявку без рекламы и в любое время отказаться от неё.']
])entries.push({mode:'legal',path,label,title:label,desc:content,content})
for(const m of models) entries.push({path:m.path,label:name(m),mode:'product',m,
 title:m.title?m.title+(m.price?' — от '+money(m.price):'')+' в СПб':name(m)+' '+dimensions(m)+' — '+money(m.price)+' в СПб',desc:m.title?m.title+'. '+dimensions(m)+(m.price?'. Цена от '+money(m.price):'. Цена по запросу')+'. Санкт-Петербург и Ленинградская область.':name(m)+' '+dimensions(m)+' за '+money(m.price)+'. '+(m.tags.includes('turnkey')?'Монтаж включён, доставка отдельно. ':'Доставка и сборка отдельно. ')+m.description.split('. ')[0].replace(/\.$/,'')+'.'})
entries.push({...delivery,mode:'delivery',title:'Доставка построек по СПб и Ленинградской области, монтаж и основание',desc:'Как оценить перевозку и разгрузку модуля, какие размеры въезда нужны и что учитывать в смете для участка в Санкт-Петербурге и Ленобласти.'},
 {...guide,mode:'guide',title:'Как выбрать проект дома или бани для дачи',desc:'Как сравнить планировки дома и бани, отличить габариты от полезной площади и проверить комплектацию. Примеры из каталога и вопросы для отдела продаж.'},
 {...mapPage,mode:'map',title:'Все разделы и подборки ДРЕВО в Санкт-Петербурге',desc:'Указатель проектов по назначению, размерам и комплектации. Загородные дома, бани, террасы, хозяйственные постройки и аксессуары.'})
const redirects={'/catalog/':'/','/catalog.html':'/','/catalog/hozpostroiki/':'/catalog/hozbloki/','/catalog/hozpostroiki/hozbloki/':'/catalog/hozbloki/sadovye/','/catalog/hozpostroiki/sadovye-domiki/':'/catalog/doma/letnie-domiki/','/catalog/doma/dlya-kruglogodichnogo-prozhivaniya/':'/catalog/doma/uteplennye/'}
for(let i=2;i<=8;i++)redirects['/catalog/page/'+i+'/']='/'
for(const slug of ['bytovki','masterskie','pod-klyuch']) redirects[getPath('hozpostroiki',slug)]=getPath('hozbloki',slug)
for(const slug of ['lipa','ozernaya','bochka-4','finskaya','modern','krasnaya']) redirects['/catalog/banya-'+slug+'/']='/catalog/bani/'
for(const p of pages)for(let i=2;i<=Math.ceil(select(p.filter).length/perPage);i++)redirects[listPath(p,i)]=p.path
for(const [a,b] of Object.entries(config.redirects||{})) redirects[a]=b
function structured(e,crumbs){
 const here=origin+e.path,org={'@id':origin+'/#organization'}
 const graph=[{'@type':'Organization',...org,name:'ДРЕВО',url:origin+'/',telephone:phone,logo:origin+'/assets/logo.svg',areaServed:['Санкт-Петербург','Ленинградская область']}]
 if(e.mode==='guide')graph.push({'@type':'Article',headline:e.title,description:e.desc,inLanguage:'ru-RU',mainEntityOfPage:here,url:here,publisher:org})
 if(e.mode==='home')graph.push({'@type':'WebSite',url:origin+'/',name:'ДРЕВО',publisher:org,inLanguage:'ru-RU'})
 if(crumbs.length)graph.push({'@type':'BreadcrumbList',itemListElement:crumbs.map((c,i)=>({'@type':'ListItem',position:i+1,name:c.label,item:origin+c.path}))})
 if(e.mode==='list'||e.mode==='hub')graph.push({'@type':'CollectionPage',url:here,name:e.h1||e.label,inLanguage:'ru-RU',description:e.desc,mainEntity:{'@type':'ItemList',numberOfItems:(e.links||e.slice).length,itemListElement:(e.links||e.slice).map((m,i)=>({'@type':'ListItem',position:i+1,name:m.label||name(m),url:origin+m.path}))}})
 if(e.m){
  const m=e.m
  graph.push({'@type':'Product',name:name(m),sku:m.id,category:kind(m).label,additionalProperty:[{'@type':'PropertyValue',name:'Монтаж',value:m.title?'По согласованию':m.tags.includes('turnkey')?'Включён':'Оплачивается отдельно'},{'@type':'PropertyValue',name:m.title?'Варианты комплектации':'Базовая комплектация',value:m.kit.join(', ')||m.packageNote}],description:m.description,
    image:[m.title?m.pic:origin+'/assets/pics/'+m.pic+'-'+large(m.pic)+'.webp'],size:dimensions(m),url:here,
    offers:m.price?{'@type':'Offer',price:m.price,priceCurrency:'RUB',url:here}:undefined})
 }
 return JSON.stringify({'@context':'https://schema.org','@graph':graph}).replaceAll('<','\\u003c')
}
function large(pic){return fs.existsSync(path.join(dir,'assets/pics/'+pic+'-720.webp'))?720:480}
function render(e){
 const missing=e.mode==='404'
 const root=online||missing?'/':'../'.repeat(e.path.split('/').filter(Boolean).length)
 const {url,link,picture,card}=ui(data,root,!online&&!missing)
 const nav=(p,t=p.label,c='')=>link(p.path,t,c)
 const row=(items,cls='chips')=>`<div class="${cls}">${items.filter(Boolean).filter((p,i,a)=>p.path!==e.path&&a.findIndex(x=>x.path===p.path)===i).map(p=>nav(p)).join('')}</div>`
 const short=arr=>arr.map(x=>findPage('/catalog/'+x+'/')).filter(Boolean)
 const sublinks=s=>[...short(({terrasy:['terrasy/pod-klyuch','terrasy/pristroennye'],bani:['bani/pod-klyuch'],doma:['doma/pod-klyuch']})[s.cat]||[]),...pages.filter(p=>p.cat===s.cat&&p.type).map(p=>s.cat==='terrasy'?{...p,label:terraceTypes[p.type]}:p.type==='cabin'?{...p,label:'Дачные бытовки'}:p),...(s.cat==='doma'?short(['doma/a-frame','doma/fahverk','doma/barnhaus','doma/uteplennye','doma/letnie-domiki']):[])]
 const logo=nav(homePage,`<img width="138" height="25" alt="ДРЕВО" src="${root}assets/logo.svg">`,'brand')
 const call=(cls='')=>`<a class="call ${cls}" href="tel:${phone}" aria-label="Позвонить в отдел продаж ДРЕВО по номеру ${formatted}">${icon('phone')}<span>${formatted}</span></a>`
 const header=`<header><div class="wrap top">${logo}${call("headerPhone")}
 <details id="menu"><summary class="btn" aria-label="Каталог">${icon('grid')}<span>Каталог</span></summary><div class="mega">
 <div class="wide">${nav(homePage,'Все категории')}<button data-close-menu aria-label="Закрыть меню">${icon('close')}</button></div>
 ${sections.map(s=>`${nav(s,s.label+icon('arrow'),'menu-direct')}<div class="column">${nav(s)}${sublinks(s).map(p=>nav(p)).join('')}</div>`).join('')}
 <div class="wide">${nav(delivery)} ${nav(guide)} ${nav(mapPage)}<button class="menuSearch" data-open="search">Поиск по каталогу</button></div></div></details>
 ${nav(delivery,'Доставка и монтаж','shipping')}${nav(guide,'Как выбрать','shipping how')}
</div></header>`
 const footer=`<footer><div class="wrap"><div class="footnav">${logo}${call("footerPhone")}${nav(guide)}${nav(delivery)}${nav(mapPage)}<a href="#main">Наверх ↑</a></div>
 ${footerLinks(sections,findPage,nav)}
 <div class="legal">${link('/politika/','Политика конфиденциальности')}${link('/soglasie/','Согласие на обработку данных')}${link('/reklama/','Согласие на получение рекламы')}</div></div></footer>
 <dialog id="panel" aria-labelledby="dialogTitle"></dialog>`
 let crumbs=[]
 if(!['home','404'].includes(e.mode)){
  crumbs=[homePage]
  if(e.m||e.base){
   const cat=lookup(e.m?.cat||e.cat)
   if(cat&&cat.path!==e.base?.path)crumbs.push(cat)
   if(e.m)crumbs.push(productType(e.m))
   else if(e.base.filter.type&&!e.base.type)crumbs.push(pages.find(p=>p.type===e.base.filter.type))
  }
  crumbs.push(e)
 }
 const trail=crumbs.length?`<nav aria-label="Хлебные крошки" class="crumbs">${crumbs.map((c,i)=>i===crumbs.length-1?`<span aria-current="page">${c.label}</span>`:nav(c)).join('')}</nav>`:''
 const grid=(items)=>`<div class="cards">${items.map(card).join('')}</div>`
 const categoryGrid=`<nav class="categories" aria-label="Категории">${sections.map((s,i)=>nav(s,`${picture(s.pic,'','section',i?'yes':'high')}<span>${s.cat==='doma'?'Дома':s.label}</span>${icon('diag')}`)).join('')}</nav>`
 const trigger='<button type="button" class="btn" aria-haspopup="dialog" aria-controls="leadSheet">Оставить заявку</button>'
 const lead=`<section id="lead" aria-label="Обратная связь"><form data-lead class="lead-form" method="dialog" autocomplete="on">
  <input class="lead-phone" name="phone" type="tel" inputmode="tel" autocomplete="tel" aria-label="Номер телефона" placeholder="Номер телефона" maxlength="25" required>
  <button class="btn" type="submit">Отправить заявку</button>
  <label class="consent"><input type="checkbox" name="consent" required checked><span>Даю согласие на ${link('/soglasie/','обработку персональных данных')}</span></label>
  <label class="consent marketing"><input type="checkbox" name="marketing" value="yes" checked><span>Согласен на ${link('/reklama/','рекламу ДРЕВО')} по телефону, СМС и в мессенджерах</span></label>
  <div role="status" hidden></div></form></section>`
 const intro=`<section class="intro"><h1>Модульные постройки</h1><p>Доставка и монтаж <span>по Санкт-Петербургу и Ленобласти</span></p></section>`
 const dialogs=(title,body)=>`<details class="faq"><summary>${title}${icon('down')}</summary><p>${body}</p></details>`
 let html=''
 if(e.mode==='home'){
  const priority={doma:['lk-273','lk-263','lk-214','lk-282','lk-222'],terrasy:['solntse','rovno','tihaya','panorama'],hozbloki:['sad','post','start'],bani:['lk-barnoptima','lk-bochka2ko','lk-quadro4b','lk-korundmodul']}
  const shelves=sections.map((s,index)=>{
   const first=priority[s.cat]||[]
   const rank=m=>{const i=first.indexOf(m.id);return i<0?first.length:i}
   const list=select({cat:s.cat}).sort((a,b)=>rank(a)-rank(b))
   if(!list.length)return ''
   const target=s
   const id='rail-'+s.cat
   return `<section class="shelf" aria-labelledby="heading-${s.cat}">
    <div class="section"><h2 id="heading-${s.cat}">${nav(target,s.label)}</h2>
    <div class="shelfTools"><a class="more" href="${url(target.path)}">Смотреть все<span class="sr"> · ${s.label}</span>${icon('arrow')}</a>
    <div class="railNav" hidden>${['back','arrow'].map((k,i)=>`<button class="round" data-move="${i?1:-1}" aria-controls="${id}" aria-label="${i?'Вперёд':'Назад'} · ${s.label}">${icon(k)}</button>`).join('')}</div></div></div>
    <div class="rail" id="${id}" role="group" tabindex="0" aria-labelledby="heading-${s.cat}">${list.map((m,i)=>card(m,index===0&&i<3?i:4,'rail')).join('')}</div>
   </section>`
  }).join('')
  html=`${intro}${categoryGrid}<div id="homeLead" hidden>${trigger}</div>${lead}${shelves}`
 }
 if(e.mode==='hub'){
  html=`<h1>${e.label}</h1>${row(e.links,'maplinks')}${lead}`
 }
 if(e.mode==='list'){
  const related=pages.filter(p=>p.cat===e.cat&&p.path!==e.path&&p.path!==lookup(e.cat).path)
  const slug=e.path.slice('/catalog/'.length,-1)
  const isRoot=e.path===lookup(e.cat).path
  const topics=focusLinks[slug]||popular[e.cat]
  const topicLinks=topics.map(key=>findPage(getPath(e.cat,key))).filter(p=>p&&p.path!==e.path)
  if(slug==='doma/dachnye-domiki'){
   const guestBath=models.find(m=>m.id==='lk-215')
   if(guestBath)topicLinks.unshift({path:guestBath.path,label:'Дом-баня с антресолью'})
  }
  const shortcuts=row(topicLinks,'chips topics')
  const pool=slug==='terrasy'?e.slice.filter(m=>['floor','glazed'].includes(m.type)):e.slice
  const prices=[...pool].sort((a,b)=>a.price-b.price)
  const installed=prices.filter(m=>m.tags.includes('turnkey'))
  const from=prices[0],to=prices.at(-1)
  const itemLink=m=>nav(m,name(m))
  const summary=installed.length===prices.length?'Монтаж входит в указанную цену каждого проекта.':installed.length?'Самый доступный вариант с монтажом — '+itemLink(installed[0])+' за '+money(installed[0].price)+'.':'Монтаж рассчитывается отдельно.'
  const details=slug==='terrasy/pod-klyuch'?
    '<p>Здесь «под ключ» означает комплект материалов и сборку. В цену открытой площадки входят работы по настилу, у остеклённых моделей также указаны кровля и окна. Доставку и основание отдел продаж рассчитывает отдельно.</p>':
    '<p>'+summary+' Стоимость доставки зависит от адреса участка. '+bundleNotes[e.cat]+'</p>'
  const comparison=slug.startsWith('terrasy/')&&prices.every(m=>m.tags.includes('turnkey'))?
   `<table class="costs"><caption>Сравнение комплектаций с монтажом</caption><thead><tr><th>Проект</th><th>В комплекте</th><th>Цена</th></tr></thead><tbody>${prices.map(m=>`<tr><th scope="row">${itemLink(m)}<small>${dimensions(m)}</small></th><td>${m.kit.map((v,i)=>i?v[0].toLowerCase()+v.slice(1):v).join(', ')}</td><td>${money(m.price)}</td></tr>`).join('')}</tbody></table>`:''
  const highlights={
    'terrasy':'Сравните открытые настилы и веранды с остеклением. Доставку рассчитываем по адресу участка.',
    'terrasy/pod-klyuch':'Сборка включена в цену. Доставка и основание оплачиваются отдельно.',
    'terrasy/pristroennye':'Для пристройки вдоль фасада сравните открытые настилы и веранды с остеклением.',
    'terrasy/osteklennye':'Раздвижные панели, распашные двери или панорамное остекление. Выберите, как будет открываться выход в сад.',
    'doma/modulnye-s-montazhom':'Установка модуля входит в цену. Доставка, основание и подключение коммуникаций оплачиваются отдельно.',
    'doma/karkasnye-s-montazhom':'В цену входит сборка. Состав отделки указан в карточках, основание и коммуникации обсуждаются отдельно.',
    'doma/pod-klyuch':'Цена включает монтаж. Проверьте состав отделки в карточке. Доставка, основание и коммуникации рассчитываются отдельно.',
    'bani/pod-klyuch':'В стоимость входят печь и монтаж. Доставку, основание и подключение уточните при заказе.',
    'bani/modulnye-pod-klyuch':'В цену включены печь и установка модуля. Перевозка и подключение оплачиваются отдельно.',
    'bani/karkasnye-pod-klyuch':'В цену входят печь и сборка. Доставка, основание и коммуникации рассчитываются отдельно.'
  }
  const note=highlights[slug]?' <p class="selectionNote">'+highlights[slug]+'</p>':''
  const costs=e.cat==='doma'||e.cat==='bani'||slug==='terrasy'?'':`<section class="pricing"><h2>${isRoot?'Цены и условия заказа':'Что входит в стоимость'}</h2><p>${itemLink(from)} (${dimensions(from)}) стоит ${money(from.price)}.${from!==to?' '+itemLink(to)+' ('+dimensions(to)+') — '+money(to.price)+'.':''}</p>${details}${comparison}<p>${nav(delivery,'Доставка и монтаж')} · ${nav(guide,'Как выбрать проект')}</p></section>`
  const {markup}=facets(e.cat,e.slice,esc)
  html=`
  <h1 id="title">${e.h1||e.label}</h1>
  
  ${note}${shortcuts}
  <div id="resultsList">
  <div class="bar" id="results">
  ${markup?`<button type="button" id="filterToggle" aria-controls="filterPanel" aria-expanded="false">${icon('filter')}Фильтры<span id="filterCount" hidden></span>${icon('down')}</button>`:''}
  <span id="amount" aria-live="polite">${count(e.total)}</span>
  <label class="sorting">${icon('sort')}<select id="sort" aria-label="Сортировка"><option value="">По умолчанию</option>${e.slice.some(m=>m.price>0)?'<option value="cheap">Сначала дешевле</option><option value="expensive">Сначала дороже</option>':''}<option value="small">По площади</option></select></label></div>
  <button type="button" id="queryChip" hidden></button>
  <section id="filterPanel" aria-label="Подбор проектов" hidden>
   <div id="facets">${markup}</div>
   <div class="filter-footer">
    <button type="button" id="showProjects" class="btn">Показать ${count(e.total)}</button>
    <button type="button" data-reset id="reset" hidden>Сбросить</button>
   </div>
  </section>
  <h2 class="sr">Проекты в подборке</h2>
  <div class="cards" id="products">${e.slice.map(card).join('')}${lead}</div></div>
  <section class="advice">${costs}<h2>${e.cat==='doma'?'Как выбрать дом':'Что учесть при выборе'}</h2><p>${e.tip}</p>
  ${related.length?dialogs('Другие подборки','<span class="extraLinks">'+related.map(x=>nav(x)).join(' ')+'</span>'):''}</section>`
 }
 if(e.m){
  const m=e.m, included=m.tags.includes('turnkey')
  const near=models.filter(x=>x.id!==m.id&&x.cat===m.cat).sort((a,b)=>Number(b.type===m.type)-Number(a.type===m.type)||Math.abs(m.price-a.price)-Math.abs(m.price-b.price)).slice(0,3)
  const other=pages.filter(p=>p.cat===m.cat&&!p.type&&Object.keys(p.filter).length>1&&select(p.filter).includes(m)).sort((a,b)=>Number(!!b.filter.style||!!b.filter.season)-Number(!!a.filter.style||!!a.filter.season))
  const plans=(m.plans||[]).filter(Boolean)
  const productPrice=m.price?(m.title?'от ':'')+money(m.price):'Цена по запросу'
  const summary=m.title?m.description
   .replace(/Для расчёта выберите тёплый контур без внутренней отделки или один из двух вариантов под ключ\./,'')
   .replace(/Для расчёта укажите комплектацию и место строительства\./,'')
   .replace(/Для расчёта доставки укажите адрес участка и ширину въезда\./,'')
   .trim():m.description
  const deliveryText=m.title?'Стоимость доставки и монтажа рассчитаем с учётом адреса участка.':included?'Монтаж включён в стоимость. Доставку рассчитаем отдельно.':'Доставку и монтаж рассчитаем отдельно.'
  const kitTitle=m.title?(m.price?'Комплектации и цены':'Варианты комплектации'):'Базовая комплектация'
  const variants=m.title?(m.packages.length?'<div class="productOptions">'+m.packages.map(kit=>{
   const label=esc(kit.label.replace('Теплый','Тёплый').replace('Премиум +','Премиум Плюс'))
   const values=kit.options.map(o=>o.price).filter(n=>n>0)
   const multiple=kit.options.length>1
   const shown=values.length?(multiple?'от ':'')+money(Math.min(...values)):m.price?'По запросу':''
   const options=multiple&&m.price?`<p>Цены по планировкам</p><dl class="planPrices">${kit.options.map(o=>`<div><dt>${esc(o.code)}</dt><dd>${o.price?money(o.price):'По запросу'}</dd></div>`).join('')}</dl>`:''
   return `<details class="packageRow">
    <summary><span>${label}</span>${shown?'<strong>'+shown+'</strong>':''}<i aria-hidden="true"></i></summary>
    <div class="packageBody">
     ${kit.included.length?'<ul>'+kit.included.map(line=>'<li>'+esc(line)+'</li>').join('')+'</ul>':''}
     ${kit.excluded?'<p>Не входит в стоимость</p><div>'+esc(kit.excluded)+'</div>':''}
     ${m.packageNote?'<div>'+esc(m.packageNote)+'</div>':''}
     ${options}
    </div>
   </details>`
  }).join('')+'</div>':'<p class="productDescription">'+esc(m.packageNote)+'</p>'):`<ul class="kit">${m.kit.map(x=>`<li>${icon('check')}${esc(x)}</li>`).join('')}</ul>`
  html=`<section class="product">
  <div class="productIntro"><h1>${name(m)}</h1><p class="dims">${dimensions(m)}${m.title||m.type==='tub'?'':' · '+num(m.area)+' м² по габаритам'}${m.cat==='doma'?(m.tags.includes('winter')?' · С утеплением':m.tags.includes('summer')?' · Летний дом':''):''}</p><div class="buy"><b>${productPrice}</b></div></div>
  <div class="productGallery">
    <div class="hero${m.title?' supplierHero':''}">${picture(m.pic,name(m),'full','high')}</div>
    ${plans.length?`<div class="productPlans${plans.length===1?' singlePlan':''}" aria-label="Планировки">${plans.map((pic,i)=>`<button type="button" class="planTile" aria-haspopup="dialog" aria-label="Увеличить планировку ${i+1}" data-plan><img loading="lazy" decoding="async" src="${esc(pic)}" alt="Планировка ${esc(name(m))} — ${i+1}"><span class="planZoom" aria-hidden="true">${icon('search')}</span></button>`).join('')}</div>`:''}
  </div>
  <div class="productBody">
    ${summary?`<p class="productDescription">${esc(summary)}</p>`:''}
    ${lead}
    ${variants?`<section class="productSpecs"><h2>${kitTitle}</h2>${variants}</section>`:''}
    ${nav(delivery,`<div class="deliveryCopy"><strong>Доставка и монтаж</strong><p>${deliveryText}</p>${m.tags.includes('piles')?'<p>Возможна установка на сваи после оценки участка. Основание в базовую стоимость не входит.</p>':''}</div><span class="deliveryArrow">${icon('arrow')}</span>`,'deliveryCard')}
  </div></section>
  <section class="similar"><h2>Похожие проекты</h2>${grid(near)}${row([productType(m),...other.slice(0,4),...short(across[m.cat]).slice(0,1)])}</section>`
 }
 if(e.mode==='map')html=`<h1>Карта сайта</h1><p>${nav(delivery)} · ${nav(guide)}</p>
  <div class="map">${sections.map(s=>`<section><h2>${nav(s)}</h2>${row([...sublinks(s),...pages.filter(p=>p.cat===s.cat&&p.path!==s.path)],'maplinks')}</section>`).join('')}
  <section><h2>По технологии</h2>${nav(findPage('/catalog/modulnye-konstrukcii/na-svayah/'))}</section></div>`
 if(e.mode==='delivery'){
  html=`<section class="reading"><h1>${e.label}</h1>
   <h2>Как узнать стоимость доставки</h2>
   <p>Оставьте заявку в карточке проекта. Во время звонка назовите ближайший населённый пункт и расскажите, как подъехать к участку. Отдел продаж рассчитает перевозку и разгрузку с учётом маршрута и размеров постройки.</p>
   <h2>Что проверить на участке</h2>
   <p>Измерьте ширину ворот и расстояние от дороги до места установки. Сделайте фотографии узких поворотов и площадки для разгрузки. По ним специалист сможет уточнить, понадобится ли кран.</p>
   <h2>Какие работы входят в цену</h2>
   <p>Проверьте строку о монтаже в карточке проекта. Если сборка уже входит в комплект, повторно оплачивать её не нужно. Отдельно уточните стоимость подготовки площадки, основания и подключения коммуникаций.</p>
   ${row([guide,...sections])}</section>`
 }
 if(e.mode==='guide'){
  html=`<article class="reading"><h1>${e.title}</h1>
   <p>Сначала решите, как часто вы будете приезжать на дачу и сколько человек останется на ночь. Затем проверьте, поместится ли постройка на участке и что входит в цену. У двух проектов с одинаковыми габаритами могут сильно отличаться и планировка, и стоимость установки.</p>
   <h2>Какой дом подойдёт для летних и зимних поездок</h2>
   <p>Для выходных вдвоём посмотрите ${link('/catalog/doma/letnie-domiki/','летние дома')}. Например, в студии ${link('/project/iva/','«Ива»')} размером 5 × 3 м есть гардероб у входа. Если с вами ездят дети, проверьте, можно ли попасть на кухню, не проходя через спальню.</p>
   <p>Для поездок зимой сравните ${link('/catalog/doma/uteplennye/','утеплённые дома')}. Уточните, как утеплены пол, стены и крыша, какое предусмотрено отопление и как будет устроено водоснабжение зимой.</p>
   <h2>Сколько места останется внутри бани 6 × 3 м</h2>
   <p>В каталоге 18 м² — площадь по внешним габаритам. В неё могут входить и стены, и открытая терраса. Запросите размеры каждого помещения по внутренним стенам.</p>
   <p>У ${link("/project/lk-korundclassik/","бани «Ольха»")} две секции — парная и предбанник. В ${link("/project/lk-korundclassikplus/","проекте «Липа»")} дополнительно предусмотрены отдельная помывочная и комната отдыха.</p>
   <h2>Готовый модуль или сборка на участке</h2>
   <p>Наметьте углы постройки на участке и проверьте, куда будут открываться двери. Для готового модуля нужен подъезд к месту разгрузки. Если дорога узкая или перед воротами крутой поворот, обсудите сборку на месте. Для неё понадобится площадка под материалы.</p>
   <h2>Как сравнить стоимость двух проектов</h2>
   <p>Откройте обе карточки и сверьте базовую комплектацию. Уточните, входят ли в смету сборка и разгрузка. Для бани проверьте также наличие печи и полков.</p>
   <p>Оставьте заявку и назовите специалисту оба проекта. Попросите отдел продаж указать в каждой смете стоимость доставки, разгрузки, основания, монтажа и подключения коммуникаций. Так вы сможете сравнить итоговые суммы при одинаковом объёме работ.</p>
   ${row([sections[0],sections[1],delivery])}</article>`
 }

 if(missing)html=`<section class="reading"><h1>Страница не найдена</h1><p>Ссылка устарела или проект снят с публикации.</p>${nav(homePage,'Открыть каталог','btn')}</section>${row(sections)}`
 if(e.mode==='legal')html=`<section class="reading"><h1>${e.label}</h1><p>${e.content}</p>${e.path==='/reklama/'?`<p>Чтобы отказаться от рекламы, позвоните в отдел продаж по номеру ${call()}.</p>`:''}</section>`
 if(!html.includes('data-lead'))html+=lead
 const title=esc(e.title+' | ДРЕВО')
 const pictureId=e.m?.pic||e.slice?.[0]?.pic||lookup(e.cat)?.pic||'house'
 return `<!doctype html>
<html lang="ru"><head>
<meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
<title>${title}</title><meta name="description" content="${esc(e.desc)}">
<meta name="robots" content="${live&&!missing&&e.mode!=='legal'?'index,follow,max-image-preview:large':'noindex,follow'}">
${missing?'':`<link rel="canonical" href="${origin+e.path}">
<meta property="og:url" content="${origin+e.path}"><meta property="og:title" content="${title}"><meta property="og:description" content="${esc(e.desc)}"><meta property="og:type" content="website"><meta property="og:locale" content="ru_RU"><meta property="og:image" content="${pictureId.startsWith("https:")?pictureId:origin+"/assets/pics/"+pictureId+"-"+large(pictureId)+".webp"}">
<script type="application/ld+json">${structured(e,crumbs)}</script>`}
<link rel="icon" href="${root}assets/icon.svg"><link rel="stylesheet" href="${root}assets/site.css?v=${process.env.DREVO_VERSION||8}">
<script defer src="${root}assets/site.js?v=${process.env.DREVO_VERSION||8}"></script></head>
<body data-path="${e.base?.path||e.path}" data-mode="${e.mode}" data-root="${root}" data-offline="${!online&&!missing}"><a class="skip" href="#main">К содержанию</a>
${header}<main class="wrap" id="main">
${trail}${html}</main>${footer}
${e.mode==='home'?'':'<div id="leadBar" hidden>'+trigger+'</div>'}
<dialog id="leadSheet" aria-label="Оставить заявку"><button type="button" class="sheetClose" aria-label="Закрыть форму">${icon('close')}</button></dialog></body></html>`
}
const sitePaths=entries.map(e=>e.path)
const allowed=new Set(sitePaths)
const pathPattern=/^\/(?:[a-z0-9-]+\/)*(?:[a-z0-9-]+\.html)?$/
for(const p of sitePaths)if(!pathPattern.test(p))throw Error('Некорректный адрес '+p)
for(const [old,next] of Object.entries(redirects)){
 if(!pathPattern.test(old)||allowed.has(old)||!allowed.has(next))throw Error('Проверьте перенаправление '+old+' → '+next)
}
for(const prop of ['path','title','desc']){
 const seen=new Set()
 for(const e of entries){
  if(!e[prop]||seen.has(e[prop]))throw Error('Пропуск или повтор '+prop+' на '+e.path)
  seen.add(e[prop])
 }
}
// Проверяем именно собранную HTML-навигацию, доступную без браузерного JavaScript.
const documents=new Map(),edges=new Map(),incoming=new Map(),distances=new Map([['/',0]])
for(const e of entries){
 const html=render(e)
 if((html.match(/<form data-lead/g)||[]).length!==1||/демонстрац|демо(?:версия)?\b|прототип|тестов|Страница [0-9]+|data-open="filter"/iu.test(html))throw Error('Проверка страницы '+e.path)
 if(e.mode==='list'&&(!e.cat||e.slice.some(item=>item.cat!==e.cat)))throw Error('Смешанные категории '+e.path)
 if((html.match(/<h1\b/g)||[]).length!==1||!html.includes('<link rel="canonical" href="'+origin+e.path+'">'))throw Error('H1 или canonical на '+e.path)
 e.h1=html.match(/<h1[^>]*>(.*?)<\/h1>/s)[1].replace(/<[^>]*>/g,'')
 const links=new Set()
 for(const [,href] of html.matchAll(/<a\b[^>]*?href="([^"]+)"/g)){
  if(href===e.m?.sourceUrl||href.startsWith('#')||href==='tel:'+phone)continue
  const u=new URL(href,origin+e.path)
  const target=u.pathname.replace(/\/index\.html$/,'/')
  if(u.origin!==origin||!allowed.has(target))throw Error('Ссылка '+e.path+' → '+href)
  if(target!==e.path)links.add(target)
 }
 for(const p of links)incoming.set(p,(incoming.get(p)||0)+1)
 for(const [,asset] of html.matchAll(/(?:src="|srcset="|, )((?:\.\.\/|\/)*assets\/[a-z0-9./-]+)/g)){
  const file=new URL(asset,origin+e.path).pathname.slice(1)
  if(file.startsWith('assets/pics/')&&!fs.existsSync(path.join(dir,file)))throw Error('Не найдена иллюстрация '+file)
 }
 documents.set(e.path,html)
 edges.set(e.path,links)
}
for(const [p,depth] of distances)for(const next of edges.get(p))if(!distances.has(next))distances.set(next,depth+1)
for(const p of sitePaths)if(!distances.has(p))throw Error('На страницу нет пути с главной '+p)
const xml=`<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${entries.filter(e=>e.mode!=='legal').map(({path:p})=>'  <url><loc>'+esc(origin+p)+'</loc></url>').join('\n')}
</urlset>`
const httpRules=Object.entries(redirects)
const apache=`Options -Indexes -MultiViews
DirectoryIndex index.html
ErrorDocument 404 /404.html
RewriteEngine On
${httpRules.map(([old,next])=>'RewriteRule ^'+old.slice(1).replaceAll('.','\\.').replace(/\/$/,'/?')+'$ '+(online?origin:'')+next+' [R=301,L]').join('\n')}
RewriteCond %{THE_REQUEST} "\\s/+([^?\\s]*/)?index\\.html[?\\s]" [NC]
RewriteRule ^(.*)index\\.html$ ${online?origin:''}/$1 [R=301,L]
${online?`RewriteCond %{HTTPS} !=on [OR]
RewriteCond %{HTTP_HOST} !^${base.host.replaceAll('.','\\.')}$ [NC]
RewriteRule ^ ${origin}%{REQUEST_URI} [R=301,L]`:''}
<IfModule mod_deflate.c>
 AddOutputFilterByType DEFLATE text/html text/css application/javascript text/javascript application/xml image/svg+xml
</IfModule>
<IfModule mod_expires.c>
 ExpiresActive On
 ExpiresByType image/webp "access plus 30 days"
 ExpiresByType image/avif "access plus 30 days"
</IfModule>
AddType image/avif .avif
AddType image/webp .webp
`
const css=read('src/style.css')+'\n'+read('src/catalog.css')
const client=read('src/client.js').replace('/* listing */',()=>read('src/listing.js'))
write('assets/site.css',css.replace(/\s+/g,' '))
write('assets/site.js',`(()=>{"use strict";const DATA=${JSON.stringify({...data,models:models.map(({description,packages,packageNote,...m})=>m),pages:pages.map(({path,label,h1,filter})=>({path,label,h1,filter}))})};\n${facets.toString()}\n${ui.toString()}\n${client}\n})();`)
write('assets/icon.svg','<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 40 40"><rect width="40" height="40" rx="9" fill="#204332"/><path d="M7 25h3V8h20v17h3v7h-5v-3H12v3H7zm9 0h8V13h-8z" fill="#fff" fill-rule="evenodd"/></svg>')
if(online){
 fs.copyFileSync(path.join(dir,'assets/logo.svg'),path.join(out,'assets/logo.svg'))
 fs.cpSync(path.join(dir,'assets/pics'),path.join(out,'assets/pics'),{recursive:true})
}
for(const [p,html] of documents)write(routeFile(p),html)
for(const [old,next] of httpRules){
 if(!online&&old.endsWith('/')){
   const target='../'.repeat(old.split('/').filter(Boolean).length)+routeFile(next)
   write(routeFile(old),`<!doctype html><html lang="ru"><meta charset="utf-8"><meta name="robots" content="noindex"><meta http-equiv="refresh" content="0;url=${target}"><title>Страница переехала</title><a href="${target}">Открыть новый раздел</a></html>`)
 }
}
write('404.html',render({mode:'404',path:'/404.html',title:'404 — Страница не найдена',desc:'Проверьте адрес или перейдите в каталог ДРЕВО.'}))
write('sitemap.xml',xml)
if(!online)write('sitemap.template.xml',xml.replaceAll(origin,'{{SITE_URL}}'))
write('robots.txt',`User-agent: *
Allow: /
Clean-param: utm_source&utm_medium&utm_campaign&utm_content&utm_term&yclid&gclid /
${live?'Sitemap: '+origin+'/sitemap.xml':'# Preview only. HTML pages use noindex.'}
`)
write('.htaccess',apache)
write('_redirects',httpRules.map(([a,b])=>a+'  '+b+'  301').join('\n')+'\n')
write('_headers','/assets/pics/*\n  Cache-Control: public, max-age=2592000\n/404.html\n  X-Robots-Tag: noindex\n')
if(!online){
 write('src/routes.json',JSON.stringify({sitePaths,redirects}))
 write('SEO-map.csv','\uFEFF'+[['Адрес','Группа','Title','Фильтр','Моделей','H1','Description','Canonical (локально)','Переходов с главной','Входящих страниц'],...entries.map(e=>[e.path,e.mode,e.title+' | ДРЕВО',e.filter?new URLSearchParams(e.filter).toString():'',e.total||'',e.h1,e.desc,origin+e.path,distances.get(e.path),incoming.get(e.path)||0])].map(row=>row.map(x=>'"'+String(x).replaceAll('"','""')+'"').join(';')).join('\r\n'))
}
console.log({out,origin,live,models:models.length,catalog:pages.length,pages:entries.length,redirects:httpRules.length,maxDepth:Math.max(...distances.values())})

