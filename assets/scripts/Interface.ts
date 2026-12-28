import { Node, Graphics, Label, SpriteFrame, UITransform, UIOpacity } from 'cc'
import { node,label,tint,sprite } from './Forest'
type Hit={x:number,y:number,w:number,h:number,action:()=>void,title:string}
const gold=0xffdf99,cream=0xfff4d8,mint=0x97f3dd,navy=0x06182c
function clean(s:string){return s.replace(/<br>/g,'\n').replace(/<[^>]*>/g,'')}
export class Interface {
    private base:Node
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
    readonly pad={jump:[1160,589,58],pulse:[1020,616,56],hook:[1100,454,46],dash:[950,492,44]}
    constructor(root:Node,private art:Map<string,SpriteFrame>){
        this.base=node(root,'Frontispiece')
        this.pic(this.base,'forest',640,360,1280,720)
        this.pic(this.base,'p1',1040,620,770,246)
        this.pic(this.base,'glow',894,516,340,340,0xffb149,.48)
        this.player=this.pic(this.base,'m0',890,540,180,180)
        this.player.setScale(-1,1,1)
        this.star=this.pic(this.base,'sparkle',765,454,56,56,gold)
        this.fx=node(root,'Fireflies').addComponent(Graphics)
        this.status=node(root,'Travel')
        this.bars=node(this.status,'Meters').addComponent(Graphics)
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
        t.string=clean(v);t.node.setPosition(x-640,360-y)
        return t
    }
    private box(g:Graphics,x:number,y:number,w:number,h:number,c=navy,a=.88,r=12,line=0){
        g.fillColor=tint(c,a);g.roundRect(x-640-w/2,360-y-h/2,w,h,r);g.fill()
        if(line){g.lineWidth=1.3;g.strokeColor=tint(line,.64);g.roundRect(x-640-w/2,360-y-h/2,w,h,r);g.stroke()}
    }
    private button(title:string,x:number,y:number,w:number,h:number,action:any,hot=false){
        const g=node(this.layer,'Choice').addComponent(Graphics)
        this.box(g,x,y,w,h,hot?0xf3cf85:0x092239,action?.93:.6,9,hot?cream:action?0x518587:0x253b51)
        this.text(this.layer,title,x,y,w-22,h-6,22,hot?0x1a2435:action?cream:0x8594a6)
        if(action)this.hits.push({x,y,w,h,action,title})
    }
    private pages(j:any){
        for(const n of [...this.layer.children]){n.removeFromParent();n.destroy()}
        this.focus.clear()
        this.hits=[];this.cursor=0;this.reveal=0
        const tr=j.tr,m=j.menu,g=node(this.layer,'Frame').addComponent(Graphics)
        if(j.state==='home'){
            this.box(g,313,348,424,628,0x021627,.79,28,0xb69660)
            this.text(this.layer,'✦     '+tr('星   归','HOMEWARD')+'     ✦',313,95,370,46,20,gold)
            this.text(this.layer,tr('舞 星','Dancing Star'),313,177,380,122,j.en?54:85)
            this.text(this.layer,tr('T H E   D A N C I N G   S T A R','T H E   M O O N L I T   W O O D'),313,248,375,32,15,mint)
            this.button(j.data.active===0?tr('继续旅程','Continue'):tr('开始旅程','Begin Journey'),313,332,304,60,j.start,true)
            this.button(tr('战役地图','Campaign'),313,405,304,52,j.map)
            this.button(tr('操作指南','Controls'),313,470,304,52,j.controls)
            this.button(tr('设置','Options'),313,535,304,52,j.settings)
            this.button(tr('退出游戏','Quit'),313,600,304,52,j.quit)
            this.button(tr('EN','中文'),1190,53,92,46,j.language)
        }else if(j.state==='stopped'){
            this.text(this.layer,tr('游戏已结束','Journey ended'),640,360,680,110,36)
        }else if(m){
            this.box(g,640,360,1380,820,0x020e21,.60)
            const wide=m.cards||m.portrait
            this.box(g,640,360,wide?1110:800,wide?642:606,0x06182c,.965,24,0xbb9d66)
            this.text(this.layer,m.title,640,wide?94:130,744,60,34,gold)
            this.text(this.layer,m.sub,640,wide?140:183,820,34,18,mint)
            if(m.cards){
                for(let i=0;i<3;i++){
                    const x=300+340*i
                    this.text(this.layer,['I   ·   '+tr('月照林','Moonlit Wood'),'II   ·   '+tr('回声晶窟','Echoing Grotto'),'III   ·   '+tr('朝云渡','Crossing of Dawn')][i],x,198,310,42,24)
                    m.cards.slice(5*i,5*i+5).forEach((a:any,k:number)=>this.button(a.title+(a.lit?'  ✦':'')+(a.done?'  ✓':!a.action?'  ◇':''),x,259+63*k,312,52,a.action,a.current))
                }
            }else if(m.portrait){
                this.pic(this.layer,m.portrait,640,351,640,360)
                this.text(this.layer,m.body,640,561,970,49,21)
            }else{
                const tall=m.buttons.length>4
                this.text(this.layer,m.body,640,tall?248:302,700,tall?85:168,23)
            }
            const cols=wide?3:m.buttons.length===1?1:2
            const rows=Math.ceil(m.buttons.length/cols)
            m.buttons.forEach(([t,fn]:any,i:number)=>{
                const count=Math.min(cols,m.buttons.length-Math.floor(i/cols)*cols)
                this.button(t,640+(i%cols-(count-1)/2)*328,wide?624:546-(rows-1-Math.floor(i/cols))*74,305,55,fn,i===0&&!wide)
            })
        }
        this.mark(0)
    }
    private mark(i:number){
        this.focus.clear()
        if(!this.hits.length)return
        this.cursor=(i+this.hits.length)%this.hits.length
        const {x,y,w,h}=this.hits[this.cursor]
        this.focus.strokeColor=tint(gold,.92);this.focus.lineWidth=2
        this.focus.roundRect(x-640-w/2-4,360-y-h/2-4,w+8,h+8,12);this.focus.stroke()
    }
    navigate(k:string){
        if(k==='enter')this.hits[this.cursor]?.action()
        else this.mark(this.cursor+(k==='next'?1:-1))
    }
    select(x:number,y:number,click:boolean){
        const i=this.hits.findIndex(h=>Math.abs(x-h.x)<=h.w/2&&Math.abs(y-h.y)<=h.h/2)
        if(i<0)return
        this.mark(i)
        if(click)this.hits[i].action()
    }
    private readout(key:string,text:string,x:number,y:number,w:number,size=19,color=cream,h=36){
        const l=this.field[key]??=this.text(this.status,'',x,y,w,h,size,color)
        if(l.string!==text)l.string=text
    }
    canDash(s:any){return !!(s.c.tier&&!s.trial&&!s.stag)}
    private play(j:any){
        const s=j.level,g=this.bars,tr=j.tr,d=j.data
        g.clear()
        this.box(g,186,69,312,92,navy,.86,15,0x58766e)
        this.readout('stage',j.stageTitle(s.c.stageID),185,44,285,20,gold)
        this.box(g,153,74,204,10,0x442039,1,3)
        const hp=204*s.hp/s.maxHP
        if(hp>1)this.box(g,51+hp/2,74,hp,10,0xf18677,1,1)
        this.readout('hp',s.hp+' / '+s.maxHP,296,74,75,15)
        const charge=s.casting?Math.min(1,s.charge/.32):Math.max(0,1-s.rest/(s.recovery||1.2))
        this.box(g,153,96,204,7,0x253856,1,2)
        if(charge>0)this.box(g,51+102*charge,96,204*charge,7,s.casting?gold:mint,1,1)
        this.readout('cool',s.rest>0?s.rest.toFixed(1)+' s':s.casting?tr('蓄力','Aim'):tr('就绪','Ready'),296,96,75,15,mint)
        this.box(g,1194,54,108,51,navy,.84,12,0x779994)
        this.readout('pause',tr('暂 停','Pause'),1194,54,104)
        this.box(g,1054,54,130,51)
        this.readout('count','✦   '+d.fireflies.length+' / 9',1054,54,114,19,gold)
        const boss=s.bird||s.stag
        const alive=boss?.life&&boss.phase!=='sleep'
        if(alive){
            this.box(g,640,60,448,69)
            const max=s.stag?6:s.z===2?5:s.z===6?6:7
            const v=388*boss.life/max
            this.box(g,640,77,390,8,0x562039,1,3)
            this.box(g,446+v/2,77,v,8,0xf2a868,1,3)
        }
        const name=s.stag?tr('守月之鹿','Moon Keeper'):s.z===2?tr('烬羽巡猎者','Ashwing'):s.z===6?tr('潮汐铠王','Tidebreaker'):tr('镜霜织母','Frostweaver')
        this.readout('boss',alive?name+'   ·   '+boss.life:'',640,49,420,21,gold)
        const hint=j.hud.clue?.textContent||(s.hintTime>0?s.hint:'')||''
        if(hint)this.box(g,640,139,676,52,navy,.81)
        this.readout('hint',hint,640,139,650,19,cream,49)
        if(j.touch){
            g.fillColor=tint(navy,.55);g.circle(-485,-213,91);g.fill()
            g.strokeColor=tint(mint,.68);g.lineWidth=2;g.circle(-485,-213,92);g.stroke()
            g.fillColor=tint(mint,.61);g.circle(-485+65*j.stick[0],-213-65*j.stick[1],36);g.fill()
            for(const [key,[x,y,r]] of Object.entries(this.pad)){
                const visible=key!=='dash'||this.canDash(s)
                const ready=key==='pulse'?s.chargeReady:key==='hook'?s.hookReady:key==='dash'?s.canDash:false
                if(visible){
                    const col=ready?gold:mint
                    g.fillColor=tint(j.keys[key]?0x437776:navy,.73);g.circle(x-640,360-y,r);g.fill()
                    g.strokeColor=tint(col,.9);g.lineWidth=ready?4:2;g.circle(x-640,360-y,r);g.stroke()
                }
                const names={jump:tr('跳跃','Jump'),hook:tr('牵丝','Tether'),dash:tr('冲刺','Dash'),pulse:tr('扇刃','Blade')}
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
        this.reveal=Math.min(1,this.reveal+dt*7)
        this.layer.setPosition(0,j.data.reduced?0:-10*(1-this.reveal)**2)
        this.base.active=!j.level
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
}
