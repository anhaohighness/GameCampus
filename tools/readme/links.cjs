// Standalone images so GitHub light and dark themes share the same contrast.
const fs=require('node:fs')
const path=require('node:path')
const folder=path.resolve(__dirname,'../../docs/links')
fs.mkdirSync(folder,{recursive:true})
const gold='#ffdf9b',mint='#8ce7d4'
function tile(id,label,detail,icon,color=gold){
  const w=detail?248:121,h=detail?58:40
  const mid=h/2
  const svg=`<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}" role="img" aria-labelledby="title">
<title id="title">${label} ${detail}</title>
<defs>
 <linearGradient id="lake" x2=".96" y2=".55"><stop stop-color="#19374a"/><stop offset=".62" stop-color="#0d2037"/><stop offset="1" stop-color="#0a1429"/></linearGradient>
 <radialGradient id="glow"><stop stop-color="${color}" stop-opacity=".22"/><stop offset="1" stop-color="${color}" stop-opacity="0"/></radialGradient>
</defs>
<rect y="2" width="${w}" height="${h-4}" rx="10" fill="url(#lake)"/>
<rect x="2.5" y="4.5" width="${w-5}" height="${h-9}" rx="8" fill="none" stroke="${color}" stroke-opacity=".55"/>
<g transform="translate(${detail?33:21} ${mid})">
 <circle r="${detail?27:17}" fill="url(#glow)"/>
 <g transform="scale(${detail?1:.72})" fill="none" stroke="${color}" stroke-width="1.7" stroke-linejoin="round" stroke-linecap="round">${icon}</g>
</g>
<g font-family="Segoe UI, Microsoft YaHei, PingFang SC, sans-serif">
 <text x="${detail?59:38}" y="25" font-weight="600" font-size="${detail?15:13}" fill="${detail?color:'#f7efd9'}">${label}</text>
${detail?`<text x="59" y="42" font-size="11" letter-spacing="1.4" fill="#c9ddec">${detail}</text>
 <path transform="translate(215 29)" d="M-8 5v5H8V5M0-10V4M-5-1L0 4L5-1" stroke="${color}" stroke-width="1.7" fill="none" stroke-linejoin="round" stroke-linecap="round"/>`:''}
</g>
</svg>\n`
  fs.writeFileSync(path.join(folder,id+'.svg'),svg)
}
tile('portable','Windows 便携版','PORTABLE  /  ZIP','<path d="M-12-6L0-12 12-6V6L0 13-12 6Z M-12-6L0 1 12-6M0 1V13M-6-9L6-2V3"/>')
tile('checksums','文件校验','SHA-256  /  TXT','<path d="M0-13Q5-9 11-9V-2Q11 8 0 13Q-11 8-11-2V-9Q-5-9 0-13Z M-5 0L-1 4 6-4"/>',mint)
tile('release','版本说明','','<path d="M-10-11H4L10-5V11H-10Z M4-11V-5H10M-5 0H5M-5 5H2"/>')
tile('history','历史版本','','<path d="M-10-3A11 11 0 1 1-10 4M-11-10V-3H-4M0-6V0L5 3"/>')
tile('support','问题反馈','','<path d="M-11-9H11V6H-2L-8 11V6H-11ZM-6-3H6M-6 1H2"/>')
tile('build','开发文档','','<path d="M-6-6L-12 0-6 6M6-6L12 0 6 6M3-10L-3 10"/>')
tile('license','项目许可','','<path d="M0-11V9M-7 10H7M-10-6H10M-8-6L-12 3Q-8 8-4 3ZM8-6L4 3Q8 8 12 3Z"/>',mint)
tile('credits','第三方许可','','<path d="M0-7Q-5-11-11-10V7Q-5 6 0 10Q5 6 11 7V-10Q5-11 0-7V10"/>',mint)

const {draw}=require('./buttons.cjs')
fs.writeFileSync(path.join(folder,'testflight.svg'),draw(2,'','iOS','通过 TestFlight 安装',true))
