import fs from 'node:fs'
import {Match} from './web/game.js'; import {heroes} from './web/heroes.js'; import {concealed} from './web/vision.js'; import {wealth} from './web/equipment.js'
export const ROLES=['Clash Lane','Jungle','Mid Lane','Farm Lane','Roaming'], ACT=['fight','minions','jungle','towers','retreat','call','dodge','walk','busy','dead']
const RET=new Set([6,7,8,9,10,22,23,24,25]),CALL=new Set([13,14,15,16,33,34,35]),DODGE=new Set([2,3,5]),JUNG=new Set([1,17,18,19,20,21]),FIGHT=new Set([4,11,12,45,48,54])
export function act(u){ if(!(u.hp>0))return 9; const w=u.why; if(w==null)return 8; if(RET.has(w))return 4; if(CALL.has(w))return 5; if(DODGE.has(w))return 6; if(JUNG.has(w))return 2; if(FIGHT.has(w))return 0
  const v=u.goal; if(w>=37&&v){ if(v.hero)return 0; if(v.kind==='minion')return 1; if(v.kind==='tower'||v.kind==='base')return 3; return 2 } return 7 }
export function rng(seed){ return ()=>{ seed=(seed+0x6D2B79F5)|0; let t=Math.imul(seed^seed>>>15,1|seed); t=t+Math.imul(t^t>>>7,61|t)^t; return ((t^t>>>14)>>>0)/4294967296 } }
export function draft(n){ const r=rng(n*7919+17), sides=[[],[]]
  for(const l of ROLES){ const p=heroes.filter(h=>h.lane===l); const a=p.splice(Math.floor(r()*p.length),1)[0],b=p[Math.floor(r()*p.length)]; sides[0].push(a); sides[1].push(b) }
  const k=Math.floor(r()*5); return sides.map(s=>s.slice(k).concat(s.slice(0,k))) }
export function start(sides,level){ const pool=[...sides[0],...sides[1],...heroes.filter(h=>!sides.flat().includes(h))]
  const g=new Match(pool[0],{arcana:{}},null,pool,undefined,level); g.playerActions=dt=>g.bot(g.player,dt)
  const got=g.heroes.map(h=>h.hero.id).sort().join(),want=sides.flat().map(h=>h.id).sort().join(); if(got!==want)throw Error('draft '+got+' '+want); return g }
export function play(sides,level,each){ const g=start(sides,level); while(g.winner===null&&g.time<2400){ for(const u of g.heroes)u.why=null; g.tick(1/30); each?.(g) } return g }
if(process.argv[1].endsWith("sim.mjs")&&process.argv[2]){ const [,,part,of,from,to,file]=process.argv; const N=128
  const traffic=Array.from({length:5*4*2},()=>new Uint32Array(N*N)), acts=Array.from({length:5*31},()=>new Float64Array(10)), sight=Array.from({length:31},()=>[0,0]); const out={write:t=>fs.appendFileSync(file+'.jsonl',t),end(){}}; let games=0
  const jobs=[]; const half=Math.min(+to,150); for(let d=+from;d<half;d++)for(const m of [0,1])jobs.push([d,m,'Standard']); if(process.argv[8])for(const lv of ['Easy','Hard'])for(let d=0;d<+process.argv[8];d++)for(const m of [0,1])jobs.push([d,m,lv]); for(let d=half;d<+to;d++)for(const m of [0,1])jobs.push([d,m,'Standard'])
  for(const [ji,[d,m,lv]] of jobs.entries()){ if(ji%of!=part)continue
    let sides=draft(d); if(m)sides=[sides[1],sides[0]]; let k=0,vis=new Float64Array(3)
    const g=play(sides,lv,g=>{ k++; if(k%15)return; const min=Math.min(30,Math.floor(g.time/60)),ph=g.time<240?0:g.time<600?1:g.time<900?2:3
      if(lv!=='Standard')return
      for(const u of g.heroes){ const r=ROLES.indexOf(u.hero.lane); acts[r*31+min][act(u)]++; if(u.hp>0){ const i=Math.min(N-1,Math.max(0,Math.floor(u.x*N/100))),j=Math.min(N-1,Math.max(0,Math.floor(u.y*N/100))); traffic[(r*4+ph)*2+u.team][j*N+i]++; sight[min][0]++; if(!concealed(g,u,1-u.team))sight[min][1]++ } } })
    const ix=new Map(g.heroes.map((h,i)=>[h.hero.id,i])); games++
    out.write(JSON.stringify({d,m,lv,w:g.winner,t:+g.time.toFixed(1),score:g.score,h:g.heroes.map(h=>[h.hero.id,h.team,h.kills,h.deaths,h.assists,wealth(h),h.level,Math.round(h.damage),Math.round(h.taken),Math.round(h.healing),Math.round(h.structureDamage)]),trend:g.trend.map(p=>[+p[0].toFixed(1),p[1],p[2],p[3],p[4]]),kills:g.combatLog.filter(e=>e.victim).map(e=>[+e.at.toFixed(1),e.team,e.killer?ix.get(e.killer.id)??-1:-1,ix.get(e.victim.id)]),obj:g.objectives.map(o=>[+o.time.toFixed(1),o.team,o.name,o.lane??-1,o.steal?1:0])})+'\n')
    if(games%5===0)save() }
  function save(){ fs.writeFileSync(file+'.agg.json',JSON.stringify({games,acts:acts.map(a=>[...a]),sight,traffic:traffic.map(t=>Buffer.from(t.buffer).toString('base64'))})) }
  save(); out.end() }
