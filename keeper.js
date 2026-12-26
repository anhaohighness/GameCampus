// The keeper is drawn from paired antlers, enamel plates and a suspended moon.
function makeStag(s){
 const mask=s.add.graphics().setDepth(7)
 const aura=glow(s,857,298,565,0x77f9ff,.7).setDepth(4)
 s.stag={mask,aura,shots:[]}
 const line=(points,c,w)=>mask.lineStyle(w,c,1).strokePoints(points.map(([x,y])=>({x,y})),false)
 const poly=(points,c)=>mask.fillStyle(c,1).fillPoints(points.map(([x,y])=>({x,y})),true)
 for(const r of [148,154,189])mask.lineStyle(1,0xffdc91,.53).strokeCircle(0,-24,r)
 for(const k of [-1,1]){
  const flip=pts=>pts.map(([x,y])=>[k*x,y])
  const branch=pts=>{line(flip(pts),0x153651,15);line(flip(pts),0xe6b979,8);line(flip(pts),0xfff0bd,3)}
  branch([[34,-45],[67,-88],[130,-119],[170,-166],[179,-215]])
  branch([[90,-99],[89,-149],[63,-190],[61,-216]])
  branch([[137,-127],[135,-175],[116,-206]])
  branch([[166,-163],[208,-175],[234,-209]])
  for(const [x,y] of [[61,-216],[179,-215],[116,-206],[234,-209],[93,-98],[170,-166]]){
   mask.fillStyle(0xf8a476).fillCircle(k*x,y,7).fillStyle(0xffffcc).fillCircle(k*x,y,4)
   poly(flip([[x,y],[x+14,y-18],[x+19,y-19],[x+15,y-7]]),0xafefcd)
  }
  poly(flip([[46,-42],[150,-76],[111,-19],[48,5]]),0x356875)
  poly(flip([[54,-30],[131,-63],[103,-30],[58,-7]]),0xffcf8c)
  poly(flip([[0,-76],[60,-52],[82,15],[46,49],[18,123],[0,132]]),0x0c203a)
  poly(flip([[0,-72],[56,-48],[73,6],[30,-9],[0,92]]),0xa7e2d6)
  poly(flip([[0,-72],[30,-22],[0,98]]),0xfff0c8)
  poly(flip([[61,27],[20,54],[8,117],[43,52]]),0x508c92)
  poly(flip([[65,8],[23,20],[41,25]]),0xffc776)
  line(flip([[62,41],[94,93],[51,148]]),0xffdf9e,2)
  mask.fillStyle(0xffdf9e).fillCircle(k*51,148,4)
 }
 poly([[0,-57],[13,-34],[0,-7],[-13,-34]],0x257382)
 mask.fillStyle(0xfff5b3).fillCircle(0,-32,6)
}
function keeperFight(s,t,dt){
 const a=s.stag,b=s.b,x=b.center.x,y=b.center.y,g=s.haloInk
 if(!a.life)return tr('荆棘已散　·　走向右侧月门','The thorns fall away. Enter the Moon Gate.')
 a.inv-=dt;a.age+=dt;a.wait-=dt
 const phase=a.life>4?0:a.life>2?1:2
 const sx=841+Math.cos(t*1.6)*41,sy=285+Math.sin(t*2)*21
 a.mask.setPosition(sx,sy).setRotation(Math.sin(t*1.5)*.038)
 a.aura.setPosition(sx,sy).setTint([0x74fff2,0xffbc63,0xf98794][phase])
 ward(s,715,0xffaf6a)
 const next=['GR','RGRG','RGRRG'][phase][a.turn%[2,4,5][phase]]
 const gold=next==='G',tone=gold?0xffdd69:0xff4b6b
 if(a.wait<1.04){
  g.lineStyle(4,tone,1).strokeCircle(sx,sy+97,20+42*a.wait)
  g.lineStyle(2,tone,.64).lineBetween(0,gold?499:535,828,gold?499:535)
 }
 if(a.wait<=0){
  const yy=gold?499:531
  const p={x:819,y:yy,gold,v:-(gold?323:373)-phase*47,back:false,img:glow(s,819,yy,117,tone,.96).setDepth(9)}
  a.shots.push(p);a.turn++;a.wait=[2.45,2.06,1.76][phase]
 }
 for(const p of [...a.shots]){
  p.x+=p.v*dt
  if(p.back)p.y+=(sy-p.y)*dt*6
  p.img.setPosition(p.x,p.y)
  const d=Math.hypot(x-p.x,y-p.y)
  const color=p.gold?0xffdb73:0xff426a
  g.fillStyle(color,1).fillCircle(p.x,p.y,21).fillStyle(0xffffd9).fillCircle(p.x,p.y,11)
  if(p.gold)g.lineStyle(2,color,.88).strokeCircle(p.x,p.y,32)
  else for(let i=-1;i<=1;i++)g.fillStyle(color).fillTriangle(p.x+i*16-10,p.y,p.x+i*16,p.y-40,p.x+i*16+10,p.y)
  const remove=()=>{p.img.destroy();a.shots.splice(a.shots.indexOf(p),1)}
  if(p.back){
   if(p.x>=sx){
    remove();a.life--;burst(s,sx,sy,36,0xffefa1,190);bell();s.cam.shake(110,.004)
    if(!a.life){
     for(const ball of a.shots)ball.img.destroy()
     a.shots=[];a.mask.visible=a.aura.visible=false
     s.cam.flash(670,251,241,188);tune(1);break
    }
   }
  }else if(p.gold&&d<199&&s.pulse>0){
   p.back=true;p.v=882;fx(580,1280,.33)
  }else if(d<(p.gold?43:58)){
   remove()
   if(a.inv<=0){a.hearts--;a.inv=1.25;s.cam.shake(157,.009);fx(333,98,.26);if(!a.hearts){s.revive();break}}
  }else if(p.x<-60)remove()
 }
 for(let i=0;i<6;i++)g.fillStyle(i<a.life?0xffdb8c:0x28405a,.96).fillRoundedRect(491+i*51,68,45,7,3)
 for(let i=0;i<a.hearts;i++)g.fillStyle(0x90ffdd,.98).fillEllipse(52+i*25,113,17,11)
 if(a.inv>0)g.lineStyle(3,0xff8167,.75).strokeCircle(x,y,45)
 return tr('金光按 ','Gold   ')+pulseKey()+tr(' 反弹　·　红刺跳过',' to parry   ·   Jump over red')
}
