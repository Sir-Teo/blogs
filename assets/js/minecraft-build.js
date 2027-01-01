/* One world, progressively exposed by the article's eight build steps, after an
 * opening picture that has a small world of its own. */
(function(root){
  'use strict';
  if(typeof document==='undefined')return;
  var Core=root.MinecraftBuildCore,Story=root.MinecraftStory,Game=root.MinecraftGameplay,Physics=root.MinecraftPlayCore;
  if(!Core||!Story||!Game||!Game.world||!Physics)return;
  var reduced=matchMedia('(prefers-reduced-motion: reduce)').matches,links={save:save,restore:load};
  var world=Game.world,stage=0,views=[],pending=false,cache={},cacheVersion=-1,lastSaved='',dirty=false;
  var api=root.MinecraftBuild={stage:0,advance:advance,save:save,load:load,replay:replay,snapshot:snapshot};
  function el(tag,attrs,parent){var n=document.createElement(tag);Object.keys(attrs||{}).forEach(function(k){if(k==='text')n.textContent=attrs[k];else n.setAttribute(k,attrs[k]);});if(parent)parent.appendChild(n);return n;}
  function button(parent,text,fn,primary){var b=el('button',{type:'button',class:'mb-action'+(primary?' mb-primary':''),text:text},parent);b.addEventListener('click',function(){if(b.getAttribute('aria-disabled')!=='true')fn();});return b;}
  function emit(){document.dispatchEvent(new Event('minecraft:build-stage'));schedule();}
  function advance(next){
    next=Math.max(0,Math.min(8,Math.floor(next)));
    if(next<=stage)return;
    var previous=stage;stage=next;api.stage=stage;
    if(previous<2&&stage>=2)Game.generate();
    else if(previous<1&&stage>=1)Game.writeCell(Core.target,7);
    if(previous<6&&stage>=6)Game.writeCell([5,7,7],8);
    emit();
  }
  function replay(){stage=0;api.stage=0;Game.clear();dirty=false;emit();}
  function setSaveMessage(message){document.querySelectorAll('.mb-save-message').forEach(function(n){n.textContent=message;});}
  function save(){
    advance(7);
    try{
      var snapshot=Game.snapshot();
      var poses=snapshot.sessions.map(function(s){return {id:s.id,player:s.player,yaw:s.yaw,pitch:s.pitch,tool:s.tool,surface:s.surface};});
      var text=Core.encode(world,Game.inventory,stage,poses);
      localStorage.setItem(Core.saveKey,text);lastSaved=text;dirty=false;
      setSaveMessage('Saved in this browser · '+(new Blob([text]).size/1024).toFixed(1)+' KiB');schedule();return true;
    }catch(error){setSaveMessage('Could not save: browser storage is unavailable.');return false;}
  }
  function load(){
    try{
      var text=localStorage.getItem(Core.saveKey);
      if(!text){setSaveMessage('There is no saved world yet.');return false;}
      var saved=Core.decode(text,world);
      stage=saved.stage;api.stage=stage;emit();
      Game.replace(saved.cells,saved.inventory,saved.poses);lastSaved=text;dirty=false;
      setSaveMessage('Restored blocks, inventory, and viewpoints.');schedule();return true;
    }catch(error){setSaveMessage('That saved world could not be loaded. Your current world is unchanged.');return false;}
  }
  function snapshot(){return {stage:stage,version:world.version,blocks:worldCounts().blocks,dirty:dirty,savedBytes:lastSaved?new Blob([lastSaved]).size:0};}
  function refreshCache(){if(cacheVersion!==world.version){cacheVersion=world.version;cache={};}}
  function currentView(mode){refreshCache();if(!cache[mode])cache[mode]=Core.view(world,mode);return cache[mode];}
  function worldCounts(){refreshCache();return cache.counts||(cache.counts=Core.counts(world));}
  // Step 6 lights this torch itself, so from then on it belongs to the terrain, not to the reader's edits.
  function readerEdits(){
    if(stage<2)return 0;
    var changes=worldCounts().changes,type=world.get(5,7,7);
    return stage<6?changes:type===8?changes-1:type===0?changes+1:changes;
  }
  function setText(node,text){if(node.textContent!==text)node.textContent=text;}
  function finishStep(button,done,label){button.setAttribute('aria-disabled',String(done));setText(button,label);}
  function cutawayMesh(){refreshCache();return cache.mesh||(cache.mesh=Story.faces(currentView('terrain'),false));}
  function metrics(parent){return el('div',{class:'mb-metrics'},parent);}
  function setMetrics(node,items){
    var key=JSON.stringify(items);if(node.dataset.values===key)return;node.dataset.values=key;node.replaceChildren();
    items.forEach(function(item){var cell=el('div',{},node);el('strong',{text:item[0]},cell);el('span',{text:item[1]},cell);});
  }
  function schedule(view){
    if(view&&view.draw)view.dirty=true;else views.forEach(function(v){v.dirty=true;});
    if(pending)return;pending=true;
    requestAnimationFrame(function(){pending=false;views.forEach(function(v){v.update();if(v.visible&&v.dirty)v.draw();});updateGameplayReadouts();});
  }
  /* The opening picture: two rooms, a torch in one, and a wall between them. It
   * digs, lights and collides with the same functions as the figures below, in a
   * world of its own, so nothing here changes the world that the article builds. */
  function opening(fig){
    var own=Core.createWorld(Story),WALL=[[8,7,7],[8,6,7]],FROM=[1,5,2],CUT=8,body=el('div',{class:'mb'},null);fig.insertBefore(body,fig.querySelector('figcaption'));
    var host=el('div',{class:'mb-canvas-wrap'},body),canvas=el('canvas',{tabindex:'0',role:'img','aria-label':'Two rooms inside a hill, with a wall between them and a torch in the left one. Tap a block to dig it out. Drag or use arrow keys to rotate.'},host);
    var controls=el('div',{class:'mb-controls'},body),wall=button(controls,'Open the wall',function(){set(!open());},true),walk=button(controls,'Walk to the other room',go),status=el('span',{class:'mb-status',role:'status'},controls),readout=metrics(body);
    var angle=26,visible=false,raf=0,last=0,light=null,wave=99,player=null,walking=0,stuck=0,note='',frame=null,dug=0;
    function open(){return WALL.every(function(c){return own.get.apply(own,c)===0;});}
    function relight(spread){var l=Physics.computeLighting(own);light={level:function(x,y,z){return l.sample(x,y,z)[0];},get:function(x,y,z,w){if(z>=CUT)return 10;var v=l.sample(x,y,z)[0];return w!=null&&14-v>w?0:v;}};wave=spread&&!reduced?3:99;}
    function fresh(){own.generate();own.set(5,7,7,8);WALL.forEach(function(c){own.set(c[0],c[1],c[2],7);});dug=0;}
    function stand(){player={x:11.5,y:6,z:7.5,vy:0,onGround:true,radius:.3,height:1.8};walking=0;note='';}
    function set(on){if(on)WALL.forEach(function(c){if(own.set(c[0],c[1],c[2],0))dug++;});else{fresh();stand();}note='';relight(on);tell();kick();}
    function go(){if(walking)return;walking=player.x>8.5?-1:1;stuck=0;note='';if(reduced){for(var i=0;i<400&&walking;i++)move(.05);}tell();kick();}
    function move(dt){
      var x=player.x;Physics.movePlayer(own,player,{dx:walking,dz:0},dt);stuck=Math.abs(player.x-x)<1e-4?stuck+dt:0;
      var arrived=walking<0?player.x<6.8:player.x>11.4;
      if(arrived||stuck>.25){note=arrived?'through':'blocked';walking=0;tell();}
    }
    function tell(){
      var level=light.level(10,7,7),clear=open();
      setText(status,walking?'Walking…':note==='through'?'Through. The player and the light read the same grid of blocks.':note==='blocked'?'Blocked. A player needs both amber blocks gone.':clear?'Two cells are air now. The light is already in the next room.':level?'Light gets through the gap. A player needs both amber blocks gone.':'The torch can’t light the room on the right. Dig out the two amber blocks.');
      setText(wall,clear?'Put the wall back':'Open the wall');walk.setAttribute('aria-disabled',String(!!walking));
      setMetrics(readout,[[level+' / 15','light in the right room'],[clear?'Open':'Blocked','to a player'],[String(dug),dug===1?'block dug out':'blocks dug out']]);
      fig.dataset.paintedVersion=own.version;fig.dataset.light=level;fig.dataset.open=String(clear);
    }
    // Only the part with the rooms, cut off in front at z = 8. The cut face gets an even light of its own.
    function cut(){var v=Core.volume(14,7,CUT-FROM[2]);v.origin=FROM;for(var y=0;y<v.h;y++)for(var z=0;z<v.d;z++)for(var x=0;x<v.w;x++)v.data[(y*v.d+z)*v.w+x]=own.get(x+FROM[0],y+FROM[1],z+FROM[2]);return v;}
    function draw(){
      var w=host.clientWidth;if(!w)return;
      var h=w<600?330:420,dpr=Math.min(devicePixelRatio||1,2);
      if(canvas.width!==Math.round(w*dpr))canvas.width=Math.round(w*dpr);if(canvas.height!==Math.round(h*dpr))canvas.height=Math.round(h*dpr);canvas.style.height=h+'px';
      var ctx=canvas.getContext('2d');ctx.setTransform(dpr,0,0,dpr,0,0);ctx.clearRect(0,0,w,h);ctx.font='12px '+getComputedStyle(document.body).fontFamily;
      if(!frame||frame.version!==own.version)frame={version:own.version,view:cut()};
      frame.at=Story.drawWorld(ctx,w,h,frame.view,{angle:angle,target:false,light:light,wave:wave});
      // The player is a plain box, as it is to the collision code.
      var P=frame.at.P,r=player.radius,x0=player.x-r,x1=player.x+r,y0=player.y,y1=player.y+player.height,z0=player.z-r,z1=player.z+r,q0=P;P=function(x,y,z){return q0(x-FROM[0],y-FROM[1],z-FROM[2]);};
      [['#0b4fa8',[[x1,y0,z0],[x1,y0,z1],[x1,y1,z1],[x1,y1,z0]]],['#5b93de',[[x0,y1,z0],[x1,y1,z0],[x1,y1,z1],[x0,y1,z1]]],['#2a6fce',[[x0,y0,z1],[x1,y0,z1],[x1,y1,z1],[x0,y1,z1]]]].forEach(function(face){ctx.beginPath();face[1].forEach(function(c,i){var q=P(c[0],c[1],c[2]);if(i)ctx.lineTo(q[0],q[1]);else ctx.moveTo(q[0],q[1]);});ctx.closePath();ctx.fillStyle=face[0];ctx.fill();});
    }
    function tick(now){
      raf=0;var dt=last?Math.max(0,Math.min(.05,(now-last)/1000)):0;last=now;
      if(walking&&dt)move(dt);
      if(wave<15)wave+=dt*18;else wave=99;
      if(visible)draw();
      if(visible&&(walking||wave<15))raf=requestAnimationFrame(tick);else last=0;
    }
    function kick(){if(!raf)raf=requestAnimationFrame(tick);}
    // Which block is under a point of the picture: undo the projection of Story.drawWorld, then follow the line of sight.
    function pick(px,py){
      var a=angle*Math.PI/180,cy=Math.cos(a),sy=Math.sin(a),sp=Math.sin(.49),cp=Math.cos(.49),o=frame.at.P(0,0,0),k=frame.at.scale,u=(px-o[0])/k,v=(py-o[1])/k,back=60,d=[sy*cp,sp,cy*cp];
      var from=[u*cy+v*sy*sp+d[0]*back,-v*cp+d[1]*back,-u*sy+v*cy*sp+d[2]*back];
      var hit=Physics.raycast(frame.view,from,d.map(function(c){return -c;}),120);
      return hit&&{x:hit.x+FROM[0],y:hit.y+FROM[1],z:hit.z+FROM[2],type:hit.type};
    }
    function dig(px,py){var hit=frame&&pick(px,py);if(!hit||hit.type===8||hit.y<1||hit.x===5&&hit.y===6&&hit.z===7)return;own.set(hit.x,hit.y,hit.z,0);dug++;note='';relight(true);tell();kick();}
    var pointer=null;
    canvas.addEventListener('pointerdown',function(e){pointer={x:e.clientX,y:e.clientY,angle:angle,moved:false};canvas.setPointerCapture(e.pointerId);});
    canvas.addEventListener('pointermove',function(e){if(!pointer)return;if(Math.abs(e.clientX-pointer.x)>5)pointer.moved=true;if(pointer.moved){angle=Math.max(18,Math.min(75,pointer.angle+(e.clientX-pointer.x)*.22));kick();}});
    canvas.addEventListener('pointerup',function(e){if(pointer&&!pointer.moved&&Math.abs(e.clientY-pointer.y)<=5){var r=canvas.getBoundingClientRect();dig(e.clientX-r.left,e.clientY-r.top);}pointer=null;});
    ['pointercancel','lostpointercapture'].forEach(function(name){canvas.addEventListener(name,function(){pointer=null;});});
    canvas.addEventListener('keydown',function(e){if(e.key==='ArrowLeft'||e.key==='ArrowRight'){e.preventDefault();angle=Math.max(18,Math.min(75,angle+(e.key==='ArrowRight'?5:-5)));kick();}});
    new ResizeObserver(kick).observe(host);
    new IntersectionObserver(function(entries){visible=entries[0].isIntersecting;if(visible)kick();},{rootMargin:'200px'}).observe(host);
    fresh();stand();relight(false);tell();
    links.open=function(){if(!open())set(true);};links.close=function(){set(false);};links.walk=function(){go();};
  }
  function paintView(fig){
    var number=+fig.dataset.buildStage,mode=number===1?'cell':'terrain';
    if(number===0){opening(fig);return;}
    var body=el('div',{class:'mb'},null);fig.insertBefore(body,fig.querySelector('figcaption'));
    var host=el('div',{class:'mb-canvas-wrap'},body),canvas=el('canvas',{tabindex:'0',role:'img','aria-label':fig.dataset.sceneLabel||'The same voxel world at this build stage. Drag or use arrow keys to rotate.'},host);
    var controls=el('div',{class:'mb-controls'},body),action,again,status=el('span',{class:'mb-status',role:'status'},controls),readout=metrics(body),angle=42;
    if(number===1){action=button(controls,'Write the first block',function(){if(stage<1)advance(1);else Game.writeCell(Core.target,world.get.apply(world,Core.target)?0:7);},true);again=button(controls,'Replay from an empty grid',replay);}
    if(number===2){action=button(controls,'Generate the terrain',function(){advance(2);},true);}
    if(number===3){action=button(controls,'Build the mesh',function(){advance(3);},true);}
    if(number===7){
      action=button(controls,'Save world',save,true);button(controls,'Restore saved world',load);
      status.classList.add('mb-save-message');
      try{lastSaved=localStorage.getItem(Core.saveKey)||'';status.textContent=lastSaved?'A saved world is available.':'No saved world yet.';}catch(ignore){status.textContent='Save and restore this world in your browser.';}
    }
    var view={visible:false,dirty:true,update:function(){
      var ready=stage>=number,c=worldCounts(),sample=world.get.apply(world,Core.target),mesh=number===3?cutawayMesh():null;
      fig.dataset.ready=String(ready);fig.dataset.worldVersion=world.version;fig.dataset.blocks=String(c.blocks);
      if(number===1){again.hidden=stage===0;action.textContent=stage<1?'Write the first block':sample?'Clear this cell':'Write stone here';setText(status,'One address in the shared world array.');setMetrics(readout,[[sample?'Stone':'Air','cell (8, 7, 7)'],['1,912','array index'],['4,096','cells per section']]);}
      if(number===2){finishStep(action,ready,ready?'Terrain added':'Generate the terrain');setText(status,ready?'These are the blocks every later chapter uses.':'Fill the empty world with the same hillside and cave.');setMetrics(readout,[[c.blocks.toLocaleString(),'stored blocks'],[c.states,'block states'],['16 × 32 × 16','world dimensions']]);}
      if(number===3){finishStep(action,ready,ready?'Mesh added':'Build the mesh');setText(status,ready?'Only the exposed faces become geometry.':'Read the generated blocks and keep their visible surfaces.');setMetrics(readout,[[mesh.blocks.toLocaleString(),'blocks in cutaway'],[mesh.count.toLocaleString(),'visible faces'],[(mesh.count*2).toLocaleString(),'triangles']]);}
      if(number===7)setMetrics(readout,[[readerEdits().toLocaleString(),readerEdits()===1?'edit since terrain':'edits since terrain'],[lastSaved?(new Blob([lastSaved]).size/1024).toFixed(1)+' KiB':'—','saved world'],[stage<7?'Pending':dirty?'Unsaved':lastSaved?'Saved':'Ready','current changes']]);
    },draw:function(){
      if(!view.visible)return;
      var w=host.clientWidth;if(!w)return;
      var h=w<600?330:420,dpr=Math.min(devicePixelRatio||1,2),pixelW=Math.round(w*dpr),pixelH=Math.round(h*dpr);
      if(canvas.width!==pixelW)canvas.width=pixelW;if(canvas.height!==pixelH)canvas.height=pixelH;
      canvas.style.height=h+'px';
      var ctx=canvas.getContext('2d');ctx.setTransform(dpr,0,0,dpr,0,0);ctx.clearRect(0,0,w,h);ctx.font='12px '+getComputedStyle(document.body).fontFamily;
      Story.drawWorld(ctx,w,h,currentView(mode),{angle:angle,guideHeight:number<=1||stage<2?16:0,target:number>0&&stage>=1,label:number===1?'(8, 7, 7)':stage>=2?'same cell':null,monochrome:number===2||stage<3,wire:number===3&&stage>=3});
      view.dirty=false;fig.dataset.paintedVersion=world.version;
    }};
    views.push(view);
    new ResizeObserver(function(){schedule(view);}).observe(host);
    new IntersectionObserver(function(entries){view.visible=entries[0].isIntersecting;if(view.visible)schedule(view);},{rootMargin:'200px'}).observe(host);
    var pointer=null;canvas.addEventListener('pointerdown',function(e){pointer={x:e.clientX,angle:angle};canvas.setPointerCapture(e.pointerId);});
    canvas.addEventListener('pointermove',function(e){if(pointer){angle=Math.max(18,Math.min(75,pointer.angle+(e.clientX-pointer.x)*.22));schedule(view);}});
    ['pointerup','pointercancel','lostpointercapture'].forEach(function(name){canvas.addEventListener(name,function(){pointer=null;});});
    canvas.addEventListener('keydown',function(e){if(e.key==='ArrowLeft'||e.key==='ArrowRight'){e.preventDefault();angle=Math.max(18,Math.min(75,angle+(e.key==='ArrowRight'?5:-5)));schedule(view);}});
  }
  function addGameplayReadouts(){
    document.querySelectorAll('figure[data-gameplay]').forEach(function(fig){
      var body=fig.querySelector('.mp');if(!body)return;
      var n=+fig.dataset.buildStage;
      if(n===8){
        var bar=el('div',{class:'mb-controls mb-final-save'},body);
        button(bar,'Save world',save);button(bar,'Restore saved world',load);
        el('span',{class:'mb-save-message mb-status',role:'status',text:'Your world can be saved in this browser.'},bar);
      }
      var readout=metrics(body);readout.dataset.gameStage=n;
    });
  }
  function updateGameplayReadouts(){
    var snapshot=Game.snapshot();
    document.querySelectorAll('.mb-metrics[data-game-stage]').forEach(function(node){
      var n=+node.dataset.gameStage,session=snapshot.sessions.find(function(s){return s.id===node.closest('figure').id;});
      if(n===4)setMetrics(node,[['0.6 × 1.8','player body'],['Gravity','and collision'],[session&&session.locked?'Pending':'Ready','movement']]);
      if(n===5)setMetrics(node,[[snapshot.ticks.toLocaleString(),'simulation ticks'],['20 Hz','game actions'],[snapshot.inventory.cobblestone,'cobblestone']]);
      if(n===6)setMetrics(node,[[stage>=6?'14':'—','torch emission'],[snapshot.light+' / 15','other chamber'],[snapshot.inventory.torch,'torches available']]);
      if(n===8)setMetrics(node,[[snapshot.authority.accepted,'accepted edits'],[snapshot.authority.rejected,'refused edits'],['Local','single-player authority']]);
    });
  }
  // A phrase in the text can do what a figure's button does: data-go is a build step, or a name in links.
  document.addEventListener('click',function(e){
    var a=e.target.closest&&e.target.closest('a.act[data-go]');if(!a)return;
    var go=a.dataset.go;if(links[go])links[go]();else if(+go)advance(+go);
  });
  function init(){
    document.querySelectorAll('figure[data-build-stage]:not([data-gameplay])').forEach(paintView);
    addGameplayReadouts();
    document.addEventListener('minecraft:world-changed',function(){dirty=true;schedule();});
    document.addEventListener('minecraft:tick',updateGameplayReadouts);
    document.addEventListener('minecraft:authority',updateGameplayReadouts);
    new MutationObserver(schedule).observe(document.documentElement,{attributes:true,attributeFilter:['data-theme']});
    schedule();
  }
  if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',init);else init();
})(typeof window!=='undefined'?window:globalThis);
