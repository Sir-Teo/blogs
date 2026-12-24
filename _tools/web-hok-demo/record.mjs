import fs from 'node:fs'; import {draft,play,act} from './sim.mjs'; import {concealed} from './web/vision.js'
const [d,m,out]=process.argv.slice(2); let s=draft(+d); if(+m)s=[s[1],s[0]]; const bytes=[],off=[]; let k=0; const EVERY=12
const c=v=>Math.max(0,Math.min(255,Math.round((v+2)*2.45))),w=v=>{const n=Math.max(0,Math.min(65535,Math.round((v+5)*500)));bytes.push(n&255,n>>8)}
function frame(g){ off.push(bytes.length); for(const u of g.heroes){ w(u.x);w(u.y); bytes.push(u.hp>0?Math.max(1,Math.ceil(255*u.hp/u.max)):0, act(u)|(u.hp>0&&!concealed(g,u,1-u.team)?16:0)|(u.recall>g.time?32:0), u.level) }
  for(const t of g.defenses)bytes.push(t.hp>0?Math.max(1,Math.ceil(255*t.hp/t.max)):0)
  const list=g.units.filter(u=>u.hp>0&&!u.retired&&(u.kind==='minion'||u.kind==='golem'||u.kind==='wild'||u.boss)); bytes.push(list.length)
  for(const u of list){ const kind=u.kind==='minion'?u.team:(u.boss?3:u.kind==='golem'?4:2); const seen=t=>kind<2?(u.team===t||!concealed(g,u,t)):!concealed(g,u,t); bytes.push(kind|(seen(0)?16:0)|(seen(1)?32:0),c(u.x),c(u.y)) } }
const g=play(s,'Standard',g=>{ if(k++%EVERY===0)frame(g) }); frame(g)
const ix=new Map(g.heroes.map((h,i)=>[h.hero.id,i]))
fs.writeFileSync(out+'.bin',Buffer.from(bytes)); fs.writeFileSync(out+'.json',JSON.stringify({dt:EVERY/30,frames:off.length,t:g.time,winner:g.winner,score:g.score,heroes:g.heroes.map(h=>({id:h.hero.id,name:h.hero.name,lane:h.hero.lane,team:h.team,k:h.kills,d:h.deaths,a:h.assists})),towers:g.defenses.map(t=>[+t.x.toFixed(2),+t.y.toFixed(2),t.team,t.kind==='base'?0:t.tier]),trend:g.trend.map(p=>[+p[0].toFixed(1),p[1]-p[2]]),kills:g.combatLog.filter(e=>e.victim).map(e=>[+e.at.toFixed(1),e.team,e.killer?ix.get(e.killer.id)??-1:-1,ix.get(e.victim.id)]),obj:g.objectives.map(o=>[+o.time.toFixed(1),o.team,o.name,o.lane??-1,o.steal?1:0])}))
console.log(g.time,g.score,g.winner,off.length,bytes.length)
