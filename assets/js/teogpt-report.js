/* Technical report, December 2026. All estimates come from archived observations. */
(() => {
  'use strict';
  const zh = document.documentElement.lang.startsWith('zh');
  const t = (en, cn) => zh ? cn : en;
  const names = {
    balanced: t('Balanced','等权综合'), message: t('Messages','消息'),
    request: t('Requests','请求'), published: t('Blog','博客'),
    essay: t('Essays','随笔'), email: t('Email','邮件')
  };
  const models = ['glm','inkling'];
  const ink = '#172b42', soft = '#506479', rule = '#d7e0e9';
  const blue = '#164fa2', red = '#b4441e', color = {glm:red, inkling:blue};
  const legend = (note='') => `<div class="tr-legend"><span class="tr-model glm"><i></i>GLM 5.3 Flash</span><span class="tr-model inkling"><i></i>Inkling 2 Small</span>${note ? '<span>'+note+'</span>' : ''}</div>`;
  const decoder = {greedy:t('Greedy','贪心'),cool:t('Cool','低温'),nucleus:t('Nucleus','核采样'),open:t('Open','全分布')};
  const fmt = (x,n=3) => x.toFixed(n).replace('-','−');
  const pct = x => (100*x).toFixed(1)+'%';
  const int = x => x.toLocaleString('en-US');
  const sum = a => a.reduce((v,w)=>v+w,0);
  const scale = (lo,hi,left,right) => x => left+(right-left)*(x-lo)/(hi-lo);
  const dot = (m,x,y,r=4,open=false) => {
    const c = color[m], a = `fill="${open?'white':c}" stroke="${c}" stroke-width="1.65"`;
    return m==='inkling' ? `<circle cx="${x}" cy="${y}" r="${r}" ${a}/>` :
      `<path d="M${x} ${y-r*1.22}l${r*1.22} ${r*1.22}l${-r*1.22} ${r*1.22}l${-r*1.22} ${-r*1.22}Z" ${a}/>`;
  };
  const txt = (x,y,s,anchor='start',size=12,c=soft,weight=450,mono=false) =>
    `<text x="${x}" y="${y}" fill="${c}" font-size="${size}" text-anchor="${anchor}" font-weight="${weight}"${mono?' class="tr-mono"':''}>${s}</text>`;
  const line = (x,y,X,Y,c=rule,sw=1,dash='') =>
    `<path d="M${x},${y}L${X},${Y}" stroke="${c}" stroke-width="${sw}" stroke-dasharray="${dash||'none'}" />`;
  const rect = (x,y,w,h,c,opacity=1) =>
    `<rect x="${x}" y="${y}" width="${w}" height="${h}" fill="${c}" fill-opacity="${opacity}"/>`;
  const path = (d,c,sw=1.75) =>
    `<path d="${d}" stroke="${c}" fill="none" stroke-width="${sw}" stroke-linejoin="round" stroke-linecap="round"/>`;
  const svg = (w,h,title,content,interactive=false) =>
    `<svg viewBox="0 0 ${w} ${h}" role="${interactive?'group':'img'}" aria-label="${title}" xmlns="http://www.w3.org/2000/svg">${content}</svg>`;
  const options = (key,labels) => Object.entries(labels).map(([v,label]) =>
    `<button type="button" data-key="${key}" data-value="${v}">${label}</button>`).join('');
  const menu = (key,title,labels) => `<select aria-label="${title}" data-key="${key}">`+
    Object.entries(labels).map(([k,v])=>`<option value="${k}">${v}</option>`).join('')+'</select>';
  function mount(id,title,buttons,state,render) {
    const fig=document.getElementById('tr-'+id);
    const root=fig.querySelector('.tr-graphic');
    root.innerHTML=`<div class="tr-controls"><span class="tr-title">${title}</span><div class="tr-options">${buttons}</div></div><div class="tr-drawing"></div>`;
    const plot=root.lastElementChild;
    let width=0;
    const redraw=()=>{
      root.querySelectorAll('button[data-key]').forEach(el=>{
        el.setAttribute('aria-pressed',state[el.dataset.key]===el.dataset.value);
      });
      width=Math.round(root.clientWidth);
      if (!width) return;
      render(plot,width,state);
      fig.classList.add('ready');
    };
    root.querySelectorAll('[data-key]').forEach(el=>{
      el.addEventListener(el.tagName==='SELECT' ? 'change':'click',()=>{
        state[el.dataset.key]=el.dataset.value||el.value;
        redraw();
      });
    });
    redraw();
    new ResizeObserver(()=>{ if (Math.round(root.clientWidth)!==width) redraw(); }).observe(root);
  }
  function effects(d) {
    mount('effects',t('Answer loss · bits per byte','答案损失 · 比特/字节'),
      options('view',{levels:t('Base to final','初始与最终'),gain:t('Reduction','降幅'),gap:t('Final gap','最终差值')}),
      {view:'levels'},(el,w,{view})=>{
        const small=w<540, narrow=w<360, f=small?11.5:13.2;
        const gap=view==='gap', gain=view==='gain';
        const axis=gap?[-.06,-.04,-.02,0]:gain?[0,.2,.4,.6]:small?[0,.5,1]:[0,.2,.4,.6,.8,1];
        const a=small?(narrow?67:77):106, b=w-(gap?72:small?51:195);
        const x=scale(gap?-.061:0,gap?0:gain?.65:1.06,a,b);
        const step=small?51:53, height=step*6+49;
        const heads=[t('Base','初始'),t('Final','最终'),t('Drop','降幅')];
        let g=rect(0,28,w,step,'#eef3f9');
        g+=txt(5,18,t('Task','任务'),'start',f,soft,560);
        if(gap || small) g+=txt(w-4,18,gap?'Δ BPB':heads[gain?2:1],'end',f,soft,560);
        else heads.forEach((h,j)=>{g+=txt(w-5-(2-j)*61,18,h,'end',12,soft,560);});
        axis.forEach(v=>{
          g+=line(x(v),27,x(v),height-21,v===0?'#a9b7c5':rule,1,v===0?'':'2 3');
          g+=txt(x(v),18,v===0?'0':fmt(v,gap?2:1),'middle',small?10.8:12);
        });
        ['balanced',...d.task_order].forEach((k,i)=>{
          const cy=28+step*(i+.5), data=d.scores[k];
          g+=line(0,cy+step/2,w,cy+step/2,rule,.8);
          g+=txt(5,cy+4,names[k],'start',f,ink,i?500:680);
          if(gap) {
            const v=data.gap.final.value;
            g+=rect(x(v),cy-6,b-x(v),12,blue,i?.69:.96);
            g+=txt(w-4,cy+4,fmt(v,4),'end',f,blue,580,true);
            return;
          }
          models.forEach((m,j)=>{
            const y=cy+(j?9:-9), c=color[m];
            const values=['base','final','gain'].map(p=>data[m][p].value);
            const [base,final,drop]=values;
            g+=`<g><title>${names[k]} · ${m==='glm'?'GLM':'Inkling'}   ${fmt(base,5)} → ${fmt(final,5)} BPB   (−${pct(drop/base)})</title>`;
            if(gain) g+=rect(a,y-4,x(drop)-a,8,c,.75)+dot(m,x(drop),y,3.2);
            else g+=line(x(final),y,x(base),y,c,2.25)+dot(m,x(base),y,3.9,true)+dot(m,x(final),y,4);
            if (small) g+=txt(w-3,y+4,fmt(gain?drop:final),'end',f,c,560,true);
            else values.forEach((v,n)=>{g+=txt(w-5-(2-n)*61,y+4,fmt(v),'end',13,c,(gain?n===2:n===1)?640:430,true);});
            g+='</g>';
          });
        });
        const note=gap?t('Inkling − GLM · negative values favor Inkling','Inkling − GLM · 负值表示 Inkling 损失更低'):
          gain?t('Base − final · larger reductions extend right','初始 − 最终 · 向右表示降幅更大'):t('● Final     ←     ○ Base','● 最终     ←     ○ 初始');
        el.innerHTML=(gap?`<div class="tr-legend">${note}</div>`:legend(note))+
          svg(w,height-15,t('Answer BPB by task','各任务的答案 BPB')+' · '+note,g);
        // The narrow plot only fits one numeric column. Keep exact results available on every device.
        const values=['balanced',...d.task_order].flatMap(k=>models.map(m=>{
          const v=d.scores[k][m];
          return `<tr><th scope="row">${names[k]} · ${m==='glm'?'GLM':'Inkling'}</th><td>${fmt(v.base.value,4)}</td><td>${fmt(v.final.value,4)}</td><td>${pct(v.gain.value/v.base.value)}</td></tr>`;
        })).join('');
        el.insertAdjacentHTML('beforeend',`<details class="tr-numbers tr-estimates"><summary>${t('Show scores and percentage reductions','查看分数和降幅百分比')}</summary>
          <table class="tr-tbl"><thead><tr><th scope="col">${t('Task · model','任务 · 模型')}</th><th scope="col">${heads[0]}</th><th scope="col">${heads[1]}</th><th scope="col">${heads[2]}</th></tr></thead><tbody>${values}</tbody></table></details>`);
      });
  }

  const taskColors=['#275f98','#2a827b','#b04b27','#785692','#aa7b21'];
  function mix(d) {
    const colors=taskColors;
    const modes={rows:t('Answers','答案数'),groups:t('Sources','来源组'),bytes:t('Bytes','字节数')};
    mount('mix',t('Composition by task','各类任务的占比'),
      options('mode',{design:t('Study design','研究设计'),...modes}),{mode:'design'},(el,w,{mode})=>{
        const small=w<520, f=small?11:13, h=211, l=small?7:12;
        const a=w/2-(small?45:100), b=w-a;
        const columns=[['train',mode==='design'?'rows':mode],['validation',mode==='design'?'bytes':mode]];
        let g='';
        const get=(side,k)=>d.counts[columns[side][0]][k][columns[side][1]];
        columns.forEach(([,unit],side)=>{
          const total=get(side,'all');
          const x=side?w-l:l, m=side?b:a, align=side?'end':'start';
          const tag=side?t('Validation','验证集'):t('Training','训练集');
          g+=txt(x,21,tag,align,f+1,ink,620)+txt(x,39,int(total)+' '+modes[unit].toLowerCase(),align,f-.2);
          let y=55;
          d.task_order.forEach((k,i)=>{
            const share=get(side,k)/total, v=h*share, top=55+i*(h/5+4), bottom=top+h/5;
            const c=colors[i], mid=(x+m)*.5;
            g+=`<g><title>${names[k]} · ${tag}   ${int(get(side,k))} / ${int(total)}  (${pct(share)})</title>
              <path fill="${c}" fill-opacity=".60" d="M${x},${y} C${mid},${y} ${mid},${top} ${m},${top} L${m},${bottom} C${mid},${bottom} ${mid},${y+v} ${x},${y+v}Z"/>
              ${rect(side?x:x-l,y,l,v,c)}${rect(side?m:m-4,top,4,h/5,c)}</g>`;
            if(v>28) g+=txt(x+(side?-8:8),y+v/2+4,pct(share),align,f,ink,670);
            y+=v+4;
          });
        });
        g+=txt(w/2,21,t('Score','主指标'),'middle',f+1,ink,620);
        g+=txt(w/2,39,t('20% each','各占 20%'),'middle',f);
        d.task_order.forEach((k,i)=>{
          const y=55+(h/5+4)*i+h/10;
          g+=txt(w/2,y+(small?3:4),names[k],'middle',f+.5,ink,580);
          if(!small) [0,1].forEach(s=>{g+=txt(s?b-11:a+11,y+4,pct(get(s,k)/get(s,'all')),s?'end':'start',12,colors[i],550,true);});
        });
        const labels=[t('Task','任务'),t('Train','训练'),t('Valid.','验证'),t('Test','测试'),t('Weight','权重')];
        const unit=mode==='design'?'rows':mode;
        const rows=d.task_order.map((k,i)=>{
          const cells=['train','validation','heldout'].map(s=>{
            const v=d.counts[s][k][unit];return '<td>'+(v==null?'—':int(v))+'</td>';
          }).join('');
          return `<tr><th scope="row"><i style="color:${colors[i]}"></i>${names[k]}</th>${cells}<td>20%</td></tr>`;
        });
        el.innerHTML=svg(w,289,t('Task proportions relative to equal scoring weights','各类任务占比与等权评分的比较'),g)+
          `<table class="tr-tbl"><thead><tr>${labels.map(u=>'<th scope="col">'+u+'</th>').join('')}</tr></thead><tbody>${rows.join('')}</tbody></table>
           <div class="tr-note">${t('Table units','表中单位')} · ${modes[unit]}${unit==='bytes'?t(' · Offline byte totals unavailable',' · 未统计离线测试集的字节数'):''}</div>`;
      });
  }
  function training(d) {
    const runs=d.dynamics.models;
    mount('training',t('Optimization traces','优化过程'),
      options('metric',{loss25:t('Training loss','训练损失'),grad25:t('Gradient norm','梯度范数')}),
      {metric:'loss25',step:36},(el,w,state)=>{
        const loss=state.metric==='loss25', small=w<540;
        const a=small?32:46, b=w-(small?15:20), x=scale(0,709,a,b);
        const y1=loss?scale(.8,1.8,163,35):scale(8,28,163,35), y2=scale(.30,.67,351,224);
        let g='';
        function panel(top,title,y,vals) {
          g+=txt(1,top,title,'start',small?12:13,ink,620);
          vals.forEach(v=>{
            g+=line(a,y(v),b,y(v))+txt(a-7,y(v)+4,v,'end',11.5);
          });
        }
        panel(18,loss?t('A    Training loss · 25-update mean','A    训练损失 · 25 步滑动平均'):t('A    Gradient norm · 25-update mean','A    梯度范数 · 25 步滑动平均'),y1,loss?[.8,1,1.2,1.4,1.6,1.8]:[8,12,16,20,24,28]);
        panel(210,t('B    Validation BPB · 128 answers','B    验证集 BPB · 128 条答案'),y2,[.3,.4,.5,.6]);
        const ticks=small?[0,200,400,600,709]:[0,100,200,300,400,500,600,709];
        ticks.forEach(n=>{
          for(const [top,bottom] of [[35,163],[224,351]]) {
            g+=line(x(n),top,x(n),bottom,rule,.8,'2 3');
            g+=txt(x(n),bottom+16,n,'middle',11);
          }
        });
        g+=txt((a+b)/2,389,t('Optimizer update','优化器更新步数'),'middle',12,ink,550);
        for (const m of models) {
          const {train,monitor}=runs[m];
          const curve=(data,key,y)=>data.map((u,i)=>(i?'L':'M')+x(u.step).toFixed(2)+','+y(u[key]).toFixed(2)).join('');
          g+=path(curve(train,state.metric,y1),color[m],1.55);
          g+=path(curve(monitor,'bpb',y2),color[m],2);
          monitor.forEach(p=>{
            g+=`<g><title>${m} · ${p.step} / 709 · ${fmt(p.bpb,5)} BPB</title>${dot(m,x(p.step),y2(p.bpb),3.2,true)}</g>`;
          });
        }
        g+='<g class="tr-mark" pointer-events="none"></g>';
        const label=t('Update','步数');
        el.innerHTML=legend(t('Seed 0 · one epoch','种子 0 · 一轮'))+svg(w,396,t('Training and validation by update','训练与验证指标随步数的变化'),g)+
          `<div class="tr-note tr-probe"><b>${label} <output></output></b><input aria-label="${label}" type="range" min="0" max="709" step="1" value="${state.step}"><span></span><div class="tr-reading"></div></div>`;
        const slider=el.querySelector('input');
        function inspect(){
          const n=state.step=Number(slider.value);
          const vals=n<25?[]:models.map(m=>runs[m].train[n-25][state.metric]);
          el.querySelector('output').textContent=n;
          el.querySelector('.tr-probe span').textContent=n<25?t('A · first mean at 25','A · 第 25 步才有均值'):'A · GLM '+fmt(vals[0])+'   /   Inkling '+fmt(vals[1]);
          const score=models.map(m=>runs[m].monitor.find(p=>p.step===n));
          const metric=p=>p?fmt(p.bpb,4):'—';
          const note=score.some(Boolean)?'B · GLM '+metric(score[0])+'  /  Inkling '+metric(score[1])+' BPB':
            t('B · No validation measurement at this step','B · 此步没有验证记录');
          el.querySelector('.tr-reading').textContent=note;
          slider.setAttribute('aria-valuetext',n+' · '+el.querySelector('.tr-probe span').textContent+' · '+note);
          let mark=line(x(n),33,x(n),163,ink,1,'3 3')+line(x(n),224,x(n),351,ink,1,'3 3');
          models.forEach((m,i)=>{
            if(n>=25) mark+=dot(m,x(n),y1(vals[i]),4);
            const p=runs[m].monitor.find(v=>v.step===n);
            if(p) mark+=dot(m,x(n),y2(p.bpb),3.8);
          });
          const left=Math.min(x(n)+7,b-30);
          mark+=rect(left-3,231,32,18,'#edf3f9')+txt(left+13,244,n,'middle',12,ink,580,true);
          el.querySelector('.tr-mark').innerHTML=mark;
        }
        const choose=e=>{
          const r=el.querySelector('svg').getBoundingClientRect();
          const at=Math.round(scale(a,b,0,709)((e.clientX-r.left)*w/r.width));
          const inValidation=(e.clientY-r.top)*396/r.height>=210;
          slider.value=inValidation ? models.flatMap(m=>runs[m].monitor.map(p=>p.step))
            .reduce((u,v)=>Math.abs(u-at)<=Math.abs(v-at)?u:v) : at;
          inspect();
        };
        el.querySelector('svg').addEventListener('click',choose);
        slider.oninput=inspect;
        inspect();
      });
  }

  function uncertainty(d) {
    const methods={primary:t('Equal tasks','任务等权'),groups:t('Equal groups','来源组等权'),row:t('Equal answers','答案等权'),
      byte:t('Pooled bytes','字节加权'),training_task_mix:t('Training mix','训练集占比'),without:t('Omit email','去除邮件')};
    mount('uncertainty',t('Paired gap · Inkling − GLM','配对差值 · Inkling − GLM'),
      options('phase',{final:t('Final','最终'),base:t('Base','初始'),gain:t('Reduction','降幅')}),
      {phase:'final'},(el,w,{phase})=>{
        const s=d.scores.balanced.gap[phase], hist=d.histograms[phase];
        const small=w<540, f=small?11:12.5, a=small?89:139, b=w-(small?60:90);
        const low=phase==='final'?-.04:-.15, x=scale(low,0,a,b);
        const y=scale(0,Math.max(...hist.counts),166,55);
        const ticks=phase==='final'?[-.04,-.03,-.02,-.01,0]:[-.15,-.10,-.05,0];
        let g=txt(1,21,t('A    Bootstrap distribution','A    自助法分布'),'start',f+.6,ink,620);
        g+=txt(1,57,t('Draws','重采样次数'),'start',f);
        for(const v of [0,200,400]){
          g+=line(a,y(v),b,y(v),rule,.8)+txt(a-8,y(v)+4,v,'end',f);
        }
        for(const v of ticks) {
          g+=line(x(v),43,x(v),365,v===0?'#8fa1b3':rule,v===0?1.2:1,v===0?'':'3 4');
          g+=txt(x(v),184,v?fmt(v,2):0,'middle',small?10.3:12);
        }
        g+=rect(x(s.lo),43,x(s.hi)-x(s.lo),123,'#dfebf7');
        hist.counts.forEach((v,i)=>{
          const l=hist.edges[i],r=hist.edges[i+1];
          const fill=(l+r)/2<s.lo || (l+r)/2>s.hi ? '#a9bfd7':blue;
          g+=`<g><title>${fmt(l,5)} → ${fmt(r,5)} BPB  ·  ${int(v)} / 10,000</title>${rect(x(l),y(v),x(r)-x(l)-.22,166-y(v),fill,.92)}</g>`;
        });
        g+=line(x(s.value),41,x(s.value),166,red,2);
        g+=txt(x(s.value),36,fmt(s.value,4),'middle',f+.4,red,650,true);
        g+=txt(1,209,t('B    Weighting rule','B    加权方式'),'start',f+.6,ink,620);
        g+=txt(w-1,209,'Δ BPB','end',f,soft,550);
        Object.keys(methods).forEach((k,i)=>{
          const v=k==='without'?d.email.without[phase]:d.weighting[k].gap[phase];
          const cy=229+i*25, c=i?blue:red;
          g+=txt(1,cy+4,methods[k],'start',f,ink,i===0?630:480);
          g+=line(x(v),cy,b,cy,c,2.4)+rect(x(v)-3.7,cy-3.7,7.4,7.4,c);
          g+=txt(w-1,cy+4,fmt(v,4),'end',f,c,540,true);
        });
        if(!small) g+=line(x(s.value),217,x(s.value),366,red,1,'3 3');
        const ci=`95% ${t('interval','区间')}  [${fmt(s.lo,4)}, ${fmt(s.hi,4)}]`;
        const key=phase==='gain'?t('Negative · larger reduction for GLM','负值 · GLM 降幅更大'):t('Negative · lower loss for Inkling','负值 · Inkling 损失更低');
        const details=Object.entries(methods).map(([k,v])=>v+' '+fmt(k==='without'?d.email.without[phase]:d.weighting[k].gap[phase],4)).join(', ');
        el.innerHTML=`<div class="tr-legend"><b>${ci}</b><span>${key}</span></div>`+svg(w,369,ci+' BPB · '+key+' · '+details,g)+
          `<div class="tr-note">${t('Range after omitting one source group','去除任意一组后的范围')}  <b>${fmt(s.loo_min,4)} … ${fmt(s.loo_max,4)} BPB</b></div>`;
      });
  }
  function stability(grid) {
    const measures=[
      ['pass',t('A    Four checks passed','A    通过全部四项检查')],
      ['same',t('B    Identical to first reply','B    与首次回复完全相同')],
      ['close',t('C    Close restatement','C    近似复述')]
    ];
    const filters=menu('lang',t('Language','语言'),{all:t('Both languages','两种语言'),en:t('English','英文'),zh:t('Chinese','中文')})+
      menu('policy',t('Decoding policy','解码策略'),{all:t('All policies','全部策略'),...decoder});
    mount('stability',t('Matched first draws','配对的首次采样'),filters,{lang:'all',policy:'all'},(el,w,state)=>{
      const sel=row=>(state.lang==='all'||row.lang===state.lang)&&(state.policy==='all'||row.policy===state.policy);
      const keep=grid.glm.slots.map((s,i)=>sel(s)?i:-1).filter(i=>i>=0), n=keep.length;
      const stack=w<665, pw=stack?w:(w-32)/3, ph=stack?194:232;
      let g='';
      measures.forEach(([key,label],idx)=>{
        const series=models.map(m=>grid[m].steps.map((step,j)=>({
          step, k:sum(keep.map(i=>grid[m].slots[i][key][j]))
        })));
        const vals=series.flat().map(p=>p.k/n);
        const low=idx===0?Math.min(.9,Math.floor(Math.min(...vals)*10)/10):0;
        const high=idx===2?Math.max(.3,Math.ceil(Math.max(...vals)*10)/10):1;
        const left=stack?43:39, right=pw-14;
        const x=scale(36,275,left,right), y=scale(low,high,ph-43,35);
        let p=txt(1,18,label,'start',stack?12.5:13,ink,620);
        for (const val of [low,(low+high)/2,high]) {
          p+=line(left,y(val),right,y(val))+txt(left-6,y(val)+4,Math.round(val*100)+'%','end',11);
        }
        for(const tick of [36,100,200,275]){
          p+=line(x(tick),35,x(tick),ph-43,rule,.85,'2 4');
          p+=txt(x(tick),ph-26,tick,'middle',11);
        }
        models.forEach((m,i)=>{
          const v=series[i];
          p+=path(v.map((u,j)=>(j?'L':'M')+x(u.step)+','+y(u.k/n)).join(''),color[m],2);
          v.forEach(u=>{p+=`<g><title>${m} · ${u.step} · ${u.k} / ${n} (${pct(u.k/n)})</title>${dot(m,x(u.step),y(u.k/n),3.35,i===1)}</g>`;});
        });
        p+=txt((left+right)/2,ph-6,t('Update','更新步数'),'middle',11.5);
        g+=`<g transform="translate(${stack?0:idx*(pw+16)},${stack?idx*ph:0})">${p}</g>`;
      });
      const table=models.map(m=>{
        const rows=grid[m].steps.map((step,j)=>{
          const counts=measures.map(([key])=>sum(keep.map(i=>grid[m].slots[i][key][j])));
          return `<tr><th scope="row" style="color:${color[m]}">${m==='glm'?'GLM':'Inkling'} · ${step}</th>${counts.map(u=>'<td>'+u+'</td>').join('')}</tr>`;
        });return rows.join('');
      }).join('');
      const allPass=keep.filter(i=>models.every(m=>grid[m].slots[i].pass.every(Boolean))).length;
      const note=t(n+' conditions per checkpoint','每个检查点 '+n+' 种条件');
      el.innerHTML=legend(note)+svg(w,stack?ph*3:ph,note+' · '+measures.map(m=>m[1]).join(' / '),g)+
        `<div class="tr-note"><b>${allPass} / ${n} ${t('passed at all ten checkpoints','在十个检查点都通过了四项检查')}</b></div>
         <div class="tr-note tr-sample-note">${t('Policy subsets include different requests. Counts describe the selected subset only.','各解码策略包含的请求不同，计数只针对所选子集。')}</div>
         <details class="tr-numbers"><summary>${t('Show counts at each update','查看各步的实际条数')}</summary><table class="tr-tbl"><thead><tr><th>${t('Model · update','模型 · 步数')}</th><th>A</th><th>B</th><th>C</th></tr></thead><tbody>${table}</tbody></table></details>`;
    });
  }

  function variation(q) {
    const across=t('Across saves','跨检查点'), within=t('Within saves','检查点内');
    const policies=['cool','nucleus','open'];
    const columns=['en','zh'].flatMap(lang=>policies.map(key=>({lang,key,values:q[lang][key]})));
    const pairs=Object.keys(columns[0].values);
    const keyName={same_minus_within:t('Excess','差值'),same_draw:across,within_endpoints:within};
    const shade=(v,top)=>{
      if(v<0) return '#f3c6a7';
      const f=Math.min(1,v/top);
      const rgb=[239,246,251].map((c,i)=>Math.round(c+([16,62,132][i]-c)*f));
      return 'rgb('+rgb.join(',')+')';
    };
    mount('variation',t('GLM · trigram distance','GLM · 三字符片段距离'),options('view',keyName),
      {view:'same_minus_within',index:0},(el,w,state)=>{
        const small=w<560, tiny=w<355;
        const a=small?(tiny?53:65):102, gap=small?4:12, cw=(w-a-gap)/6, rh=31;
        const cx=j=>a+j*cw+(j>=3?gap:0), top=65;
        const excess=state.view==='same_minus_within';
        const limit=excess ? .11 : 1;
        const f=small?(tiny?9.5:11):13;
        const label=t(tiny?'Steps':'Save pair','检查点对');
        let g=txt(0,51,label,'start',small?10:12,ink,570);
        [t('English','英文'),t('Chinese','中文')].forEach((lang,j)=>{
          const l=cx(j*3);
          g+=txt(l+cw*1.5,20,lang,'middle',13,ink,620)+line(l,29,l+3*cw-1,29,ink,1.2);
        });
        const read=[];
        columns.forEach(({lang,key,values},j)=>{
          const x=cx(j), dec=decoder[key];
          g+=txt(x+cw/2,51,tiny && key==='nucleus'?t('Nucl.','核采样'):dec,'middle',small?(tiny?9:10.5):12,soft,550);
          pairs.forEach((p,i)=>{
            const u=values[p], v=u[state.view], y=top+i*rh, index=6*i+j;
            const id=p.replace('-','–'), desc=(lang==='en'?t('English','英文'):t('Chinese','中文'))+' · '+dec+' · '+id;
            if(j===0) g+=txt(1,y+rh/2+4,id,'start',f,soft,480,true);
            const text=fmt(v,v<0?4:3).replace(/^(−?)0\./,(match,sign)=>small?sign+'.':match);
            read[index]={u,desc,key};
            g+=`<g role="button" tabindex="${index===state.index?0:-1}" data-cell="${index}" aria-label="${desc} · ${keyName[state.view]} ${fmt(v,5)}">
              ${rect(x+1,y+1,cw-2,rh-2,shade(v,limit))}
              ${txt(x+cw/2,y+rh/2+4,text,'middle',f,v/limit>.596?'white':v<0?'#7f3016':'#061528',510,true)}
              </g>`;
          });
        });
        const y=top+rh*10+8;
        g+=line(0,y,w,y,ink)+txt(0,y+21,t('Mean','均值'),'start',f,ink,650);
        columns.forEach(({values},j)=>{
          const mean=sum(pairs.map(p=>values[p][state.view]))/10;
          g+=txt(cx(j)+cw/2,y+21,fmt(mean).replace(/^0\./,small?'.':'0.'),'middle',f,ink,600,true);
        });
        const note=t('Select a cell for the paired distances','选择格子查看两项距离');
        const ramp=Array.from({length:32},(_,i)=>`<i style="background:${shade(limit*i/31,limit)}"></i>`).join('');
        el.innerHTML=`<div class="tr-legend"><span>0 <span class="tr-ramp">${ramp}</span> ${fmt(limit,2)}</span>${excess?'<span><i style="background:#f3c6a7"></i>'+t('Negative','负值')+'</span>':''}<span>${note}</span></div>`+
          svg(w,y+32,label+' · '+keyName[state.view],g,true)+'<div class="tr-note tr-probe" aria-live="polite"></div>';
        const cells=el.querySelectorAll('[data-cell]');
        const show=i=>{
          if(i<0 || i>=60)return;
          const {desc,u,key}=read[i], settings=q.settings[key];
          const active=el.querySelector('[aria-pressed="true"]');
          if(active){active.setAttribute('aria-pressed','false');active.setAttribute('tabindex','-1');}
          const cell=el.querySelector('[data-cell="'+i+'"]');
          cell.setAttribute('aria-pressed','true');cell.setAttribute('tabindex','0');state.index=i;
          el.querySelector('.tr-probe').innerHTML=`<b>${desc}</b> T = ${settings.temperature} · top-p = ${settings.top_p}
            <span>${fmt(u.same_draw,5)} − ${fmt(u.within_endpoints,5)} ≈ ${fmt(u.same_minus_within,5)}</span>`;
        };
        cells.forEach(cell=>{
          const i=+cell.dataset.cell;
          cell.onclick=()=>{show(i);cell.focus({preventScroll:true});};
          cell.onkeydown=e=>{
            const inc={ArrowLeft:-1,ArrowRight:1,ArrowDown:6,ArrowUp:-6,Enter:0,' ':0}[e.key];
            if (inc==null) return;
            e.preventDefault();
            if(i+inc<0||i+inc>=60) return;
            show(i+inc);el.querySelector('[data-cell="'+state.index+'"]').focus();
          };
        });
        show(state.index);
      });
  }

  function mask(d) {
    const views={mean:t('Mean weight','平均权重'),pooled:t('Token count','按 token 数')};
    const parts={train:t('Train','训练集'),validation:t('Validation','验证集')};
    mount('mask',t('Supervised positions','监督位置'),options('mode',views)+menu('split',t('Partition','数据划分'),parts),
      {mode:'mean',split:'train'},(el,w,{mode,split})=>{
        const small=w<530, f=small?11.5:13, a=small?50:90, b=w-2;
        const mark='#e6b565', tx=t('Answer','答案'), framing=t('Template','模板');
        const head=[t('Tokens','Token 数'),'GLM','Inkling'];
        const rows=[
          [t('Rendered sequence','渲染后序列'),'rendered_tokens'],
          [t('Supervised','参与监督'),'supervised'],
          [t('Answer only','仅答案'),'answer_tokens'],
          [t('Template only','仅模板'),'markers']
        ];
        let g='';
        const tab=rows.map(([name,key])=>{
          const numbers=models.map(m=>{
            const info=d.rendering[m][split];
            return key==='markers'?info.supervised-info.answer_tokens:info[key];
          });
          return `<tr><th scope="row">${name}</th>${numbers.map(n=>'<td>'+int(n)+'</td>').join('')}</tr>`;
        });
        models.forEach((m,i)=>{
          const r=d.rendering[m][split];
          const share=mode==='mean'?r.mean_marker_weight:1-r.answer_tokens/r.supervised;
          const y=12+49*i, x=a+share*(b-a);
          g+=txt(0,y+21,m==='glm'?'GLM':'Inkling','start',f,ink,600);
          g+=rect(a,y,x-a,34,mark)+rect(x,y,b-x,34,color[m],.95);
          const smallMark=x-a<43;
          g+=txt(smallMark?x+5:(a+x)/2,y+21,(smallMark?'← ':'')+pct(share),smallMark?'start':'middle',f,smallMark?'white':ink,620);
          g+=txt((x+b)/2,y+21,pct(1-share),'middle',f,'white',600);
        });
        const unit=parts[split]+' · '+int(d.rendering.glm[split].rows)+' '+t('examples','条样本');
        el.innerHTML=`<div class="tr-legend"><span><i style="color:${mark}"></i>${framing}</span><span><i style="color:${red}"></i><i style="color:${blue}"></i>${tx}</span><span>${unit}</span></div>`+
          svg(w,100,unit+' · '+views[mode],g)+
          `<table class="tr-tbl"><thead><tr>${head.map(v=>'<th>'+v+'</th>').join('')}</tr></thead><tbody>${tab.join('')}</tbody></table>`;
      });
  }

  function historyPlot(d) {
    const runs=d.trajectories, colors=[red,blue,'#79549c','#16716b'];
    const titles=['GLM · 0','Inkling · 0','GLM · 17','GLM · 42'];
    const clock=t('Elapsed hours','累计小时'), steps=t('Updates','更新步数');
    mount('history-plot',t('Run history · model and shuffle','运行记录 · 模型与洗牌种子'),
      options('mode',{time:clock,steps:t('Save schedule','保存进度')}),
      {mode:'time'},(el,w,{mode})=>{
        const small=w<520, f=small?11:13, a=small?35:50,b=w-15;
        const x=scale(0,40,a,b), y=scale(0,709,227,22);
        const stepx=scale(0,709,small?77:112,b);
        let g='';
        if(mode==='time') {
          for(const v of [0,200,400,600,709]) {
            g+=line(a,y(v),b,y(v),rule)+txt(a-7,y(v)+4,v,'end',11);
          }
          for(let n=0;n<=40;n+=small?10:5) {
            g+=line(x(n),22,x(n),227,rule,.85,'3 4')+txt(x(n),245,n,'middle',11);
          }
          g+=txt(0,12,steps,'start',11.5,soft,560)+txt((a+b)/2,263,clock,'middle',12,ink,560);
        } else {
          for (const n of [0,200,400,600,709]) {
            g+=line(stepx(n),14,stepx(n),212,rule,1,'3 4')+txt(stepx(n),231,n,'middle',11);
          }
          g+=txt((a+b)/2,253,steps,'middle',12,ink,560);
        }
        runs.forEach((u,i)=>{
          const n=u.steps.length,cy=38+i*51,c=colors[i];
          if(mode==='time'){
            const times=[0,u.start,...u.steps,u.end];
            const curve=times.map((s,j)=>(j?'L':'M')+x(s/3600).toFixed(2)+','+y(Math.max(0,Math.min(n,j-1))).toFixed(2)).join('');
            g+=path(curve,c,2);
          } else {
            g+=txt(0,cy+4,titles[i],'start',f,c,610);
            g+=line(stepx(0),cy,stepx(n),cy,c,2.4);
          }
          Object.entries(u.saves).forEach(([idx,time])=>{
            const px=mode==='time'?x(time/3600):stepx(+idx),py=mode==='time'?y(+idx):cy;
            g+=`<g><title>${titles[i]} · ${idx} / 709 · ${fmt(time/3600,3)} h</title>
              <circle cx="${px}" cy="${py}" r="${small?2.5:3.4}" fill="white" stroke="${c}" stroke-width="1.7"/></g>`;
          });
          if(n<709) {
            const px=mode==='time'?x(u.end/3600):stepx(n), py=mode==='time'?y(n):cy;
            g+=line(px-4,py-4,px+4,py+4,c,2)+line(px-4,py+4,px+4,py-4,c,2);
            if(mode!=='time' || n>30) g+=txt(px+10,py+3,n,'start',f,c,650,true);
          }
        });
        const labels=[t('Model · seed','模型 · 种子'),t('Steps','步数'),t('Rows','样本'),t('Saves','保存'),t('h∶min','时∶分')];
        const table=runs.map((r,i)=>{
          const min=Math.round(r.end/60);
          const time=Math.floor(min/60)+':'+String(min%60).padStart(2,'0');
          return `<tr><th scope="row" style="color:${colors[i]}"><i></i>${titles[i]}</th><td>${r.steps.length}</td><td>${int(Math.min(5668,r.steps.length*8))}</td><td>${Object.keys(r.saves).length}</td><td>${time}</td></tr>`;
        });
        const note=t('○  Checkpoint saved      ×  Incomplete run','○  已保存检查点      ×  未完成的训练');
        el.innerHTML=`<div class="tr-legend">${note}</div>`+svg(w,270,t('Observed updates and saves','有记录的更新与保存'),g)+
          `<table class="tr-tbl"><thead><tr>${labels.map(name=>'<th>'+name+'</th>').join('')}</tr></thead><tbody>${table.join('')}</tbody></table>`+
          `<details class="tr-numbers"><summary>${t('List all checkpoint updates','查看所有检查点的更新步数')}</summary>${runs.map((r,i)=>'<div class="tr-note"><b>'+titles[i]+'</b> '+(Object.keys(r.saves).join(' · ')||'—')+'</div>').join('')}</details>`;
      });
  }

  // Supplementary analyses use only the published aggregate results.
  function checks(d) {
    const labels={
      overlap:t('Match length','匹配长度'),
      weights:t('Weighting rule','加权方式'),
      thresholds:t('Minimum overlap','最低重合度')
    };
    const choices={
      overlap:Object.fromEntries(['lex6','lex4','lex8','char12','char20','char32'].map(k=>[k,
        Number(k.match(/\d+/)[0])+(k.startsWith('lex')?t(' lexical units',' 个词或汉字'):t(' characters',' 个字符'))])),
      weights:{primary:t('Equal tasks','任务等权'),groups:t('Equal source groups','来源组等权'),
        row:t('Equal answers','答案等权'),byte:t('Pooled bytes','字节等权'),training_task_mix:t('Training mix','按训练集占比')},
      thresholds:Object.fromEntries([70,75,80,85,90,95,100].map(k=>[k,k+'%']))
    };
    const bar=(v,c)=>`<span class="tr-track"><i style="width:${100*v}%;background:${c}"></i></span>`;
    const table=(head,rows)=>`<table class="tr-tbl"><thead><tr>${head.map(h=>'<th scope="col">'+h+'</th>').join('')}</tr></thead>
      <tbody>${rows.map(([name,...values])=>'<tr><th scope="row">'+name+'</th>'+values.map(v=>'<td>'+v+'</td>').join('')+'</tr>').join('')}</tbody></table>`;
    const note=s=>'<div class="tr-note">'+s+'</div>';
    const plot={
      overlap(k) {
        const {eligible,retained,matched}=d.overlap[k];
        const count=eligible.rows-retained.rows;
        const rows=[eligible,retained].map((record,i)=>[
          i?t('Unmatched','未命中'):t('Eligible','可检查'),
          int(record.rows)+bar(record.rows/d.counts.validation.all.rows,i?blue:'#8c9eb3'),
          record.groups,fmt(record.gap,4)]);
        return table([t('Set','样本'),t('Answers','答案数'),t('Groups','组数'),'Δ BPB'],rows)+
          note(t(`${matched.prompt} prompt matches + ${matched.training} training matches − ${matched.both} counted twice = ${count} exclusions. Final gap is Inkling minus GLM.`,
            `提示词命中 ${matched.prompt} 条，训练材料命中 ${matched.training} 条，扣除两边都命中的 ${matched.both} 条，共排除 ${count} 条。最终差值为 Inkling 减去 GLM。`))+
          note(k.startsWith('lex')?t('A unit is an English word or a Han character. The screen skips digits and punctuation.','一个单位为一个英文单词或一个汉字，忽略数字和标点。'):
            t('Character runs retain letters and digits after Unicode normalization and case folding.','统一 Unicode 字符形式和大小写后，只保留字母、汉字和数字。'));
      },
      weights(k) {
        const result=d.weighting[k];
        const rows=d.task_order.map((task,i)=>{
          const weight=result.task_weights[task], share=result.contribution_shares[task];
          return [names[task],pct(weight)+bar(weight,'#8c9eb3'),pct(share)+bar(share,taskColors[i])];
        });
        return table([t('Task','任务'),t('Weight','权重'),t('Share of gap','占差值比例')],rows)+
          note(t('Final gap ','最终差值 ')+'<b>'+fmt(result.gap.final,4)+' BPB</b> · GLM '+fmt(result.glm.final,4)+' · Inkling '+fmt(result.inkling.final,4))+
          note(t('Each share equals the task’s weighted difference divided by the overall difference. The training mix applies training row proportions to validation task means.',
            '各任务加权后的差值除以总差值即为贡献比例。按训练集占比加权时，权重取自训练集，任务均值来自验证集。'));
      },
      thresholds(k) {
        const rows=models.map(m=>{
          const v=d.generation.thresholds[m][k];
          const change=(v.delta>0?'+':'')+fmt(100*v.delta,1);
          return [m==='glm'?'GLM':'Inkling',v.earlier+bar(v.earlier/209,color[m]),v.later+bar(v.later/209,color[m]),change];
        });
        const bounds=models.map(m=>{
          const {low,high}=d.generation.missing_endpoint_bounds[m].near;
          const v=n=>(n>0?'+':'')+fmt(n*100,2);
          return (m==='glm'?'GLM':'Inkling')+' ['+v(low)+', '+v(high)+']';
        });
        return table([t('Model','模型'),t('First','首次'),t('Last','末次'),t('Δ (pp)','差值¹')],rows)+
          note(t('Counts out of 209. Change is in percentage points. The direction holds at all seven cutoffs.','均以 209 为分母。¹ 差值单位为百分点。七个阈值下，变化方向一致。'))+
          note(t('At the 90% cutoff, treating every missing first or last result as a restatement or as a nonmatch gives these worst-case bounds in percentage points over 240 requests.',
            '固定阈值为 90%，将首末次缺失的回复分别按最有利和最不利的情况处理，全部 240 个请求的变化范围如下，单位为百分点。'))+
          '<div class="tr-note"><b>'+bounds.join('  ·  ')+'</b></div>';
      }
    };
    for(const panel of document.querySelectorAll('.tr-audit')){
      const root=panel.querySelector('.tr-graphic'), key=panel.dataset.check;
      root.innerHTML=`<label class="tr-controls">${labels[key]}${menu(key,labels[key],choices[key])}</label><div aria-live="polite" aria-atomic="true"></div>`;
      const select=root.querySelector('select');
      select.value={weights:'primary',thresholds:'90',overlap:'lex6'}[key];
      const render=()=>{root.lastElementChild.innerHTML=plot[key](select.value);};
      select.onchange=render;
      render();
    }
  }

  function logViewer() {
    const details=document.querySelector('.tr-log');
    const el=details.querySelector('.tr-graphic');
    details.addEventListener('toggle',async()=>{
      if(!details.open || el.dataset.started) return;
      el.dataset.started='true';
      try {
        const r=await fetch(details.dataset.src);
        if(!r.ok)throw Error(r.status);
        const rows=(await r.text()).trim().split(/\r?\n/).slice(1).map(s=>s.split(','));
        if(rows.length!==1726)throw Error('Incomplete update history');
        const labels=[t('Step','步数'),t('Batch','批量'),t('Time (s)','秒数'),t('Loss','损失'),t('Grad norm','梯度范数')];
        el.innerHTML=`<div class="tr-controls">${menu('run',t('Run','训练'),{'glm-0':'GLM · 0','inkling-0':'Inkling · 0','glm-17':'GLM · 17','glm-42':'GLM · 42'})}<input aria-label="${labels[0]}" type="range" min="1" value="1"><b></b></div>
          <table class="tr-tbl"><thead><tr>${labels.map(x=>'<th scope="col">'+x+'</th>').join('')}</tr></thead><tbody></tbody></table><div class="tr-note"></div>`;
        const select=el.querySelector('select'),slider=el.querySelector('input');
        let filtered;
        function update(){
          const n=Number(slider.value), start=Math.max(0,Math.min(n-3,filtered.length-5));
          el.querySelector('b').textContent=n+' / '+filtered.length;
          el.querySelector('tbody').innerHTML=filtered.slice(start,start+5).map(a=>{
            const data=[+a[2],+a[3],fmt(+a[4],1),fmt(+a[6],5),fmt(+a[7],4)];
            return `<tr aria-current="${n===+a[2]}">${data.map(v=>'<td>'+v+'</td>').join('')}</tr>`;
          }).join('');
          const row=filtered[n-1];
          el.querySelector('.tr-note').textContent=t('Learning rate ','学习率 ')+row[5]+'  ·  '+(row[8]?t('Checkpoint at ','保存于 ')+row[8]+' s':t('No checkpoint at this step','这一步未保存检查点'));
        }
        function choose(){
          filtered=rows.filter(a=>a[0]+'-'+a[1]===select.value);
          slider.max=filtered.length;slider.value=filtered.length;
          update();
        }
        slider.oninput=update;select.onchange=choose;choose();
      } catch {
        el.textContent=t('The log could not load. Download the CSV using the link above.','日志加载失败，请通过上方的链接下载 CSV。');
        delete el.dataset.started;
      }
    });
  }
  logViewer();

  const figures=[...document.querySelectorAll('.tr-fig')];
  if(!figures.length) return;
  const fail=(fig,e)=>{
    console.error(e);
    if(window.figureFailed) window.figureFailed(fig);
    else fig.querySelector('.tr-graphic').textContent=t('Could not load figure data.','图表数据加载失败。');
  };
  fetch(figures[0].dataset.src).then(r=>{
    if (!r.ok) throw new Error('HTTP '+r.status);
    return r.json();
  }).then(data=>{
    const render=[effects,mix,training,uncertainty,()=>stability(window.TeoStory.grid),()=>variation(data.distance),mask,historyPlot];
    render.forEach((fn,i)=>{ try {fn(data);} catch(e) {fail(figures[i],e);} });
    checks(data);
  }).catch(e=>figures.filter(fig=>!fig.classList.contains('ready')).forEach(fig=>fail(fig,e)));
})();
