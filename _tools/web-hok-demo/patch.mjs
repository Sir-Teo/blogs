import fs from 'node:fs'
let s=fs.readFileSync('web/game.js','utf8'); const a=s.indexOf('  heroBot(u,dt){'),b=s.indexOf('  respawn(u){'); let body=s.slice(a,b),n=0; const ctx=[]
const lines=body.split('\n').map((l,i)=>{ if(/^\s*\/\//.test(l))return l; return l.replace(/\breturn\b(?=\s*($|\}|;))/g,()=>{ctx.push([n,i,l.trim().slice(0,150)]);return `return void(u.why=${n++})`}) })
body=lines.join('\n'); const k=body.lastIndexOf('}'); body=body.slice(0,k)+'  u.why='+n+'\n  }'+body.slice(k+1); ctx.push([n,'end','march'])
fs.writeFileSync('web/game.js',s.slice(0,a)+body+s.slice(b)); fs.writeFileSync('ctx.txt',ctx.map(c=>c.join(' | ')).join('\n')); console.log(n)
