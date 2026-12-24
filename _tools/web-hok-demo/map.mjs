// node map.mjs OUT : the ground plan the game walks on, as two grids of bits, walkable ground and tall grass
import fs from 'node:fs'; import {open} from './web/nav.js'; import {brush} from './web/vision.js'
const n=256,lo=-4,span=108,out=Buffer.alloc(n*n/4)
for(let j=0;j<n;j++)for(let i=0;i<n;i++){ const p={x:lo+(i+.5)*span/n,y:lo+(j+.5)*span/n},k=j*n+i; if(open(p.x,p.y)){ out[k>>3]|=1<<(k&7); if(brush(p))out[(n*n>>3)+(k>>3)]|=1<<(k&7) } }
fs.writeFileSync(process.argv[2],out)
