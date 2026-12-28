// Chapter geometry and inventory stay shared across languages.
const chinese = chapters.map(({name,start,story,hints})=>({name,start,story,hints}))
const english = [
 {name:'Moonlit Wood',start:'Gather the fireflies and seek the Moon Gate.',story:'The first lantern stirs. An old song rises from the lake.',
 hints:[[0,'A / D to move   ·   Space to jump   ·   Tap again in midair','Move on the left. Tap the wing twice to double jump.'],
 [2,'Seek golden fireflies in the treetops for a second ending.','Find the golden fireflies for a second ending.'],
 [4,'Touch a lantern to mark your way home.'],[6,'Double jump to the bough above.'],[8,'Leap over a thornbat or land on its back.']]},
 {name:'Echoing Grotto',start:'The crystals remember the wind. Spread your wings.',story:'The second lantern glows. A breeze slips through the stone and climbs towards the clouds.',
 hints:[[0,'Shift or X to dash in midair. Land to recharge.','Tap the double arrow in midair. Land to recharge.'],
 [1,'Dash after a double jump to fly farther.'],[2,'Dash through a thornbat to restore your dash.'],[6,'A trail of golden light lies above the grotto.'],[10,'Dash at the height of your leap to cross the rift.']]},
 {name:'Crossing of Dawn',start:'One last gust will carry the lanterns home.',story:'Beyond the treetops, a distant lantern answers your call.',
 hints:[[0,'Hold Space to glide. Ride the blue currents up.','Hold the wing to glide. Ride the blue currents up.'],
 [1,'Release to drop faster. Dash through thornbats.'],[4,'Hold jump in the updraft to reach the ledge.'],[6,'There is another path among the clouds.'],[9,'Glide into the next updraft to regain height.'],[17,'Two seals. Release the first ring and hold again.']]}
]
let en=data.language==='en'
const tr=(zh,english)=>en?english:zh
const desktop=!!(window.chrome?.webview&&location.hostname==='star.local')
const areaName=(i)=>campaign&&level?stageTitle(level.c.stageID):preview&&level?(profile==='phase1'?'1 · 0'+(level.z+1)+'  ':'')+woodTitle(level.z):level?.trial?wardens[level.z][en?1:0]:!i&&level?((level.z>guardian?'✦':String(level.z+1).padStart(2,'0'))+' · '+woodTitle(level.z)):tr('第'+'一二三'[i]+'章  ·  ','I II III'.split(' ')[i]+'  ·  ')+chapters[i].name
function caption(){
 if(campaign&&data.finished&&data.active<0)return tr('重游星路','Journey Again')
 return data.active>=0?tr('继续旅程','Continue'):data.unlocked===3?tr('重游林海','Begin Anew'):tr('开始旅程','Begin Journey')
}
function localize(){
 const lang=en?'en':'zh-CN'
 document.documentElement.lang=lang
 document.title=tr('舞星','The Dancing Star')+(preview?' · '+profileTitle():'')
 document.querySelector('h1').innerHTML=tr('舞星','<em>The</em>Dancing<br>Star')
 document.querySelector('.roman').textContent=tr('THE DANCING STAR','Tanzender Stern')
 Object.entries({language:tr('EN','中文'),chapters:tr('章节选择','Chapters'),controls:tr('操作说明','Controls'),help:tr('旅途指南','Field Guide'),play:caption(),boot:document.title,rotate:tr('请将手机横过来，开启旅程','Turn your device sideways to begin.'),credit:tr('题记　·　尼采','Epigraph   ·   Nietzsche'),quit:tr('退出游戏','Quit Game')}).forEach(([id,s])=>$(id).textContent=s)
 Object.entries({audio:tr('切换声音','Toggle sound'),pause:tr('暂停','Pause'),expand:tr('全屏','Fullscreen'),left:tr('向左','Left'),right:tr('向右','Right'),jump:tr('跳跃','Jump'),dash:tr('冲刺','Dash'),language:tr('切换为英文','Switch to Chinese')}).forEach(([id,s])=>$(id).setAttribute('aria-label',s))
 if(preview){
  document.body.classList.add('sample')
  $('chapters').textContent=campaign?tr('战役地图','Campaign'):tr('选择关卡','Choose Trail')
  document.querySelector('.roman').textContent=profileTitle()
 }
 chapters.forEach((c,i)=>Object.assign(c,(en?english:chinese)[i]))
 document.body.classList.toggle('desktop',desktop)
 show('quit',true)
 if(desktop)window.chrome.webview.postMessage(lang)
 if(state==='play'){
  $('area').textContent=areaName(level.idx)
  if(!preview&&!level.z)level.c.hints=chapters[level.idx].hints
  level.refreshHUD()
  level.tip(tr('已切换为中文','English selected'),1200)
 }
}
$('language').onclick=()=>{en=!en;data.language=en?'en':'zh';save();localize()}
$('controls').onclick=showControls
$('quit').onclick=()=>confirmQuit(home)
$('credit').onclick=()=>dialog(tr('舞星','The Dancing Star'),
 '<i lang="de">„Man muss noch Chaos in sich haben,<br>um einen tanzenden Stern gebären zu können.“</i><br><br>'+
 tr('人心中还须有混沌，才能生出一颗起舞的星。','One must still have chaos within to give birth to a dancing star.')+
 '<br><br>'+tr('尼采《查拉图斯特拉如是说》序言，第五节','Friedrich Nietzsche · Thus Spoke Zarathustra · Prologue, § 5'),
 [[tr('返回','Return'),home]],tr('配乐　·　雨眠之地 / 水的记忆 / 荆棘之冠 / 烬羽','Music   ·   Where the Rain Sleeps / Water Remembers / Crown of Thorns / Ashwing'))
function help(){
 if(campaign)return dialog(profileTitle(),tr('沿树冠折返取得轻羽。第二章解锁冲刺，第三章展开滑翔。<br>点按回响可点灯或弹反金光，长按蓄力后松开攻击。<br>金灯记录进度。支线会在下一关前汇回主路。','Find the feather in the canopy. Dash in II and glide in III.<br>Tap Echo for lamps or gold. Hold and release to strike.<br>Lanterns save progress. Memories return to the next trail.'),[[tr('返回','Return'),home]],bookTitle(),home)
 if(preview)return dialog(profileTitle(),tr('金灯自动存档，悬灯需要轻点回响。<br>金环变青后松手，再按住接下一环。<br>避开红线，等烬羽收翼再反击。','Gold lanterns save. Tap Echo to light hanging lamps.<br>Release on blue and hold again for the next ring.<br>Dodge red. Strike when Ashwing folds its wings.'),[[tr('返回','Return'),home],[tr('导出本地试玩记录','Export Local Log'),exportPreview]],tr('记录只保存在本机','Stored on this device only'),home)
 const description=en?
 (touch?'Drag the stick to move. Tap the feather to jump.<br>In Chapter II, tap the double arrow to dash. In III, hold the wing to glide.':
 'A / D or ← → to move. Space to jump.<br>In Chapter II, dash with Shift or X. In III, hold Space to glide.<br>Esc to pause   ·   R to return to a lantern   ·   M for sound'+(desktop?'   ·   F11 for fullscreen':''))+
 '<br><br>'+(touch?'Hold the ring':'Hold E')+' to swing. Release beyond the anchor to fly.<br>Climb the first gold trail to double jump. Let go before jumping.<br>Avoid thorns. Stomp on thornbats or dash through them.<br>Bring nine fireflies to the final gate for a second ending.':
 (touch?'拖动摇杆移动，轻触羽翼跳跃。<br>第二章轻触双箭头冲刺，第三章长按羽翼滑翔。':'A / D 或 ← → 移动　 ·　 空格跳跃<br>第二章按 Shift 或 X 冲刺　 ·　 第三章长按空格滑翔<br>Esc 暂停　 ·　 R 回到灯旁　 ·　 M 切换声音'+(desktop?'　 ·　 F11 全屏':''))+'<br><br>'+(touch?'按住星环':'按住 E')+' 荡过锚点，星锁变青后松手。<br>初月径向左折返，登顶解锁二段跳。挂绳时须先松手再跳。<br>避开荆棘，踩落刺蝠或用冲刺击散它。<br>集齐九枚金色萤火，再穿过最后的月门。'
 dialog(tr('旅途指南','Field Guide'),description+'<br>'+pulseKey()+tr(' 长按至金色松开攻击，轻点敲钟、破障、反弹。',' · Hold until gold to attack. Tap for bells, barriers and parries.'),[[tr('知道了','Understood'),home]],persistent?tr('进度自动保存在当前设备','Progress is saved on this device'):tr('当前环境仅保留本次旅程','Progress lasts for this session only'))
}
localize()

