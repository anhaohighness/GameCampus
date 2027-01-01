import { bossSheets } from './Streaming'
import { sheets, knightFrames, knightBase } from './Fauna'
import { fitPanorama, worldExtent } from './Controls'
import { screen, Node, Prefab, instantiate, Layers, UITransform, SpriteFrame, Sprite, Color, Label, Graphics, LabelOutline, UIOpacity, Rect, Size } from 'cc'
import { Actor, Ink, Stage } from './Stage'
export function node(parent:Node,name:string) {
    const n=new Node(name)
    n.layer=Layers.Enum.UI_2D
    n.parent=parent
    n.addComponent(UITransform)
    return n
}
export const tint=(c:number,alpha=1)=>new Color(c>>>16&255,c>>>8&255,c&255,Math.round(255*Math.min(1,Math.max(0,alpha))))
export function label(parent:Node,name:string,size:number,col:number,w=420,h=52){
    const n=node(parent,name),l=n.addComponent(Label)
    l.fontFamily='Microsoft YaHei'
    l.fontSize=size;l.lineHeight=Math.ceil(size*1.36)
    l.color=tint(col);l.overflow=Label.Overflow.SHRINK
    l.enableWrapText=true
    n.getComponent(UITransform)!.setContentSize(w,h)
    return l
}
export function sprite(n:Node){
    const sp=n.addComponent(Sprite)
    sp.sizeMode=Sprite.SizeMode.CUSTOM
    sp.trim=false
    return sp
}
function paint(g:Graphics,a:Ink){
    g.clear()
    for(const [op,x,y,w,h,r,z] of a.commands){
        switch(op){
        case 'lineStyle': g.lineWidth=x;g.strokeColor=tint(y,w);break
        case 'fillStyle': g.fillColor=tint(x,y);break
        case 'fillCircle':g.circle(x,-y,w);g.fill();break
        case 'strokeCircle':g.circle(x,-y,w);g.stroke();break
        case 'fillEllipse': case 'strokeEllipse':
            g.ellipse(x,-y,w/2,h/2);if(op==='fillEllipse')g.fill();else g.stroke();break
        case 'fillTriangle':g.moveTo(x,-y);g.lineTo(w,-h);g.lineTo(r,-z);g.close();g.fill();break
        case 'fillRect':g.rect(x,-y-h,w,h);g.fill();break
        case 'fillRoundedRect':case 'strokeRoundedRect':
            g.roundRect(x,-y-h,w,h,Math.min(r,Math.abs(w)/2,Math.abs(h)/2))
            if(op==='fillRoundedRect')g.fill();else g.stroke();break
        case 'lineBetween':g.moveTo(x,-y);g.lineTo(w,-h);g.stroke();break
        case 'arc':g.arc(x,-y,w,-h,-r,true);break
        case 'moveTo':g.moveTo(x,-y);break
        case 'lineTo':g.lineTo(x,-y);break
        case 'strokePath':g.stroke();break
        case 'strokePoints': case 'fillPoints':
            if(!x.length)break
            g.moveTo(x[0].x,-x[0].y)
            for(let j=1;j<x.length;j++)g.lineTo(x[j].x,-x[j].y)
            if(y)g.close()
            if(op==='fillPoints')g.fill();else g.stroke();break
        }
    }
}
// Tight atlas bounds in untrimmed source pixels. Each row is a different guardian.
const frames=[
    [7,52,301,223],[327,10,285,265],[635,60,305,192],[959,88,289,203],
    [14,364,280,221],[334,316,264,266],[598,370,351,212],[970,398,271,186],
    [4,632,307,258],[316,642,270,234],[596,639,355,252],[958,666,291,213],
    [23,927,269,298],[333,949,263,272],[604,938,347,287],[959,969,273,265]
]
export function makePoses(atlas:SpriteFrame,boxes=frames){
    return boxes.map(([x,y,w,h])=>{
        const f=new SpriteFrame()
        f.reset({texture:atlas.texture,rect:new Rect(x,y,w,h),originalSize:new Size(w,h)})
        return f
    })
}
const bossBoxes=[
    [[36,91,248,187],[342,47,265,231],[654,40,270,239],[955,33,288,246],[55,390,196,185],[352,370,225,206],[642,365,270,211],[952,354,286,222],[20,688,274,184],[331,672,278,199],[629,659,291,212],[954,677,288,198],[40,976,241,224],[337,977,259,217],[644,1016,270,182],[952,1054,283,143]],
    [[41,123,242,144],[336,97,263,171],[642,76,271,191],[955,28,268,239],[48,403,228,165],[344,373,246,194],[626,370,287,198],[949,366,283,201],[26,700,259,176],[341,652,242,226],[602,690,315,183],[942,706,294,164],[31,985,256,211],[324,995,279,201],[641,1029,269,160],[963,1051,259,140]],
    [[50,93,230,156],[343,71,249,187],[641,65,262,192],[941,50,282,210],[54,398,219,158],[361,378,219,179],[643,369,262,201],[953,350,273,232],[30,712,257,164],[340,685,247,190],[618,685,294,191],[953,703,270,170],[36,986,250,201],[343,1001,251,176],[645,1024,264,147],[952,1050,273,120]],
    [[41,72,233,210],[345,39,246,243],[653,33,258,256],[956,13,277,280],[43,365,224,207],[339,345,255,243],[645,336,268,262],[957,325,281,276],[32,641,256,268],[329,645,267,259],[627,651,300,247],[952,660,294,233],[33,957,258,269],[337,969,264,258],[642,983,274,232],[962,1020,268,179]],
]
export class Forest {
    private guardianRow=-1
    private guardianFrames:SpriteFrame[]=[]
    private clearGuardian(){
        for(const frame of this.guardianFrames)frame.destroy()
        this.guardianFrames=[]
        this.guardianRow=-1
    }
    dispose(){
        this.clearGuardian()
        for(const frame of this.actions)frame.destroy()
        for(const frame of this.poses)frame.destroy()
        for(const frames of this.slices.values())for(const frame of frames)frame.destroy()
    }
    private action(index:number,pose:number){
        if(index>=64)return this.actions[index-64]
        const row=Math.floor(index/16)
        if(row!==this.guardianRow){
            const sheet=this.art.get(bossSheets[row])
            if(!sheet)return this.poses[pose>=row*4&&pose<row*4+4?pose:row*4]
            this.clearGuardian()
            this.guardianFrames=makePoses(sheet,bossBoxes[row])
            this.guardianRow=row
        }
        return this.guardianFrames[index%16]
    }
    private actions:SpriteFrame[]
    private poses:SpriteFrame[]
    private slices=new Map<string,SpriteFrame[]>()
    private fragment(key:string,index:number){
        let frames=this.slices.get(key)
        if(!frames){
            const source=this.art.get(key)!,r=source.rect
            frames=makePoses(source,Array.from({length:6},(_,i)=>{
                const x=Math.floor(i*r.width/6)
                return [r.x+x,r.y,Math.floor((i+1)*r.width/6)-x,r.height]
            }))
            this.slices.set(key,frames)
        }
        return frames[index]
    }

    private layers:Node[]=[]
    private live=new Map<Actor,Node>()
    private pools=new Map<string,Node[]>()
    private stage:Stage|null=null
    constructor(private root:Node,private art:Map<string,SpriteFrame>,private prefabs:Map<string,Prefab>){
        this.poses=[
            ...makePoses(art.get('guardians')!),
            ...makePoses(art.get('fauna')!,[
                [9,70,393,290],[418,9,367,366],[793,20,378,354],[1202,85,377,268],[1601,33,367,343],
                [19,440,378,317],[415,425,385,330],[830,411,308,368],[1163,430,405,315],[1576,424,404,338]
            ]),
            ...makePoses(art.get('blade')!,[
                [12,16,394,398],[438,24,419,389],[883,79,480,311],[1370,73,395,337],
                [12,454,392,374],[439,466,412,365],[862,447,472,380],[1342,438,405,411]
            ]),
            ...makePoses(art.get('crittersA')!,sheets[0]),
            ...makePoses(art.get('crittersB')!,sheets[1]),
            ...makePoses(art.get('heroMoves')!,[
                [12,21,274,269],[332,39,278,247],[649,9,263,268],[956,32,281,257],
                [31,333,252,287],[320,305,276,278],[621,324,304,261],[952,312,280,261],
                [15,661,266,252],[316,624,275,274],[647,666,271,248],[966,673,265,240],
                [9,964,280,264],[327,954,274,278],[642,950,273,278],[952,959,278,269]
            ]),
            ...makePoses(art.get('knights')!,knightFrames)
        ]
        this.actions=makePoses(art.get('mothAct')!,[[33,76,254,194],[355,56,237,215],[653,26,250,222],[971,64,249,207],[44,363,231,216],[353,340,224,235],[659,385,241,190],[972,391,261,188],[48,639,214,247],[347,659,223,218],[650,682,260,203],[973,691,248,191],[33,966,239,232],[344,998,251,205],[649,977,264,226],[972,964,244,238]])
        art.set('knight4',this.poses[knightBase])
        art.set('knight8',this.poses[knightBase+6])
        this.poses.slice(16,26).forEach((frame,i)=>art.set('species'+i,frame))
        for(let i=0;i<20;i++){
            this.layers[i]=node(root,'Depth '+i)
            if(i===0)this.layers[.5]=node(root,'Daybreak')
        }
    }
    private template(key:string){
        if(key==='blade'||/^m[0-5]$/.test(key))return 'Traveler'
        if(key.startsWith('ledge'))return 'Terrain'
        if(['bat','tide','weaver','sentry','guardians','fauna','knights'].includes(key))return 'Creature'
        if(['lamp','portal','disc','gem','thorns'].includes(key))return 'Device'
        if(key==='sparkle'||key==='glow')return 'Spark'
        return ''
    }
    private remove(a:Actor,n:Node){
        this.live.delete(a)
        const pool=this.pools.get(n.name)
        if(a.kind==='image'&&pool&&pool.length<96){
            n.active=false;n.getComponent(Sprite)!.spriteFrame=null;pool.push(n)
        }else n.destroy()
    }
    private make(a:Actor){
        const parent=this.layers[a.depth]||this.layers[0]
        let n:Node
        if(a.kind==='text'){
            const l=label(parent,'World label',a.font,0xffffff,435,a.font*2)
            l.enableWrapText=false
            const outline=l.node.addComponent(LabelOutline)
            outline.width=2;outline.color=tint(0x05132b)
            n=l.node
        }else if(a.kind==='image'){
            const key=this.template(a.texture),prefab=this.prefabs.get(key)
            if(prefab){
                if(!this.pools.has(key))this.pools.set(key,[])
                n=this.pools.get(key)!.pop()||instantiate(prefab)
                n.name=key
            }else n=node(parent,a.texture)
            n.parent=parent;n.setSiblingIndex(-1)
            const sp=n.getComponent(Sprite)||sprite(n)
            sp.color=tint(0xffffff)
        }else{
            n=node(parent,a.kind)
            const g=n.addComponent(Graphics)
            if(a.kind!=='ink'){
                g.fillColor=tint(a.tint,a.alpha)
                const w=a.displayWidth,h=a.displayHeight
                if(a.kind==='ellipse')g.ellipse(0,0,w/2,h/2)
                else g.rect(-w/2,-h/2,w,h)
                g.fill()
            }else n.addComponent(UIOpacity)
        }
        this.live.set(a,n)
        return n
    }
    draw(s:Stage|null,settings:any,tilt?:{x:number,y:number}|null){
        if(this.stage!==s){
            for(const [a,n] of this.live)this.remove(a,n)
            this.stage=s
        }
        if(this.guardianRow>=0&&!this.art.has(bossSheets[this.guardianRow]))this.clearGuardian()
        if(!s)return
        const c=s.cam
        const size=screen.windowSize,extent=worldExtent(size.width,size.height)
        const margin=(extent.w-1280)/2
        const push=settings.shake&&!settings.reduced&&c.waveTime?
            c.waveGain*Math.sin(Math.PI*(1-c.waveTime/480)**.65):0
        const zoom=1+(tilt?Math.max(Math.abs(tilt.x)/640,Math.abs(tilt.y)/360)*1.08:0)+push
        const focusX=push*s.axis*Math.max(-580,Math.min(580,c.waveX-c.scrollX-640))
        const focusY=push*Math.max(-310,Math.min(310,c.waveY-c.scrollY-360))
        this.root.setScale(s.axis*zoom,zoom,1)
        const amp=settings.shake&&!settings.reduced&&c.rumble?c.power*Math.min(1,c.rumble/80):0
        this.root.setPosition((tilt?.x||0)-focusX+amp*1100*Math.sin(c.rumble),(tilt?.y||0)+focusY+amp*620*Math.cos(c.rumble*2))
        for(const [a,n] of this.live)if(a.dead)this.remove(a,n)
        for(const a of s.actors){
            let n=this.live.get(a)
            const x=a.x-c.scrollX*a.scroll
            const off=a.kind==='image'&&(x+a.displayWidth< -margin||x-a.displayWidth>1280+margin)
            if(!a.visible||a.alpha<=0||off){if(n)n.active=false;continue}
            if(!n)n=this.make(a)
            const parent=this.layers[a.depth]||this.layers[0]
            if(n.parent!==parent)n.parent=parent
            n.active=true
            n.setPosition(x-640,360-a.y+c.scrollY*a.scroll)
            if(a.hinge||a.swingY||n.eulerAngles.x||n.eulerAngles.y||n.angle!==-a.angle)
                n.setRotationFromEuler(a.hinge,a.swingY,-a.angle)
            const ui=n.getComponent(UITransform)!
            if(a.kind==='image'){
                const sp=n.getComponent(Sprite)!
                const frame=a.actionFrame>=0?this.action(a.actionFrame,a.pose):a.slice>=0?this.fragment(a.texture,a.slice):a.pose>=0?this.poses[a.pose]:
                    this.art.get(a.texture)||(a.texture.endsWith('_panorama')?this.art.get('forest'):undefined)
                if(!frame){n.active=false;continue}
                if(sp.spriteFrame!==frame){
                    sp.spriteFrame=frame
                    sp.type=a.slice<0&&a.texture.startsWith('ledge')?Sprite.Type.SLICED:Sprite.Type.SIMPLE
                }
                // Keep the body anchor and source aspect ratio as limbs open.
                const h=a.actionFrame>=0?a.displayWidth*frame.rect.height/frame.rect.width/a.scaleY:a.height
                if(ui.width!==a.width||ui.height!==h)ui.setContentSize(a.width,h)
                if(a.actionFrame>=0&&a.oy!==.5)n.setPosition(x-640,360-a.y+c.scrollY*a.scroll+(1-a.oy)*(h-a.height)*a.scaleY)
                ui.setAnchorPoint(a.ox,1-a.oy)
                sp.color=tint(a.tint,a.alpha)
                if(a.scroll===0&&(a.texture.endsWith('_panorama')||a.texture==='dawn')){
                    const frame=fitPanorama(extent,a.displayWidth,a.displayHeight,x,a.y,a.ox,a.oy)
                    n.setPosition(frame.x,frame.y)
                    n.setScale(a.scaleX*frame.k,a.scaleY*frame.k,1)
                }else n.setScale(a.scaleX*(a.flipX?-1:1),a.scaleY*(a.flipY?-1:1),1)
            }else if(a instanceof Ink){
                const handle=n as any
                if(handle.revision!==a.revision){
                    paint(n.getComponent(Graphics)!,a);handle.revision=a.revision
                }
                n.getComponent(UIOpacity)!.opacity=Math.round(255*a.alpha)
                n.setScale(a.scaleX,a.scaleY,1)
            }else if(a.kind==='rect'&&a.scroll===0&&a.displayWidth===1280&&a.displayHeight===720){
                n.setScale((extent.w+24)/1280,(extent.h+24)/720,1)
            }else if(a.kind==='text'){
                n.setScale(s.axis,1,1)
                const l=n.getComponent(Label)!
                ui.setAnchorPoint(a.ox,1-a.oy)
                l.string=a.text;l.color=tint(parseInt(a.color.slice(1),16),a.alpha)
            }
        }
    }
}
