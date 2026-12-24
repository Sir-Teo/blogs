// Run against the locally served Jekyll post with Playwright available: node _tools/teyvat/verify-wiki.cjs <post-url>
const {chromium}=require('playwright');(async()=>{const b=await chromium.launch({executablePath:process.env.CHROME});const U=process.argv[2]||'http://127.0.0.1:4000/blogs/2026/12/21/the-story-of-genshin-impact.html';let bad=0;
const run=async(m,o)=>{const c=await b.newContext(o);c.setDefaultTimeout(5000);const p=await c.newPage();p.on('pageerror',e=>{bad++;console.log(m,'ERR',e.message)});p.on('console',x=>x.type()==='error'&&(bad++,console.log(m,x.text())));
await p.goto(U);await p.waitForSelector('#teyvat-wiki.ready');const w=(t=350)=>p.waitForTimeout(t);
const S=()=>p.evaluate(()=>{const t=document.querySelector('.tw'),g=t.querySelector('.tw-page');return{view:t.dataset.view,h:(g.querySelector('h2')||{}).textContent,nav:t.querySelector('.tw-nav').innerText.trim(),top:Math.round(g.scrollTop),hash:location.hash,act:document.activeElement.tagName+'.'+document.activeElement.className+' '+(document.activeElement.dataset||{}).go,left:Math.round(t.querySelector('.tw-scroll').scrollLeft)}});
const ok=(n,c,v)=>{if(!c){bad++;console.log(m,'FAIL',n,JSON.stringify(v))}else console.log(m,'ok',n)};let s;
const tap=q=>p.locator(q).first().click();
await tap('.tw-text .tw-next');await w();s=await S();ok('start',/Dragons/.test(s.h),s);
await p.evaluate(()=>document.querySelector('.tw').querySelector('.tw-page').scrollTop=600);await w();
const link=p.locator('.tw-page p .tw-e').nth(6);await link.scrollIntoViewIfNeeded();await w();const t0=(await S()).top;const go=await link.getAttribute('data-go');await link.click();await w();s=await S();ok('event opens in story with a way back',s.view==='story'&&/Back to chapter 1/.test(s.nav),s);
await tap('.tw-page .tw-evs button');await w();await tap('.tw-page .tw-chips button');await w();s=await S();ok('wiki page from event',/Back to/.test(s.nav),s);
await tap('.tw-back');await w();await tap('.tw-back');await w();await tap('.tw-back');await w();s=await S();ok('three backs return to the phrase',Math.abs(s.top-t0)<3&&s.act.includes(go),[t0,s]);
await p.reload();await p.waitForSelector('#teyvat-wiki.ready');await w();s=await S();ok('reload keeps the place',Math.abs(s.top-t0)<40,[t0,s]);await tap('.tw-tabs [data-view=story]');await w();await tap('[data-act=resume]');await w();s=await S();ok('contents and resume',Math.abs(s.top-t0)<40,[t0,s]);
await tap('.tw-tabs [data-view=wiki]');await w();if(m==='d')await p.fill('.tw-filter input','anast');else await p.fill('.tw-filter input','anast');await w();await tap('.tw-list button');await w();s=await S();ok('filter opens page',/Anastasya/.test(s.h),s);
await p.fill('.tw-find input','durin');await w();await p.keyboard.press('Enter');await w();s=await S();ok('search',/Durin/.test(s.h),s);
await tap('.tw-tabs [data-view=story]');await w();s=await S();ok('story tab resumes',/Dragons/.test(s.h),s);
await p.goto(U+'#event-t05-durin');await p.reload();await p.waitForSelector('#teyvat-wiki.ready');await w();s=await S();ok('event address',s.view==='time'&&s.hash==='#event-t05-durin',s);
await p.evaluate(()=>document.querySelector('.post-content a[href="#wiki-gnosis"]').click());await w();s=await S();ok('link in the post',/Gnos/.test(s.h),s);
if(m==='d'){await p.evaluate(()=>document.querySelector('#teyvat-wiki').wiki.go('chapter','c9',{fresh:1}));await w();const a=(await S()).left;await p.evaluate(()=>{const g=document.querySelector('.tw-page');g.scrollTop=g.scrollHeight*.6});await w(900);const z=(await S()).left;ok('chart follows the text',z>a+200,[a,z]);}
await p.evaluate(()=>document.querySelector('#teyvat-wiki').wiki.go('quest','1707',{fresh:1,view:'wiki'}));await w(600);s=await S();ok('quest',s.h.length>3,s);
await c.close()};
await run('d',{viewport:{width:1360,height:900}});await run('m',{viewport:{width:375,height:812},hasTouch:true,isMobile:true});console.log(bad?bad+' problems':'ALL PASS');process.exitCode=bad?1:0;await b.close()})()
