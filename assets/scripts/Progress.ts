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
// Named lamps survive map edits. Only a return ticket uses its raw platform index.
function lampIndex(v:any,route:any){
    if(v.lantern==null)return 0
    const ordinal=route.checkpoints.indexOf(v.lantern)
    if(ordinal<0)return -1
    let n=0
    return route.steps.findIndex(row=>row[3]==='lamp'&&n++===ordinal)
}
function position(v:any,routes:any){
    const route=text(v.stage)&&Object.hasOwnProperty.call(routes,v.stage)?routes[v.stage]:null
    if(!route)return v.stage==null&&v.visit==null&&v.active!==0&&v.lantern==null&&v.pendingPass==null
    const lamp=lampIndex(v,route)
    if(lamp<0)return false
    if(v.visit!=null&&(v.visit.id!==v.stage||!validTrip(v.visit,route.explore)))return false
    if(v.passStep!=null&&!index(v.passStep))return false
    if(v.pendingPass!=null){
        if(v.pendingPass!==v.lantern||v.visit!=null)return false
        const turn=route.course.turns.find(t=>t.lamp===lamp)
        return !!turn&&(v.passStep??0)<turn.path.length
    }
    return !v.passStep
}
function validReturn(r:any,routes:any){
    return object(r)&&text(r.stage)&&position(r,routes)&&Object.keys(r).every(k=>fields.includes(k))&&
        r.zone===routes[r.stage].index&&r.checkpoint===lampIndex(r,routes[r.stage])&&[0,-1].includes(r.active)
}
function validRecord(id:string,rec:any,routes:any){
    return Object.hasOwnProperty.call(routes,id)&&validMap(rec,routes[id].explore)
}
// Convert only known lamp names. For return tickets also require an exact
// legacy platform number, so malformed tickets still use the repair path.
function migrateLamp(v:any,routes:any,ticket=false){
    if(!object(v)||!text(v.stage)||!text(v.lantern))return
    const route=routes[v.stage],legacy=route?.legacyLamps
    if(!legacy||!Object.prototype.hasOwnProperty.call(legacy,v.lantern))return
    const [old,name]=legacy[v.lantern]
    if(ticket&&v.checkpoint!==old)return
    v.lantern=name
    v.checkpoint=lampIndex(v,route)
}
function inspect(v:any,routes:any){
    if(!object(v)||!list(v.cleared,text))return null
    migrateLamp(v,routes)
    migrateLamp(v.returnSave,routes,true)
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
        if(!text(v.stage)||!Object.hasOwnProperty.call(routes,v.stage)){
            discard('stage');discard('lantern')
        }else if(lampIndex(v,routes[v.stage])<0){
            discard('lantern')
        }
    }
    if(v.returnSave!=null&&!validReturn(v.returnSave,routes)){
        const r=v.returnSave
        intact=false
        if(object(r)&&text(r.stage)&&Object.hasOwnProperty.call(routes,r.stage)){
            r.zone=routes[r.stage].index
            r.checkpoint=lampIndex(r,routes[r.stage])
        }
        if(!validReturn(r,routes))discard('returnSave')
    }
    return {data:v,intact}
}

export function readProgress(host:any,routes:any){
    let repaired=null,unreadable=false
    for(const slot of [key,backup,'lumentide-campaign-v2']){
        if(slot==='lumentide-campaign-v2'&&repaired)break
        // A storage exception must reach the caller. It does not mean an empty slot.
        const raw=host.read(slot)
        if(!raw)continue
        if(slot!== 'lumentide-campaign-v2')unreadable=true
        try{
            const result=inspect(JSON.parse(raw),routes)
            if(result?.intact)return result.data
            if(result&&!repaired)repaired=result.data
        }catch{ /* Missing or truncated JSON. Keep looking. */ }
    }
    if(!repaired&&unreadable)throw Error('No readable native save')
    return repaired
}
export function writeProgress(host:any,routes:any,data:any){
    const next=JSON.stringify(data)
    if(!inspect(JSON.parse(next),routes)?.intact)throw Error('Invalid campaign state')
    const previous=host.read(key)
    if(previous===next)return 'unchanged'
    let safe=false
    if(previous){
        try{safe=!!inspect(JSON.parse(previous),routes)?.intact}catch{ /* Keep existing backup. */ }
    }
    let degraded=false
    if(safe){
        try{host.write(backup,previous)}catch{degraded=true}
    }
    host.write(key,next)
    return degraded?'primary-only':'saved'
}
