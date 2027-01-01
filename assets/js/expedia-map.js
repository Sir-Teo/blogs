(() => {
  'use strict';
  const fig = document.getElementById('ex-map');
  if (!fig) return;
  const zh = document.documentElement.lang.startsWith('zh');
  const t = (en, cn) => zh ? cn : en;
  const rad = Math.PI / 180;
  const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
  const mix = (a,b,f) => a + (b-a)*f;
  const motion = matchMedia('(prefers-reduced-motion: reduce)');
  const canvas = () => document.createElement('canvas');
  const v = (lon,lat) => {
    const r = Math.cos(lat * rad);
    return [r*Math.sin(lon*rad),Math.sin(lat*rad),r*Math.cos(lon*rad)];
  };
  const wrap = x => (x % 360 + 540) % 360 - 180;

  // Rotate an orthographic camera. The same basis projects the flight paths
  // forward and samples the geographic relief grid in reverse.
  function camera(lon,lat,r,x,y) {
    const a = Math.sin(lon*rad), b = Math.cos(lon*rad);
    const c = Math.sin(lat*rad), d = Math.cos(lat*rad);
    return {lon,lat,r,x,y,c,d, project([i,j,k]) {
      const z = a*i + b*k;
      return [x+r*(b*i-a*k),y-r*(d*j-c*z),c*j+d*z];
    }};
  }
  function texture(image) {
    const w = image.width, h = image.height;
    const source = canvas();
    source.width = w;
    source.height = h;
    const ctx = source.getContext('2d',{willReadFrequently:true});
    ctx.drawImage(image,0,0);
    const pixels = ctx.getImageData(0,0,w,h).data;
    const grid = new Uint8Array(w*h);
    for(let i=0;i<grid.length;i++) grid[i] = pixels[4*i];
    source.width = source.height = 1;
    return {grid,w,h};
  }
  function earth(target,cam,geo) {
    const {width:W,height:H} = target;
    const ctx = target.getContext('2d');
    const frame = ctx.createImageData(W,H), rgba = frame.data;
    const {grid,w,h} = geo;
    const {x,y,r,c,d,lon} = cam;
    const offset = w*(1.5+lon/360), scale=w/(2*Math.PI);
    for(let row=0;row<H;row++) {
      const ny=(y-row)/r, disk=1-ny*ny;
      for(let col=0,i=row*W*4;col<W;col++,i+=4) {
        const nx=(col-x)/r, square=disk-nx*nx;
        if(square<=0) continue;
        const nz=Math.sqrt(square);
        const u=(offset + Math.atan2(nx,nz*d-ny*c)*scale)%w;
        const v=clamp(h/2-Math.asin(clamp(ny*d+nz*c,-1,1))*scale,0,h-1.01);
        const x0=u|0, y0=v|0, j=y0*w+x0;
        const du=u-x0, dv=v-y0;
        const l=mix(mix(grid[j],grid[j+1],du),mix(grid[j+w],grid[j+w+1],du),dv);
        const land=clamp((l-25)/35,0,1);
        const shade=.58+.42*nz+.12*ny-.09*nx;
        const relief=(l-118)*.62;
        const edge=Math.pow(1-nz,5);
        rgba[i]   = (8+land*(25+relief*.74))*shade+edge*28;
        rgba[i+1] = (23+land*(36+relief))*shade+edge*65;
        rgba[i+2] = (44+land*(38+relief*1.16))*shade+edge*96;
        rgba[i+3] = 255;
      }
    }
    ctx.putImageData(frame,0,0);
    ctx.strokeStyle='rgba(168,210,240,.15)';
    ctx.lineWidth=Math.max(.55,W/1400);
    ctx.beginPath();
    function line(point, min,max,step) {
      let pen=false;
      for(let n=min;n<=max;n+=step) {
        const [px,py,z]=cam.project(point(n));
        if(z>0) pen?ctx.lineTo(px,py):ctx.moveTo(px,py);
        pen=z>0;
      }
    }
    for(let k=-180;k<180;k+=10) line(n=>v(k,n),-90,90,2);
    for(let k=-80;k<=80;k+=10) line(n=>v(n,k),-180,180,2);
    ctx.stroke();
  }

  function start({points,trips},geo) {
    const root = document.createElement('div');
    const count=trips.length;
    const vectors = Object.fromEntries(Object.entries(points).map(([key,p])=>[key,v(...p)]));
    const names = zh ? {
      BOS:'波士顿',PHL:'费城',LAX:'洛杉矶',AEP:'布宜诺斯艾利斯',EZE:'布宜诺斯艾利斯',SCL:'圣地亚哥',FTE:'埃尔卡拉法特',
      ATL:'亚特兰大',EWR:'纽瓦克',MIA:'迈阿密',MCO:'奥兰多',MSY:'新奥尔良',FLL:'劳德代尔堡',PHX:'菲尼克斯',
      ORD:'芝加哥',MDW:'芝加哥',SFO:'旧金山',AUS:'奥斯汀',RNO:'里诺',SAN:'圣迭戈',DEN:'丹佛',MSP:'明尼阿波利斯',
      BWI:'巴尔的摩',YYZ:'多伦多',BNA:'纳什维尔',Inglewood:'英格尔伍德',Santa_Barbara:'圣巴巴拉',Goleta:'戈利塔',
      Shelburne:'谢尔本',Washington:'华盛顿',Staunton:'斯汤顿',Portland:'波特兰',Columbus:'哥伦布',Syracuse:'锡拉丘兹',
      Wilson:'威尔逊',Roanoke:'罗阿诺克',Alpharetta:'阿尔法利塔',Charleston:'查尔斯顿',Slidell:'斯莱德尔',Medford:'梅德福',
      Montreal:'蒙特利尔',Bar_Harbor:'巴港',Cleburne:'克利本',Bethlehem:'伯利恒',Gillette:'吉列',Keystone:'基斯通',
      Gering:'杰林',Little_Rock:'小石城',Independence:'独立城','St._Louis':'圣路易斯'
    } : {};
    const city = key => names[key] || points[key][2];
    const labels = {'+':t('Stay','住宿'),'-':t('Car rental','租车'),'*':t('Tour','活动'),'!':t('Return','还车')};
    const date = s => zh ? '20'+s.slice(0,2)+' 年 '+Number(s.slice(2))+' 月' :
      'Jan Feb Mar Apr May Jun Jul Aug Sep Oct Nov Dec'.split(' ')[+s.slice(2)-1]+' 20'+s.slice(0,2);
    const records = trips.map(([month,flight,ground],index) => {
      const stops = ground.map(k=>k.slice(1));
      const keys = [...new Set([...flight,...stops])];
      const title = flight.length ? flight.join(' → ') : stops.map(city).join(' → ');
      const extras = ground.filter(k=>!flight.includes(k.slice(1)));
      const detail = flight.length ? [flight.map(city).join(' → '), ...extras.map(k=>city(k.slice(1)))].join(' · ') :
        ground.map(k=>labels[k[0]]).join(' · ');
      return {month,flight,ground,index,keys,title,detail};
    });
    const legs=records.flatMap(({flight,index})=>flight.slice(1).map((b,i)=>({a:flight[i],b,index,i})));
    const home = [-96,37,1], world = [-84,1,0];
    // A year narrows the globe to the trips that started in it. Only years with
    // a flight get a button, since the others have no lines to compare.
    const years=[...new Set(records.filter(r=>r.flight.length).map(r=>r.month.slice(0,2)))];
    let year=null;
    const within=rec=>!year||rec.month.slice(0,2)===year;
    const span=()=>{const r=records.filter(within);return [r[0].index,r[r.length-1].index]};
    let pos=home, index=count, running=false, progress=1;
    let W,H,pixel,cam,dirty=true,frame,transition,epoch=0,pressed=false,pausedAt=null;
    const mapName=t('Flight map. Drag to rotate. Use arrows to pan, plus and minus to zoom, Home to reset.', '航线地图。拖动或按方向键旋转，加减键缩放，Home 键复位。');
    root.innerHTML=`<div class="ex-years" role="group" aria-label="${t('Year','年份')}">
      <button type="button" data-year="">${t('All years','全部')}</button>
      ${years.map(y=>`<button type="button" data-year="${y}">20${y}</button>`).join('')}
    </div>
    <div class="ex-stage">
      <canvas tabindex="0" role="img" aria-label="${mapName}"></canvas>
      <div class="ex-log"><div></div><strong></strong><span></span></div>
      <button class="ex-world" type="button"><canvas aria-hidden="true"></canvas></button>
    </div>
    <div class="ex-timeline"><button type="button" class="ex-play"></button>
      <div class="ex-track"><input type="range" aria-label="${t('Itinerary','行程')}" min="0" max="${count}" value="${count}">
      <div class="ex-ticks" aria-hidden="true"></div></div>
    </div>`;
    fig.prepend(root);
    const view=root.querySelector('.ex-stage > canvas'), ctx=view.getContext('2d');
    const surface=canvas(), mini=root.querySelector('.ex-world'), orb=mini.querySelector('canvas');
    const play=root.querySelector('.ex-play'), slider=root.querySelector('input');
    const log=root.querySelector('.ex-log'), ticks=root.querySelector('.ex-ticks');
    const hit=[], pins=[];
    const plane=new Path2D('M11 0Q10 -1.6 3 -1.6L-3 -9H-5L-2 -1.6L-7 -1L-9 -4H-10L-9 0L-10 4H-9L-7 1L-2 1.6L-5 9H-3L3 1.6Q10 1.6 11 0Z');
    const miniature=canvas();
    miniature.width=miniature.height=180;
    earth(miniature,camera(-85,0,89,90,90),geo);
    orb.width=orb.height=180;

    function info() {
      const rec=records[index], [from,to]=span();
      const some=records.filter(within).length, flown=legs.filter(l=>within(records[l.index])).length;
      const when=rec ? date(rec.month)+'  ·  '+(index+1)+' / '+count : year ? '20'+year : '2021 — 2026';
      const title=rec ? rec.title : t(`${some} itineraries`,`${some} 笔行程`);
      const detail=rec ? rec.detail : t(`${flown} flight legs`,`${flown} 段航程`);
      [when,title,detail].forEach((s,i)=>log.children[i].textContent=s);
      const at=rec ? index : to+1;
      slider.value=at;
      slider.setAttribute('aria-valuetext',[when,title,detail].join(' · '));
      ticks.style.setProperty('--from',from/count*100+'%');
      ticks.style.setProperty('--at',at/count*100+'%');
      root.querySelectorAll('.ex-years button').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.year===(year||''))));
      play.setAttribute('aria-label',running?t('Pause','暂停'):t('Play trips','播放行程'));
      play.innerHTML=`<svg viewBox="0 0 24 24" width="19" height="19" fill="currentColor" aria-hidden="true"><path d="${running?'M6 4h4v16H6zM14 4h4v16h-4z':'M6 3L21 12 6 21Z'}"/></svg>`;
    }
    function timeline() {
      const years=new Map();
      records.forEach((rec,i)=>{const y=rec.month.slice(0,2);if(!years.has(y))years.set(y,i)});
      let last=-100;
      ticks.innerHTML=records.map((rec,i)=>{
        const year=rec.month.slice(0,2), x=i/count*100;
        let label='';
        if(years.get(year)===i && x-last>3400/ticks.clientWidth) {
          label='20'+year;
          last=x;
        }
        return `<span style="left:${x}%" class="${label?'year':''}">${label}</span>`;
      }).join('');
    }
    function radius(z) {
      return mix(Math.min(W,H)*.456,Math.min(W*1.095,H*1.84),z);
    }
    const activeKeys = () => records[index]?.keys || [];
    function drawOrb() {
      const m=orb.getContext('2d'), small=camera(-85,0,89,90,90);
      m.clearRect(0,0,180,180);
      m.drawImage(miniature,0,0);
      m.strokeStyle='#9fe7fa'; m.lineWidth=1.4;
      for(const leg of legs) {
        if(!within(records[leg.index])) continue;
        const a=small.project(vectors[leg.a]), b=small.project(vectors[leg.b]);
        m.beginPath();m.moveTo(a[0],a[1]);m.lineTo(b[0],b[1]);m.stroke();
      }
      const p=small.project(v(pos[0],pos[1]));
      if(p[2]>0) {
        m.beginPath();m.arc(p[0],p[1],5,0,2*Math.PI);m.fillStyle='#ffc36a';m.fill();
      }
      const label=pos[2]===0?t('Return to North America','回到北美'):t('Show the whole globe','查看全球');
      mini.setAttribute('aria-label',label);mini.title=label;
    }
    function background(fast) {
      const quality=fast ? .51 : Math.min(1.65,pixel);
      surface.width=Math.round(W*quality);surface.height=Math.round(H*quality);
      cam=camera(pos[0],pos[1],radius(pos[2]),W/2,H/2+Math.min(pos[2],1)*Math.min(30,H*.065));
      earth(surface,camera(pos[0],pos[1],cam.r*quality,cam.x*quality,cam.y*quality),geo);
      drawOrb();
      dirty=false;
    }
    // A lifted quadratic arc connects each pair of airports. Opposite
    // directions bow to opposite sides. No interpolation across land gaps.
    function arc(leg,focus,length=1) {
      const a=cam.project(vectors[leg.a]), b=cam.project(vectors[leg.b]);
      if(a[2]<=0||b[2]<=0) return;
      const dx=b[0]-a[0],dy=b[1]-a[1],distance=Math.hypot(dx,dy);
      const bend=Math.min(.32,95/distance);
      const mx=(a[0]+b[0])/2+dy*bend, my=(a[1]+b[1])/2-dx*bend;
      const qx=mix(a[0],mx,length), qy=mix(a[1],my,length);
      const ex=mix(qx,mix(mx,b[0],length),length), ey=mix(qy,mix(my,b[1],length),length);
      const live=index===count||focus;
      ctx.beginPath();ctx.moveTo(a[0],a[1]);ctx.quadraticCurveTo(qx,qy,ex,ey);
      ctx.lineWidth=focus?2.35:W<500?1:1.3;
      ctx.strokeStyle=focus?'#ffcc78':live?'rgba(137,227,255,.88)':'rgba(133,206,232,.32)';
      if(live) {
        ctx.shadowColor=focus?'#fda230':'#49b7ff';ctx.shadowBlur=focus?8:4;
      }
      ctx.stroke();ctx.shadowBlur=0;
      if(focus && length<1 && length>0) {
        ctx.save();ctx.translate(ex,ey);ctx.rotate(Math.atan2(ey-qy,ex-qx));
        ctx.fillStyle='#fff4cb';ctx.fill(plane);ctx.restore();
      }
      const steps=Math.max(24,Math.ceil(distance/10));
      for(let k=0;k<=steps;k++) {
        const u=k/steps;
        hit.push([mix(mix(a[0],mx,u),mix(mx,b[0],u),u),mix(mix(a[1],my,u),mix(my,b[1],u),u),leg.index]);
      }
    }

    function drawMap() {
      const fast=!!transition||pressed;
      if(dirty) background(fast);
      ctx.setTransform(pixel,0,0,pixel,0,0);
      ctx.fillStyle='#061022';ctx.fillRect(0,0,W,H);
      if(pos[2]<.5) {
        ctx.save();ctx.shadowBlur=25;ctx.shadowColor='#235387';ctx.drawImage(surface,0,0,W,H);ctx.restore();
      } else ctx.drawImage(surface,0,0,W,H);
      hit.length=pins.length=0;
      const selected=activeKeys(), active=new Set(selected);
      const shown=records.slice(0,index+1).filter(within);
      const keys=[...new Set(shown.flatMap(r=>r.keys))];
      const air=new Set(shown.flatMap(r=>r.flight));
      for(const leg of legs) if(leg.index<index && within(records[leg.index])) arc(leg,false);
      if(records[index]) {
        const current=legs.filter(l=>l.index===index);
        for(const leg of current) {
          const amount=clamp(progress*current.length-leg.i,0,1);
          if(amount>0) arc(leg,true,amount);
        }
      }
      const projected={};
      for(const key of keys) {
        const p=cam.project(vectors[key]);
        if(p[2]<0||p[0]<0||p[0]>W||p[1]<0||p[1]>H) continue;
        projected[key]=p;
        pins.push([p[0],p[1],key]);
      }
      const rank=['BOS','PHL','SFO','SCL','EZE','FTE','DEN','AUS','LAX','ATL','YYZ','MIA','MSP','ORD','RNO','MSY','BNA','PHX','SAN','EWR','MCO','BWI','MDW','FLL','AEP'];
      const weight = key => active.has(key)?-2:rank.indexOf(key)<0?100:rank.indexOf(key);
      const ordered=Object.keys(projected).sort((a,b)=>weight(a)-weight(b));
      for(const key of [...ordered].reverse()) {
        const [x,y]=projected[key];
        const on=active.has(key), port=air.has(key);
        const size=on?4.5:port?3.35:2.35;
        const color=on?'#ffd17e':port?'#dcf8ff':'#ffc372';
        ctx.globalAlpha=on||index===count?1:.62;
        ctx.beginPath();ctx.arc(x,y,size,0,Math.PI*2);
        ctx.strokeStyle='#102236';ctx.lineWidth=1.35;ctx.stroke();
        ctx.fillStyle=color;ctx.fill();
        if(on || (index===count && (key==='PHL'||key==='BOS'))) {
          ctx.beginPath();ctx.arc(x,y,size+4,0,Math.PI*2);ctx.lineWidth=1;ctx.strokeStyle=color;ctx.stroke();
          if(on && !port && running && progress<1) {
            ctx.globalAlpha=1-progress;
            ctx.beginPath();ctx.arc(x,y,size+5+17*progress,0,Math.PI*2);ctx.stroke();
          }
        }
      }
      ctx.globalAlpha=1;
      // Greedy label placement avoids the live readout, globe and other labels.
      const taken=[[0,0,Math.min(440,W-8),log.offsetHeight-25],[0,H-96,100,H]];
      const compact=W<580, far=pos[2]<.55;
      const font=compact?11:12.5;
      ctx.font='500 '+font+'px Inter, sans-serif';
      ctx.textBaseline='middle';
      let used=0;
      for(const key of ordered) {
        const [x,y]=projected[key];
        const on=active.has(key);
        if(!on && (!air.has(key)||used>=(far?5:compact?9:16))) continue;
        const name=city(key);
        if(taken.some(b=>b[4]===name)) continue;
        const w=ctx.measureText(name).width;
        const west=x<cam.x;
        const dirs=west?[-1,1]:[1,-1];
        const choices=dirs.flatMap(s=>[[s,0],[s,-14],[s,14]]).concat([[0,17],[0,-17]]);
        for(const [s,offset] of choices) {
          const left=s===0?x-w/2:s>0?x+10:x-10-w, top=y+offset;
          const box=[left-4,top-9,left+w+4,top+9,name];
          if(box[0]<2||box[1]<0||box[2]>W-2||box[3]>H-1)continue;
          if(taken.some(b=>b[0]<box[2]&&b[2]>box[0]&&b[1]<box[3]&&b[3]>box[1]))continue;
          if(pins.some(([px,py])=>px>=box[0]-2&&px<=box[2]+2&&py>=box[1]-2&&py<=box[3]+2))continue;
          ctx.lineJoin='round';ctx.lineWidth=3.2;ctx.strokeStyle='rgba(7,22,40,.93)';
          ctx.strokeText(name,left,top);
          ctx.fillStyle=on?'#ffda94':'#eef7ff';ctx.fillText(name,left,top);
          taken.push(box);used++;break;
        }
      }
    }

    function invalidate() {
      if(!frame) frame=requestAnimationFrame(tick);
    }
    function move(target,smooth=true) {
      if(smooth && !motion.matches && target.some((n,i)=>n!==pos[i])) {
        transition={from:pos,to:target,start:performance.now()};
      } else {
        pos=target;transition=null;
      }
      dirty=true;invalidate();
    }
    function choose(i,smooth=true) {
      pausedAt=null;
      index=clamp(i,0,count);
      if(records[index] && !within(records[index])) year=null;
      epoch=performance.now();
      progress=running&&!motion.matches?0:1;
      const rec=records[index];
      info();
      if(!rec) {
        const south=year && records.some(r=>within(r)&&r.keys.some(k=>points[k][1]<0));
        move(south ? [-82,5,0] : home,smooth);return;
      }
      const xy=rec.keys.map(k=>points[k]);
      const xx=xy.map(p=>p[0]), yy=xy.map(p=>p[1]);
      const lon=(Math.min(...xx)+Math.max(...xx))/2, lat=(Math.min(...yy)+Math.max(...yy))/2;
      const wide=Math.max(...yy)-Math.min(...yy)>40;
      const needsFocus=xy.some(([x,y])=>{
        const p=cam.project(v(x,y));
        return p[2]<0||p[0]<35||p[0]>W-35||p[1]<95||p[1]>H-35;
      });
      if(wide) move([-82,5,0],smooth);
      else if(needsFocus||pos[2]<.5||!smooth) {
        move(lat<0 ? [lon,lat,.82] : home,smooth);
      } else { transition=null;dirty=true;invalidate(); }
    }
    function tick(now) {
      frame=null;
      if(transition) {
        const {from,to,start}=transition;
        const f=clamp((now-start)/530,0,1), u=f*f*(3-2*f);
        pos=[wrap(from[0]+wrap(to[0]-from[0])*u),mix(from[1],to[1],u),mix(from[2],to[2],u)];
        if(f===1){pos=to;transition=null}
        dirty=true;
      }
      if(running && records[index]) {
        const elapsed=now-epoch;
        const n=records[index].flight.length-1;
        const travel=n>0?750*n:0;
        if(!motion.matches) progress=n>0 ? clamp((elapsed-460)/travel,0,1) : clamp(elapsed/850,0,1);
        if(elapsed>travel+940) {
          const last=index===span()[1];
          if(last) running=false;
          choose(last ? count : index+1);
        }
      }
      drawMap();
      if(running||transition)invalidate();
    }
    function pause() {
      running=false;pausedAt=null;progress=1;transition=null;dirty=true;info();invalidate();
    }
    function show(y) {
      running=false;
      year=y||null;
      choose(count);
    }
    root.querySelectorAll('.ex-years button').forEach(b=>{b.onclick=()=>show(b.dataset.year)});
    play.onclick=()=>{
      if(running) {
        pausedAt=performance.now()-epoch;
        running=false;info();
      } else {
        running=true;
        if(pausedAt===null) choose(index===count?span()[0]:index);
        else {
          epoch=performance.now()-pausedAt;
          pausedAt=null;info();invalidate();
        }
      }
    };
    slider.oninput=()=>{running=false;choose(slider.valueAsNumber,false)};
    mini.onclick=()=>{pause();move(pos[2]===0?home:world)};
    document.addEventListener('visibilitychange',()=>{ if(document.hidden && running)pause(); });
    function pick(x,y) {
      let best=14, found;
      for(const [px,py,k] of pins) {
        const dist=Math.hypot(x-px,y-py);
        if(dist<best) {
          const matches=records.filter(r=>within(r)&&r.keys.includes(k));
          found=(matches.find(r=>r.index>index)||matches[0]).index;
          best=dist;
        }
      }
      if(found===undefined) {
        best=12;
        for(const [px,py,i] of hit) {
          const dist=Math.hypot(x-px,y-py);
          if(dist<best){found=i;best=dist}
        }
      }
      if(found!==undefined) choose(found);
      else if(index!==count)choose(count);
    }

    let drag;
    view.onpointerdown=e=>{
      if(e.button!==0||!e.isPrimary)return;
      pause();view.setPointerCapture(e.pointerId);
      drag={x:e.clientX,y:e.clientY,start:pos};pressed=true;
    };
    view.onpointermove=e=>{
      if(!drag||!e.isPrimary)return;
      const dx=e.clientX-drag.x,dy=e.clientY-drag.y;
      if(Math.hypot(dx,dy)<5&&!drag.moved)return;
      drag.moved=true;
      const [lon,lat,z]=drag.start, s=1/(radius(z)*rad);
      move([wrap(lon-dx*s/Math.max(.4,Math.cos(lat*rad))),clamp(lat+dy*s,-89,89),z],false);
    };
    view.onpointerup=view.onpointercancel=e=>{
      if(!drag||!e.isPrimary)return;
      pressed=false;
      if(!drag.moved&&e.type==='pointerup'){
        const box=view.getBoundingClientRect();pick(e.clientX-box.left,e.clientY-box.top);
      }
      drag=null;dirty=true;invalidate();
    };
    view.onkeydown=e=>{
      if(e.metaKey||e.ctrlKey||e.altKey)return;
      const [x,y,z]=pos;
      const next={ArrowLeft:[wrap(x-8),y,z],ArrowRight:[wrap(x+8),y,z],
        ArrowUp:[x,Math.min(89,y+8),z],ArrowDown:[x,Math.max(-89,y-8),z],
        '+':[x,y,Math.min(3,z+.3)],'=':[x,y,Math.min(3,z+.3)],'-':[x,y,Math.max(0,z-.3)],
        Home:home,Escape:home}[e.key];
      if(!next)return;
      e.preventDefault();pause();
      if(e.key==='Escape')choose(count);else move(next,false);
    };
    function resize() {
      W=view.clientWidth;H=view.clientHeight;
      if(!W||!H)return;
      pixel=Math.min(devicePixelRatio||1,2);
      view.width=Math.round(W*pixel); view.height=Math.round(H*pixel);
      dirty=true;timeline();drawMap();
    }
    info();resize();
    new ResizeObserver(resize).observe(view);
    document.fonts.ready.then(invalidate);
    fig.classList.add('ready');
    return {year:show, airport(code) {
      const i=records.findIndex(r=>r.flight.includes(code));
      if(i<0)return;
      running=false;year=null;
      choose(i);
    }};
  }

  const image = new Image();
  image.src=new URL('earth.webp',new URL(fig.dataset.src,document.baseURI)).href;
  const map=Promise.all([fetch(fig.dataset.src).then(r=>{
    if(!r.ok)throw new Error(r.status);
    return r.json();
  }),image.decode().then(()=>texture(image))])
    .then(args=>start(...args)).catch(error=>{console.error(error);window.figureFailed(fig)});
  // Jump from the story to a year or a reservation, even before the map has loaded.
  document.querySelectorAll('a.act[href="#ex-map"]').forEach(link=>{
    link.addEventListener('click',e=>{
      if(e.altKey||e.metaKey||e.ctrlKey||e.shiftKey)return;
      const {year,airport}=link.dataset;
      map.then(api=>api&&(year?api.year(year):api.airport(airport)));
    });
  });
})();
