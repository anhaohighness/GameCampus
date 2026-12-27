// Each row is an authored traversal score, read from left to right.
// A checkpoint precedes every required swing and every instrument puzzle.
const woods=[
 ['初月径','First Moon','forest',0xffffff,'','林尽头的月门没有通向黎明。门后，有人在敲一口沉入水底的钟。','The Moon Gate opens on deeper night. Beneath the lake, someone rings a bell.'],
 ['沉钟滩','Sunken Bells','forest',0xa5eafa,'u d ^ v l 123 u u b d l t u d ^ v l 213 d t u b d','一声回响，一道年轮。水底传来三次敲击，像是有人在答话。','A ring of light for every note. Three knocks answer from below.'],
 ['折枝谷','Broken Boughs','forest',0xb9dfbc,'^ v b u d l f f u t v s u d f ^ v b l d u f f d t v','折断的枝条上缠着白线。逆着线走，能看见守林者留下的第一段记忆。','White thread winds around a snapped bough. Follow it to a memory of the Keeper.'],
 ['雨刻廊','Rain Dial','cave',0x9bc6ff,'p u d b l ^ p d f u v l 132 d u p v b s d p f u v l 321','石廊里，每一滴水都比前一滴慢了一拍。那是它等人归来的日子。','In this gallery each drop falls a beat later. The Keeper counted the days this way.'],
 ['萤火渡','Ember Ferry','forest',0xffdd99,'b u t d l o u d o b v s ^ f v o d l u b d p v o l 2312','赤色的火种原本是渡船上的灯。它们在等最后一名乘客。','The red embers were lamps on a ferry. They wait for one last passenger.'],
 ['逆流水井','Wellspring','cave',0x9debe4,'w d d u b l w f v t u l p d w v b s d o u w v l 312 u d','风从井底向上吹。萤火说，井下藏着守林人未曾寄出的信。','The well breathes upwards. At its root lie letters the Keeper never sent.'],
 ['灰羽庭','Court of Ash','dawn',0xc8bce6,'u b v o d l b ^ f v b u l 1321 d o b v l p f u b d s u t v o','守林人曾用鹿角托住月亮。它低下头的时候，整个山谷都睡着了。','Once the Keeper held the moon in its antlers. When it bowed, the valley fell asleep.'],
 ['镜湖','Mirror Mere','cave',0xb2ceff,'3212 u d p f v l w v t u d l 2313 f ^ v o b s w v p f d u d','水里有两个影子。一个是你，另一个用角尖在湖面写下了归途。','Two shadows move on the lake. One is yours. The other traces a way home with its antlers.'],
 ['悬日栈道','Hanging Sun','dawn',0xffddb0,'s d f u p d s o v ^ f d l w v b u d h u d p f f v l 2132','两颗星原是一对眼睛。你松开第二根线时，它们同时眨了一下。','Those twin stars were eyes. As the second thread falls slack, both blink.'],
 ['眠根深处','Sleeping Roots','forest',0x90b2ce,'o d u b l 32123 p v f o u l ^ v b w d l 12321 u t d h o v d b l w d','月光照不到最后一枚年轮。捡起它，便能听清那一夜真正发生的事。','The last growth ring lies beyond moonlight. It still holds the sound of that night.'],
 ['鸣潮阶','Tidal Stair','cave',0xd4abfa,'p u f d o l w v p u t d l b o f ^ v h w d t u v l 31213 d p u o','水位在后退。露出的石阶上刻着一句话：别伤害那头鹿。','The tide withdraws. A plea is carved into the steps. Spare the stag.'],
 ['白枝塔','Ivory Spire','dawn',0xffccab,'w f v u b l o p u d t h d w v f ^ v s b d f p u d l 21312 w v o','鹿角上的荆棘缠住了最后一声钟鸣。把它的光送还给它。','Briars around the antlers hold the last peal captive. Send the light back.'],
 ['月蚀前庭','Eclipse','forest',0x9779bf,'32131 o d u b s w d p f u h v o f ^ v l 13213 d t u p b h o d u v','湖水向两侧分开。只有金色的星火能撕开荆棘。看清红色的预兆，再起跳。','The waters part. Only gold can break the briars. Watch for crimson, then leap.'],
 ['守月之鹿','Moon Keeper','forest',0x9980da,'','荆棘开成了花。守林人终于松开鹿角，月亮落回湖心，露出一条通往晶窟的路。','The briars flower. The stag lowers its crown. Moonlight reveals a road to the grotto.'],
 ['遗枝 · 摇篮','Cradle','forest',0xb7ffdf,'u f ^ v b s 231 u d t o f v','记忆之一。幼鹿第一次抬头，误把月亮当成了母亲的灯。','First memory. A fawn mistook the moon for its mother’s lamp.'],
 ['井底 · 家书','Letters','cave',0xc2b3ff,'w v o d p u l 3123 w d b f u v','记忆之二。它在信中写道，若我举起月亮，你就能认出回家的路。','Second memory. If I lift the moon high enough, you will know the way home.'],
 ['暗河 · 告别','Farewell','dawn',0xffc78f,'o b d h u p f v l 13231 w v t u d','最后的记忆。林中只剩一头老鹿，仍在为早已逝去的旅人照亮归途。','Last memory. An old stag lights the path for a traveller who passed long ago.']
]
const glades=[2,5,9], guardian=13
function woodMap(z){
 if(!z)return chapters[0]
 const [, ,bg,hue,line]=woods[z]
 const c={bg,hue,path:[],wind:[],hints:[],bridges:[],plates:[],cracks:[],choirs:[],orbs:[]}
 let x=0
 function add(gap,w,y,tag){
  x+=gap
  const i=c.path.length,l={x,i,gap,w,y,k:(i+z)%3,tag}
  c.path.push(l);x+=w;return l
 }
 if(z===guardian){
  add(0,1060,547);add(65,340,490,'end')
 }else{
  add(0,490,495)
  const prev=()=>c.path.at(-1)
  function lantern(y=455){if(prev().tag!=='lamp')add(144,345,y,'lamp')}
  for(const token of line.split(' ')){
   const i=c.path.length,y=prev().y,r=(17*i+z*13)%49
   switch(token){
    case 'u':add(146+r,223+r,Math.max(306,y-85));break
    case '^':add(131+r,182+r,Math.max(279,y-139));break
    case 'd':add(189+r,241+r,Math.min(526,y+63));break
    case 'v':add(208+r,240+r,Math.min(530,y+119));break
    case 't':add(141,448,Math.min(511,y+55),'thorn');break
    case 'b':add(154+r,390,Math.min(491,y+40),'bat');break
    case 'f':c.cracks.push(i);add(150+r,182+r,Math.max(315,y-42));break
    case 'l':lantern();break
    case 'p':c.plates.push(i);add(142,388,Math.min(495,y+42));add(205,247,Math.min(505,y+4));break
    case 'o':c.orbs.push(i);add(149,457,Math.min(487,y+52));break
    case 's':case 'h':{
     const twin=token==='h'
     lantern(twin?510:355)
     c.bridges.push([prev().i,twin])
     add(twin?1090:565,300,twin?330:450)
     break
    }
    case 'w':{
     add(150,325,Math.min(512,y+95))
     c.wind.push(c.path.length);add(535,267,313)
     break
    }
    default:{
     if(!/^[123]+$/.test(token))throw Error('Bad melody')
     lantern()
     const design=[
      [[106,242,422],[133,162,333],[115,207,445]],
      [[119,183,394],[97,256,486],[136,168,380]],
      [[129,171,457],[114,212,370],[104,245,302]],
      [[115,235,353],[127,176,454],[102,193,398]]
     ][(z+c.choirs.length)%4]
     const bells=design.map(shape=>add(...shape))
     c.choirs.push({bells,code:token,end:x+45})
     add(126,330,455,'lamp')
    }
   }
  }
  add(146,445,475,'end')
 }
 c.width=x;c.ledges=c.path
 return c
}
