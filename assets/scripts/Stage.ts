// Gameplay records visual state independently from the native renderer. A stage owns
// its drawables and timers so switching stages also cancels pending effects.
export class Actor {
    pose=-1; actionFrame=-1; hinge=0; swingY=0; slice=-1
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
    axis=1
    actors:Actor[]=[]
    private animations:any[]=[]
    private debris:{img:Actor,x:number,y:number,vx:number,spin:number,t:number}[]=[]
    fracture(land:Actor,reduced:boolean){
        land.visible=false
        if(reduced)return
        for(let i=0;i<6;i++){
            const dx=(i-2.5)*land.displayWidth/6,x=land.x+dx,y=land.y+land.displayHeight*(.5-land.oy)
            const img=this.add.image(x,y,land.texture).setDepth(4).setDisplaySize(land.displayWidth/6+1,land.displayHeight)
            img.slice=i
            this.debris.push({img,x,y,vx:dx*.53,spin:(i%2?-1:1)*(91+i*23),t:-Math.abs(i-2.5)*.027})
        }
    }
    clearDebris(){
        for(const {img} of this.debris)img.destroy()
        this.debris.length=0
    }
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
        waveTime:0,waveGain:0,waveX:0,waveY:0,
        wave(x:number,y:number,gain:number){
            this.waveTime=480;this.waveGain=gain;this.waveX=x;this.waveY=y
        },
        scrollX:0,scrollY:0,width:1280,height:720,rumble:0,power:0,fade:0,rate:0,flare:0,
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
        for(let i=this.debris.length-1;i>=0;i--){
            const d=this.debris[i],t=Math.max(0,d.t+=ms/1000)
            if(t>=.59){d.img.destroy();this.debris.splice(i,1);continue}
            d.img.setPosition(d.x+t*d.vx,d.y+942*t*t-44*t).setAngle(t*d.spin)
               .setAlpha(Math.min(1,(.59-t)*3)).setTint(0xffccaf)
        }
        c.waveTime=Math.max(0,c.waveTime-ms)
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
export function canDash(s:any){return !!s.c.tier}
// The trail separates blade cooldown from dash recovery. In a fork they share a timer.
export function bladeStatus(s:any){
    const a=s.area
    const casting=a?a.charge>0:!!s.casting
    const charge=casting?(a||s).charge:0
    const rest=(a?a.recovery:s.rest)||0
    const delay=(a||s).bladeDelay||rest||1
    const chargeReady=casting&&charge>=.32
    const progress=casting?Math.min(1,charge/.32):Math.max(0,1-rest/delay)
    return {casting,chargeReady,rest,progress}
}
export function travelBadges(s:any,d:any,tr:any){
    const slots:{name:string,kind:string,ready:boolean,lit:boolean}[]=[]
    function add(kind:string,name:string,ready=true,lit=false){slots.push({kind,name,ready,lit})}
    add('blade',s.stag?tr('弹反','Parry'):s.casting?tr('蓄力','Aim'):tr('扇刃','Blade'),!s.rest,!!(s.parry||s.casting&&s.chargeReady))
    if(d.feather)add('feather',tr('二段跳','Leap'),s.extra&&s.jumpCD<=0)
    if(s.rings?.length)add('hook',tr('牵丝','Tether'),true,!!s.hookReady)
    if(canDash(s))add('dash',tr('冲刺','Dash'),s.cool<=0&&s.canDash&&!(s.control>0&&s.affliction===3)&&!(s.recovery>0),s.dashing>0)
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

// The bolts pull apart as the locking strap releases. The cracks meet
// the six physical texture slices that fall when support is removed.
export function drawFracture(g:Ink,l:any,u:number){
    const x=l.x+l.w/2,y=l.y,c=u>.63?0xff6253:0xffcb72
    const width=l.land.displayWidth
    for(let i=-2;i<=2;i++){
        const a=x+i*width/6,r=7+u*l.land.displayHeight*.47
        for(const [size,col] of [[6,0x321f29],[2,c]]){
            g.lineStyle(size,col,.96).lineBetween(a-5,y-4,a+4,y+r*.28)
              .lineBetween(a+4,y+r*.28,a-3,y+r*.61).lineBetween(a-3,y+r*.61,a+5,y+r)
        }
    }
    const drop=y+9+5*u
    for(const side of [-1,1]){
        const pin=x+side*(17+u*20)
        g.lineStyle(9,0x321c25).lineBetween(x+side*5,drop,pin,drop)
        g.lineStyle(4,0xac6947).lineBetween(x+side*5,drop-1,pin,drop-1)
        g.fillStyle(0x251c2b).fillCircle(pin,drop,6).fillStyle(c).fillCircle(pin,drop,3)
    }
    g.fillStyle(c).fillTriangle(x-6,drop-3,x+6,drop-3,x,drop+5)
}

// Frame and leaf share the platform baseline. Only the leaf turns about its left edge.
export function woodDoor(stage:Stage,x:number,y:number,region:number){
    const frame=stage.add.image(x,y+4,'doorFrame'+region).setOrigin(.5,1).setDisplaySize(96,112).setDepth(5)
    const leaf=stage.add.image(x-26,y-6,'doorLeaf'+region).setOrigin(0,1).setDisplaySize(52,78).setDepth(5)
    return {x,frame,leaf,show(active:boolean,unlocked=true){
        frame.visible=leaf.visible=active
        frame.alpha=leaf.alpha=unlocked?1:.55
        leaf.setTint(unlocked?0xffffff:0x827989)
        leaf.swingY=0
    }}
}

// Switchbacks run in screen coordinates. Only the current landing and the next
// one are solid, so a return path may cross or end on its own starting ledge.
type Landing={x:number,y:number,w:number,enabled:boolean,land:Actor}
export class Passage extends Stage {
    door:ReturnType<typeof woodDoor>
    tiles:Landing[]=[]
    weak=0;jumpCD=0;flap=0;crack=0;pattern=0
    private dwell=0
    private lineTime=0
    private launchX=0
    private loose=false
    feedback=''
    feedbackTime=0
    healed=0
    private bladeContact=false
    private beast?:Actor
    private decoy?:Actor
    get crossing(){return this.turn.bridges.includes(this.index)}
    get mode(){return this.turn.mode}
    get tethered(){return this.lineTime>0}
    get lineReady(){return this.lineTime>.69}
    private center(i:number){return this.tiles[i].x+this.tiles[i].w/2}
    private pivot(){return {x:(this.center(this.index)+this.center(this.index+1))/2,y:this.tiles[this.index].y-240}}
    private tether(b:any,held:boolean){
        if(!this.crossing)return false
        const pivot=this.pivot(),from=this.tiles[this.index]
        if(!this.lineTime&&held&&b.support===from&&Math.hypot(b.center.x-pivot.x,b.center.y-pivot.y)<=455){
            this.launchX=b.center.x;this.lineTime=.001;this.loose=false
        }
        if(!this.lineTime)return false
        const d=Math.sign(this.target.x-from.x)
        this.face=d
        if(!held||this.lineTime>=.83){
            this.loose=this.lineReady
            b.setVelocity(d*(this.loose?132:230),this.loose?-435:-215)
            this.lineTime=this.buffer=this.grace=0
            return false
        }
        this.lineTime+=1/60
        const u=Math.min(1,this.lineTime/.83)
        const dx=this.launchX-pivot.x,theta=Math.atan2(dx,216)
        const angle=theta+(d*1.25-theta)*(.5-.5*Math.cos(u*Math.PI))
        const r=Math.hypot(dx,216)*(1-u)+246*u
        b.reset(pivot.x+Math.sin(angle)*r,pivot.y+Math.cos(angle)*r)
        return true
    }
    // The final two jumps in the tide basin descend over 300 px.
    // Start below both landings so a correct descent stays above the surface.
    private waterline(){return Math.max(this.tiles[this.index].y,this.target.y)+175-this.dwell*88}
    private hunterX=0
    private approach(){
        const d=Math.sign(this.center(this.index+1)-this.center(this.index))
        return {x:this.hunterX,y:this.tiles[this.index].y-38,d}
    }
    private respond(event:string,reduced:boolean){
        this.feedback=event;this.feedbackTime=event==='dew'?.8:1.15
        if(!reduced&&event!=='dew')this.cam.shake(95,.003)
    }
    private mechanics(b:any,reduced:boolean){
        const m=this.mode,g=this.lights,x=this.center(this.index),y=this.tiles[this.index].y
        if(this.beast)this.beast.visible=!this.atExit
        if(this.decoy)this.decoy.visible=!this.atExit
        if(this.atExit)return
        const z=this.center(this.index+1),v=this.target.y,t=reduced?0:this.age
        if(this.crossing){
            const a=this.pivot(),c=this.lineReady?0x66ffdf:0xffdc7a
            g.lineStyle(3,c,.86).strokeCircle(a.x,a.y,28).strokeCircle(a.x,a.y,16)
            g.fillStyle(c).fillCircle(a.x,a.y,8)
            if(this.lineTime)g.lineBetween(a.x,a.y,b.center.x,b.center.y)
        }
        if(m==='night'){
            const radius=128+12*Math.sin(t*4),cx=b.center.x,cy=b.center.y
            g.fillStyle(0x030920,.76)
            for(let j=-540;j<540;j+=12){
                const half=Math.sqrt(Math.max(0,radius*radius-j*j))
                g.fillRect(0,cy+j,Math.max(0,cx-half),12).fillRect(cx+half,cy+j,1280,12)
            }
            g.fillStyle(0xffe493,.18).fillCircle(cx,cy,radius*.85)
            this.target.land.alpha=Math.hypot(cx-z,cy-v)<195?1:.42
        }
        if(m==='mirror'&&this.decoy){
            const fake=x*2-z,px=fake<116||fake>1164?z+(x<640?260:-260):fake
            this.decoy.setPosition(px,v).setAlpha(.55+.18*Math.sin(t*4))
            g.lineStyle(3,0xd7bbff).lineBetween(px-12,v-38,px+12,v-14).lineBetween(px+12,v-38,px-12,v-14)
        }
        if(m==='gear'){
            for(const h of [this.tiles[this.index],this.target]){
                const cx=h.x+h.w/2,cy=h.y+42
                g.fillStyle(0x3b2631).fillCircle(cx,cy,32).lineStyle(4,0xffbd69).strokeCircle(cx,cy,28)
                for(let j=0;j<10;j++){
                    const a=j*.62832+t*2
                    g.lineBetween(cx+Math.cos(a)*21,cy+Math.sin(a)*21,cx+Math.cos(a)*38,cy+Math.sin(a)*38)
                }
            }
        }
        if(m==='flood'&&this.index){
            const water=this.waterline()
            g.fillStyle(0x237cb5,.65).fillRect(0,water,1280,720)
            for(let j=0;j<32;j++)g.fillStyle(0x74f5fd,.75).fillEllipse(20+j*40,water+4*Math.sin(j+t*4),43,9)
        }
        if(m==='pursuit'&&this.beast){
            const hunter=this.approach()
            this.beast.setPosition(hunter.x,hunter.y+Math.sin(t*8)*5).setFlipX(hunter.d>0)
            this.beast.pose=this.dwell>1.2?2:1
            this.beast.actionFrame=this.dwell<1.2?1:this.dwell<1.46?8:10
            if(this.dwell>1.1){
                const jaw=hunter.x+hunter.d*72
                g.lineStyle(3,0xff8359).strokeCircle(jaw,hunter.y,21)
                g.lineBetween(jaw-hunter.d*8,hunter.y-7,jaw+hunter.d*8,hunter.y).lineBetween(jaw+hunter.d*8,hunter.y,jaw-hunter.d*8,hunter.y+7)
            }
        }
        if(m==='gust'||m==='shaft'){
            const up=m==='gust',mid=(x+z)/2,dy=up?-1:1
            for(let j=0;j<9;j++){
                const px=mid+Math.sin(j*39)*62,py=y+dy*((j*41+t*132)%198)
                g.lineStyle(3,0x87ecfa,.72).lineBetween(px,py,px,py+dy*24)
            }
        }
    }
    private reward=new Set<number>()
    index=0
    private hero:Actor
    private lights:Ink
    private face=1
    private buffer=0
    clearJumpBuffer(){this.buffer=0}
    private grace=0
    private age=0
    private extent:number
    extra=true
    turn:{lamp:number,kind:string,path:number[][],mode:string,bridges:number[],rest:number}
    constructor(turn:Passage['turn'],bg:string,id:number,origin:number,region:number){
        super()
        this.turn=turn
        this.extent=Math.max(...turn.path.map(p=>p[1]))+190
        this.add.image(640,360,bg).setDisplaySize(2160,720).setScrollFactor(0)
        this.add.rectangle(640,360,1280,720,0x061426,.24).setScrollFactor(0)
        this.pattern=turn.lamp+id
        this.tiles=turn.path.map(([x,y],i)=>{
            const w=i===0||i===turn.path.length-1?212:164+((i*13+this.pattern)%4)*8
            const land=this.add.image(x,y,'ledge'+id).setOrigin(.5,origin).setDepth(4)
            land.width=w;land.height=88
            return {x:x-w/2,y,w,land,enabled:false}
        })
        if(this.mode==='pursuit')this.beast=this.add.image(0,0,'guardians').setDepth(7).setDisplaySize(196,148)
        if(this.mode==='mirror')this.decoy=this.add.image(0,0,'ledge'+id).setTint(0xab76ff).setDepth(3).setOrigin(.5,origin).setDisplaySize(168,88)
        const exit=this.tiles[this.tiles.length-1]
        this.door=woodDoor(this,exit.x+exit.w/2,exit.y,region)
        this.lights=this.add.graphics().setDepth(6)
        this.hero=this.add.image(0,0,'m0').setOrigin(.5,.835).setDepth(10)
    }
    get atExit(){return this.index===this.tiles.length-1}
    get target(){return this.tiles[this.index+Number(!this.atExit)]}
    doorReady=false
    get rising(){return this.target.y<this.tiles[this.index].y}
    private focus(y:number){
        return Math.min(this.extent-720,Math.max(0,y-(this.rising?492:247)))
    }
    reset(b:any){
        this.clearDebris()
        this.feedback='';this.feedbackTime=this.weak=0;this.bladeContact=false
        this.dwell=this.lineTime=0;this.loose=false
        const a=this.tiles[this.index]
        b.reset(a.x+a.w/2,a.y-24)
        b.setAllowGravity(true)
        this.doorReady=false;this.face=Math.sign(this.target.x-a.x)||1
        this.cam.scrollY=this.focus(a.y)
        this.crack=this.jumpCD=this.flap=0;this.buffer=0;this.grace=.1;this.extra=true
        this.refresh()
        this.paint(b,true)
    }
    private refresh(){
        if(this.beast&&!this.atExit)this.hunterX=this.center(this.index)-this.approach().d*590
        this.tiles.forEach((l,i)=>{
            const ahead=i-this.index
            l.land.setAngle(0).clearTint()
            l.enabled=ahead===0||ahead===1
            l.land.visible=l.enabled||ahead===2
            l.land.alpha=l.enabled?1:.25
        })
    }
    private paint(b:any,reduced:boolean){
        const {x,y}=b.center,v=b.velocity,t=this.age,to=this.target
        const frame=b.blocked.down?Math.abs(v.x)>26?1+Math.floor(t*12)%2:0:v.y>0?4:3
        this.hero.setTexture('m'+frame).setDisplaySize(92,92).setFlipX(this.face<0)
            .setPosition(x-this.face*8,y+24).setAngle(reduced?0:this.face*v.y/104)
        gait(this,this.hero,b,t,1/60,this.face,reduced)
        const g=this.lights.clear(),a=this.tiles[this.index]
        this.mechanics(b,reduced)
        if(this.feedbackTime>.55){
            const dew=this.feedback==='dew',color=dew?0x70ffbf:0xff825a
            const k=Math.min(1,(this.feedbackTime-.55)*3)
            g.lineStyle(3,color,.86*k).strokeCircle(x,y,reduced?39:39+(1-k)*18)
        }
        const tx=to.x+to.w/2,ty=to.y-50,ax=a.x+a.w/2,ay=a.y-48
        if(this.fragile()&&a.enabled)drawFracture(g,a,Math.min(1,this.crack*2))
        if(!this.atExit&&this.index+1<this.tiles.length-1&&this.mode==='collapse')drawFracture(g,to,0)
        if(this.cache()){
            g.fillStyle(0x6effbe,.6).fillCircle(ax,ay,16)
            g.lineStyle(4,0xfffadb).lineBetween(ax-8,ay,ax+8,ay).lineBetween(ax,ay-8,ax,ay+8)
        }
        if(this.saw()){
            const sx=this.bladeX()
            g.lineStyle(2,0xff8a45,.6).lineBetween(ax-68,ay+26,ax+68,ay+26)
            for(let i=0;i<8;i++){
                const a=i*Math.PI/4+t*5
                g.lineStyle(5,0xff935b).lineBetween(sx,ay+26,sx+Math.cos(a)*15,ay+26+Math.sin(a)*15)
            }
            g.fillStyle(0x831424).fillCircle(sx,ay+26,8)
        }
        if(this.atExit||to===this.tiles[this.tiles.length-1])return
        const r=14+(reduced?0:2*Math.sin(t*5))
        g.fillStyle(0xffca62,.18).fillCircle(tx,ty,r*2)
        g.lineStyle(2,0xffecac).strokeCircle(tx,ty,r)
        g.fillStyle(0xffdc76).fillTriangle(tx-7,ty,tx,ty-11,tx+7,ty).fillTriangle(tx-7,ty,tx,ty+11,tx+7,ty)
        for(let k=0;k<9;k++){
            const u=(k+(reduced?0:t*2%1))/10
            const arc=this.rising?90:0
            g.fillStyle(0xffedaf,.35+.6*u).fillCircle(ax+(tx-ax)*u,ay+(ty-ay)*u-4*arc*u*(1-u),2+2*u)
        }
    }
    private fragile(){return !this.atExit&&this.index>0&&this.mode==='collapse'}
    private saw(){return !this.atExit&&this.index>0&&this.mode==='thorn'}
    private bladeX(){const a=this.tiles[this.index];return a.x+a.w/2+65*Math.sin(3*this.age)}
    private cache(){return !this.atExit&&this.index>0&&(this.index===this.turn.rest||this.tiles.length>=10&&this.index===2)&&!this.reward.has(this.index)}
    step(b:any,dir:number,jump:boolean,feather:boolean,reduced:boolean,chime:()=>void,hold=false,owner?:any,enter=false,hook=false){
        const dt=1/60
        this.age+=dt;this.advance(1000/60);tickBody(this,dt)
        this.feedbackTime=Math.max(0,this.feedbackTime-dt)
        const here=this.tiles[this.index]
        const m=this.mode
        if(!this.atExit){
            if(this.index)this.dwell+=dt
            if(this.tether(b,hook)){
                this.cam.scrollY+=(this.focus(b.bottom)-this.cam.scrollY)*.15
                this.paint(b,reduced);return false
            }
            if(this.crossing){
                this.target.enabled=this.loose
                this.target.land.alpha=this.loose?1:.45
            }
            if(m==='gear'){
                const target=this.target
                target.land.x=this.turn.path[this.index+1][0]+Math.sin(this.age*2)*24
                target.x=target.land.x-target.w/2
            }
            if(m==='gust'&&b.velocity.y<0&&Math.abs(b.center.x-(this.center(this.index)+this.center(this.index+1))/2)<65)
                b.velocity.y-=dt*(320+Math.sin(this.age*4)*150)
            if(m==='shaft'&&hold&&b.velocity.y>305)b.setVelocityY(305)
            if(this.index&&m==='flood'&&b.bottom>=this.waterline()){
                this.reset(b);this.respond('flood',reduced);return false
            }
            if(this.index&&m==='pursuit'){
                const delta=b.center.x-this.hunterX
                this.hunterX+=Math.sign(delta)*Math.min(Math.abs(delta),333*dt)
                const h=this.approach()
                if(Math.abs(b.center.x-h.x)<91&&Math.abs(b.center.y-h.y)<69){
                    this.reset(b);this.respond('pursuit',reduced);return false
                }
            }
        }
        if(this.fragile()&&b.support===here&&!this.crack)this.crack=.001
        if(this.crack>0&&here.enabled){
            this.crack+=dt
            here.land.setAngle(reduced?0:Math.sin(this.crack*50)*this.crack*7).setTint(0xffb38b)
            if(this.crack>=.5){here.enabled=false;this.fracture(here.land,reduced)}
        }
        b.step(1280,this.tiles)
        if(this.cache()&&Math.hypot(here.x+here.w/2-b.center.x,here.y-48-b.center.y)<50){
            this.reward.add(this.index);chime()
            if(owner&&owner.hp<owner.maxHP){
                const gain=Math.min(12,owner.maxHP-owner.hp)
                owner.hp+=gain;this.respond('dew',reduced);this.healed=gain
            }
        }
        const touching=this.saw()&&Math.abs(this.bladeX()-b.center.x)<23&&Math.abs(here.y-b.bottom)<27
        if(touching&&!this.bladeContact&&!this.weak){
            this.weak=.65;b.velocity.x*=.68
            this.respond('thorn',reduced)
        }
        this.bladeContact=touching
        if(!this.atExit&&b.support===this.target){
            this.dwell=this.lineTime=0;this.loose=false;this.crack=0;chime()
            this.index++
            this.refresh()
        }
        if(b.bottom>Math.max(this.tiles[this.index].y,this.target.y)+128){
            const broken=this.fragile()&&!here.enabled
            this.reset(b)
            if(broken)this.respond('collapse',reduced)
            return false
        }
        if(this.atExit&&b.support===this.target){
            const x=this.target.x+this.target.w/2
            b.center.x=Math.max(x-68,Math.min(x+68,b.center.x))
        }
        this.doorReady=this.atExit&&b.support===this.target&&Math.abs(b.center.x-this.target.x-this.target.w/2)<74
        if(this.doorReady&&enter)return true
        this.grace-=dt
        if(b.blocked.down){this.grace=.1;this.extra=true}
        b.sustain(hold)
        this.buffer=jump?.14:this.buffer-dt
        if(this.buffer>0&&(this.grace>0||feather&&this.extra&&!this.jumpCD)){
            const second=this.grace<=0
            b.leap(second)
            if(second){this.extra=false;this.jumpCD=.95;this.flap=.32}
            this.grace=this.buffer=0
        }
        const v=b.velocity
        if(dir)this.face=Math.sign(dir)
        v.x+=Math.max(-48,Math.min(48,dir*365-v.x))
        const y=this.focus(b.bottom)
        this.cam.scrollY+=(y-this.cam.scrollY)*.15
        this.paint(b,reduced)
        return false
    }
}

// Fixed-step pose clock. The standing point and movement body never follow the animation.
export function gait(scene,img,b,t,dt,face,reduced=false){
    const walking=b.blocked.down&&Math.abs(b.velocity.x)>25
    scene.idleAge=b.blocked.down&&!walking&&!scene.casting&&!(scene.slash>0)&&!scene.weak?(scene.idleAge||0)+dt:0
    scene.stride=((scene.stride||0)+Math.abs(b.velocity.x)*dt/26)%4
    let frame=-1
    if(scene.stun>0)frame=scene.stun>.08?8:9
    else if(scene.flap>0)frame=4+Math.min(3,Math.floor((.32-scene.flap)*12.5))
    else if(scene.weak>0&&b.blocked.down){
        frame=10+(walking?Math.floor(scene.stride*.5):0)
        img.setAngle(face*(8+5*Math.sin(t*13)))
        img.y+=Math.sin(t*14)*3
    }else if(walking)frame=Math.floor(scene.stride)
    else if(scene.idleAge>3){
        const i=Math.floor((scene.idleAge-3)%5*5)
        frame=[12,13,14,13,14,15,12][i]??-1
    }
    img.pose=frame<0?-1:74+frame
    if(frame>=0)img.setDisplaySize(frame===6?94:78,frame===6?79:76).setPosition(img.x,img.y-3)
    const on=b.blocked.down,v=b.velocity
    const prev=scene.lastStride
    scene.lastStride={on,vx:v.x,vy:v.y,face}
    const timer=scene.reaction=Math.max(0,(scene.reaction||0)-dt)
    if(prev){
        const speed=Math.abs(prev.vx)
        if(on&&!prev.on&&prev.vy>180){
            scene.motionId=prev.vy>688?7:6
            scene.reaction=scene.motionId===7?.16:.085
        }else if(on&&prev.on&&speed>130&&face!==prev.face){
            scene.motionId=5;scene.reaction=.125
        }else if(speed>280&&Math.abs(v.x)<5&&Math.abs(prev.vy)<120&&
            (b.center.x<=18||b.center.x>=scene.c?.width-18)){
            scene.motionId=12;scene.reaction=.15
        }else if(!timer&&on&&prev.on&&speed>50&&speed>Math.abs(v.x)+12&&speed<345){
            scene.motionId=4;scene.reaction=.12
        }else if(on&&prev.on&&speed<26&&Math.abs(v.x)>=26&&!timer){
            scene.motionId=0;scene.reaction=.15
        }
    }
    let action=-1
    if(scene.stun>0||scene.flap>0||scene.casting||scene.dashing>0||scene.dash>0)action=-1
    else if(scene.attached){
        action=scene.omega*face>1?10:8
        if(!reduced)img.angle=-scene.angle*29+scene.omega*3
    }else if(!on&&(scene.gliding||scene.flying||v.y===105)){
        action=8+[0,1,2,3,2,1][Math.floor(t*9)%6]
    }else if(scene.pickup?.life>1.58&&on&&!walking){
        action=scene.pickup.life>1.78?14:15
    }else if(on&&!walking&&scene.hp>0&&scene.hp<=scene.maxHP*.2){
        action=13
        if(!reduced)img.angle=face*(5+Math.sin(t*9)*4)
    }else if(scene.reaction>0&&(on||scene.motionId===12)&&!scene.weak){
        action=scene.motionId===0?Math.min(3,Math.floor((.15-scene.reaction)*27)):scene.motionId
    }
    img.actionFrame=action<0?-1:64+action
    if(action>=0)img.setDisplaySize(action===7?88:80,78)
}
export function tickBody(s,dt){
    for(const k of ['jumpCD','flap','stun','weak','control','recovery'])s[k]=Math.max(0,(s[k]||0)-dt)
}
export function flurry(s,x,y,reduced){
    for(let i=0;i<(reduced?7:34);i++){
        const f=i/34,dx=Math.cos(i*2.4)*22,dy=Math.sin(i*2.4)*26
        const spark=s.add.image(x+dx,y+dy,'sparkle').setTint(i%3?0xcaffef:0xffdfa5).setDepth(12)
            .setDisplaySize(8+f*21,7+f*9).setAngle(-22)
        s.tweens.add({targets:spark,x:x+(reduced?dx:45+145*f),y:y+dy-105*f,alpha:0,scale:0,
            delay:f*95,duration:300+350*f,onComplete:()=>spark.destroy()})
    }
}
