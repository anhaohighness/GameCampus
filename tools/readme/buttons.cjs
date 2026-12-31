// Button artwork is self-contained. GitHub serves SVGs in an image context.
const platforms = [
  ['Windows','EXE · x64','#ffe09c','#62432a',
   '<path d="M-15-12l13-2v13h-13zM0-14l16-2v15H0zM-15 1h13v13l-13-2zM0 1h16v15L0 14z"/>'],
  ['Android','Test APK · ARM64','#82f8cc','#095b57',
   '<path d="M-17 6a17 17 0 0 1 34 0zM-17 8h34v1a4 4 0 0 1-4 4h-26a4 4 0 0 1-4-4Z"/><path d="M-9-7l-4-7M9-7l4-7" stroke="#82f8cc" stroke-width="2" stroke-linecap="round"/><g fill="#0a3040"><circle cx="-7" r="1.8"/><circle cx="7" r="1.8"/></g>'],
  ['iOS','Creator · ZIP','#dbd6ff','#423773',
   '<g fill="none" stroke="#dbd6ff" stroke-width="2.2" stroke-linecap="round"><rect x="-11" y="-17" width="22" height="34" rx="4"/><path d="M-3-13h6M-3 13h6"/></g><path d="M0-9Q1-1 7 0Q1 1 0 9Q-1 1-7 0Q-1-1 0-9Z"/>']
]
function draw(i,size,tag,alt,beta=false){
  const [name,format,c,bg,icon]=platforms[i]
  return `<svg xmlns="http://www.w3.org/2000/svg" width="248" viewBox="0 -3 248 94" role="img" aria-labelledby="title">
<title id="title">${beta?alt:alt+" · "+tag+" · "+size+" MiB"}</title>
<defs>
  <linearGradient id="base" x2="1" y2=".4"><stop stop-color="${bg}"/><stop offset=".62" stop-color="#0b1a31"/><stop offset="1" stop-color="#071224"/></linearGradient>
  <linearGradient id="glint"><stop stop-color="${c}" stop-opacity="0"/><stop offset=".54" stop-color="${c}" stop-opacity=".21"/><stop offset="1" stop-color="${c}" stop-opacity="0"/></linearGradient>
  <clipPath id="edge"><rect width="248" height="88" rx="14"/></clipPath>
</defs>
<style>
  @keyframes flash{0%,18%{transform:translateX(0)}58%,100%{transform:translateX(360px)}}
  @keyframes bounce{0%,18%,39%,100%{transform:translateY(-1px)}29%{transform:translateY(4px)}34%{transform:translateY(-2px)}}
  @keyframes turn{to{transform:rotate(360deg)}}
  @keyframes twinkle{0%,100%{opacity:.38}50%{opacity:1}}
  .beam{animation:flash 6s ${i*.6}s ease-in-out infinite}
  .arrow{animation:bounce 3s ${i*.6}s ease-in-out infinite}
  .orbit{animation:turn ${[36,29,44][i]}s linear infinite}
  .star{animation:twinkle ${2.6+i*.4}s ease-in-out infinite}
  @media(prefers-reduced-motion:reduce){*{animation:none!important}}
</style>
<g clip-path="url(#edge)" fill="${c}">
  <rect width="248" height="88" fill="url(#base)"/>
  <rect x="3" y="3" width="242" height="82" rx="11" stroke="${c}" stroke-opacity=".7" fill="none"/>
  <g transform="translate(43 44)">
    <circle r="26" stroke="${c}" stroke-opacity=".6" fill="#071324" fill-opacity=".45"/>
    <g class="orbit">
      <circle r="31" fill="none" stroke="${c}" stroke-dasharray="1 4" opacity=".65"/>
      <path d="M0-35l3 4-3 4-3-4ZM0 35l3-4-3-4-3 4Z"/>
    </g>
    ${icon}
    <path class="star" d="M19-30Q20-19 29-18Q20-17 19-7Q18-17 9-18Q18-19 19-30Z"/>
  </g>
  <g font-family="Segoe UI,Arial,sans-serif">
    <text x="83" y="35" font-size="21" font-weight="700">${beta?'iOS':name==='iOS'?'iOS Project':name}</text>
    <text x="84" y="53" font-size="12" letter-spacing=".2" fill="#f1f7ff">${beta?'TestFlight':format}</text>
    <text x="84" y="70" font-size="12" letter-spacing=".6" fill="#c2d3ea">${beta?'Join Beta':size+' MiB'}</text>
  </g>
  <g transform="translate(215 43)" stroke="${c}" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" fill="none">
    <path d="M-11 10v4h22v-4" opacity=".84"/>
    <path class="arrow" d="M0-13V5M-7-2L0 5L7-2"/>
  </g>
  <path class="beam" fill="url(#glint)" d="M-59 0H0L-29 88H-88Z"/>
</g>
</svg>\n`
}
module.exports={draw,platforms}
