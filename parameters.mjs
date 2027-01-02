const defaults={
 rooms:{taiga:1,iva:1,luga:1,may:1,dune:1,punkt:1,lager:2},
 bedrooms:{bor:1,ryabina:1,leto:1,klen:1,les:2,olhta:2,holm:2,rosa2:3},
 capacity:{breeze:4,onega:2,lava:3,kluch:6}
}
export function parameters(model){
 const values={}
 for(const [field,items] of Object.entries(defaults)) if(items[model.id])values[field]=items[model.id]
 return {...values,...model.params}
}
