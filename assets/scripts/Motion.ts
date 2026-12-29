/** Coordinates use the campaign's original top-left origin, in pixels. */
export type Surface={x:number,y:number,w:number,enabled:boolean,extra?:boolean,i?:number,material?:number}
export class Motion {
    center = { x: 0, y: 0 }
    velocity = { x: 0, y: 0 }
    blocked = { down: false }
    touching = this.blocked
    gravity = true
    support:Surface|null=null
    // Cut the remaining ascent once on release. A second press cannot
    // re-enable lift, nor shorten a rebound, a tether launch or a wind lift.
    private lift=0
    leap(second:boolean){
        this.velocity.y=second?-560:-795
        this.lift=second?11:17
    }
    sustain(held:boolean){
        if(this.velocity.y>=0||!this.gravity)this.lift=0
        if(!this.lift)return
        if(!held){
            this.velocity.y*=.48
            this.lift=0
        }else this.lift--
    }
    get top() { return this.center.y - 24 }
    get bottom() { return this.center.y + 24 }
    get x() { return this.center.x - 17 }
    get y() { return this.top }
    reset(x: number, y: number) {
        this.lift=0
        this.center.x = x
        this.center.y = y
        this.blocked.down = false
        this.support=null
        this.stop()
    }
    setVelocityX(x: number) { this.velocity.x = x }
    setVelocityY(y: number) { this.lift=0; this.velocity.y = y }
    setVelocity(x: number, y: number) { this.setVelocityX(x); this.setVelocityY(y) }
    stop() { this.setVelocity(0,0) }
    setAllowGravity(enabled: boolean) { this.gravity = enabled }
    step(width: number, ledges: Surface[]) {
        const v = this.velocity, pos = this.center, before = this.bottom
        this.blocked.down = false
        this.support=null
        v.y = Math.max(-960, Math.min(960, v.y + (this.gravity ? 1770/60 : 0)))
        v.x = Math.max(-1150, Math.min(1150, v.x))
        pos.x += v.x/60
        pos.y += v.y/60
        if (pos.x < 17 || pos.x > width - 17) {
            pos.x = Math.max(17,Math.min(width-17,pos.x))
            v.x = 0
        }
        if (pos.y < 47) { pos.y = 47; v.y = 0 }
        if (v.y <= 0) return
        // Pick the first surface crossed during descent, regardless of asset order.
        const foot=this.bottom
        for (const l of ledges) {
            if (!l.enabled || pos.x+17<=l.x || pos.x-17>=l.x+l.w) continue
            if (before>l.y+6 || foot<l.y) continue
            if (!this.support || l.y<this.support.y) this.support=l
        }
        if (this.support) {
            pos.y=this.support.y-24
            v.y=0
            this.blocked.down=true
        }
    }
}
