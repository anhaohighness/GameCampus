// Shared 1280 x 720 design coordinates for drawing and hit testing.
const buttons={jump:[1160,589,58],pulse:[1020,616,56],hook:[1100,454,46],dash:[950,492,44],wing:[1192,347,42]}
export function touchLayout(options){
    const layout:Record<string,number[]>={}
    const scale=options.largeButtons?1.14:1
    for(const [key,[x,y,r]] of Object.entries(buttons))
        layout[key]=[options.leftHand?1280-x:x,y,r*scale]
    return layout
}
export function actionAt(layout:Record<string,number[]>,x:number,y:number,visible:(k:string)=>boolean){
    let best=1,key=''
    for(const [k,[u,v,r]] of Object.entries(layout)){
        const d=Math.hypot(x-u,y-v)/(r+9)
        if(d<best&&visible(k)){key=k;best=d}
    }
    return key
}
export function stickOrigin(settings,x?:number,y?:number){
    if(settings.floating&&x!==undefined&&y!==undefined){
        const edge=Math.min(344,Math.max(96,settings.leftHand?1280-x:x))
        return {x:settings.leftHand?1280-edge:edge,y:Math.min(624,Math.max(390,y))}
    }
    return {x:settings.leftHand?1125:155,y:573}
}
export function axis(x:number,y:number,dead:number){
    const h=Math.hypot(x,y)
    if(!Number.isFinite(h)||h<=dead)return {x:0,y:0}
    const scale=Math.min(1,(h-dead)/(1-dead))/h
    return {x:x*scale,y:y*scale}
}
export function padDirection(x:number,y:number,previous:string){
    const h=Math.max(Math.abs(x),Math.abs(y))
    if(h<.36)return ''
    if(h<.61)return previous
    return Math.abs(x)>Math.abs(y)?(x>0?'right':'left'):(y>0?'up':'down')
}
export function spatialNext(hits:{x:number,y:number}[],cursor:number,dir:string){
    const origin=hits[cursor]
    if(!origin)return cursor
    const vertical=dir==='up'||dir==='down'
    const sign=dir==='up'||dir==='left'?-1:1
    let next=cursor,score=Infinity
    hits.forEach((h,i)=>{
        const dx=h.x-origin.x,dy=h.y-origin.y
        const along=(vertical?dy:dx)*sign, across=Math.abs(vertical?dx:dy)
        if(along<=1)return
        const cost=along+across*2.2+across*across/along
        if(cost<score){score=cost;next=i}
    })
    return next
}
// Tilt is presentation-only. Keep the zoom continuous as motion settles.
export function cameraOffset(old:{x:number,y:number},rx:number,ry:number,dt:number,strength:number){
    const rate=(v:number)=>Number.isFinite(v)?Math.sign(v)*Math.tanh(Math.max(0,Math.abs(v)-2)/36):0
    const k=1-Math.exp(-Math.min(.1,Math.max(0,dt))*5)
    const x=old.x+(rate(rx)*17*strength-old.x)*k
    const y=old.y+(rate(ry)*9*strength-old.y)*k
    return {x:Math.abs(x)<.01?0:x,y:Math.abs(y)<.01?0:y}
}

// SHOW_ALL keeps buttons in design coordinates. Extend only the background
// beyond that rectangle when the native camera exposes more of the canvas.
export function coverScale(w:number,h:number){
    if(!(w>0&&h>0))return 1.01
    const ratio=w*720/(h*1280)
    return Math.max(ratio,1/ratio)*1.01
}
