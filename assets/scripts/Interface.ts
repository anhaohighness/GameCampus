import { coverScale, spatialNext, stickOrigin, touchLayout } from './Controls'
import { screen, view, Node, Graphics, Label, Sprite, TTFFont, SpriteFrame, UITransform, UIOpacity } from 'cc'
import { bladeStatus, canDash, travelBadges, travelGifts } from './Stage'
import { node,label,tint,sprite } from './Forest'
type Hit={x:number,y:number,w:number,h:number,action:()=>void,title:string}
const gold=0xffdf99,cream=0xfff4d8,mint=0x97f3dd,navy=0x06182c
export class Interface {
    private base:Node
    private titleForest:Node
    private portrait:Sprite|null=null
    private backdrop:Node
    private cover=0
    private layer:Node
    private status:Node
    private fx:Graphics
    private bars:Graphics
    private field:Record<string,Label>={}
    private hits:Hit[]=[]
    private cursor=0
    private focus:Graphics
    private last:any
    private lastLang=false
    private star:Node
    private player:Node
    private clock=0
    private reveal=0
    stickCenter:{x:number,y:number}|null=null
    private classic=false
    constructor(root:Node,private art:Map<string,SpriteFrame>,private faces:Map<string,TTFFont>){
        this.base=node(root,'Frontispiece')
        this.titleForest=this.pic(this.base,'forest',640,360,1280,720)
        this.pic(this.base,'p1',1040,620,770,246)
        this.pic(this.base,'glow',894,516,340,340,0xffb149,.48)
        this.player=this.pic(this.base,'m0',890,540,180,180)
        this.player.setScale(-1,1,1)
        this.star=this.pic(this.base,'sparkle',765,454,56,56,gold)
        this.fx=node(root,'Fireflies').addComponent(Graphics)
        this.status=node(root,'Travel')
        this.bars=node(this.status,'Meters').addComponent(Graphics)
        this.backdrop=this.pic(root,'veil',640,360,1280,720)
        this.backdrop.active=false
        this.layer=node(root,'Pages')
        this.focus=node(root,'Selection').addComponent(Graphics)
    }
    private pic(p:Node,k:string,x:number,y:number,w:number,h:number,col=0xffffff,a=1){
        const n=node(p,k),s=sprite(n);s.spriteFrame=this.art.get(k)!
        s.color=tint(col,a);n.setPosition(x-640,360-y)
        n.getComponent(UITransform)!.setContentSize(w,h)
        return n
    }
    private text(p:Node,v:string,x:number,y:number,w:number,h:number,size:number,c=cream){
        const t=label(p,'Caption',size,c,w,h)
        t.string=v;t.node.setPosition(x-640,360-y)
        return t
    }
    private box(g:Graphics,x:number,y:number,w:number,h:number,c=navy,a=.88,r=12,line=0){
        g.fillColor=tint(c,a);g.roundRect(x-640-w/2,360-y-h/2,w,h,r);g.fill()
        if(line){g.lineWidth=1.3;g.strokeColor=tint(line,.64);g.roundRect(x-640-w/2,360-y-h/2,w,h,r);g.stroke()}
    }
    private heading(value:string,x:number,y:number,size:number,width=930){
        const latin=/^[a-z ]+$/i.test(value)
        const face=this.faces.get(latin?'Cinzel':'Ma Shan Zheng')
        const plain=/^[\u4e00-\u9fff 　]+$/.test(value)
        const l=this.text(this.layer,value,x,y,width,Math.ceil(size*1.58),size,0xfff2ce)
        if(face&&(plain||latin))l.font=face
        return l
    }
    private rule(g:Graphics,x:number,y:number,w:number,strength=1){
        const cx=x-640,cy=360-y
        for(let i=0;i<40;i++){
            const alpha=Math.sin(Math.PI*(i+.5)/40)
            g.fillColor=tint(0xffe4a4,strength*alpha)
            g.rect(cx-w/2+w*i/40,cy,w/40+.2,1.2);g.fill()
        }
    }
    private seal(x:number,y:number){
        this.pic(this.layer,'glow',x,y,100,100,0xffd17b,.26)
        const g=node(this.layer,'Winged star').addComponent(Graphics)
        for(const d of [-1,1]){
            this.rule(g,x+d*79,y,94,.72)
            this.diamond(g,x+d*34,y,4,0xffdc92)
        }
        // Draw the original winged seed in local, upward-positive coordinates.
        const seed=node(this.layer,'Seed').addComponent(Graphics)
        seed.node.setPosition(x-640,360-y)
        seed.strokeColor=seed.fillColor=tint(0xffe6a3);seed.lineWidth=1.5
        seed.moveTo(0,22);seed.quadraticCurveTo(-3,10,-12,1);seed.quadraticCurveTo(-12,-11,0,-20)
        seed.quadraticCurveTo(12,-11,12,1);seed.quadraticCurveTo(3,10,0,22);seed.close();seed.stroke()
        seed.moveTo(0,13);seed.quadraticCurveTo(2,3,7,-1);seed.lineTo(0,-13);seed.lineTo(-7,-1)
        seed.quadraticCurveTo(-2,3,0,13);seed.close();seed.fill()
        for(const d of [-1,1]){
            seed.moveTo(13*d,-10);seed.quadraticCurveTo(22*d,-6,20*d,7);seed.lineTo(14*d,1);seed.close();seed.fill()
        }
    }
    private page(j:any){
        const m=j.menu,credit=m.kind==='credits',arrival=m.kind==='arrival',story=m.kind==='story'
        this.seal(640,credit?124:arrival?78:91)
        if(credit){
            this.heading(j.en?m.title:'舞星',640,195,j.en?48:77)
            this.text(this.layer,m.sub,640,268,840,40,20,0xf2d9a6)
            const quote=this.text(this.layer,m.quote,640,340,1000,105,32,0xffeabb)
            const face=this.faces.get('EB Garamond')
            if(face)quote.font=face
            quote.isItalic=true;quote.lineHeight=43
            this.text(this.layer,m.body,640,434,960,58,23,0xd2f2f1)
            this.text(this.layer,m.source,640,505,970,58,23,0xd2f2f1)
            this.button(m.buttons[0][0],640,580,260,66,m.buttons[0][1],true)
            return
        }
        if(arrival){
            this.text(this.layer,m.heading||m.sub,640,137,800,46,21,0xf3d598)
            this.heading(m.destination||m.title,640,211,j.en?46:74)
            this.text(this.layer,m.body,640,323,902,118,24,0xd2f2f1)
            if(m.destination)this.text(this.layer,m.sub,640,413,890,46,19,0xffe0a4)
        }else{
            this.heading(m.title,640,166,j.en?42:60)
            this.text(this.layer,m.sub,640,229,914,48,20,0xf3d598)
            this.text(this.layer,m.body,640,story?343:322,872,story?164:145,story?28:23,0xd2f2f1)
        }
        const many=m.buttons.length>4
        m.buttons.forEach(([name,action]:any,i:number)=>{
            if(many){
                const last=i===m.buttons.length-1&&i%2===0
                this.button(name,last?640:i%2?828:452,(m.body?411:316)+Math.floor(i/2)*68,342,55,action,last)
            }else if(!i){
                this.button(name,640,arrival?500:473,arrival?438:336,66,action,true)
            }else{
                const count=m.buttons.length-1
                this.button(name,640+(i-1-(count-1)/2)*330,arrival?605:578,310,59,action)
            }
        })
    }
    private button(title:string,x:number,y:number,w:number,h:number,action:any,hot=false){
        const g=node(this.layer,'Choice').addComponent(Graphics)
        if(this.classic){
            if(hot){
                for(let i=0;i<24;i++){
                    const span=w*(1-i/26)
                    g.fillColor=tint(0x388f8a,.044*Math.sin((i+.5)*Math.PI/24))
                    g.rect(x-640-span/2,360-y-h/2,span,h);g.fill()
                }
                for(const d of [-1,1]){
                    this.rule(g,x,y+d*h/2,w)
                    this.pic(this.layer,'glow',x+d*(w/2-19),y,52,52,0xffc873,.36)
                    this.diamond(g,x+d*(w/2-19),y,7,0xffeba6)
                }
            }
            const spaced=/^[\u4e00-\u9fff]{2,5}$/.test(title)?[...title].join(' '):title
            this.text(this.layer,spaced,x,y,w-(hot?54:18),h-4,hot?29:h<48?18:22,action?hot?0xfff2cb:0xe0efef:0x879da5)
            if(action)this.hits.push({x,y,w,h,action,title})
            return
        }
        this.box(g,x,y,w,h,hot?0xf3cf85:0x092239,action?.93:.6,9,hot?cream:action?0x518587:0x253b51)
        this.text(this.layer,title,x,y,w-22,h-6,22,hot?0x1a2435:action?cream:0x8594a6)
        if(action)this.hits.push({x,y,w,h,action,title})
    }
    private chart(g:Graphics,m:any,tr:any){
        const {plan,record,at}=m.chart
        const seen=new Set<number>(record.seen),adjacent=new Set<number>()
        const coords=plan.tiles
        const maxX=Math.max(...coords.map(p=>p[0])),maxY=Math.max(...coords.map(p=>p[1]))
        const minX=Math.min(...coords.map(p=>p[0])),minY=Math.min(...coords.map(p=>p[1]))
        const pos=(i:number)=>[180+(coords[i][0]-minX)*715/Math.max(1,maxX-minX),213+(coords[i][1]-minY)*307/Math.max(1,maxY-minY)]
        const link=(a:number,b:number,col:number,w:number)=>{
            const [x,y]=pos(a),[u,v]=pos(b)
            g.lineWidth=w;g.strokeColor=tint(col,.85)
            g.moveTo(x-640,360-y);g.lineTo(u-640,360-v);g.stroke()
        }
        for(const pair of plan.links){
            const [a,b]=pair.split('-').map(Number)
            if(!seen.has(a)&&!seen.has(b))continue
            adjacent.add(a);adjacent.add(b)
            link(a,b,seen.has(a)&&seen.has(b)?0x61bda9:0x456374,3)
        }
        if(record.open)link(plan.lift[0],plan.lift[1],gold,3)
        if(record.floor)for(let i=1;i<=record.floor;i++)link(plan.floors[i-1],plan.floors[i],gold,3)
        for(let i=0;i<coords.length;i++){
            const [x,y]=pos(i)
            if(!seen.has(i)&&!adjacent.has(i)&&i!==0)continue
            const col=i===at?gold:seen.has(i)?mint:0x74939e
            this.box(g,x,y,36,16,seen.has(i)?col:0x8ab2c2,1,6)
            if(!seen.has(i))this.box(g,x,y,29,10,navy,1,4)
            if(at===i)this.diamond(g,x,y-22,7,gold)
            if(seen.has(i)&&i===plan.cache&&record.inner?.found)this.diamond(g,x,y+22,6,mint)
        }
        this.box(g,1050,360,223,332,0x102f41,.97,19,0x416072)
        const shortcut=plan.floors?tr('已达楼层 ','Floors ')+(1+(record.floor||0))+'/4':plan.seals?tr('归灯回环','Lantern loop'):record.open?tr('捷径已开','Lift open'):tr('捷径未开','Lift locked')
        const info=[tr('已探索 ','Seen ')+seen.size+' / '+coords.length,plan.cellRoom?'':shortcut,
            record.inner?.found?tr('秘境已记录','Secret found'):plan.cell&&seen.has(plan.cache)?tr('发现裂痕','Crack spotted'):'',
            record.broken?tr('侧门已开','Side gate open'):'']
        info.forEach((v,i)=>this.text(this.layer,v,1050,258+i*58,216,49,19,i?cream:gold))
        if(!seen.size)this.text(this.layer,tr('抵达岔路后点亮地图','Reach the fork to reveal it'),540,324,560,60,24,mint)
        this.text(this.layer,m.body,640,566,965,41,19,cream)
    }
    private pages(j:any){
        this.portrait=null
        for(const n of [...this.layer.children]){n.removeFromParent();n.destroy()}
        this.focus.clear()
        this.hits=[];this.cursor=0;this.reveal=0
        const tr=j.tr,m=j.menu,g=node(this.layer,'Frame').addComponent(Graphics)
        this.classic=j.state==='home'||!!m&&!(m.cards||m.portrait||m.fieldGuide||m.chart)
        if(j.state==='home'){
            for(let i=0;i<64;i++){
                g.fillColor=tint(0x011226,.88*(1-(i/64)**2))
                g.rect(-640+i*12,-360,12.3,720);g.fill()
            }
            for(let i=0;i<22;i++){
                g.fillColor=tint(0x02172b,.09)
                g.ellipse(525,306,280-i*7,178-i*5);g.fill()
                g.ellipse(485,-328,330-i*8,135-i*4);g.fill()
            }
            this.text(this.layer,'v0.3.0.1',313,669,304,32,17,0xbdd6d9)
            this.seal(313,71)
            this.heading(tr('舞星','Dancing Star'),313,168,j.en?49:113,556)
            const roman=this.text(this.layer,tr('T H E   D A N C I N G   S T A R','H O M E W A R D'),313,252,495,46,19,0xffe4aa)
            const cinzel=this.faces.get('Cinzel')
            if(cinzel)roman.font=cinzel
            this.button(j.data.active===0?tr('继续旅程','Continue'):tr('开始旅程','Begin Journey'),313,332,304,60,j.start,true)
            this.button(tr('战役地图','Campaign'),313,405,304,52,j.map)
            this.button(tr('操作指南','Controls'),313,470,304,52,j.controls)
            this.button(tr('设置','Options'),313,535,304,52,j.settings)
            if(j.canQuit)this.button(tr('退出游戏','Quit'),313,600,304,52,j.quit)
            this.button(tr('林野图鉴','Field Guide'),1107,121,254,51,j.bestiary)
            this.button(tr('EN','中文'),1190,53,92,46,j.language)
            this.button(tr('配乐　·　雨眠之地','Music · Where the Rain Sleeps'),1081,670,350,44,j.credits)
        }else if(j.state==='stopped'){
            this.text(this.layer,tr('游戏已结束','Journey ended'),640,360,680,110,36)
        }else if(m&&this.classic){
            this.page(j)
        }else if(m){
            const wide=m.cards||m.portrait||m.fieldGuide||m.chart
            this.box(g,640,360,wide?1110:800,wide?642:606,0x06182c,.965,24,0xbb9d66)
            this.text(this.layer,m.title,640,wide?94:130,744,60,34,gold)
            this.text(this.layer,m.sub,640,wide?140:183,820,34,18,mint)
            if(m.chart){
                this.chart(g,m,j.tr)
            }else if(m.cards){
                for(let i=0;i<3;i++){
                    const x=300+340*i
                    this.text(this.layer,['I   ·   '+tr('月照林','Moonlit Wood'),'II   ·   '+tr('回声晶窟','Echoing Grotto'),'III   ·   '+tr('朝云渡','Crossing of Dawn')][i],x,198,310,42,24)
                    m.cards.slice(5*i,5*i+5).forEach((a:any,k:number)=>this.button(a.title+(a.lit?'  ✦':'')+(a.done?'  ✓':!a.action?'  ◇':''),x,259+63*k,312,52,a.action,a.current))
                }
            }else if(m.fieldGuide){
                m.fieldGuide.forEach((a:any,i:number)=>{
                    const x=240+200*(i%5),y=248+169*Math.floor(i/5),hot=m.selected===i
                    this.box(g,x,y,178,148,hot?0x194452:0x0b263b,.97,14,hot?gold:0x34526a)
                    this.text(this.layer,String(i+1).padStart(2,'0'),x-65,y-55,34,28,15,mint)
                    if(a.name!=='?'){
                        const variants=a.armored?['species'+i,'knight'+i]:['species'+i]
                        variants.forEach((key,v)=>{
                            const frame=this.art.get(key)!
                            const scale=Math.min((a.armored?v?89:63:122)/frame.rect.width,90/frame.rect.height)
                            this.pic(this.layer,key,x+(a.armored?v?33:-48:0),y-12,frame.rect.width*scale,frame.rect.height*scale)
                        })
                        const name=a.name+(a.armored?tr(' · 重甲',' · Knight'):'')
                        this.text(this.layer,name,x,y+48,172,34,19,hot||a.armored?gold:cream)
                    }else this.text(this.layer,'?',x,y,100,88,39,0x538093)
                    this.hits.push({x,y,w:178,h:148,action:a.action,title:a.name})
                })
                this.text(this.layer,m.body,640,m.details?518:540,990,45,21,cream)
                if(m.details)this.text(this.layer,m.details,640,560,990,36,19,mint)
            }else if(m.portrait){
                this.portrait=this.pic(this.layer,'veil',640,351,640,360).getComponent(Sprite)
                this.text(this.layer,m.body,640,561,970,49,21)
            }else{
                const tall=m.buttons.length>4
                this.text(this.layer,m.body,640,tall?248:302,700,tall?85:168,23)
            }
            const four=m.cards||m.portrait&&m.buttons.length===4
            const cols=four?4:wide?3:m.buttons.length===1?1:2
            const rows=Math.ceil(m.buttons.length/cols)
            m.buttons.forEach(([t,fn]:any,i:number)=>{
                const count=Math.min(cols,m.buttons.length-Math.floor(i/cols)*cols)
                this.button(t,640+(i%cols-(count-1)/2)*(four?263:328),wide?624:546-(rows-1-Math.floor(i/cols))*74,four?244:305,55,fn,i===0&&!wide)
            })
        }
        this.mark(m?.selected??0)
    }
    private mark(i:number){
        this.focus.clear()
        if(!this.hits.length)return
        this.cursor=(i+this.hits.length)%this.hits.length
        const {x,y,w,h}=this.hits[this.cursor]
        if(this.classic){
            if(h!==66&&h!==60){
                this.rule(this.focus,x,y+h/2-3,w*.82,.82)
                this.diamond(this.focus,x-w/2+9,y,4,gold)
                this.diamond(this.focus,x+w/2-9,y,4,gold)
            }else this.rule(this.focus,x,y-h/2,w,.55)
            return
        }
        this.focus.strokeColor=tint(gold,.92);this.focus.lineWidth=2
        this.focus.roundRect(x-640-w/2-4,360-y-h/2-4,w+8,h+8,12);this.focus.stroke()
    }
    navigate(k:string){
        if(k==='enter')this.hits[this.cursor]?.action()
        else if(k==='next'||k==='previous')this.mark(this.cursor+(k==='next'?1:-1))
        else this.mark(spatialNext(this.hits,this.cursor,k))
    }
    select(x:number,y:number,click:boolean){
        const i=this.hits.findIndex(h=>Math.abs(x-h.x)<=h.w/2&&Math.abs(y-h.y)<=h.h/2)
        if(i<0)return
        this.mark(i)
        if(click)this.hits[i].action()
    }
    private readout(key:string,text:string,x:number,y:number,w:number,size=19,color=cream,h=36){
        const l=this.field[key]??=this.text(this.status,'',x,y,w,h,size,color)
        // The same label follows its panel when a note, area or landing changes the layout.
        if(l.node.position.x!==x-640||l.node.position.y!==360-y)l.node.setPosition(x-640,360-y)
        if(l.string!==text)l.string=text
    }
    padVisible(key:string,s:any){
        if(s.area)return key==='hook'&&!!s.area.plan.hook||key==='jump'||key==='pulse'||key==='dash'&&s.area.tier>0
        if(s.passage)return key==='hook'&&s.passage.crossing||key==='jump'||key==='pulse'&&s.passage.doorReady
        return key==='dash'?canDash(s):key==='wing'?!!s.hasWing&&!s.flying:key==='hook'?!!s.rings?.length:true
    }
    private diamond(g:Graphics,x:number,y:number,r:number,c:number,alpha=1){
        x-=640;y=360-y
        g.fillColor=tint(c,alpha)
        g.moveTo(x-r,y);g.lineTo(x,y+r*1.32);g.lineTo(x+r,y);g.lineTo(x,y-r*1.32);g.close();g.fill()
    }
    private emblem(g:Graphics,kind:string,x:number,y:number,color:number){
        x-=640;y=360-y
        g.strokeColor=tint(color);g.lineWidth=2.4
        const path=(...p:number[])=>{
            g.moveTo(x+p[0],y+p[1])
            for(let i=2;i<p.length;i+=2)g.lineTo(x+p[i],y+p[i+1])
            g.stroke()
        }
        if(kind==='blade'){
            path(-9,-7,11,9,4,-4,-9,-7)
            path(-5,2,-1,-6)
        }else if(kind==='feather'){
            path(-9,-9,8,9,4,-1,-5,-6,-4,3,8,9)
            path(-7,3,-7,8,-2,8)
        }else if(kind==='hook'){
            g.circle(x+3,y+4,6);g.stroke()
            path(1,0,-3,-8,-9,-6)
        }else if(kind==='dash'){
            path(-9,7,-2,0,-9,-7);path(1,7,9,0,1,-7)
        }else path(-11,6,0,1,11,6,6,-2,0,-8,-6,-2,-11,6)
    }
    private play(j:any){
        const s=j.level,g=this.bars,tr=j.tr,d=j.data
        g.clear()
        this.box(g,179,74,316,112,navy,.86,22,0x758673)
        this.readout('stage',j.stageTitle(s.c.stageID),179,39,290,19,gold)
        const gems=Math.ceil(s.maxHP/20)
        for(let i=0;i<gems;i++){
            const x=48+i*165/(gems-1),part=Math.min(1,Math.max(0,(s.hp-i*20)/20))
            this.diamond(g,x,70,10,0x673c4b)
            if(part>0)this.diamond(g,x,70,9*Math.sqrt(part),s.immune>0?cream:0xff8878)
        }
        this.readout('hp',s.hp+' / '+s.maxHP,275,70,92,16)
        const blade=bladeStatus(s)
        for(let i=0;i<5;i++){
            const a=(i-2)*.39
            this.diamond(g,70+Math.sin(a)*34,130-Math.cos(a)*27,5,i<Math.floor(blade.progress*5)?(blade.casting?gold:mint):0x354f65)
        }
        this.readout('cool',s.stag?tr('金光反弹','Reflect gold'):blade.rest>0?(Math.ceil(blade.rest*10)/10).toFixed(1)+' s':blade.casting?(blade.chargeReady?tr('松手','Release'):tr('蓄力','Aim')):tr('就绪','Ready'),159,105,102,16,mint)
        const notice={temporary:tr('临时游玩','No save'),failed:tr('保存失败','Unsaved'),'primary-only':tr('备份失败','No backup')}[j.saveStatus]
        this.readout('lamp',notice||(s.cp>0?tr('灯已亮','Saved'):tr('起点','Start')),275,105,88,16,notice?0xffb08c:gold)
        const area=s.area
        const slots=area?travelBadges({
            ...blade,c:{tier:area.tier},rings:area.plan.hook?[area.plan.hook]:[],
            extra:area.extra,jumpCD:area.jumpCD||0,canDash:area.ready,
            cool:area.cool||0,dashing:area.dash,recovery:area.recovery
        },d,tr):s.passage?travelBadges(s,d,tr).filter(a=>a.kind==='feather')
            .map(a=>({...a,ready:s.passage.extra&&!s.passage.jumpCD})):travelBadges(s,d,tr)
        if(slots.length)this.box(g,21+32*slots.length,170,64*slots.length,68,navy,.84,18,0x48696d)
        for(let i=0;i<5;i++){
            const item=slots[i],x=53+i*64
            if(item){
                const color=item.lit?gold:item.ready?mint:0x7b90a5
                g.lineWidth=item.lit?2:1;g.strokeColor=tint(color,.7)
                g.circle(x-640,203,16);g.stroke()
                this.emblem(g,item.kind,x,157,color)
            }
            this.readout('ability'+i,item?.name||'',x,188,61,15,cream,24)
        }
        if(s.found>0)this.box(g,166,233,288,39,navy,.9,14,0x518e87)
        this.readout('discovery',s.found>0?s.discovery:'',166,233,280,17,mint)
        const gifts=travelGifts(s,tr,j.touch)
        for(let i=0;i<5;i++){
            const y=111+35*i
            if(gifts[i]){
                this.box(g,1158,y,178,31,navy,.89,14,0x6d9679)
                this.diamond(g,1088,y,5,gold)
            }
            this.readout('gift'+i,gifts[i]||'',1167,y,148,17,mint,30)
        }
        this.box(g,1194,54,108,51,navy,.84,12,0x779994)
        this.readout('pause',tr('暂 停','Pause'),1194,54,104)
        this.box(g,1016,54,219,51)
        const memories=(d.memories&1)+((d.memories>>1)&1)+((d.memories>>2)&1)
        this.readout('count',s.drill?tr('练习  ','Practice  ')+(s.drill.frames/60).toFixed(1)+' s':tr('萤火 ','Glow ')+d.fireflies.length+'/9   '+tr('记忆 ','Echo ')+memories+'/3',1016,54,207,18,gold)
        const boss=s.bird||s.stag
        const alive=boss?.life&&boss.phase!=='sleep'&&boss.phase!=='intro'
        if(alive){
            this.box(g,640,60,448,69)
            const fraction=boss.life/boss.max
            for(let i=0;i<12;i++){
                const x=640+(i-5.5)*30
                const fill=Math.max(0,Math.min(1,12*fraction-i))
                this.diamond(g,x,76,10,0x53354b)
                if(fill>0)this.diamond(g,x,76,10*Math.sqrt(fill),boss.tier===2?0xff5235:boss.tier?0x78dcec:0xff9468)
            }
        }
        const name=s.stag?tr('守月之鹿','Moon Keeper'):s.z===2?tr('烬羽巡猎者','Ashwing'):s.z===6?tr('潮汐铠王','Tidebreaker'):tr('镜霜织母','Frostweaver')
        this.readout('boss',alive?name:'',640,49,420,21,gold)
        const notes=s.melody?.notes
        if(notes){
            this.box(g,912,107,188,37,navy,.88,12,0x557787)
            for(const [i,n] of notes.entries()){
                const x=899+25*i
                this.diamond(g,x,107,9,n.lit?n.color:0x395570)
                if(n.lit)this.diamond(g,x,107,4,cream)
            }
        }
        this.readout('chord',notes?tr('音符','Notes')+' '+notes.filter(n=>n.lit).length+'/'+notes.length:'',858,107,78,15,gold)
        const course=s.c.plan.course,p=s.passage
        let route=''
        const guide=s.noteGuide()
        if(s.area)route=s.area.name
        else if(p){
            const names={rise:tr('攀枝','Climb'),spire:tr('登塔','Spire'),fall:tr('跳落','Drop'),well:tr('探井','Well'),crest:tr('越岭','Ridge'),loop:tr('回环','Loop')}
            route=p.atExit?tr('换层出口','Exit door'):names[p.turn.kind]+'   '+(p.rising?tr('向上跳','Jump up'):tr('向下落','Drop down'))+'   '+p.index+' / '+(p.tiles.length-1)
        }else if(guide){
            route=(guide.dir<0?'←  ':'')+guide.label+(guide.dir>0?'  →':'')
        }else if(course){
            const loop=s.loops.find(l=>!l.open&&(l.next||l.hub===s.b.support))
            const dir=loop&&loop.next===0?-s.axis:s.axis
            const sections=1+course.turns.filter(t=>!t.practiceOnly).length
            const label=loop?tr('星印 ','Seals ')+loop.next+' / 2':tr('路段 ','Trail ')+(s.section+1)+' / '+sections
            route=(dir<0?'←  ':'')+label+(dir>0?'  →':'')
        }
        if(route)this.box(g,640,48,238,42,navy,.88,16,0x577780)
        this.readout('route',route,640,48,232,18,gold)
        const enter=s.area?s.area.doorReady:p?p.doorReady:s.doorReady
        const regrip=j.touch?tr('按住牵丝继续摆荡','Hold Tether to resume'):tr('重新按住 E 或右肩键继续摆荡','Hold E or R1 again to resume')
        const hint=s.awaitHook?regrip:s.openingDoor?'':enter?(s.area?s.area.hint:(j.touch?'':'F  ')+(p?tr('离开通道','Leave passage'):s.doorLabel)):s.area?(s.area.time>0?s.area.flash:s.area.hint):p?this.passageCue(p,tr):guide?.hint||j.hud.intro||s.oriented(j.hud.clue)||(s.hintTime>0?s.hint:'')||''
        const hintY=s.area?(notes?155:104):s.b.bottom<255?615:notes?158:139
        if(hint)this.box(g,640,hintY,562,52,navy,.81)
        this.readout('hint',hint,640,hintY,538,18,cream,49)
        if(j.touch){
            const origin=this.stickCenter||stickOrigin(j.data)
            const sx=origin.x-640,sy=360-origin.y
            g.fillColor=tint(navy,.55);g.circle(sx,sy,91);g.fill()
            g.strokeColor=tint(mint,.68);g.lineWidth=2;g.circle(sx,sy,92);g.stroke()
            g.fillColor=tint(mint,.61);g.circle(sx+65*j.stick[0],sy-65*j.stick[1],36);g.fill()
            for(const [key,[x,y,r]] of Object.entries(touchLayout(j.data))){
                const visible=this.padVisible(key,s)
                const ready=key==='pulse'?blade.chargeReady:key==='hook'?s.awaitHook||s.hookReady:key==='dash'?slots.some(a=>a.kind==='dash'&&a.ready):false
                if(visible){
                    const col=ready?gold:mint
                    g.fillColor=tint(j.keys[key]?0x437776:navy,.73);g.circle(x-640,360-y,r);g.fill()
                    g.strokeColor=tint(col,.9);g.lineWidth=ready?4:2;g.circle(x-640,360-y,r);g.stroke()
                }
                const names={wing:tr('星翎','Wing'),jump:tr('跳跃','Jump'),hook:tr('牵丝','Tether'),dash:tr('冲刺','Dash'),pulse:enter?s.hunt?tr('重试','Retry'):tr('进门','Enter'):s.stag?tr('弹反','Parry'):tr('扇刃','Blade')}
                this.readout(key,visible?names[key]:'',x,y,2*r-4,20)
            }
        }
        if(s.cam.fade>0)this.box(g,640,360,1400,850,navy,s.cam.fade)
        if(s.cam.flare>0&&!d.reduced)this.box(g,640,360,1400,850,0xffe5ab,s.cam.flare/2600)
    }
    draw(j:any,dt:number){
        this.clock+=dt
        const changed=this.last!==(j.menu||j.state)||this.lastLang!==j.en
        if(changed){
            this.last=j.menu||j.state;this.lastLang=j.en;this.pages(j)
        }
        // Swap only the illustration. Rebuilding the page would reset keyboard focus.
        if(this.portrait){
            const frame=this.art.get(j.menu.portrait)||this.art.get('veil')!
            if(this.portrait.spriteFrame!==frame)this.portrait.spriteFrame=frame
        }
        // Keep the veil stationary while the title and buttons slide in.
        this.backdrop.active=!!j.menu
        if(this.backdrop.active||!j.level){
            const win=screen.windowSize,visible=view.getVisibleSize()
            const zoom=Math.max(coverScale(win.width,win.height),visible.width/1280,visible.height/720)
            if(this.cover!==zoom){
                this.cover=zoom
                this.backdrop.setScale(zoom,zoom,1)
                this.titleForest.setScale(zoom,zoom,1)
            }
        }
        this.reveal=Math.min(1,this.reveal+dt*7)
        this.layer.setPosition(0,j.data.reduced?0:-10*(1-this.reveal)**2)
        this.base.active=!j.level&&!this.backdrop.active
        this.status.active=j.state==='play'
        this.fx.clear()
        if(this.base.active&&!j.data.reduced){
            const t=this.clock
            this.player.setPosition(250,-180+4*Math.sin(2*t))
            this.star.setPosition(125+12*Math.cos(t),-94+8*Math.sin(t))
            for(let i=0;i<[20,40,62][j.data.quality];i++){
                const a=.46+.38*Math.sin(i+2*t)
                this.fx.fillColor=tint(i%3?gold:mint,a)
                this.fx.circle((i*197+t*10)%1280-640,Math.sin(51*i)*325+18*Math.cos(i+t),1+2*a)
                this.fx.fill()
            }
        }
        if(this.status.active)this.play(j)
    }
    private passageCue(p:any,tr:any){
        if(p.atExit)return ''
        if(p.crossing)return p.lineReady?tr('松开牵丝','Release thread'):tr('站稳后按住牵丝，星环变青再放','Hold tether on the ledge. Release on cyan.')
        if(p.feedbackTime>0){
            if(p.feedback==='dew')return tr('露心  +','Dew  +')+p.healed
            if(p.feedback==='thorn')return tr('擦伤 · 跃过橙色刺轮','Grazed · Jump the orange saw')
            if(p.feedback==='pursuit')return tr('被追上了 · 看到红圈就起跳','Caught · Jump when the red ring appears')
            if(p.feedback==='flood')return tr('被水淹没 · 别停在低处','Flooded · Keep climbing')
            if(p.feedback==='collapse')return tr('裂台已碎 · 落地后立即起跳','Broken ledge · Jump as you land')
        }
        if(p.index)return ''
        const cues={
            gust:['借风跃起','Ride the gust'],gear:['看准齿轮上的落点','Land on the moving gear'],
            collapse:['踏上后半秒碎裂','Half a second before the break'],
            flood:['水位上涨，别停步','Climb ahead of the water'],shaft:['按住跳跃减缓下落','Hold jump to slow your descent'],
            pursuit:['别让身后的巨兽追上','Outrun the hunter'],night:['跟随微光','Follow the spark'],
            mirror:['紫色是虚影','Purple means mirage'],thorn:['跳过沿轨道移动的刺轮','Jump over the moving thorns']
        }
        const line=cues[p.mode]
        return line?tr(line[0],line[1]):''
    }

}
