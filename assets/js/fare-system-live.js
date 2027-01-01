/* Local what-if controls. The published snapshot remains readable without JS. */
(function(root){
 'use strict';
 const A=typeof module!=='undefined'&&module.exports?require('./fare-anomaly.js'):root.FareAnomaly;
 function derive(payload,{policy='any',evidence='fresh'}={}){
  if(!['any','matched'].includes(policy)||!['fresh','single','stale','missing'].includes(evidence))throw new RangeError('Unknown comparison or evidence scenario.');
  const d=payload.data,m={...payload.model,policy,evidenceMode:evidence};
  m.positionUnder=d.cells.filter(r=>(r.own-(policy==='matched'?r.standard:r.basic))*100>r.own).length;
  let checks=d.anomaly.checks.map(r=>({...r,scope:d.anomaly.scope,observedAt:Date.parse(r.time)}));
  if(evidence==='single')checks=checks.slice(-1);
  if(evidence==='stale')checks=checks.map(r=>({...r,observedAt:r.observedAt-3600000,time:new Date(r.observedAt-3600000).toISOString()}));
  if(evidence==='missing')checks=checks.map((r,i)=>i===checks.length-1?{...r,amount:null,valid:false}:r);
  m.activeChecks=checks;
  m.selectedAnomaly={...m.selectedAnomaly,decision:A.assess(m.selectedAnomaly.prediction,checks,{now:Date.parse(d.anomaly.snapshot),scope:d.anomaly.scope})};
  return m;
 }
 if(typeof module!=='undefined'&&module.exports){module.exports={derive};return;}
 const market=document.getElementById('fs-compare'),detail=document.getElementById('fs-product');
 // Phrases in the text that work a figure. One pressed before the data arrives is kept and played when it does.
 const go={},waiting={};
 document.addEventListener('click',e=>{
  const a=e.target.closest&&e.target.closest('a.act[href^="#fs-"]');
  if(!a||e.metaKey||e.ctrlKey||e.shiftKey||e.altKey)return;
  const id=a.getAttribute('href').slice(1),fig=document.getElementById(id);
  if(!fig)return;
  e.preventDefault();
  if(go[id])go[id](a.dataset);else waiting[id]=a.dataset;
  const r=fig.getBoundingClientRect();
  if(r.top<0||r.bottom>root.innerHeight)fig.scrollIntoView({behavior:root.matchMedia('(prefers-reduced-motion: reduce)').matches?'auto':'smooth',block:'start'});
 });
 // The opening question: our fare stays where it is, and the reader picks the fare to hold it against.
 function ask(fig){
  if(!fig)return;
  const OURS=240,RIVALS=[['discount',220,'Their discount economy'],['regular',270,'Their regular economy']],LOW=206,HIGH=284,at=v=>(v-LOW)/(HIGH-LOW)*100,body=fig.querySelector('.fs-ask-body');
  const el=(tag,cls,text)=>{const n=document.createElement(tag);n.className=cls;if(text)n.textContent=text;return n;};
  const big=el('p','q-num','Are we cheaper?'),say=el('p','q-say','Tap one of their fares to hold ours against it.'),line=el('div','fs-ask-line'),gap=el('span','fs-ask-gap'),seen=new Set();
  const answer=el('div','fs-ask-answer');answer.setAttribute('role','status');answer.append(big,say);
  const tag=(node,v,name)=>{node.style.left=at(v)+'%';node.append(el('b','','$'+v),el('small','',name));return node;};
  line.append(gap,tag(el('div','fs-ask-ours'),OURS,'Our economy'));
  const buttons=RIVALS.map(([key,fare,name])=>{const b=tag(el('button','fs-ask-rival'),fare,name);b.type='button';b.setAttribute('aria-pressed','false');b.addEventListener('click',()=>pick(key));line.append(b);return b;});
  function pick(key){
   const i=RIVALS.findIndex(r=>r[0]===key);if(i<0)return;
   const fare=RIVALS[i][1],ours=at(OURS),theirs=at(fare);seen.add(key);
   buttons.forEach((b,k)=>b.setAttribute('aria-pressed',String(k===i)));
   gap.style.left=Math.min(ours,theirs)+'%';gap.style.width=Math.abs(ours-theirs)+'%';gap.dataset.side=fare<OURS?'over':'under';
   big.textContent=fare<OURS?'No. We cost $'+(OURS-fare)+' more.':'Yes. We cost $'+(fare-OURS)+' less.';
   say.textContent=(fare<OURS?'That is against the cheapest economy seat they sell.':'That is against the same kind of ticket as ours.')+(seen.size<2?' Now tap their other fare.':' Both answers are right, and no price moved.');
  }
  body.append(answer,line);
  go[fig.id]=data=>pick(data.fare);
 }
 ask(document.getElementById('fs-ask'));
 if(!market||!detail)return;
 const state={policy:'any',evidence:'fresh'},D=root.FareDashboard;
 fetch(market.dataset.workspace).then(r=>{if(!r.ok)throw Error('Snapshot unavailable');return r.json();}).then(payload=>{
  function controls(fig,key,label,choices,render){
   const bar=document.createElement('div');bar.className='fs-interaction';
   const title=document.createElement('span');title.className='fs-control-label';title.textContent=label;bar.append(title);
   const group=document.createElement('div');group.className='fs-switch';group.setAttribute('role','group');group.setAttribute('aria-label',label);bar.append(group);
   const status=document.createElement('span');status.className='fs-live-status visually-hidden';status.setAttribute('role','status');status.setAttribute('aria-live','polite');
   const content=fig.querySelector('.fs-technical');
   for(const [value,text] of choices){
    const button=document.createElement('button');button.type='button';button.dataset[key]=value;button.textContent=text;group.append(button);
    button.addEventListener('click',()=>{state[key]=value;draw();});
   }
   fig.insertBefore(bar,content);fig.insertBefore(status,fig.querySelector('figcaption'));
   function draw(){
    const model=derive(payload,state);
    for(const b of group.children)b.setAttribute('aria-pressed',String(b.dataset[key]===state[key]));
    content.innerHTML=render(payload.data,model);
    fig.dataset.interactive='ready';fig.dataset[key]=state[key];
    status.textContent=key==='policy'?(state.policy==='matched'?'Same product: our fare is $30 lower. The discount monitor keeps its own reference.':'Lowest available: our fare is $20 higher.'):
      ({fresh:'Three fresh checks: confirmed price cut.',single:'One fresh check: waiting for confirmation.',stale:'Stale quote: current price unknown; alert held.',missing:'Missing source: current price unknown; alert held.'}[state.evidence]);
   }
   draw();
   go[fig.id]=data=>{if(choices.some(c=>c[0]===data[key])){state[key]=data[key];draw();}};
   if(waiting[fig.id])go[fig.id](waiting[fig.id]);
  }
  controls(market,'policy','Compare products',[['any','Lowest available'],['matched','Same product']],D.overview);
  controls(detail,'evidence','Test the evidence',[['fresh','3 fresh checks'],['single','1 fresh check'],['stale','Stale quote'],['missing','Missing source']],D.investigation);
  root.FareWorkspace={get state(){return {...state};},get model(){return derive(payload,state);}};
 }).catch(()=>{ /* The complete static figures remain available. */ });
})(typeof window!=='undefined'?window:globalThis);
