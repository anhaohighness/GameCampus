// Creator indexes nested sprite frames as "art/.../key/spriteFrame".
export function splitResources(paths:string[]){
    const common:string[]=[]
    const deferred=new Map<string,string>()
    for(const path of paths){
        const file=path.replace(/\/spriteFrame$/,'')
        const key=file.slice(file.lastIndexOf('/')+1)
        if(file.startsWith('art/illustrations/bosses/') ||
           file.startsWith('art/world/backgrounds/') && key!=='forest' ||
           file.startsWith('art/characters/bosses/') && key.endsWith('Act') ||
           file.startsWith('audio/music/bosses/')){
            deferred.set(key,path)
        }else common.push(path)
    }
    return {common,deferred}
}

export const bossSheets=['ashAct','tideAct','iceAct','moonAct']
export const stems=['00','01','10','11']

type AssetRef={name:string,addRef():unknown,decRef():unknown}
type Loader<T>=(paths:string[],done:(err:Error|null,items:T[])=>void)=>void

// One active selection and at most one in-flight load. During fast navigation
// only the last requested page is queued. Never force-release a shared asset.
export class ResourceSlot<T extends AssetRef> {
    private wanted=''
    private loading=false
    private closed=false
    private active:T[]=[]
    private target:Map<string,T>
    private paths:Map<string,string>
    private load:Loader<T>
    private keys:(key:string)=>string[]
    constructor(target:Map<string,T>,paths:Map<string,string>,load:Loader<T>,keys=(key:string)=>[key]){
        this.target=target
        this.paths=paths
        this.load=load
        this.keys=keys
    }
    select(key=''){
        if(this.closed||this.wanted===key)return
        this.wanted=key
        for(const item of this.active){
            this.target.delete(item.name)
            item.decRef()
        }
        this.active=[]
        this.start()
    }
    close(){
        this.select('')
        this.closed=true
    }
    private start(){
        const key=this.wanted
        if(!key||this.loading||this.closed)return
        const names=this.keys(key)
        const paths=names.map(name=>this.paths.get(name))
        if(!paths.every(Boolean)){
            console.warn('Missing resource paths',names)
            return
        }
        this.loading=true
        this.load(paths,(error,items)=>{
            this.loading=false
            const loaded=(items||[]).filter(Boolean)
            for(const item of loaded)item.addRef()
            const current=!this.closed&&this.wanted===key
            if(current&&!error&&loaded.length===names.length&&names.every(name=>loaded.some(item=>item.name===name))){
                this.active=loaded
                for(const item of loaded)this.target.set(item.name,item)
            }else{
                for(const item of loaded)item.decRef()
                if(current)console.warn('Could not load resources',names,error)
                else this.start()
            }
        })
    }
}
