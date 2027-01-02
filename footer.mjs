export function footerLinks(sections,findPage,nav){
 const links={
  doma:['modulnye-s-montazhom','karkasnye-s-montazhom','6x6','s-odnoy-spalney','s-dvumya-spalnyami','do-1000000'],
  bani:['6x3','s-terrasoy','s-komnatoy-otdyha','modulnye-pod-klyuch'],
  hozbloki:['bytovki-6x3','bytovki-s-ustanovkoy','s-drovnikom','masterskie'],
  terrasy:['pod-klyuch','pristroennye','6x3','otkrytye','osteklennye','besedki-3x3','zasteklennye-besedki'],
  aksessuary:['kupeli','kupeli-s-podogrevom','holodnye-kupeli']
 }
 return '<nav class="footer-catalog" aria-label="Подборки каталога">'+sections.map(s=>{
  const items=links[s.cat].map(slug=>findPage(s.path+slug+'/')).filter(Boolean)
  return `<details class="footer-group"><summary>${s.label}</summary>${nav(s,'Весь раздел')}${items.map(p=>nav(p)).join('')}</details>`
 }).join('')+'</nav>'
}
