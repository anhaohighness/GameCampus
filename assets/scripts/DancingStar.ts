import { VERSION, Graphics, Node, _decorator, Component, Prefab, resources, TTFFont, SpriteFrame, JsonAsset, AudioClip, AudioSource, input, Input, EventKeyboard, EventTouch, EventMouse, KeyCode, game, Game, sys, view, ResolutionPolicy, screen, director, Director } from 'cc'
import { actionAt, axis, cameraOffset, padDirection, stickOrigin, touchLayout } from './Controls'
import { createJourney } from './Journey'
import { node, label, tint, Forest } from './Forest'
import { Interface } from './Interface'

import { bossSheets, ResourceSlot, splitResources, stems } from './Streaming'

const keys={
    [KeyCode.KEY_A]:'left',[KeyCode.ARROW_LEFT]:'left',[KeyCode.KEY_D]:'right',[KeyCode.ARROW_RIGHT]:'right',
    [KeyCode.KEY_W]:'north',[KeyCode.KEY_S]:'south',[KeyCode.ARROW_DOWN]:'south',
    [KeyCode.ARROW_UP]:'jump',[KeyCode.SPACE]:'jump',[KeyCode.KEY_F]:'pulse',[KeyCode.KEY_E]:'hook',
    [KeyCode.SHIFT_LEFT]:'dash',[KeyCode.SHIFT_RIGHT]:'dash',[KeyCode.KEY_X]:'dash',[KeyCode.KEY_Q]:'wing'
}
@_decorator.ccclass('DancingStar')
export class DancingStar extends Component {
    private j:any
    private forest:Forest
    private panel:Interface
    private held=new Map<string,string>()
    private stickId=-1
    private clock=0
    private song:AudioSource
    private fx:AudioSource
    private panorama:ResourceSlot<SpriteFrame>
    private sunrise:ResourceSlot<SpriteFrame>
    private portrait:ResourceSlot<SpriteFrame>
    private guardian:ResourceSlot<SpriteFrame>
    private score:ResourceSlot<AudioClip>
    private disposed=false
    private selectResources(){
        const {level,menu}=this.j
        const boss=level?.bird||level?.stag
        this.panorama.select(level?.c.bg)
        this.sunrise.select(level?.stag?'dawn':'')
        this.portrait.select(menu?.portrait)
        this.guardian.select(level?.passage?.beast?'ashAct':bossSheets[boss?.row])
        this.score.select(boss?.score)
    }
    private clips=new Map<string,AudioClip>()
    // All four sources have identical sample counts. The two bands of each
    // variation start together and stay running through health changes.
    private band:AudioSource[]=[]
    private battle:any=null
    private pausedBand=false
    private intensity=0
    private blend=0
    private beatDelay=0
    private underPressure=false
    private stopBattle(){
        for(const source of this.band){source.stop();source.clip=null}
        this.battle=null
        this.pausedBand=false
        this.beatDelay=0
        this.underPressure=false
    }
    private mixScore(dt:number){
        const j=this.j,lv=j.level,a=lv?.bird||lv?.stag
        const volume=j.data.muted?0:j.data.volume
        const live=a?.life&&a.phase!=='sleep'&&!lv.dying
        if(!live||this.battle&&a!==this.battle){
            if(this.battle)this.stopBattle()
        }
        if(live&&!this.battle){
            const parts=stems.map(s=>this.clips.get('score'+a.score+s))
            if(parts.every(Boolean)){
                this.song.stop();this.current=-1
                this.battle=a;this.blend=0;this.intensity=0
                for(const [i,clip] of parts.entries()){
                    if(!this.band[i]){
                        const n=node(this.node,'Layer '+i).addComponent(AudioSource)
                        n.playOnAwake=false;n.loop=true;this.band.push(n)
                    }
                    this.band[i].volume=0;this.band[i].clip=clip!
                }
                for(const source of this.band)source.play()
            }
        }
        if(this.battle){
            const paused=j.state!=='play'
            if(this.pausedBand!==paused){
                this.pausedBand=paused
                for(const source of this.band)paused?source.pause():source.play()
            }
            if(paused)return
            const k=1-Math.exp(-dt*3.4),last=a.tier===2,ending=last&&a.row===3
            this.intensity+=(1-a.life/a.max-this.intensity)*k
            this.blend=Math.min(1,this.blend+(a.tier?dt*a.bpm/240:0))
            const phi=this.blend*Math.PI/2
            const drop=ending&&a.mode==='last'?.065:ending?.48:1
            const vol=volume*drop*(a.duck>0?.6:1)*(last&&!ending?.75:.68)
            const bass=ending?.05:.32+this.intensity*.83
            for(let i=0;i<4;i++)this.band[i].volume=vol*(i<2?Math.cos(phi):Math.sin(phi))*(i%2?bass:.87)
            if(lv.hp<=lv.maxHP*.2)this.underPressure=true
            else if(lv.hp>lv.maxHP*.3)this.underPressure=false
            this.beatDelay-=dt
            if(this.underPressure&&volume&&j.data.heartbeat!==false&&this.beatDelay<=0&&a.duck<=0&&!ending){
                const heart=this.clips.get('heartbeat')
                if(heart)this.fx.playOneShot(heart,volume*.32)
                this.beatDelay=.85
            }
            return
        }
        this.song.volume=volume*.65
        const clip=this.clips.get(['rain','water','crown','raptor'][j.track])
        if(j.state!=='stopped'&&clip&&j.track!==this.current){
            this.song.stop();this.song.clip=clip;this.song.play();this.current=j.track
        }
    }

    private current=-1
    private hidden=false
    private quitting=false
    private padDir=''
    private activePad:any=null
    private menu:any
    private downKeys=new Set<KeyCode>()
    private prevPad:Record<string,boolean>={}
    private splash:Node
    private bootTime=0
    private light:Graphics
    private opening(dt:number){
        this.bootTime+=Math.min(.1,dt)
        const t=this.bootTime,g=this.light
        g.clear()
        const still=this.j?.data.reduced
        for(let i=0;i<12;i++){
            const angle=i*Math.PI/6+(still?0:t*.62),r=still?62:62+6*Math.sin(i*2+t*4)
            g.fillColor=tint(i%2?0xffd587:0x92e6da,.85)
            g.circle(Math.cos(angle)*r,40+Math.sin(angle)*r,i%3?2:4);g.fill()
        }
        if(!this.j||t<1.25)return
        this.splash.active=false;this.splash.destroy();this.splash=null
        this.bind(true)
        console.info('DancingStar native ready',VERSION,sys.isNative)
    }
    onLoad(){
        view.setDesignResolutionSize(1280,720,ResolutionPolicy.SHOW_ALL)
        game.frameRate=60
        this.splash=node(this.node,'Engine signature')
        const backdrop=node(this.splash,'Dusk').addComponent(Graphics)
        backdrop.fillColor=tint(0x051429);backdrop.rect(-1500,-1000,3000,2000);backdrop.fill()
        this.light=node(this.splash,'Orbit').addComponent(Graphics)
        const star=label(this.splash,'Ember',52,0xffdd99,116,94)
        star.string='✦';star.node.setPosition(0,40)
        const loading=label(this.splash,'Boot',34,0xfff1cd,1050,110)
        loading.string='Cocos Creator  '+VERSION
        loading.node.setPosition(0,-84)
        const mode=label(this.splash,'Runtime',17,0x95e8d8,780,50)
        mode.string=(sys.isNative?'NATIVE':'PREVIEW')+'    /    '+sys.os
        mode.node.setPosition(0,-133)
        resources.load(['data/story','data/campaign'],JsonAsset,(err,files)=>{
            if(err){loading.string=err.message;console.error(err);return}
            const [doc,routes]=files
            resources.loadDir('prefabs',Prefab,(error,items)=>{
            if(error||items.length<5){loading.string='Cannot load prefabs';console.error(error);return}
            const prefabs=new Map(items.map(item=>[item.name,item] as const))
            resources.loadDir('fonts',TTFFont,(error,fonts)=>{
            if(error){loading.string=error.message;return}
            const faces=new Map(fonts.map(f=>[f.name,f] as const))
            if(this.disposed)return
            const images=splitResources(resources.getDirWithPath('art',SpriteFrame).map(info=>info.path))
            const sounds=splitResources(resources.getDirWithPath('audio',AudioClip).map(info=>info.path))
            resources.load(images.common,SpriteFrame,(err,frames)=>{
                if(this.disposed)return
                if(err){loading.string=err.message;console.error(err);return}
                const art=new Map<string,SpriteFrame>()
                for(const frame of frames)art.set(frame.name,frame)
                if(!art.has('mothAct')||[0,1,2,3].some(i=>!art.has('doorFrame'+i)||!art.has('doorLeaf'+i))||!art.has('knights')||!art.has('heroMoves')||!art.has('blade')||!art.has('fauna')||!art.has('crittersA')||!art.has('crittersB')||!art.has('guardians')||!art.has('m0')||!art.has('forest')){loading.string='Missing art';return}
                const frameSlot=()=>new ResourceSlot(art,images.deferred,
                    (paths,done)=>resources.load(paths,SpriteFrame,done))
                this.panorama=frameSlot()
                this.sunrise=frameSlot()
                this.portrait=frameSlot()
                this.guardian=frameSlot()
                this.score=new ResourceSlot(this.clips,sounds.deferred,
                    (paths,done)=>resources.load(paths,AudioClip,done),
                    name=>stems.map(s=>'score'+name+s))
                this.song=node(this.node,'Score').addComponent(AudioSource)
                this.fx=node(this.node,'Effects').addComponent(AudioSource)
                this.song.loop=true;this.song.playOnAwake=false
                this.forest=new Forest(node(this.node,'Forest'),art,prefabs)
                this.panel=new Interface(node(this.node,'Interface'),art,faces)
                this.j=createJourney({
                    touch:sys.isMobile,ios:sys.os===sys.OS.IOS,
                    read:(key:string)=>sys.localStorage.getItem(key),
                    write:(key:string,text:string)=>sys.localStorage.setItem(key,text),
                    quit:()=>this.requestQuit(),
                    roar:(row:number)=>{
                        const clip=this.clips.get('roar'+row)
                        if(clip&&this.j&&!this.j.data.muted)this.fx.playOneShot(clip,this.j.data.volume*.76)
                    },
                    fx:(f:number,end:number)=>{
                        if(!this.j||this.j.data.muted||f===1320||f===1760)return
                        const name=f===337?'whimper':f===880?'bell':f===750?'blade':f===262?'charge':f===660&&end<200?'roll':f===355||f===660?'leap':end<110?'hurt':f===523?'hit':'shine'
                        const clip=this.clips.get(name)
                        if(clip)this.fx.playOneShot(clip,this.j.data.volume*.46)
                    }
                },doc.json,routes.json)
                resources.load(sounds.common,AudioClip,(err,list)=>{
                    if(this.disposed)return
                    if(err){console.warn(err);return}
                    for(const a of list)this.clips.set(a.name,a)
                })
                this.splash.setSiblingIndex(-1)
            })
            })
            })
        })
    }
    private requestQuit(){
        if(this.quitting||sys.os===sys.OS.IOS)return
        this.quitting=true
        this.bind(false);this.motion(false);this.reset()
        this.stopBattle();this.song.stop();this.fx.stop()
        // Let the current input, rendering and audio callbacks unwind before native teardown.
        this.scheduleOnce(()=>game.end(),.2)
    }
    private sensor:any
    private tilt={x:0,y:0}
    private motion(on:boolean){
        if(!sys.isNative||!sys.isMobile)return
        const device=(globalThis as any).jsb?.device
        try{
            if(device?.getDeviceMotionValue&&device?.setAccelerometerEnabled){
                if(on)device.setAccelerometerInterval(1/30)
                device.setAccelerometerEnabled(on)
                this.sensor=on?device:null
            }
        }catch{this.sensor=null}
        if(!on)this.tilt={x:0,y:0}
    }
    private leanCamera(dt:number){
        const strength=[0,.65,1][this.j.data.tiltLevel]||0
        const run=sys.isMobile&&this.j.state==='play'&&!this.j.data.reduced&&strength>0
        if(!run&&this.sensor)this.motion(false)
        if(run&&!this.sensor)this.motion(true)
        let rx=0,ry=0
        if(this.sensor){
            try{
                const m=this.sensor.getDeviceMotionValue()
                const sign=this.sensor.getDeviceOrientation?.()===90?-1:1
                rx=m[6]*sign;ry=m[7]*sign
            }catch{this.motion(false)}
        }
        this.tilt=cameraOffset(this.tilt,rx,ry,dt,strength)
        return run&&this.sensor?this.tilt:null
    }
    private bind(on:boolean){
        const op=on?'on':'off'
        const E=Input.EventType
        for(const [key,fn] of [[E.KEY_DOWN,this.down],[E.KEY_UP,this.up],[E.MOUSE_DOWN,this.click],[E.MOUSE_MOVE,this.hover],
            [E.TOUCH_START,this.begin],[E.TOUCH_MOVE,this.move],[E.TOUCH_END,this.end],[E.TOUCH_CANCEL,this.cancel],[E.GAMEPAD_INPUT,this.gamepad],[E.GAMEPAD_CHANGE,this.padChanged]] as any[]){
            if(key)(input as any)[op](key,fn,this)
        }
        game[op](Game.EVENT_HIDE,this.hide,this)
        game[op](Game.EVENT_SHOW,this.show,this)
    }
    onDestroy(){
        this.disposed=true
        this.motion(false)
        if(!this.quitting)this.bind(false)
        this.forest?.dispose()
        this.panorama?.close()
        this.sunrise?.close()
        this.portrait?.close()
        this.guardian?.close()
        this.score?.close()
    }
    private hide(){this.motion(false);this.hidden=true;this.downKeys.clear();this.prevPad={};this.reset();this.j.pause();this.j.save();this.song.pause();if(this.battle){this.pausedBand=true;for(const src of this.band)src.pause()}}
    private show(){this.hidden=false;this.current=-1}
    private reset(){
        for(const k of this.held.values())this.j.key(k,false)
        this.held.clear();this.stickId=-1;this.panel.stickCenter=null;this.padDir='';this.j.joystick(0,0)
    }
    private press(id:string,k:string){
        if(!k||this.held.has(id))return
        this.held.set(id,k);this.j.key(k,true)
    }
    private release(id:string,cancelled=false){
        const k=this.held.get(id)
        this.held.delete(id)
        if(!k||[...this.held.values()].includes(k))return
        if(cancelled&&k==='pulse')this.j.cancelAttack()
        else this.j.key(k,false)
    }
    private back(){
        if(this.j.menu)this.j.menu.cancel()
        else if(this.j.state==='play')this.j.pause()
        else if(this.j.state==='home')this.j.quit()
    }
    private down(e:EventKeyboard){
        const c=e.keyCode,j=this.j
        if(this.downKeys.has(c))return
        this.downKeys.add(c)
        if(c===KeyCode.ESCAPE||c===KeyCode.MOBILE_BACK){this.back();return}
        if(c===KeyCode.KEY_M){j.data.muted=!j.data.muted;j.save();return}
        if(c===KeyCode.KEY_L&&!j.menu){j.language();return}
        if(c===KeyCode.F11&&sys.os===sys.OS.WINDOWS&&screen.supportsFullScreen){
            if(screen.fullScreen)screen.exitFullScreen();else screen.requestFullScreen()
            return
        }
        if(j.state==='play'){
            if(c===KeyCode.KEY_P)j.pause()
            else if(c===KeyCode.KEY_R)j.level.revive(true)
            else this.press('k'+c,keys[c])
        }else if(c===KeyCode.ENTER||c===KeyCode.SPACE)this.panel.navigate('enter')
        else if(c===KeyCode.ARROW_DOWN||c===KeyCode.ARROW_RIGHT)this.panel.navigate('next')
        else if(c===KeyCode.ARROW_UP||c===KeyCode.ARROW_LEFT)this.panel.navigate('previous')
    }
    private up(e:EventKeyboard){this.downKeys.delete(e.keyCode);this.release('k'+e.keyCode)}
    private point(e:EventMouse|EventTouch){
        const p=e.getUILocation()
        return {x:p.x,y:720-p.y}
    }
    private click(e:EventMouse){
        if(sys.isMobile||e.getButton()!==EventMouse.BUTTON_LEFT)return
        const {x,y}=this.point(e)
        if(this.j.state==='play'){if(x>1136&&y<96)this.j.pause()}
        else this.panel.select(x,y,true)
    }
    private hover(e:EventMouse){if(!sys.isMobile&&this.j.state!=='play'){const p=this.point(e);this.panel.select(p.x,p.y,false)}}
    private begin(e:EventTouch){
        if(!sys.isMobile)return
        const id=e.getID(),{x,y}=this.point(e)
        if(this.j.state!=='play'){this.panel.select(x,y,true);return}
        if(x>1136&&y<96){this.j.pause();return}
        const settings=this.j.data
        const side=settings.leftHand?1280-x:x
        if(side>=0&&side<370&&y>347&&y<=720&&this.stickId===-1){
            this.stickId=id
            this.panel.stickCenter=stickOrigin(settings,x,y)
            if(settings.floating)this.j.joystick(0,0)
            else this.move(e)
            return
        }
        const key=actionAt(touchLayout(settings),x,y,k=>this.panel.padVisible(k,this.j.level))
        if(key)this.press('t'+id,key)
    }
    private move(e:EventTouch){
        const origin=this.panel.stickCenter
        if(this.stickId!==e.getID()||!origin)return
        const p=this.point(e),stick=axis((p.x-origin.x)/71,(p.y-origin.y)/71,10/71)
        this.j.joystick(stick.x,stick.y)
    }
    private end(e:EventTouch){this.finishTouch(e,false)}
    private cancel(e:EventTouch){this.finishTouch(e,true)}
    private finishTouch(e:EventTouch,cancelled:boolean){
        if(this.stickId===e.getID()){this.stickId=-1;this.panel.stickCenter=null;this.j.joystick(0,0)}
        this.release('t'+e.getID(),cancelled)
    }
    private padChanged(e:any){
        if(e.gamepad.connected||this.activePad!==e.gamepad)return
        this.activePad=null;this.prevPad={};this.padDir=''
        if(this.j.state==='play'){
            this.j.pause()
            this.reset()
        }
    }
    private gamepad(e:any){
        const p=e.gamepad
        if(this.hidden||p.connected===false)return
        const a=p.leftStick?.getValue()||{x:0,y:0},d=p.dpad?.getValue()||{x:0,y:0}
        const stick=axis(a.x,a.y,[.1,.18,.28][this.j.data.deadZone])
        const x=d.x||stick.x,y=d.y||stick.y
        this.activePad=p
        const pad={jump:p.buttonSouth,pulse:p.buttonWest,dash:p.buttonEast,wing:p.buttonNorth,hook:p.buttonR1,pause:p.buttonStart}
        const screenBefore=this.j.menu||this.j.state
        const play=this.j.state==='play'
        for(const [k,b] of Object.entries(pad)){
            const on=b?.getValue()>.4
            if(on===this.prevPad[k])continue
            this.prevPad[k]=on
            if(!on)this.release('p'+k)
            else if(k==='pause'||!play&&k==='dash')this.back()
            else if(play)this.press('p'+k,k)
            else if(k==='jump')this.panel.navigate('enter')
            if((this.j.menu||this.j.state)!==screenBefore)return
        }
        const direction=padDirection(x,y,this.padDir)
        if(!play&&direction&&direction!==this.padDir)this.panel.navigate(direction)
        this.padDir=direction
        if(play&&this.stickId===-1)this.j.joystick(x,-y)
    }
    update(dt:number){
        if(this.quitting)return
        if(this.splash){this.opening(dt);return}
        const j=this.j
        if(!j||this.hidden)return
        const next=j.menu||j.state
        if(this.menu!==next){
            if(j.state!=='play')this.reset()
            this.menu=next;this.clock=0
        }
        this.clock+=Math.min(dt,.1)
        while(this.clock>=1/60){j.step();this.clock-=1/60}
        this.selectResources()
        this.forest.draw(j.level?.area||j.level?.passage||j.level,j.data,this.leanCamera(dt))
        this.panel.draw(j,dt)
        this.mixScore(dt)
    }
}

// Bootstrap only the game scene, including in native builds with class stripping.
director.on(Director.EVENT_AFTER_SCENE_LAUNCH, () => {
    const scene=director.getScene()
    if (scene?.name!=='DancingStar') return
    const canvas=scene.getChildByName('Canvas')
    if (canvas && !canvas.getComponent(DancingStar)) canvas.addComponent(DancingStar)
})
