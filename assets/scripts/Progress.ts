// Old campaigns can omit optional fields. Never merge an unchecked nested save into live state.
const key='dancingstar-native-v3'
const backup=key+'-backup'
const object=(v:any)=>v!==null&&typeof v==='object'&&!Array.isArray(v)
const list=(v:any,ok:(x:any)=>boolean)=>Array.isArray(v)&&v.every(ok)
const text=(x:any)=>typeof x==='string'
const index=(x:any)=>Number.isSafeInteger(x)&&x>=0
const tile=(p:any,i:any)=>index(i)&&i<p.tiles.length
const fields=['active','zone','stage','checkpoint','lantern','duel','feather','pendingPass','passStep','visit']

function validMap(v:any,p:any):boolean{
    return object(v)&&list(v.seen,i=>tile(p,i))&&
        ['open','broken','found'].every(k=>v[k]==null||typeof v[k]==='boolean')&&
        (v.floor==null||index(v.floor)&&v.floor<(p.floors?.length||1))&&
        (v.inner==null||!!p.cell&&validMap(v.inner,p.cell))
}
function validTrip(v:any,p:any):boolean{
    return object(v)&&tile(p,v.at)&&list(v.keys,i=>tile(p,i)&&p.tiles[i][3]==='seal')&&
        new Set(v.keys).size===v.keys.length&&
        (v.inside==null||!!p.cell&&validTrip(v.inside,p.cell))
}
function position(v:any,routes:any){
    const route=text(v.stage)&&Object.hasOwnProperty.call(routes,v.stage)?routes[v.stage]:null
    if(!route)return v.stage==null&&v.visit==null&&v.active!==0
    if(v.visit!=null&&(v.visit.id!==v.stage||!validTrip(v.visit,route.explore)))return false
    if(v.passStep!=null&&!index(v.passStep))return false
    return v.lantern==null||text(v.lantern)
}
function validReturn(r:any,routes:any){
    return object(r)&&text(r.stage)&&position(r,routes)&&Object.keys(r).every(k=>fields.includes(k))&&
        index(r.zone)&&index(r.checkpoint)&&[0,-1].includes(r.active)
}
function validRecord(id:string,rec:any,routes:any){
    return Object.hasOwnProperty.call(routes,id)&&validMap(rec,routes[id].explore)
}
function inspect(v:any,routes:any){
    if(!object(v)||!list(v.cleared,text))return null
    // Work on a decoded copy only. A repaired candidate ranks below an intact native backup.
    let intact=true
    const discard=(k:string)=>{delete v[k];intact=false}
    for(const k of ['__proto__','constructor','prototype'])if(Object.hasOwnProperty.call(v,k))discard(k)
    for(const k of ['fireflies','scenes','endings'])if(v[k]!=null&&!list(v[k],text))discard(k)
    for(const k of ['seen','armorSeen'])if(v[k]!=null&&!list(v[k],index))discard(k)
    for(const k of ['explored','melodies']){
        if(v[k]==null)continue
        if(!object(v[k])){discard(k);continue}
        for(const [id,rec] of Object.entries(v[k])){
            if(k==='explored'?validRecord(id,rec,routes):list(rec,text))continue
            delete v[k][id];intact=false
        }
    }
    if(!position(v,routes)){
        discard('visit');discard('pendingPass');discard('passStep')
        if(!text(v.lantern))discard('lantern')
        if(!text(v.stage)||!Object.hasOwnProperty.call(routes,v.stage))discard('stage')
    }
    if(v.returnSave!=null&&!validReturn(v.returnSave,routes))discard('returnSave')
    return {data:v,intact}
}

export function readProgress(host:any,routes:any){
    let repaired=null
    for(const slot of [key,backup,'lumentide-campaign-v2']){
        if(slot==='lumentide-campaign-v2'&&repaired)break
        try{
            const raw=host.read(slot)
            if(!raw)continue
            const result=inspect(JSON.parse(raw),routes)
            if(result?.intact)return result.data
            if(result&&!repaired)repaired=result.data
        }catch{ /* Missing or truncated JSON. Keep looking. */ }
    }
    return repaired
}
export function writeProgress(host:any,routes:any,data:any){
    const next=JSON.stringify(data)
    if(!inspect(JSON.parse(next),routes)?.intact)throw Error('Invalid campaign state')
    const previous=host.read(key)
    if(previous===next)return
    let safe=false
    if(previous){
        try{safe=!!inspect(JSON.parse(previous),routes)?.intact}catch{ /* Keep existing backup. */ }
    }
    if(safe)host.write(backup,previous)
    host.write(key,next)
}
