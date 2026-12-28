/** Coordinates use the campaign's original top-left origin, in pixels. */
export class Motion {
    center = { x: 0, y: 0 }
    velocity = { x: 0, y: 0 }
    blocked = { down: false }
    touching = this.blocked
    gravity = true
    get top() { return this.center.y - 24 }
    get bottom() { return this.center.y + 24 }
    get x() { return this.center.x - 17 }
    get y() { return this.top }
    reset(x: number, y: number) {
        this.center.x = x
        this.center.y = y
        this.blocked.down = false
        this.stop()
    }
    setVelocityX(x: number) { this.velocity.x = x }
    setVelocityY(y: number) { this.velocity.y = y }
    setVelocity(x: number, y: number) { this.setVelocityX(x); this.setVelocityY(y) }
    stop() { this.setVelocity(0,0) }
    setAllowGravity(enabled: boolean) { this.gravity = enabled }
    step(width: number, ledges: {x:number,y:number,w:number,floor:{body:{enable:boolean}}}[]) {
        const v = this.velocity, pos = this.center, before = this.bottom
        this.blocked.down = false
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
        for (const l of ledges) {
            if (!l.floor.body.enable || pos.x+17 <= l.x || pos.x-17 >= l.x+l.w) continue
            if (before <= l.y+6 && this.bottom >= l.y) {
                pos.y = l.y-24
                v.y = 0
                this.blocked.down = true
            }
        }
    }
}
