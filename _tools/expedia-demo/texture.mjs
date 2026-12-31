// From a geodata folder containing SR_50M.tif from Natural Earth, run
// magick SR_50M.tif -depth 8 gray:relief.raw
// npm install @napi-rs/canvas d3-geo topojson-client world-atlas us-atlas
// Copy this file to that folder and run node texture.mjs. Copy earth.webp to assets/data/expedia/.
import {createCanvas} from '@napi-rs/canvas';
import {geoEquirectangular,geoPath} from 'd3-geo';
import {feature,mesh} from 'topojson-client';
import fs from 'node:fs';
const load = f=>JSON.parse(fs.readFileSync('node_modules/'+f));
const world=load('world-atlas/countries-50m.json'), us=load('us-atlas/states-10m.json');
const W=6480,H=W/2;
const map=createCanvas(W,H), c=map.getContext('2d');
const path=geoPath(geoEquirectangular().scale(W/(2*Math.PI)).translate([W/2,H/2]),c);
const relief=fs.readFileSync("relief.raw");
c.fillStyle='#080808';c.fillRect(0,0,W,H);
c.beginPath();path(feature(world,world.objects.land));c.fillStyle='#777';c.fill();
const img=c.getImageData(0,0,W,H), a=img.data;
for(let y=0;y<H;y++)for(let x=0;x<W;x++){
 const i=(y*W+x)*4;
 if(a[i]<20)continue;
 const j=Math.floor(y*5400/H)*10800+Math.floor(x*10800/W);
 const light=(relief[j]*2+relief[j+1]+relief[j+10800]+relief[j+10801])/5;
 a[i]=a[i+1]=a[i+2]=Math.max(38,Math.min(238,a[i]+(light-206)*1.12));
}
c.putImageData(img,0,0);
function trace(shape,shade,w){c.beginPath();path(shape);c.strokeStyle=shade;c.lineWidth=w;c.stroke()}
trace(mesh(us,us.objects.states,(a,b)=>a!==b),'#a1a1a1',1.3);
trace(mesh(world,world.objects.countries,(a,b)=>a!==b),'#c1c1c1',1.35);
trace(mesh(world,world.objects.land),'#ccc',1.7);
fs.writeFileSync("earth.webp",map.toBuffer("image/webp",85));
