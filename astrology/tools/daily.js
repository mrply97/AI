// Daily transit report for Maria (and B / Lasaros synastry points).
// Usage: node daily.js YYYY-MM-DD [utcOffsetHours]
//   utcOffsetHours: local time zone used for the "day" window and printed times
//   (Germany CET = 1, Greece/Cyprus EET = 2). Default 1.
// Requires: npm install astronomia (run in astrology/tools).
const {planetposition, julian, moonposition, pluto} = require('astronomia')
const P = n => new planetposition.Planet(require('astronomia/data/vsop87B' + n).default)
const E = P('earth')
const PL = {Mercury: P('mercury'), Venus: P('venus'), Mars: P('mars'), Jupiter: P('jupiter'),
  Saturn: P('saturn'), Uranus: P('uranus'), Neptune: P('neptune')}
function rect(p) { const {lon, lat, range} = p; return [range*Math.cos(lat)*Math.cos(lon), range*Math.cos(lat)*Math.sin(lon), range*Math.sin(lat)] }
function glon(p, jd) { const e = rect(E.position(jd)), q = rect(p.position(jd)); const d = Math.atan2(q[1]-e[1], q[0]-e[0])*180/Math.PI; return ((d%360)+360)%360 }
const sun = jd => { const e = E.position(jd); return ((e.lon*180/Math.PI+180)%360+360)%360 }
const moon = jd => ((moonposition.position(jd).lon*180/Math.PI)%360+360)%360
const plu = jd => { const r = pluto.astrometric(jd, E), T = (jd-2451545)/36525, eps = 23.4392911*Math.PI/180
  const lon = Math.atan2(Math.sin(r.ra)*Math.cos(eps)+Math.tan(r.dec)*Math.sin(eps), Math.cos(r.ra)); return (lon*180/Math.PI+1.397*T+720)%360 }
const node = jd => ((125.0445-1934.136*(jd-2451545)/36525)%360+360)%360
const BODIES = ['Sun','Moon','Mercury','Venus','Mars','Jupiter','Saturn','Uranus','Neptune','Pluto']
const pos = (k, jd) => k==='Sun'?sun(jd):k==='Moon'?moon(jd):k==='Pluto'?plu(jd):k==='NN'?node(jd):glon(PL[k], jd)
const norm = d => { while (d>180) d-=360; while (d<-180) d+=360; return d }
const S = ['Ari','Tau','Gem','Can','Leo','Vir','Lib','Sco','Sag','Cap','Aqu','Pis']
const fmt = d => S[Math.floor(d/30)]+' '+Math.floor(d%30)+'°'+String(Math.floor((d%1)*60)).padStart(2,'0')+"'"

// Natal points (see ../natal-chart-verified.md, ../b-paschalis-chart.md, ../lasaros-chart.md)
const HER = {Sun:30.2, Moon:180.683, Mercury:38.35, Venus:34.75, Mars:167.083, Jupiter:318.1, Saturn:12.767,
  Uranus:308.45, Neptune:299.917, Pluto:245.117, NN:177.267, ASC:73.433, DSC:253.433, MC:318.867, IC:138.867,
  Juno:69.583, Chiron:208.8, Lilith:153.55, Vertex:216.95, Fortune:223.917, Spirit:282.95}
const HIS = {Sun:205.717, Mercury:203.783, Venus:202.317, Mars:74.533, Jupiter:130.9, Saturn:289.25,
  Uranus:276.1, Neptune:281.967, Pluto:226.833, NN:303.017, 'Moon(approx)':213}
const LAS = {Sun:263.149, Moon:141.01, Mercury:244.02, Venus:293.5, Mars:165.1, Jupiter:30.55, Saturn:207.06,
  Uranus:0.65, NN:253.85}
const ASP = [[0,'conjunct'],[60,'sextile'],[90,'square'],[120,'trine'],[180,'opposite']]

const [dateStr, offArg] = process.argv.slice(2)
const off = offArg !== undefined ? Number(offArg) : 1
const [Y, M, D] = dateStr.split('-').map(Number)
const st = julian.CalendarGregorianToJD(Y, M, D) - off/24, en = st + 1
const t = jd => { const c = julian.JDToCalendar(jd + off/24); const h = (c.day%1)*24; return String(Math.floor(h)).padStart(2,'0')+':'+String(Math.floor((h%1)*60)).padStart(2,'0') }
const ev = []
function crossings(k, target, label) {
  const s = k==='Moon' ? 0.01 : 0.05
  let p = norm(pos(k, st-s) - target)
  for (let jd = st; jd < en; jd += s) { const c = norm(pos(k, jd) - target)
    if (Math.abs(c) < 3 && ((p<0 && c>=0) || (p>0 && c<=0))) {
      let x = jd-s, y = jd; for (let i=0;i<30;i++){ const m=(x+y)/2; if ((norm(pos(k,x)-target)<0)===(norm(pos(k,m)-target)<0)) x=m; else y=m }
      if (x >= st && x < en) ev.push([x, label]) }
    p = c }
}
// 1. Transits to natal points
for (const [chart, tag] of [[HER,'Maria'],[HIS,'B'],[LAS,'Lasaros']])
  for (const k of BODIES) { if (tag==='Lasaros' && k==='Moon') continue
    for (const [n, v] of Object.entries(chart)) for (const [a, nm] of ASP)
      for (const tg of new Set([((v+a)%360+360)%360, ((v-a)%360+360)%360]))
        crossings(k, tg, `[${tag}] ${k} ${nm} ${tag==='Maria'?'her':'his'} ${n}`) }
// 2. Mundane aspects between transiting planets (Sun..Pluto)
const SLOW = BODIES.filter(b => b!=='Moon')
for (let i=0;i<SLOW.length;i++) for (let j=i+1;j<SLOW.length;j++) for (const [a, nm] of ASP) {
  const A = SLOW[i], B = SLOW[j]
  for (const target of new Set([a, -a])) { let p = null
    for (let jd = st; jd < en; jd += 0.02) { const c = norm(norm(pos(A,jd)-pos(B,jd)) - target)
      if (p !== null && Math.abs(c) < 2 && ((p < 0 && c >= 0) || (p > 0 && c <= 0))) ev.push([jd, `[Sky] ${A} ${nm} ${B}`]); p = c } } }
// 3. Ingresses and stations
for (const k of [...BODIES]) { const s = k==='Moon'?0.01:0.05; let pv = pos(k, st-s), pd = null
  for (let jd = st; jd < en; jd += s) { const v = pos(k, jd), d = norm(v-pv)
    if (Math.floor(v/30) !== Math.floor(pv/30)) ev.push([jd, `[Sky] ${k} enters ${S[Math.floor(v/30)]}${d<0?' (retrograde)':''}`])
    if (k!=='Moon' && k!=='Sun' && pd !== null && Math.sign(d) !== Math.sign(pd)) ev.push([jd, `[Sky] ${k} stations ${d<0?'RETROGRADE':'DIRECT'} at ${fmt(v)}`])
    pv = v; pd = d } }
// 4. Lunations and eclipses
{ let pe = norm(moon(st-0.01)-sun(st-0.01))
  for (let jd = st; jd < en; jd += 0.005) { const e = norm(moon(jd)-sun(jd)), nd = Math.abs(norm(moon(jd)-node(jd)))
    const distNode = Math.min(nd, 180-nd)
    if (pe<0 && e>=0) ev.push([jd, `[Sky] NEW MOON at ${fmt(moon(jd))}${distNode<18?' — SOLAR ECLIPSE':''}`])
    if (pe>0 && e<0 && Math.abs(e)>170) ev.push([jd, `[Sky] FULL MOON at ${fmt(moon(jd))}${distNode<12?' — LUNAR ECLIPSE':''}`])
    if (pe<90 && e>=90 && pe>80) ev.push([jd, '[Sky] First Quarter Moon'])
    if (pe<-90 && e>=-90 && pe>-100) ev.push([jd, '[Sky] Last Quarter Moon'])
    pe = e } }
// 5. Void-of-course Moon overlapping the day
{ const planets = SLOW; let ing = []; let ps = Math.floor(moon(st-2.6)/30)
  for (let jd = st-2.6; jd < en+2.6; jd += 1/96) { const s = Math.floor(moon(jd)/30); if (s!==ps){ ing.push(jd); ps = s } }
  for (const ij of ing) { let last = null
    for (let jd = ij-2.6; jd < ij; jd += 1/96) for (const k of planets) for (const a of [0,60,90,120,180]) {
      const o0 = Math.abs(Math.abs(norm(moon(jd-1/96)-pos(k,jd-1/96)))-a), o1 = Math.abs(Math.abs(norm(moon(jd)-pos(k,jd)))-a), o2 = Math.abs(Math.abs(norm(moon(jd+1/96)-pos(k,jd+1/96)))-a)
      if (o1 < 0.6 && o1 <= o0 && o1 <= o2) last = jd }
    if (last && last < en && ij > st) ev.push([Math.max(last, st), `[Sky] Moon VOID OF COURSE from ${last<st?'(before today) ':''}${t(last)} until it enters ${S[Math.floor(moon(ij+0.01)/30)]} at ${ij>=en?'(after today) ':''}${t(ij)}`]) } }

const noon = st + 0.5
console.log(`Transit report for ${dateStr} (times UTC${off>=0?'+':''}${off})`)
console.log('Positions at noon: ' + [...BODIES, 'NN'].map(k => {
  const d = norm(pos(k, noon+0.25)-pos(k, noon-0.25)); return `${k} ${fmt(pos(k, noon))}${k!=='Sun'&&k!=='Moon'&&k!=='NN'&&d<0?' R':''}` }).join(', '))
console.log('Retrograde now: ' + (SLOW.filter(k => k!=='Sun' && norm(pos(k,noon+0.25)-pos(k,noon-0.25))<0).join(', ') || 'none'))
ev.sort((a,b) => a[0]-b[0]); const seen = new Set()
for (const [jd, l] of ev) { const line = `${t(jd)}  ${l}`; if (!seen.has(line)) { seen.add(line); console.log(line) } }
