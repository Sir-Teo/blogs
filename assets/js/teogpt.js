/* Ten archived observations per story. Selection changes the displayed record only. */
(() => {
  'use strict';
  const zh = document.documentElement.lang.startsWith('zh');
  const t = (en, cn) => zh ? cn : en;
  const {stories, grid} = window.TeoStory;
  const el = (p,tag,cls,txt) => {
    const e=document.createElement(tag);
    if(cls) e.className=cls;
    if(txt!=null) e.textContent=txt;
    p.append(e);
    return e;
  };
  const tabs = (p, label, entries, select) => {
    const bar=el(p,'div','q-tabs');
    bar.setAttribute('role','group');bar.setAttribute('aria-label',label);
    const buttons=Object.entries(entries).map(([k,s])=>{
      const b=el(bar,'button','',s);b.type='button';
      b.onclick=()=>select(k);return [k,b];
    });
    return k=>buttons.forEach(([key,b])=>b.setAttribute('aria-pressed', String(k===key)));
  };
  const art = () => {
    let ticks='';
    for(let i=0;i<60;i++) {
      const heavy=i%5===0, r=heavy?52:56;
      ticks+='<path transform="rotate('+(i*6)+')" d="M0 -'+r+'V-62" stroke="'+(i<47?'currentColor':'#d8d5d0')+'" stroke-width="'+(heavy?2.7:1.65)+'"/>';
    }
    return `<svg viewBox="0 0 610 156" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
      <g class="tg-person" transform="translate(8 10)">
        <path d="M10 128H143M18 128C21 100 32 92 49 85L57 79M82 89L110 112L129 108L134 118L108 126L71 112" />
        <path d="M33 128L39 111M45 94L60 111L71 101L83 106L80 89L70 85M59 80Q66 95 80 89M53 87L60 101L68 95M54 83L58 66"/>
        <path d="M58 69Q49 68 49 59C48 52 54 50 59 56L61 46Q75 49 86 40L90 53L96 62Q98 65 91 66Q90 81 81 81L71 77L70 85"/>
        <g fill="currentColor"><path d="M57 69Q43 70 39 60Q28 55 35 45Q28 32 43 30Q45 16 60 21Q70 10 81 21Q96 18 97 31Q99 39 85 41Q73 48 61 45L59 56C48 45 44 64 57 69Z"/>
        <circle cx="84" cy="56" r="1.5"/></g>
        <path d="M82 49Q86 48 88 51M83 71Q86 73 90 71M52 59L55 61M25 116L26 109M45 119L50 128"/>
        <path d="M74 122H116L122 90H149L140 128H74Z" fill="white"/><path d="M119 128L129 90M75 122H114"/><circle cx="134" cy="109" r="2.6"/>
        <path d="M110 43L120 34M113 54L130 52M110 65L120 71" stroke-width="1.65"/>
      </g>
      <g class="tg-person"><path class="tg-thread" d="M172 77C195 77 195 51 211 51C225 51 223 77 236 77" stroke-dasharray="2.5 5"/><path d="M180 71L171 77L180 83"/></g>
      <g class="tg-sheet"><path class="tg-thread" d="M374 77C387 77 385 51 399 51C415 51 415 77 438 77" stroke-dasharray="2.5 5"/><path d="M430 71L439 77L430 83"/></g>
      <g transform="translate(305 77)" class="tg-clock">
        <circle r="45" stroke-width="1.2" stroke="#e5e3de"/>
        <circle r="45" stroke-dasharray="221.48 282.75" transform="rotate(-90)" stroke-width="2.6"/>
        ${ticks}
        <g text-anchor="middle" fill="currentColor" stroke="none">
          <text y="7" font-family="Newsreader,Georgia,serif" font-size="48">47</text>
          <text y="25" font-size="13">${t('minutes','分钟')}</text>
        </g>
      </g>
      <g class="tg-sheet" transform="translate(455 10)">
        <path d="M21 18H109L129 39V121H21Z" fill="white"/><path d="M109 18V39H129"/>
        <path d="M32 47H117V108H32Z M32 61H117M32 77H117M32 92H117M59 47V108M91 47V108" stroke-width="1.5"/>
        <path d="M31 46H118V61H31Z M60 77H91V92H60Z" fill="currentColor" opacity=".17" stroke="none"/>
        <path d="M59 77H91V92H59Z" stroke-width="2.8"/><path d="M38 69H49M65 69H80M99 69H108M38 84H45M38 100H50M67 100H82M97 100H106M34 32H48M53 32H75" />
        <path d="M85 87L93 115L99 107L107 121L114 117L106 103L117 102Z" fill="white" stroke-width="2.4"/>
        <path d="M75 81L70 77M84 76V70M93 80L99 75" stroke-width="1.5"/>
        <path d="M11 29V131H119" stroke-width="1.5"/>
      </g>
    </svg>`;
  };
  function lunch(p) {
    let model='glm', index=2;
    const header=el(p,'div','tg-top');
    el(header,'span','tg-question',t('Who spent the time?','谁花了这段时间？'));
    const choose=tabs(header,t('Model','模型'),{glm:'GLM 5.3 Flash',inkling:'Inkling 2 Small'},k=>{model=k;show()});
    const drawing=el(p,'div','tg-drawing');
    drawing.innerHTML=art();
    const names=el(drawing,'div','tg-names');
    el(names,'span','tg-person',t('Me','我'));
    el(names,'span','tg-sheet',t('My spreadsheet','我的表格'));
    const copy=el(p,'div','tg-quote');
    copy.lang='en';copy.setAttribute('aria-live','polite');
    const slide=el(p,'div','tg-scrub');
    const input=el(slide,'input'); input.type='range';input.min=0;input.max=4;input.step=1;
    input.setAttribute('aria-label',t('Training update','训练步数'));
    const ticks=el(slide,'div','tg-ticks');
    const marks=Array.from({length:5},(_,i)=>{
      const btn=el(ticks,'button');btn.type='button';btn.onclick=()=>{index=i;show()};return btn;
    });
    input.oninput=()=>{index=+input.value;show()};
    const footer=el(p,'div','tg-bottom');
    const note=el(footer,'span','q-label');
    const back=el(footer,'button','q-btn',t('← Earlier','← 上一稿')),forward=el(footer,'button','q-go');
    back.type=forward.type='button';
    back.onclick=()=>{index=Math.max(0,index-1);show()};
    forward.onclick=()=>{index=(index+1)%5;show()};
    function show(){
      const rows=stories.lunch.runs[model], rec=rows[index], value=rec.text;
      const who=value.startsWith('My spreadsheet')?'sheet':'person';
      p.dataset.actor=who;
      input.value=index;
      input.setAttribute('aria-valuetext',t('Update ','第 ')+rec.step+t('',' 步'));
      slide.style.setProperty('--pc',index*25+'%');
      choose(model);
      marks.forEach((v,i)=>{
        v.textContent=rows[i].step;
        v.setAttribute('aria-label',t('Update ','第 ')+rows[i].step+t('',' 步'));
        v.setAttribute('aria-pressed',String(i===index));
      });
      copy.replaceChildren();
      const split=value.indexOf(' minutes')+8;
      el(copy,'mark','',value.slice(0,split));
      copy.append(value.slice(split));
      note.textContent=t('Update '+rec.step,'第 '+rec.step+' 步');
      back.disabled=index===0;
      forward.textContent=index<4?t('Next draft →','下一稿 →'):t('Start over ↺','回到开头 ↺');
    }
    show();
  }
  function ledger(p){
    let metric='pass', chosen=null;
    const n=grid.glm.slots.length;
    const labels={pass:t('Passed all four','四项全过'),same:t('Same wording','措辞相同'),close:t('Close to notes','贴近原稿')};
    const explain={
      pass:t('One line, the right number, the required phrase and no forbidden word.','只有一行，保留数字和指定短语，避开禁用词。'),
      same:t('Each reply is compared with its own model’s first saved draft.','把每条回复跟同一模型在第一个存档的回复比。'),
      close:t('At least 90% of both texts match in order after removing the required phrase and number.','去掉指定短语和数字后，两段文字各有至少 90% 能按顺序对上。')
    };
    const display=tabs(p,t('Condition','条件'),labels,k=>{metric=k;paint()});
    const desc=el(p,'div','tg-desc');
    const panes=[];
    const runs=[['inkling','Inkling 2 Small'],['glm','GLM 5.3 Flash']];
    for(const [id,name] of runs){
      const row=el(p,'section','tg-matrix tg-'+id);
      const head=el(row,'div','tg-headed');
      el(head,'strong','',name);
      const note=el(head,'span');
      const cells=el(row,'div','tg-panels');
      grid[id].steps.forEach((step,j)=>{
        const block=el(cells,'div','tg-pane');
        const count=el(block,'div','tg-amount');
        const cv=el(block,'canvas');
        cv.setAttribute('role','img');
        el(block,'div','tg-tick',t('Step ','第 ')+step+t('',' 步'));
        const view={id,name,cv,j,count,note,step,cols:19};
        panes.push(view);
        function point(e){
          const rect=cv.getBoundingClientRect(),cols=view.cols,rows=n/cols;
          const x=Math.min(cols-1,Math.max(0,Math.floor((e.clientX-rect.left)/rect.width*cols)));
          const y=Math.min(rows-1,Math.max(0,Math.floor((e.clientY-rect.top)/rect.height*rows)));
          inspect(x+y*cols);
        }
        cv.onpointermove=e=>{if(e.pointerType==='mouse'&&!locked)point(e)};
        cv.onclick=e=>{point(e);locked=true};
      });
    }
    let locked=false;
    const inspectBox=el(p,'div','tg-inspect');
    const prev=el(inspectBox,'button','q-btn','←');
    const out=el(inspectBox,'div','tg-trace');
    const next=el(inspectBox,'button','q-btn','→');
    prev.setAttribute('aria-label',t('Previous request','上一个请求'));
    next.setAttribute('aria-label',t('Next request','下一个请求'));
    const clear=el(inspectBox,'button','tg-reset',t('Clear','清除'));
    const legend={en:'English',zh:'Chinese',chat:'message',request:'request',essay:'essay',blog:'blog',email:'email',bullets:'bullets',prose:'prose',greedy:'greedy',cool:'cool',open:'open',nucleus:'nucleus'};
    const cn={en:'英文',zh:'中文',chat:'短消息',request:'请求',essay:'随笔',blog:'博客',email:'邮件',bullets:'分点',prose:'段落',greedy:'贪心',cool:'低温',open:'开放',nucleus:'核采样'};
    const cat=x=>(zh?cn:legend)[x]||x;
    function inspect(i){
      chosen=i;
      clear.disabled=i===null;
      out.replaceChildren();
      if(i===null){
        el(out,'span','',t('Point to a dot or use the arrows to follow one request.','选一个点，或用左右箭头追踪一个请求。'));
      }else{
        const q=grid.glm.slots[i];
        el(out,'span','',[(i+1)+' / '+n,cat(q.lang),cat(q.genre),cat(q.format),cat(q.policy)].join(' · '));
        const history=el(out,'div','tg-hist');
        for(const [id,name] of runs){
          const v=grid[id].slots[i][metric];
          const h=el(history,'span','tg-'+id);
          h.setAttribute('aria-label',name+' '+v.map(x=>x?t('yes','是'):t('no','否')).join(' '));
          h.append(name.split(' ')[0]+' ');
          v.forEach(y=>el(h,'i',y?'hit':'',y?'✓':'–'));
        }
      }
      panes.forEach(draw);
    }
    const move=dx=>{locked=true;inspect(chosen===null?(dx>0?0:n-1):(chosen+n+dx)%n)};
    prev.onclick=()=>move(-1);next.onclick=()=>move(1);
    clear.onclick=()=>{locked=false;inspect(null)};
    function draw(view){
      const {id,cv,j}=view, w=cv.clientWidth, h=cv.clientHeight;
      if(!w||!h)return;
      const cols=view.cols=w<110?11:19, rows=n/cols;
      const dpr=Math.min(3,Math.max(2,window.devicePixelRatio||1));
      cv.width=Math.round(w*dpr);cv.height=Math.round(h*dpr);
      const ctx=cv.getContext('2d');ctx.scale(cv.width/w,cv.height/h);
      const dx=w/cols,dy=h/rows, r=Math.min(dx,dy)*.372;
      const color=id==='glm'?'#c2500a':'#0155bf';
      grid[id].slots.forEach((s,i)=>{
        const x=(i%cols+.5)*dx,y=(Math.floor(i/cols)+.5)*dy;
        ctx.beginPath();ctx.arc(x,y,r,0,2*Math.PI);
        ctx.fillStyle=s[metric][j]?color:'#dddcd9';
        ctx.globalAlpha=chosen===null||chosen===i?1:.53;ctx.fill();
      });
      ctx.globalAlpha=1;
      if(chosen!==null){
        const x=(chosen%cols+.5)*dx,y=(Math.floor(chosen/cols)+.5)*dy;
        ctx.beginPath();ctx.arc(x,y,r+1,0,2*Math.PI);ctx.lineWidth=2;ctx.strokeStyle='white';ctx.stroke();
        ctx.beginPath();ctx.arc(x,y,r+2,0,2*Math.PI);ctx.lineWidth=1.6;ctx.strokeStyle='#242322';ctx.stroke();
      }
    }
    function paint(){
      display(metric);desc.textContent=explain[metric];
      for(const v of panes){
        const slots=grid[v.id].slots;
        const count=slots.filter(k=>k[metric][v.j]).length;
        const stable=slots.filter(k=>k[metric].every(Boolean)).length;
        v.note.textContent=t(stable+' of '+n+' at all five saves',stable+' / '+n+'，五次都符合');
        v.count.textContent=count;
        v.cv.setAttribute('aria-label',[v.name,v.step,labels[metric],count+' / '+n].join(' · '));
      }
      inspect(chosen);
    }
    const observer=new ResizeObserver(()=>panes.forEach(draw));
    observer.observe(p);
    paint();
  }
  lunch(document.querySelector('#tg-lunch .tg-mount'));
  ledger(document.querySelector('#tg-grid .tg-mount'));
})();
