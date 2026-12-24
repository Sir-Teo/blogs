import {Match} from './web/game.js'; import {heroes} from './web/heroes.js'; import {open,clearLine} from './web/nav.js'; import {brush} from './web/vision.js'; import fs from 'node:fs'
const by=n=>heroes.find(h=>h.name===n)
const SHOTS=[['Angela',1,.2,.75,14.5,10],['Cai Yan',1,.2,1.25,18,10],['Hou Yi',2,.3,null,17.5,30],['Daji',0,.35,2.25,16,8.5]]
const G=new Match(heroes[0],{arcana:{}},null,heroes); let best=null
for(let x=10;x<90;x+=2)for(let y=10;y<90;y+=2)for(let a=0;a<16;a++){ const D={x:Math.cos(a*Math.PI/8),y:Math.sin(a*Math.PI/8)}; let ok=1,room=99; for(let k=-1;k<=15&&ok;k++)for(const s of [-3,0,3]){ const p={x:x+D.x*k-D.y*s,y:y+D.y*k+D.x*s}; if(!open(p.x,p.y)||brush(p)){ok=0;break} room=Math.min(room,...G.defenses.map(d=>Math.hypot(d.x-p.x,d.y-p.y)-d.range)) } if(ok&&room>1&&(!best||room>best.room))best={x,y,D,room} }
console.log(best); const start=[best.x,best.y],dir=best.D
const along=v=>(v.x-start[0])*dir.x+(v.y-start[1])*dir.y,across=v=>(v.y-start[1])*dir.x-(v.x-start[0])*dir.y
// one shot: did it hit, after how many thirtieths of a second, and where the bot walked, every tenth of a second
function trial(name,i,level,d,side,dbg){
  const pick=by(name), foe=by('Arthur'), pool=[pick,...heroes.filter(h=>h!==pick&&h!==foe&&h.lane!=='Clash Lane'&&h.lane!==pick.lane),foe,...heroes.filter(h=>h!==foe&&h!==pick)]
  const seen=new Set(),p=pool.filter(h=>!seen.has(h.id)&&seen.add(h.id))
  const g=new Match(pick,{arcana:{}},null,p,undefined,level); const u=g.player; u.ranks=[1,1,1]; let v=g.heroes.find(h=>h.team===1&&h.hero.role==='Fighter')||g.heroes.find(h=>h.team===1)
  g.playerActions=()=>{}; for(let k=0;k<30;k++)g.tick(1/30)
  for(const h of g.heroes)if(h!==u&&h!==v)h.stun=1e9
  u.x=start[0];u.y=start[1];v.x=u.x+dir.x*d;v.y=u.y+dir.y*d; v.speed=3.85;v.face={x:-dir.x,y:-dir.y};v.common='smite';v.hp=v.max;v.route=v.leg=v.steering=null
  const hold=g.time+SHOTS.find(s=>s[0]===name)[2]+1/30; v.walkFrom=hold; v.cd=[99,99,99];v.busy=0; for(const e of [u,v])e.combatUntil=0
  // aim so the shot's centre passes `side` to one side of the target
  const tx=v.x-dir.y*side,ty=v.y+dir.x*side,l=Math.hypot(tx-u.x,ty-u.y); const ok=g.cast(u,i,{x:(tx-u.x)/l,y:(ty-u.y)/l,distance:l}); if(ok===false)return null
  const hp=v.hp; let hit=0,k=0; const path=[]; for(;k<75&&!hit;k++){ if(k%3===0)path.push(along(v)-d,across(v)); g.tick(1/30); if(dbg&&k%3===0)console.log(g.time.toFixed(2),v.x.toFixed(2),v.y.toFixed(2),v.why,v.hp,g.fireballs.length,g.sunArrows.length); if(name==='Angela'?v.stun>g.time:v.hp<hp-1)hit=1 } path.push(along(v)-d,across(v)); return {hit,k,path} }
// shots.bin: 34 bytes a shot. Hit or not, the time, then 16 positions (along the line, across it) in twentieths of a unit
const STEPS=16,shots=[],byte=v=>Math.max(-127,Math.min(127,Math.round(v*20)))&255
function keep(r){ shots.push(r.hit,r.k); for(let i=0;i<STEPS;i++){ const j=Math.min(i,r.path.length/2-1)*2; shots.push(byte(r.path[j]),byte(r.path[j+1])) } }
const out={}; for(const [n,i,,,,far] of SHOTS){ out[n]={}; for(const lv of ['Easy','Standard','Hard']){ out[n][lv]=[]; for(let d=2;d<=Math.min(far,14);d+=.5){ let h=0,c=0; for(const s of [-.6,-.4,-.2,0,.2,.4,.6]){ const r=trial(n,i,lv,d,s); if(r!=null){h+=r.hit;c++;keep(r)} } out[n][lv].push(c?+(h/c).toFixed(3):null) } console.log(n,lv,out[n][lv].join(' ')) } }
fs.writeFileSync('dodge.json',JSON.stringify(out)); fs.writeFileSync('shots.bin',Buffer.from(shots))
