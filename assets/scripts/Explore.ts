import { rankTips, ranked, coordinate, braced, stagger, fauna, resetEnemy, stepEnemy, scatter } from './Fauna'
import { Stage, woodDoor, gait, tickBody, flurry } from './Stage'

// Rooms use the same Motion body and one-way surfaces as the main trail.
// The last safe landing belongs to a visit. Open lifts and discoveries survive revisits.
export class Explore extends Stage {
    [key:string]:any
    constructor(plan:any,s:any,ctx:any){
        super()
        const {data,run,tr}=ctx
        Object.assign(this,{plan,s,ctx,run,age:0,grace:0,buffer:0,extra:true,face:1,lock:0,slash:0,
            riding:null,hint:'',flash:'',time:0,enemies:[],dash:0,ready:true,action:null})
        this.name=tr(...plan.name)
        this.tier=data.returnSave?Math.max(s.c.tier,data.cleared.includes('C3-01')?2:data.cleared.includes('C2-01')?1:0):s.c.tier
        this.add.image(640,360,s.c.bg).setDisplaySize(2160,720).setScrollFactor(0)
        this.add.rectangle(640,360,1280,720,0x081426,.26).setScrollFactor(0)
        const mat=[4,6,2,3][s.c.region],origin=[.385,.34,.45,.39][s.c.region]
        this.tiles=plan.tiles.map(([cx,y,w,role=''],i)=>{
            const land=this.add.image(cx,y,'ledge'+mat).setOrigin(.5,origin).setDepth(4)
            land.width=w;land.height=90
            return {x:cx-w/2,cx,w,y,i,land,role,enabled:true}
        })
        const exit=this.tiles.find(l=>l.role==='exit')
        // Keep the lift controls in the centre and the door on the outer edge.
        this.door=woodDoor(this,exit.cx+plan.out*(exit.w/2-52),exit.y,s.c.region)
        this.width=Math.max(...this.tiles.map(l=>l.x+l.w))+90
        this.height=Math.max(...this.tiles.map(l=>l.y))+200
        this.ink=this.add.graphics().setDepth(6)
        this.hero=this.add.image(0,0,'m0').setOrigin(.5,.835).setDepth(10)
        for(const [i,kind,rank] of plan.foes||[]){
            const stats=ranked(s.c.tier,.91,rank)
            const l=this.tiles[i],f=fauna[kind],x=l.cx,y=l.y-f[4]*stats.size
            const img=this.add.image(x,y,stats.knight?'knights':'fauna').setDepth(8).setDisplaySize(f[5],f[6])
            this.enemies.push({i,img,kind,l,x,y,...stats})
        }
        if(!this.tiles[run.at])run.at=0
        if(plan.bellTower)this.buildBelfry()
        if(plan.theme==='mirror'){
            // A legacy save below the lake must never reload on a missing bridge.
            if(run.at>=5||ctx.record.open)ctx.record.broken=true
            this.mirrors=new Map<number,number>()
            for(const [a,b] of [[1,11],[2,8],[3,10],[4,6]]){
                this.mirrors.set(a,b);this.mirrors.set(b,a)
            }
            this.syncIce()
        }
        if(plan.theme==='tide'){
            this.tidePads=[this.tiles[1],this.tiles[9]]
            this.surge=0;this.high=false
        }
        if(plan.theme)this.buildLandmark()
        this.reset()
    }
    // Ink lives on this room's Stage and is released with its platforms.
    buildLandmark(){
        const g=this.add.graphics().setDepth(1),p=this.plan,w=this.width,h=this.height
        const brass=0xc7955d,moss=0x26595a,night=0x12172f,ice=0x98f3ff
        const beam=(x,y,a,b,size,col)=>g.lineStyle(size,col,.84).lineBetween(x,y,a,b)
        const post=(x,y,width)=>g.fillStyle(night,.8).fillRect(x-width/2,y,width,h-y)
        switch(p.theme){
        case 'ravine':
            for(const x of [465,1280,1920]){
                beam(x,0,x-211,533,30,0x522b34)
                beam(x-220,550,x+128,736,23,moss)
                beam(x-220,550,x-40,928,13,brass)
            }
            break
        case 'temple':
            for(const x of [550,1020,1490])post(x,415,58)
            beam(335,470,1020,240,26,night);beam(1020,240,1620,470,26,night)
            for(let i=0;i<12;i++)beam(455+i*96,440,423+i*96,574,2,ice)
            break
        case 'ferry':
            g.fillStyle(0x063445,.76).fillRect(0,554,w,h)
            for(const x of [350,520,900,1080,1245])post(x,540,23)
            for(let i=0;i<19;i++)g.fillStyle(0xe9ff8b,.8).fillCircle(182+i*76,480+58*Math.sin(i*2),4)
            break
        case 'tide':
            for(const x of [450,986]){
                post(x,205,54)
                for(let i=0;i<12;i++)beam(x-26,245+i*72,x+5,245+i*72,4,brass)
            }
            this.pool=this.add.graphics().setDepth(2)
            break
        case 'mirror':
            g.fillStyle(0x0d3455,.76).fillRect(0,549,w,h-549)
            beam(0,549,w,549,5,ice)
            for(let j=0;j<3;j++)g.lineStyle(4,ice,.49).strokeEllipse(915,551,420+j*90,97+j*21)
            for(const i of [1,2,3,4]){
                const a=this.tiles[i],b=this.tiles[this.mirrors.get(i)]
                g.lineStyle(2,ice,.34).lineBetween(a.cx,a.y,b.cx,b.y)
            }
            break
        case 'web':
            for(let i=0;i<10;i++){
                const a=i*Math.PI/5
                g.lineStyle(2,ice,.45).lineBetween(795,367,795+780*Math.cos(a),367+640*Math.sin(a))
            }
            for(let i=1;i<=5;i++)g.lineStyle(3,ice,.29).strokeEllipse(795,367,190*i,141*i)
            break
        case 'cloud':
            for(const [x,y] of [[230,585],[476,530],[968,426],[1720,235]]){
                g.fillStyle(0xd6d1f8,.28).fillEllipse(x,y,500,112)
                g.fillStyle(0xafaee4,.35).fillEllipse(x+94,y-34,205,105)
            }
            break
        case 'spire':
            for(const x of [686,914])post(x,0,78)
            for(const i of p.floors){
                const y=this.tiles[i].y
                beam(390,y+53,1210,y+53,12,brass)
                for(const side of [-1,1])beam(800+side*122,y,800+side*362,y-160,16,0xb7cce6)
            }
            break
        case 'cradle':
            g.fillStyle(0x321b2c,.82).fillRect(0,0,w,h)
            for(const x of [300,825,1350]){
                g.fillStyle(0x286364).fillRoundedRect(x-117,220,234,340,98)
                beam(x,220,x,560,9,brass);beam(x-115,391,x+115,391,9,brass)
            }
            break
        case 'well':
            for(const x of [182,1548])post(x,0,196)
            for(let i=0;i<13;i++)for(const x of [182,1548])beam(x-94,72+i*90,x+94,72+i*90,5,0x565778)
            g.lineStyle(10,brass,.8).strokeCircle(865,148,81)
            break
        case 'river':
            g.fillStyle(0x071b39,.85).fillRect(0,0,w,h)
            for(let i=0;i<14;i++){
                const x=120+i*120,y=538+79*Math.cos(.85*i)
                g.fillStyle(0xffcf80,.9).fillEllipse(x,y,10,16)
                g.fillStyle(0x78eae3,.48).fillEllipse(x,1170-y,8,43)
            }
            break
        }
    }
    paintLandmark(g:any,x:number,y:number){
        const p=this.plan,record=this.ctx.record
        if(this.pool){
            const h=1050-334*this.surge
            this.pool.clear().fillStyle(0x1876a5,.61).fillRect(0,h,this.width,this.height-h)
            this.pool.lineStyle(4,0x98fffa).lineBetween(0,h,this.width,h)
            for(const l of this.tidePads)g.fillStyle(0xa3ffff).fillTriangle(l.cx-10,l.y-14,l.cx,l.y-30,l.cx+10,l.y-14)
        }
        if(p.theme==='temple'){
            const col=record.broken?0xfecc6c:0x53627a
            g.lineStyle(3,col).lineBetween(840,311,840,571)
            g.fillStyle(col).fillEllipse(840,571,42,66)
        }
        if(p.theme==='web'){
            const a=this.tiles[1],b=this.tiles[2],u=(this.ripple?.age||0)/32
            g.lineStyle(3,0x8cf4ff).lineBetween(a.cx,a.y-24,b.cx,b.y-24)
            g.fillStyle(0xffdf7c).fillCircle(a.cx+u*(b.cx-a.cx),a.y-24+u*(b.y-a.y),9)
        }
        if(p.theme==='well'&&!record.open){
            g.fillStyle(0xffe3bb).fillRect(833,1010,66,41)
            g.lineStyle(3,0x9c6237).lineBetween(833,1010,866,1035).lineBetween(866,1035,899,1010)
        }
        if(p.theme==='cradle'){
            g.fillStyle(0x89482b).fillEllipse(739,840,120,44)
            const u=this.unlocked?739:802,v=this.unlocked?809:380
            g.fillStyle(0xffdf7b,.31).fillEllipse(u,v,111,106).fillStyle(0xfffbd4).fillCircle(u,v,14)
        }
        if(p.theme==='spire'){
            for(const [i,j] of p.floors.entries()){
                const l=this.tiles[j]
                for(let n=0;n<=i;n++)g.fillStyle(i<=(record.floor||0)?0x8fffdc:0x918b86).fillCircle(l.cx+69,l.y-44-13*n,5)
            }
        }
        if(p.theme==='river'||p.theme==='ferry'){
            const dock=this.tiles[p.theme==='river'?6:5],aboard=this.riding?.boat
            const u=aboard?x:dock.cx,v=aboard?y:dock.y
            g.fillStyle(0x6b3c2e).fillEllipse(u,v+13,166,31)
            g.lineStyle(5,0xf3bc70).lineBetween(u-81,v,u+81,v)
            g.lineStyle(4,0x704632).lineBetween(u-62,v,u-62,v-76)
            g.fillStyle(0xffcb6c).fillEllipse(u-62,v-73,22,32)
        }
    }
    syncIce(){
        for(const i of [10,11]){
            const l=this.tiles[i]
            l.enabled=!!this.ctx.record.broken
            l.land.setAlpha(l.enabled?1:.21)
        }
    }
    // The note lamps, waterline and shortcut all read the same saved chord.
    // The bell and masonry sit behind the ledges, never over the player.
    buildBelfry(){
        const g=this.add.graphics().setDepth(1)
        const cx=this.tiles[0].cx
        g.fillStyle(0x0b2133,.85).fillRect(0,0,this.width,this.height)
        for(const sign of [-1,1]){
            const u=cx+sign*388
            g.fillStyle(0x3f545f).fillRect(u-46,0,92,this.height)
            g.fillStyle(0x142838).fillRect(u-33,0,66,this.height)
            for(let y=60;y<this.height;y+=158){
                g.fillStyle(0x53636b).fillRect(u-56,y,112,14)
                g.lineStyle(2,0xb2986d).lineBetween(u-56,y,u+56,y)
            }
            g.lineStyle(18,0x435063).lineBetween(u,395,cx,175)
            g.lineStyle(4,0xc49460).lineBetween(u,414,cx,194)
        }
        g.fillStyle(0x846244).fillRoundedRect(cx-128,446,256,224,116)
        g.fillStyle(0xb78953).fillTriangle(cx-108,533,cx-179,658,cx+103,658)
        g.fillStyle(0xb78953).fillTriangle(cx+108,533,cx+179,658,cx-103,658)
        g.fillStyle(0xffcf83).fillEllipse(cx,658,372,36)
        g.fillStyle(0x352738).fillEllipse(cx,659,344,22)
        this.tide=this.add.graphics().setDepth(2)
        this.waterY=556+this.s.melody.notes.filter(n=>n.lit).length*105
    }
    drawTide(){
        const g=this.tide.clear(),cx=this.tiles[0].cx
        const t=this.ctx.data.reduced?0:this.age
        const end=cx+Math.sin(t*2)*49
        g.lineStyle(9,0xba8551).lineBetween(cx,653,end,721)
        g.fillStyle(0xffd57b).fillCircle(end,726,18)
        g.fillStyle(0x126386,.63).fillRect(0,this.waterY,this.width,this.height-this.waterY)
        for(let x=0;x<this.width;x+=64){
            g.fillStyle(0x78d9d8,.8).fillEllipse(x,this.waterY+Math.sin(t*3+x*.017)*4,69,8)
        }
        for(const [j,note] of this.s.melody.notes.entries()){
            const tile=this.tiles.find(l=>l.role==='note'+j)
            const x=cx+(j-1)*91,y=579
            g.lineStyle(2,note.color,.56).lineBetween(x,y,tile.cx,tile.y-55)
            g.fillStyle(0x0c2236).fillCircle(x,y,19).lineStyle(3,note.color).strokeCircle(x,y,18)
            if(note.lit)g.fillStyle(0x7affea).fillCircle(x,y,11)
        }
    }
    focus(snap=false){
        const b=this.s.b,c=this.cam
        const x=Math.max(0,Math.min(this.width-1280,b.center.x-640+this.face*72))
        const y=Math.max(0,Math.min(this.height-720,b.bottom-(b.velocity.y>240?270:388)))
        c.scrollX+=(x-c.scrollX)*(snap?1:.13)
        c.scrollY+=(y-c.scrollY)*(snap?1:.14)
    }
    reset(){
        this.ripple=null
        if(this.tidePads){
            this.high=false;this.surge=0
            for(const l of this.tidePads)l.y=l.land.y=this.plan.tiles[l.i][1]
        }
        for(const m of this.enemies)if(!m.dead)resetEnemy(m)
        const b=this.s.b,l=this.tiles[this.run.at]
        b.reset(l.cx,l.y-24);b.setAllowGravity(true)
        this.face=l.cx>this.width/2?-1:1
        this.charge=this.slash=this.recovery=this.swing=0;this.grace=.1;this.buffer=this.dash=0;this.extra=this.ready=true
        this.tethered=false;this.tetherAge=0
        this.doorReady=false;this.riding=null;this.lock=0
        this.focus(true);this.paint()
    }
    say(msg:string){
        this.time=1.6;this.flash=msg
    }
    land(l:any){
        const {save,bell,record}=this.ctx
        if(this.run.at===l.i&&record.seen.includes(l.i))return
        this.run.at=l.i
        if(this.plan.cross&&(l.cx<1080||record.open&&l.role==='exit'))this.run.crossed=true
        const floor=this.plan.floors?.indexOf(l.i)
        if(floor>=0)record.floor=Math.max(record.floor||0,floor)
        if(!record.seen.includes(l.i))record.seen.push(l.i)
        if(l.role==='seal'&&!this.run.keys.includes(l.i)){
            this.run.keys.push(l.i);bell()
        }
        save()
    }
    ride(to:number){
        const b=this.s.b
        this.riding={to,x:b.center.x,y:b.bottom,t:0}
        b.stop();this.ctx.bell()
    }
    transport(dir:number){
        const v=this.riding,b=this.s.b
        if(v.boat&&v.t<.55){
            if(dir)v.to=dir<0?v.near:v.far
            this.hint=v.to===v.near?this.ctx.tr('靠近岸 · 向右驶往远岸','Near dock · Right for far dock'):
                this.ctx.tr('驶向远岸 · 向左提前靠岸','Far dock · Left for near dock')
        }
        const d=this.tiles[v.to]
        v.t=Math.min(1,v.t+1/(v.boat?115:54))
        const t=v.t*v.t*(3-2*v.t)
        if(v.boat){
            // A common approach to the fork keeps steering changes continuous.
            const bank=this.tiles[v.near]
            const u=Math.max(0,(v.t-.55)/.45)
            const x=v.x+(bank.cx-v.x)*t+(d.cx-bank.cx)*u*u
            const y=v.y+(bank.y-v.y)*t+(d.y-bank.y)*u*u
            b.reset(x,y-24)
        }else b.reset(v.x+(d.cx-v.x)*t,v.y+(d.y-v.y)*t-24)
        if(v.t>=1){
            this.riding=null;this.land(d);this.grace=.1
            if(v.boat||this.mirrors)this.lock=1.2
        }
    }
    updateSurge(){
        const b=this.s.b
        this.surge=Math.max(0,Math.min(1,this.surge+(this.high?1:-1)/105))
        const h=this.surge*this.surge*(3-2*this.surge)
        for(const l of this.tidePads){
            const y=this.plan.tiles[l.i][1]-h*334
            if(b.support===l&&b.velocity.y>=0)b.center.y+=y-l.y
            l.y=l.land.y=y
        }
    }
    get unlocked(){
        return this.run.keys.length>=(this.plan.seals||0)&&(!this.plan.rope||this.ctx.record.open)
    }
    devices(held:any,pressed:any){
        const p=this.plan,b=this.s.b,x=b.center.x,y=b.bottom
        const {record,tr,bell,save}=this.ctx
        const release=()=>{
            record.broken=true;bell();save()
            this.cam.shake(125,.004)
            this.say(tr('通路已开','Path opened'))
        }
        if(p.wind&&held.jump){
            const [l,r,base,cap]=p.wind
            if(x>l&&x<r&&y<=base+60&&y>cap){
                b.velocity.y=Math.min(b.velocity.y,-495);this.extra=true
            }
        }
        if(!held.hook)this.tetherAge=0
        if(p.hook&&held.hook){
            const [u,h]=p.hook
            if(y>h+80&&Math.abs(x-u)<365&&Math.hypot(b.center.y-h,x-u)<482&&(this.tetherAge||0)<2.6){
                this.tethered=true
                this.tetherAge=(this.tetherAge||0)+1/60
                b.velocity.x=this.face*540
                b.velocity.y=Math.max(-520,(h+98-y)*3)
                this.ink.lineStyle(3,0xffedaf).lineBetween(x,y-36,u,h)
            }
        }
        if(!p.wall||record.broken)return
        const [gate,top,floor]=p.wall
        const src=this.tiles.find(l=>['switch','ice','echo'].includes(l.role))
        const g=this.ink
        g.fillStyle(0x162439,.85).fillRect(gate-15,top,30,floor-top)
        g.lineStyle(3,0x91e6ee,.9).strokeCircle(gate,top+34,10)
        if(y>top&&b.top<floor&&Math.abs(x-gate)<32){
            b.center.x=gate+32*(this.tiles[this.run.at].cx<gate?-1:1);b.velocity.x=0
        }
        const near=b.support===src
        if(src.role==='switch'){
            if(near)this.hint=this.ctx.button+tr(' 点灯开桥',' Light bridge')
            if(near&&pressed.pulse)release()
        }else if(src.role==='ice'){
            if(near)this.hint=tr('靠近冰墙诱导落冰 · 标记锁定后后退','Lure ice to wall · back away')
            if(near&&!this.ice)this.ice={x,t:0}
            if(!this.ice)return
            const ice=this.ice
            if(++ice.t<35)ice.x=x
            const h=src.y-240+Math.max(0,ice.t-60)*12
            g.lineStyle(2,0xf69480).lineBetween(ice.x,h,ice.x,src.y)
            g.fillStyle(0xbdedff).fillTriangle(ice.x-16,h,ice.x+16,h,ice.x,h+45)
            if(h+45>=src.y){
                if(Math.abs(ice.x-gate)<96)release()
                if(Math.abs(x-ice.x)<40&&near)this.hit()
                this.ice=null
            }
        }else{
            if(near)this.hint=this.ctx.button+tr(' 贴近金光时弹反',' Parry the gold orb')
            if(!this.orb&&near)this.orb={x:gate,back:false}
            const orb=this.orb
            if(!orb)return
            orb.x+=orb.back?9:-4
            g.fillStyle(0xffda72).fillCircle(orb.x,src.y-35,13)
            if(!orb.back&&near&&Math.abs(x-orb.x)<92&&this.slash>0)orb.back=true
            if(orb.back&&orb.x>=gate)release()
            else if(!orb.back&&near&&Math.abs(x-orb.x)<24){this.hit();this.orb=null}
            if(orb.x<src.x-100)this.orb=null
        }
    }
    interact(l:any,press:boolean){
        this.hint='';this.doorReady=false
        if(!l)return
        const {tr,record,save,bell}=this.ctx
        const x=this.s.b.center.x,p=this.plan
        const [bottom,top]=p.lift
        const use=(zh,en)=>{this.hint=(this.doorReady&&this.ctx.button!=='F'?'':this.ctx.button+'  ')+tr(zh,en);return press}
        const right=p.out>0
        if((p.theme==='ferry'&&l.i===5)||(p.theme==='river'&&l.i===6)){
            if(use('乘舟 · 左靠近岸，右往远岸','Board · Steer left for near, right for far')){
                this.ride(l.i+3)
                Object.assign(this.riding,{boat:true,near:l.i+2,far:l.i+3})
                this.charge=0
            }
            return press
        }
        if(this.tidePads?.includes(l)){
            if(use(this.high?'退潮 · 返回下层':'涨潮 · 乘浮台到中庭',this.high?'Drain the court':'Raise the tide to the court')){
                this.high=!this.high;bell()
            }
            return press
        }
        if(p.theme==='web'&&l.i===1){
            if(use('拨动蛛丝 · 震晕前方守卫','Pluck the strand to stun the guard')&&!this.ripple){
                this.ripple={age:0};bell()
            }
            return press
        }
        if(p.theme==='temple'&&l.i===2&&!record.broken){
            if(use('引雷点灯 · 打开下层石门','Channel lightning to open the lower gate')){
                record.broken=true;save();bell()
                this.say(tr('下层灯桥已开','Lower bridge lit'))
            }
            return press
        }
        if(this.mirrors?.has(l.i)){
            const to=this.mirrors.get(l.i)
            if(use(l.i<5?'穿过水镜 · 点亮对岸冰桥':'返回湖面',l.i<5?'Reflect across the lake':'Return to the surface')){
                record.broken=true;this.syncIce()
                this.lock=1.8;this.ride(to)
                save()
            }
            return press
        }
        if(p.cellRoom&&l.i===0&&use(tr(...p.hint)+' · 返回',tr(...p.hint)+' · Back')){this.action={leave:true};return}
        if(p.cell&&l.i===p.cache){
            if(this.tier<p.cell.needs){
                this.hint=p.cell.needs===1?tr('石壁有裂痕 · 学会冲刺后回访','Return with Dash'):tr('高处有风 · 学会滑翔后回访','Return with Glide')
            }else if(use('敲开暗门','Open secret passage')){
                this.action={cell:true}
            }
            return
        }
        if(l.role==='exit'&&this.unlocked&&Math.abs(x-this.door.x)<=60){
            this.doorReady=true
            const back=!p.cellRoom&&this.ctx.data.returnSave
            if(use(back?(back.active===0?'进门 · 恢复主线进度':'进门 · 战役地图'):p.cellRoom?'进门 · 返回岔路':'进门 · 回到主路',
                back?(back.active===0?'Enter · Resume journey':'Enter · Campaign map'):p.cellRoom?'Enter · Return to fork':'Enter · Back to trail')){
                this.action={leave:true,reward:p.cellRoom&&!record.found}
            }
            return
        }
        if(p.bellTower&&l.i===0&&!record.open){
            if(this.s.melody.open){
                if(use('水已退 · 乘梯直达出口','Low tide · Ride to the exit'))this.ride(bottom)
            }else{
                const count=this.s.melody.notes.filter(n=>n.lit).length
                this.hint=count+'/3  '+tr(...p.hint)
            }
            return
        }
        if(p.seals&&l.i===0){
            this.hint=this.unlocked?(right?tr('走到右侧门前','Reach the right door'):tr('走到左侧门前','Reach the left door')):tr(...p.hint)+'  '+this.run.keys.length+'/'+p.seals
            return
        }
        // A live bridge switch consumes this press in devices(). Once opened, attacks work here again.
        if(l.role==='switch'&&p.wall&&!record.broken)return press
        if(l.role==='dew'&&!this.run.dew){
            if(Math.abs(x-l.cx)<56&&this.s.hp<this.s.maxHP){
                this.s.hp=Math.min(this.s.maxHP,this.s.hp+35)
                this.run.dew=true;save();bell();this.say(tr('露心 · 恢复生命','Dew · Health restored'))
            }
        }
        if(l.role==='seal')this.hint=p.theme==='cradle'?tr('带光回到摇篮','Return the light to the cradle'):tr('星印 ','Seals ')+this.run.keys.length+' / '+p.seals
        if(l.role.startsWith('note')){
            const n=this.s.melody.notes[Number(l.role.slice(4))]
            const name=this.ctx.note(n.kind)
            if(n.lit)this.hint='✓  '+name
            else if(use('前往 · '+name,'Seek · '+name))this.action={hunt:n}
            return
        }
        if(p.cellRoom)return
        const floor=p.floors?.indexOf(l.i)
        if(floor>=0&&record.floor){
            const up=floor===0||floor<record.floor&&x>=l.cx
            if(use(up?floor?'乘梯上行 · 靠左下行':'乘梯上行':floor===record.floor?'乘梯下行':'乘梯下行 · 靠右上行',up?floor?'Up · stand left for down':'Lift up':floor===record.floor?'Lift down':'Down · stand right for up'))this.ride(p.floors[floor+(up?1:-1)])
            return
        }
        if(l.i===bottom||l.i===top){
            if(l.i===bottom&&!record.open){
                if(use(p.rope?'取信，拉绳回到井口':'割绳开梯 · 可直接前行',p.rope?'Take the letter and ride up':'Cut rope · or walk on')){
                    if(p.rope)this.ride(top)
                    record.open=true
                    if(this.mirrors){record.broken=true;this.syncIce()}
                    save();bell();this.say(tr('捷径已开','Lift unlocked'))
                    return true
                }
            }else if(record.open&&use('乘梯往返','Ride lift'))this.ride(l.i===bottom?top:bottom)
            else if(l.i===top&&!record.open)this.hint=tr(...p.hint)
        }
        if(!this.hint&&l.role==='exit')this.hint=right?tr('走到右侧门前','Reach the right door'):tr('走到左侧门前','Reach the left door')
    }
    fight(dt:number,bounce=false){
        const s=this.s,b=s.b,g=this.ink,x=b.center.x,y=b.center.y
        coordinate(this.enemies,b.center)
        for(const m of this.enemies){
            if(m.dead)continue
            const {l,img,kind}=m
            img.visible=l.enabled
            if(!l.enabled)continue
            if(Math.abs(x-l.cx)>680||Math.abs(y-l.y)>440){
                if(m.phase!=='watch'){const hp=m.hp;resetEnemy(m);m.hp=hp}
                continue
            }
            this.ctx.observe(s,kind,m.rank)
            if(m.badge&&!m.warned&&Math.abs(x-m.px)<355){
                m.warned=true
                const words=rankTips[m.rank];this.say(this.ctx.tr(words[2],words[3]))
            }
            const dx=m.px-x,dy=m.py-y,near=Math.hypot(dx,dy)<46*m.size
            const strike=this.slash>0&&m.lastSwing!==this.swing&&dx*this.face>=-30&&Math.abs(dx)<(this.heavy?204:126)&&Math.abs(dy)<99
            const impact=near&&!m.touchLock&&(this.dash>0||b.velocity.y>50&&dy>12)
            const counter=this.slash>0&&!this.heavy&&m.lastSwing!==this.swing&&m.bolts.some(p=>
                (p.x-x)*this.face>0&&p.vx*this.face<0&&Math.hypot(p.x-x,p.y-y)<120)
            if(strike||impact||counter){
                if(impact){
                    m.touchLock=.38
                    if(this.dash<=0&&(bounce||m.knight))b.setVelocityY(-480)
                }
                if(strike||counter)m.lastSwing=this.swing
                const rear=dx*m.face>0
                if(m.knight&&!counter&&(!strike||!rear&&!this.heavy&&braced(m))){
                    m.guardFlash=.18;this.ctx.fx(1070,384)
                }else{
                    const bonus=m.phase==='rest'&&m.timer>.18
                    const power=counter?10:strike?this.heavy?(rear&&m.knight?29:15)+(bonus?6:0):5+(bonus?4:0):12
                    m.hp=Math.max(0,m.hp-power)
                    if(this.heavy&&strike)this.recovery=this.bladeDelay=1.48
                    this.ctx.fx(523,212);this.cam.shake(90,.003)
                    if(!m.hp){
                        scatter(this,img,x,kind,this.ctx.data.reduced)
                        m.dead=true;img.visible=false;m.bolts=[]
                        this.ctx.recordDefeat(s,m)
                        if(m.knight||m.rank==='lord'){
                            s.hp=s.maxHP;this.weak=this.stun=this.cool=this.jumpCD=0
                            this.say(m.knight?this.ctx.tr('铠甲碎裂 · 生命已回满','Armor broken · Full health'):
                                this.ctx.tr('号令解除 · 生命已回满','Rally broken · Full health'))
                        }
                        continue
                    }
                    stagger(m,x)
                }
            }
            const contact=stepEnemy(m,b,g,this.age,dt,()=>this.hit(m.power),shot=>
                this.tiles.some(t=>t.role==='root'&&Math.abs(shot.x-t.cx)<22&&Math.abs(shot.y-t.y)<80)
                ||this.slash>0&&Math.hypot(shot.x-x,shot.y-y)<120)
            if(contact&&Math.hypot(m.px-x,m.py-y)<47)this.hit(m.power)
        }
    }
    hit(amount=15){
        if(this.lock>0||this.dash>0)return
        this.charge=0;this.slash=0;this.stun=.14;this.weak=2.6;this.lock=1.2;this.s.hp=Math.max(0,this.s.hp-amount)
        this.cam.shake(120,.004);this.ctx.fx(231,72)
        if(!this.s.hp){
            this.fading=.82;this.hero.visible=false
            flurry(this,this.s.b.center.x,this.s.b.center.y,this.ctx.data.reduced)
            this.ctx.fx(337,72)
        }
    }
    step(dir:number,held:any,pressed:any){
        const dt=1/60,b=this.s.b
        this.tethered=false
        this.age+=dt;this.time-=dt;this.lock-=dt;this.slash-=dt;this.dash-=dt
        this.advance(1000/60)
        tickBody(this,dt);this.cool=Math.max(0,(this.cool||0)-dt)
        if(this.fading>0){
            if((this.fading-=dt)<=0){this.s.hp=this.s.maxHP;this.reset();this.hero.visible=true;this.lock=2}
            return
        }
        if(this.stun>0){
            b.step(this.width,this.tiles)
            if(b.support)this.land(b.support)
            if(pressed.jump&&this.stun<=.1)this.buffer=.12
            b.velocity.x*=.8;this.paint();return
        }
        if(this.tidePads)this.updateSurge()
        if(this.ripple&&++this.ripple.age>=32){
            const foe=this.enemies.find(m=>m.i===2&&!m.dead)
            if(foe){
                stagger(foe,this.tiles[1].cx);foe.timer=foe.span=2.2
                this.say(this.ctx.tr('蛛丝传振 · 趁现在通过','Stunned · Cross now'))
            }
            this.ripple=null
        }
        if(this.riding)this.transport(dir)
        else{
            // A descending float passes through the shelf directly below.
            // Keep the rider on the deck until they jump or walk off it.
            const carried=this.tidePads?.includes(b.support)&&b.velocity.y>=0&&!this.high&&this.surge>0
            b.step(this.width,carried?[b.support]:this.tiles)
            if(this.plan.cross&&!this.run.crossed&&b.bottom>755&&b.center.x>1080){this.reset();return}
            const l=b.support
            if(l){
                this.land(l)
                // Let a player walking toward the exit stop and read the prompt.
                if(l.role==='exit'&&this.unlocked&&this.plan.out*(b.center.x-this.door.x)>20){
                    b.center.x=this.door.x+20*this.plan.out;b.velocity.x=0
                }
                this.grace=.11;this.extra=this.ready=true
            }else this.grace-=dt
            if(b.bottom>this.height){this.reset();return}
            const used=this.interact(l,pressed.pulse)
            if(this.action)return this.action
            if(dir)this.face=Math.sign(dir)
            b.sustain(held.jump)
            this.buffer=pressed.jump?.14:this.buffer-dt
            if(this.buffer>0&&(this.grace>0||this.extra&&this.ctx.data.feather&&!this.jumpCD)){
                const second=this.grace<=0
                if(second){this.extra=false;this.jumpCD=.95;this.flap=.32}
                this.buffer=this.grace=0;b.leap(second)
                this.ctx.fx(360,730,.14,.025)
            }
            if(pressed.pulse&&!used&&!this.riding&&!this.recovery)this.charge=dt
            else if(this.charge&&held.pulse)this.charge+=dt
            if(this.charge&&!held.pulse){
                this.heavy=this.charge>=.32;this.charge=0;this.swing++
                this.slash=.21;this.recovery=this.bladeDelay=this.heavy?.86:.46;this.ctx.fx(750,260,.12)
            }
            if(this.tier&&pressed.dash&&this.ready&&!this.cool&&!this.recovery&&this.dash<=0){this.ready=false;this.cool=.88;this.dash=.17}
            if(this.dash>0){b.velocity.x=this.face*730;b.velocity.y=0}
            else b.velocity.x+=Math.max(-48,Math.min(48,dir*365-b.velocity.x))
            if(this.tier===2&&held.jump&&b.velocity.y>105)b.velocity.y=105
        }
        this.focus();this.paint()
        if(!this.riding){this.devices(held,pressed);this.fight(dt,held.jump)}
    }
    // A raised root marks the exact strip where flower seeds stop.
    private root(g:any,x:number,y:number){
        g.fillStyle(0x190f1b,.55).fillEllipse(x,y+2,103,13)
        for(const side of [-1,1]){
            for(const [w,col] of [[17,0x321923],[12,0x743423],[4,0xc96530]]){
                g.lineStyle(w,col).lineBetween(x+side*38,y-1,x+side*15,y-13)
                    .lineBetween(x+side*15,y-13,x+side*7,y-35)
            }
        }
        for(const [w,col,dx] of [[34,0x331620,0],[26,0x773325,0],[12,0xa84722,-4],[4,0xe38642,-6]]){
            g.lineStyle(w,col).lineBetween(x+dx,y-15,x-4+dx,y-43)
                .lineBetween(x-4+dx,y-43,x+4+dx,y-67)
        }
        g.fillStyle(0x381b20).fillEllipse(x+4,y-68,36,18)
        g.fillStyle(0xefab64).fillEllipse(x+4,y-69,30,12)
        g.fillStyle(0x893f27).fillEllipse(x+4,y-69,20,8)
        g.fillStyle(0xffce86).fillEllipse(x+4,y-69,9,4)
        for(const [u,h,side] of [[-10,-41,-1],[13,-51,1],[-5,-64,-1]]){
            g.lineStyle(4,0x71301f).lineBetween(x+u,y+h,x+u+side*16,y+h-17)
            const cx=x+u+side*16,cy=y+h-17
            g.fillStyle(0x991c22).fillTriangle(cx-15,cy-5,cx+15,cy-6,cx,cy+6)
            g.fillStyle(0xed4521).fillTriangle(cx-10,cy+1,cx,cy-16,cx+6,cy+3)
            g.fillStyle(0xffb549).fillTriangle(cx-2,cy+1,cx+side*12,cy-10,cx+4,cy+3)
        }
    }
    paint(){
        const {record,data}=this.ctx,b=this.s.b,g=this.ink.clear(),p=this.plan
        if(p.bellTower)this.drawTide()
        const x=b.center.x,y=b.bottom,v=b.velocity
        const frame=this.dash>0?5:!b.blocked.down?v.y>0?4:3:Math.abs(v.x)>24?1+Math.floor(this.age*12)%2:0
        this.hero.setTexture('m'+frame).setDisplaySize(94,94).setPosition(x-this.face*8,y).setFlipX(this.face<0)
        this.hero.actionFrame=-1
        this.hero.pose=this.slash>0?26+Math.min(7,Math.floor((.25-this.slash)*32)):-1
        this.hero.setAngle(0)
        if(this.slash<=0||this.stun>0)gait(this,this.hero,b,this.age,1/60,this.face,data.reduced)
        if(this.charge){
            this.hero.actionFrame=-1;this.hero.pose=this.charge>=.32?27:26
            g.lineStyle(2,this.charge>=.32?0xffdd71:0x9deefa).strokeCircle(x,y-35,49)
        }
        this.hero.setTint(this.lock>0?0xffb49a:0xffffff)
        const a=this.tiles[p.lift[0]],d=this.tiles[p.lift[1]]
        if(p.wind){
            const [start,end,base,cap]=p.wind
            for(let k=0;k<8;k++){
                const u=(start+end)/2,h=base-((k+(data.reduced?0:this.age*2))%8)*(base-cap)/8
                g.lineStyle(3,0x9ffff2,.7).lineBetween(u-16,h,u,h-10).lineBetween(u,h-10,u+16,h)
            }
        }
        if(p.hook){
            const [hx,hy]=p.hook
            const can=y>hy+80&&Math.abs(x-hx)<365&&Math.hypot(b.center.y-hy,x-hx)<482&&(this.tetherAge||0)<2.6
            g.lineStyle(2,0xa3fff6,.26).strokeCircle(hx,hy,482)
            g.lineStyle(4,can?0x8affed:0xffda74).strokeCircle(hx,hy,23)
        }
        if(!p.seals&&!p.cellRoom&&a.cx!==d.cx){
            for(const l of [a,d]){
                g.lineStyle(2,0xffd071,.6).lineBetween(l.cx-32,l.y-98,l.cx,l.y-124).lineBetween(l.cx,l.y-124,l.cx+32,l.y-98)
            }
        }
        if(a.cx===d.cx&&!p.seals&&!p.cellRoom)for(const offset of [-46,46]){
            const u=a.cx+offset
            g.lineStyle(6,0x2a1722,.78).lineBetween(u,a.y,u,d.y)
            g.lineStyle(2,0xf0be77,.85).lineBetween(u-1,a.y,u-1,d.y)
            for(let h=Math.min(a.y,d.y)+28;h<Math.max(a.y,d.y);h+=96)
                g.fillStyle(0xf4bd75).fillCircle(u,h,3.5)
        }
        if(!p.seals&&!p.cellRoom){
            const px=this.riding?x:a.cx,py=this.riding?y:a.y
            g.lineStyle(3,0xffd184,.74).lineBetween(px-44,py,px-44,py-98).lineBetween(px-44,py-98,px+44,py-98).lineBetween(px+44,py-98,px+44,py)
            g.lineStyle(6,0xb57648).lineBetween(px-50,py,px+50,py)
        }
        if(this.riding&&!this.riding.boat&&!this.mirrors)g.lineStyle(9,0xfad47d).lineBetween(x-60,y,x+60,y)
        if(p.theme)this.paintLandmark(g,x,y)
        for(const l of this.tiles){
            const u=l.cx,h=l.y-55,k=l.role
            if(this.mirrors?.has(l.i)&&l.enabled){
                g.fillStyle(0x225579,.66).fillEllipse(u,h,54,84)
                g.lineStyle(3,record.broken?0x88ffdc:0xbadfff).strokeEllipse(u,h,54,84)
                const side=this.tiles[this.mirrors.get(l.i)].cx>u?1:-1
                g.lineStyle(3,0xfff2be).lineBetween(u-7*side,h-9,u+5*side,h).lineBetween(u+5*side,h,u-7*side,h+9)
            }
            if(p.cell&&l.i===p.cache){
                const col=record.inner?.found?0x71ffdb:0xffca77
                g.lineStyle(3,col,.82).lineBetween(u-15,h-12,u-2,h).lineBetween(u-2,h,u-8,h+9).lineBetween(u-8,h+9,u+8,h+19)
                g.fillStyle(col,.64).fillCircle(u+14,h-12,3)
            }
            if(k==='root')this.root(g,u,l.y)
            if(k==='exit'){
                this.door.show(true,this.unlocked)
                if(this.doorReady)g.fillStyle(0x82fff0,.34).fillEllipse(this.door.x,l.y-4,90,12)
            }
            if(k==='dew'&&!this.run.dew)g.fillStyle(0xff8d89).fillCircle(u,h,13).fillStyle(0xffffff).fillRect(u-2,h-8,4,16).fillRect(u-8,h-2,16,4)
            if(!p.cellRoom&&(l===a||l===d||p.floors?.includes(l.i)||k==='seal'||k.startsWith('note'))){
                if(b.support===l&&Math.abs(x-u)<60)continue
                const note=k.startsWith('note')&&this.s.melody.notes[Number(k.slice(4))]
                const lit=note?note.lit:p.floors?.includes(l.i)?p.floors.indexOf(l.i)<=record.floor:k==='seal'?this.run.keys.includes(l.i):record.open
                const col=lit?0x70ffce:note?note.color:0xffd38f
                g.fillStyle(0x112337,.86).fillCircle(u,h,23).lineStyle(2,col).strokeCircle(u,h,23)
                g.fillStyle(col)
                if(note)g.fillCircle(u-4,h+6,6).lineStyle(3,col).lineBetween(u+1,h+6,u+1,h-10).lineBetween(u+1,h-10,u+9,h-6)
                else g.fillTriangle(u-8,h,u,h-13,u+8,h).fillTriangle(u-8,h,u,h+13,u+8,h)
            }
        }
    }
}
