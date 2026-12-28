// Gameplay records visual state independently from the native renderer. A stage owns
// its drawables and timers so switching stages also cancels pending effects.
export class Actor {
    pose=-1; hinge=0
    visible=true; dead=false; alpha=1; depth=0; scroll=1; tint=0xffffff
    ox=.5; oy=.5; flipX=false; flipY=false; angle=0; scaleX=1; scaleY=1
    width=1; height=1; additive=false; text=''; font=18; color='#ffffff'
    kind:string; x:number; y:number; texture:string
    constructor(kind:string,x=0,y=0,key='') {
        this.kind=kind; this.x=x; this.y=y; this.texture=key
        if(key.includes('panorama')){this.width=2172; this.height=724}
        if(key==='dawn'){this.width=1672;this.height=941}
    }
    setPosition(x:number,y:number){this.x=x;this.y=y;return this}
    setX(x:number){this.x=x;return this}
    setDepth(n:number){this.depth=n;return this}
    setAlpha(n:number){this.alpha=n;return this}
    setAngle(n:number){this.angle=n;return this}
    setRotation(r:number){this.rotation=r;return this}
    set rotation(r:number){this.angle=r*180/Math.PI}
    get rotation(){return this.angle*Math.PI/180}
    setTexture(k:string){this.texture=k;return this}
    setTint(c:number){this.tint=c;return this}
    setTintFill(c:number){return this.setTint(c)}
    clearTint(){return this.setTint(0xffffff)}
    setText(t:string){this.text=t;return this}
    setColor(t:string){this.color=t;return this}
    setVisible(v:boolean){this.visible=v;return this}
    setScale(x:number,y=x){this.scaleX=x;this.scaleY=y;return this}
    set scale(v:number){this.setScale(v)}
    get scale(){return this.scaleX}
    set displayWidth(w:number){this.scaleX=w/this.width}
    set displayHeight(h:number){this.scaleY=h/this.height}
    get displayWidth(){return this.width*this.scaleX}
    get displayHeight(){return this.height*this.scaleY}
    setDisplaySize(w:number,h:number){return this.setScale(w/this.width,h/this.height)}
    setOrigin(x:number,y=x){this.ox=x;this.oy=y;return this}
    setFlipX(x:boolean){this.flipX=x;return this}
    setFlip(x:boolean,y:boolean){this.flipX=x;this.flipY=y;return this}
    setScrollFactor(x:number){this.scroll=x;return this}
    setBlendMode(mode:string){this.additive=mode==='ADD';return this}
    destroy(){this.dead=true}
}
export class Ink extends Actor {
    [op:string]:any;
    commands:any[][]=[];revision=0
    constructor(){super('ink')}
    clear(){this.commands.length=0;this.revision++;return this}
}
for(const op of ['fillStyle','lineStyle','beginPath','moveTo','lineTo','strokePath','fillEllipse','strokeEllipse','fillTriangle','fillCircle','strokeCircle','lineBetween','fillRect','fillRoundedRect','strokeRoundedRect','arc','strokePoints','fillPoints']){
    Ink.prototype[op]=function(...args:any[]){this.commands.push([op,...args]);this.revision++;return this}
}
export class Stage {
    actors:Actor[]=[]
    private animations:any[]=[]
    private put<T extends Actor>(a:T){this.actors.push(a);return a}
    add={
        image:(x:number,y:number,key:string)=>this.put(new Actor('image',x,y,key)),
        graphics:()=>this.put(new Ink()),
        text:(x:number,y:number,str:string,opts:any)=>{
            const a=this.put(new Actor('text',x,y))
            a.font=parseInt((opts.font||opts.fontSize||'').match(/\d+/)?.[0]||'16')
            return a.setText(str).setColor(opts.color)
        },
        rectangle:(x:number,y:number,w:number,h:number,col:number,alpha=1)=>this.put(new Actor('rect',x,y)).setDisplaySize(w,h).setTint(col).setAlpha(alpha),
        ellipse:(x:number,y:number,w:number,h:number,col:number,alpha=1)=>this.put(new Actor('ellipse',x,y)).setDisplaySize(w,h).setTint(col).setAlpha(alpha)
    }
    cam={
        scrollX:0,width:1280,height:720,rumble:0,power:0,fade:0,rate:0,flare:0,
        shake:(ms:number,p:number)=>{this.cam.rumble=ms;this.cam.power=p},
        fadeIn:(ms:number,..._color:number[])=>{this.cam.fade=1;this.cam.rate=-1/ms},
        fadeOut:(ms:number,..._color:number[])=>{this.cam.fade=0;this.cam.rate=1/ms},
        flash:(ms:number,..._color:number[])=>{this.cam.flare=ms}
    }
    tweens={add:(t:any)=>{
        const fields=['x','y','alpha','scale','scaleY'].filter(k=>typeof t[k]==='number')
        this.animations.push({t,elapsed:-(t.delay||0),fields:fields.map(k=>[k,t.targets[k]])})
    }}
    advance(ms:number){
        const c=this.cam
        c.rumble=Math.max(0,c.rumble-ms);c.flare=Math.max(0,c.flare-ms);c.fade=Math.max(0,Math.min(1,c.fade+c.rate*ms))
        for(let i=this.animations.length-1;i>=0;i--){
            const a=this.animations[i],t=a.t
            a.elapsed+=ms
            if(a.elapsed<0)continue
            let u=Math.min(1,a.elapsed/t.duration)
            if(t.ease)u=1-(1-u)**2
            for(const [k,x] of a.fields)t.targets[k]=x+(t[k]-x)*u
            if(u>=1){
                if(t.repeat===-1)a.elapsed=0
                else{this.animations.splice(i,1);t.onComplete?.()}
            }
        }
        for(let i=this.actors.length-1;i>=0;i--)if(this.actors[i].dead)this.actors.splice(i,1)
    }
}

// Both the touch controls and the ribbon read the same live ability state.
export function canDash(s:any){return !!(s.c.tier&&!s.trial&&!s.stag)}
export function travelBadges(s:any,d:any,tr:any){
    const slots:{name:string,kind:string,ready:boolean,lit:boolean}[]=[]
    function add(kind:string,name:string,ready=true,lit=false){slots.push({kind,name,ready,lit})}
    add('blade',s.stag?tr('弹反','Parry'):s.casting?tr('蓄力','Aim'):tr('扇刃','Blade'),!s.rest,!!(s.parry||s.casting&&s.chargeReady))
    if(d.feather)add('feather',tr('二段跳','Leap'),s.extra&&s.jumpCD<=0)
    if(s.rings?.length)add('hook',tr('牵丝','Tether'),true,!!s.hookReady)
    if(canDash(s))add('dash',tr('冲刺','Dash'),s.cool<=0&&s.canDash,s.dashing>0)
    if(s.c.tier===2&&canDash(s))add('glide',tr('滑翔','Glide'),true,!!s.gliding)
    return slots
}
export function travelGifts(s:any,tr:any,touch:boolean){
    const list:string[]=[]
    if(s.pickup?.type===0)list.push(tr('露心','Dew')+' +'+s.pickup.healed)
    if(s.boosted>0)list.push(tr('风铃 ','Gale ')+Math.ceil(s.boosted)+'s')
    if(s.slick>0)list.push(tr('流璃 ','Slip ')+Math.ceil(s.slick)+'s')
    if(s.hasWing)list.push(touch?tr('星翎 ×1','Wing ×1'):tr('星翎 [Q]','Wing [Q]'))
    if(s.flying>0)list.push(tr('飞行 ','Flight ')+Math.ceil(s.flying)+'s')
    return list
}
