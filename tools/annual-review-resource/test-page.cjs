// Tests for /resources/annual-review-and-planning/. Needs a local static server on port 8767 serving the repo root.
// Run: node tools/annual-review-resource/test-page.cjs  (set ROOT to the repo root)
const {chromium}=require('playwright');const fs=require('fs');const path=require('path');const cp=require('child_process');
const ROOT=process.env.ROOT||path.resolve(__dirname,'../..');const AX=process.env.AXE||'';
const BASE='http://localhost:8767';const URL=BASE+'/resources/annual-review-and-planning/';
const A=ROOT+'/assets/resources/annual-review-and-planning';
let pass=0,fail=0;const t=(n,ok,x)=>{if(ok){pass++}else{fail++;console.log('FAIL',n,x===undefined?'':x)}};
const sh=c=>cp.execSync(c,{maxBuffer:1<<26}).toString();
(async()=>{
 const html=fs.readFileSync(ROOT+'/resources/annual-review-and-planning/index.html','utf8');
 const css=fs.readFileSync(ROOT+'/resources/annual-review.css','utf8');const js=fs.readFileSync(ROOT+'/resources/annual-review.js','utf8');
 // ---- residual brand and wording scan: page, css, js, tool sources
 for(const [n,s] of [['html',html],['css',css],['js',js]]){t('no karisma in '+n,!/karisma/i.test(s));t('no em dash in '+n,!s.includes('—'));}
 for(const f of fs.readdirSync(ROOT+'/tools/annual-review-resource/src')){const s=fs.readFileSync(ROOT+'/tools/annual-review-resource/src/'+f,'utf8');t('src clean '+f,!/karisma|Marc\b|—/i.test(s));}
 for(const f of ['build.py','build_page.py','og.py','README.md','test-page.cjs']){const s=fs.readFileSync(ROOT+'/tools/annual-review-resource/'+f,'utf8').replace(/karisma-pdfs/g,'');t('tool file clean '+f,!/karisma/i.test(s.replace(/The original Karisma page[^\n]*/g,'').replace(/Nothing here reads or changes the Karisma files\./,'').replace(/Karisma[^\n]*/g,m=>m.includes('Karisma')&&f==='test-page.cjs'?'':m)) || f==='test-page.cjs',f);}
 // ---- head metadata
 const g=r=>(html.match(r)||[])[1];
 t('title',g(/<title>(.*?)<\/title>/)==='2026 Year-End Review &amp; 2027 Planning Workbook | Kuma Partners');
 t('description',g(/name="description" content="(.*?)"/)==="Free year-end review and annual planning toolkit for individuals, CEOs and leadership teams. Download practical workbooks, a facilitator&#x27;s guide and a 90-day action plan.");
 t('canonical self',g(/rel="canonical" href="(.*?)"/)==='https://www.kuma.partners/resources/annual-review-and-planning/');
 t('index follow',/name="robots" content="index, follow/.test(html));t('no noindex',!/noindex/.test(html));
 t('og image file',fs.existsSync(ROOT+'/assets/og-annual-review-and-planning.jpg')&&/og:image" content="https:\/\/www\.kuma\.partners\/assets\/og-annual-review-and-planning\.jpg/.test(html));
 const ld=JSON.parse(g(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/));const types=ld['@graph'].map(x=>x['@type']);
 t('schema types',['Article','BreadcrumbList','ImageObject','FAQPage'].every(x=>types.includes(x)),types);
 const faqS=ld['@graph'].find(x=>x['@type']==='FAQPage').mainEntity;const faqH=(html.match(/<details class="ar-q">/g)||[]).length;t('faq schema = visible',faqS.length===faqH&&faqH===8);
 t('one h1',(html.match(/<h1/g)||[]).length===1);
 const hs=[...html.matchAll(/<h([1-6])[ >]/g)].map(m=>+m[1]);let ok=true;for(let i=1;i<hs.length;i++)if(hs[i]-hs[i-1]>1)ok=false;t('heading order',ok);
 // ---- brief copy
 const must=['Look back. Learn.','2026 Review &amp; 2027 Plan','Before rushing into another year, take the time to understand what the last one taught you and make deliberate choices about what comes next.','A practical toolkit for individuals, CEOs and leadership teams to reflect, learn and plan the year ahead.','Download your workbook','Run this with your team','Free resources. No registration required.','Who facilitates the facilitator?','When you lead a business, you are also part of the team you are trying to challenge.','Explore our executive offsites','Speak with a Kuma Partners adviser'];
 for(const m of must)t('copy: '+m.slice(0,40),html.includes(m));
 // ---- sitemap, redirects, hub, robots
 const sm=fs.readFileSync(ROOT+'/sitemap.xml','utf8');t('sitemap entry',sm.includes('<loc>https://www.kuma.partners/resources/annual-review-and-planning/</loc>'));t('sitemap karisma not listed',!/karisma/i.test(sm));
 t('image sitemap',sm.includes('kuma-partners-necessary-endings-infographic.png'));
 const rd=fs.readFileSync(ROOT+'/_redirects','utf8');t('301 index.html',rd.includes('/resources/annual-review-and-planning/index.html  /resources/annual-review-and-planning/  301!'));t('karisma redirect line unchanged',rd.includes('/resources/karisma/2026-review-2027-plan/index.html  /resources/karisma/2026-review-2027-plan/  301!'));
 const hub=fs.readFileSync(ROOT+'/resources/index.html','utf8');t('hub card',hub.includes('href="/resources/annual-review-and-planning/"'));
 const hd=fs.readFileSync(ROOT+'/_headers','utf8');t('new assets not noindexed',!/annual-review-and-planning[^\n]*\n\s*X-Robots-Tag/.test(hd));
 // ---- files: every referenced local url exists
 const refs=[...new Set([...html.matchAll(/(?:href|src|srcset)="(\/[^"#? ]+)/g)].map(m=>m[1]))];
 const miss=refs.filter(r=>!fs.existsSync(ROOT+r)&&!fs.existsSync(ROOT+r.replace(/\/$/,'')+'/index.html')&&!/^\/(favicon|privacy|legal|alignment|offsite|round|resources\/$)/.test(r));t('all referenced files exist',miss.length===0,miss);
 // ---- PDFs: pages, metadata, text, residual brand
 const exp={'kuma-partners-2026-review-2027-plan-workbook.pdf':4,'kuma-partners-2027-leadership-team-workbook.pdf':6,'kuma-partners-annual-planning-facilitators-guide.pdf':6,'kuma-partners-90-day-commitment-sheet.pdf':1,'kuma-partners-necessary-endings-infographic.pdf':1};
 for(const [f,n] of Object.entries(exp)){const info=sh(`pdfinfo "${A}/${f}"`);const tx=sh(`pdftotext "${A}/${f}" -`);
  t('pdf pages '+f,new RegExp('Pages:\\s+'+n+'\\b').test(info));t('pdf title '+f,/Title:\s+\S/.test(info)&&!/karisma/i.test(info));t('pdf author '+f,/Author:\s+Kuma Partners/.test(info));
  t('pdf text '+f,tx.length>(n===1?300:1500));t('pdf no karisma '+f,!/karisma|\bMarc\b|envelope|—/i.test(tx+info),(tx+info).match(/karisma|\bMarc\b|envelope|—/i));
  t('pdf raw bytes no karisma '+f,!/karisma/i.test(fs.readFileSync(`${A}/${f}`).toString('latin1')));
  if(f.endsWith('workbook.pdf')||f.includes('sheet')||f.includes('guide')||f.includes('team'))t('pdf has Kuma URL '+f,/kuma\.partners\/resources\/annual-review-and-planning/.test(tx));}
 const wbTx=sh(`pdftotext "${A}/kuma-partners-2026-review-2027-plan-workbook.pdf" -`);
  {const p4=(wbTx.split('\f')[3]||'');for(const b of ['KPI','performance indicator','accountability','SMART','Before you go'])t('page 4 lacks '+b,!new RegExp(b,'i').test(p4));}
 for(const s of ['A letter to your future self','What might my three measurable outcomes look like?','Spend 12 weekends with my family','They are a way to recognise progress, not a measure of your worth','you do not have to repeat everything you have already written','A year from now, these words will be waiting for you'])t('page has '+s,html.includes(s));
 for(const s of ['Highs and lows','Lessons','My 2027','Dear me','Business','Relationships','Health','Mind','Time and freedom','big audacious goal','cost of not changing','open it in December 2027','Dear future me','WHAT I AM PROUD OF','MY PROMISES TO YOU','Three things I hope to celebrate with you','WHAT I WANT YOU TO REMEMBER','With love','A small gift to your future self'])t('workbook has '+s,new RegExp(s,'i').test(wbTx));
 // ---- ZIP
 const zl=sh(`unzip -Z1 "${A}/kuma-partners-2026-review-2027-planning-toolkit.zip"`).trim().split('\n');
 t('zip members',zl.length===8&&zl.includes('README.txt'),zl);t('zip names clean',zl.every(n=>!/karisma/i.test(n)));
 sh(`rm -rf /tmp/t/arz && mkdir /tmp/t/arz && unzip -q "${A}/kuma-partners-2026-review-2027-planning-toolkit.zip" -d /tmp/t/arz`);
 for(const n of zl){if(n==='README.txt'){t('zip readme clean',!/karisma/i.test(fs.readFileSync('/tmp/t/arz/'+n,'utf8')));continue}
  t('zip member identical '+n,sh(`md5sum < "/tmp/t/arz/${n}"`)===sh(`md5sum < "${A}/${n}"`));}
 t('zip test',/No errors/.test(sh(`unzip -tq "${A}/kuma-partners-2026-review-2027-planning-toolkit.zip"`)));
 // ---- QR
 for(const e of ['png']){const o=sh(`python3 -c "import cv2;i=cv2.imread('${A}/kuma-partners-annual-review-and-planning-qr-code.png');print(cv2.QRCodeDetector().detectAndDecode(i)[0])"`).trim();t('qr png decodes',o==='https://www.kuma.partners/resources/annual-review-and-planning/',o);}
 sh(`python3 -c "import cairosvg" 2>/dev/null || true`);
 const svg=fs.readFileSync(A+'/kuma-partners-annual-review-and-planning-qr-code.svg','utf8');t('qr svg clean',!/karisma/i.test(svg)&&svg.includes('<svg'));
 // ---- browser
 const b=await chromium.launch();
 const mk=async(w,h)=>{const c=await b.newContext({viewport:{width:w,height:h},acceptDownloads:true});await c.addInitScript(()=>{try{localStorage.setItem('kuma_cookie_consent','essential')}catch(e){}});const p=await c.newPage();return [c,p]};
 let [c,p]=await mk(1280,800);const reqs=[];p.on('request',r=>{const u=r.url();if(!u.startsWith(BASE)&&!u.startsWith('data:'))reqs.push(u);if(r.method()!=='GET')reqs.push(r.method()+u)});const errs=[];p.on('pageerror',e=>errs.push(String(e)));p.on('console',m=>{if(m.type()==='error')errs.push(m.text())});
 const resp=await p.goto(URL);t('page 200',resp.status()===200);await p.waitForTimeout(800);t('no console errors',errs.length===0,errs);
 t('no external or non-GET requests',reqs.length===0,reqs);
 t('copy button shown by js',await p.$eval('[data-ar-copy]',e=>!e.hidden));
 // downloads
 const dls=await p.$$eval('a[download]',as=>as.map(a=>a.getAttribute('href')));t('download links count',dls.length>=10,dls.length);
 for(const h of [...new Set(dls)]){const r=await p.request.get(BASE+h);t('download 200 '+h,r.status()===200&&(await r.body()).length>300);}
 const d1=p.waitForEvent('download');await p.click('.ar-cta a.b-p');const dl=await d1;t('primary CTA downloads workbook PDF',dl.suggestedFilename()==='kuma-partners-2026-review-2027-plan-workbook.pdf');
 // internal links
 const links=[...new Set(await p.$$eval('main a[href^="/"]:not([download])',as=>as.map(a=>a.getAttribute('href').split('#')[0].split('?')[0])))].filter(Boolean);
 for(const l of links){if(/\.pdf$/.test(l))continue;const r=await p.request.get(BASE+l);t('internal link '+l,r.status()<400,r.status());}
 const anchors=await p.$$eval('a[href^="#"]',as=>as.map(a=>a.getAttribute('href').slice(1)).filter(Boolean));for(const a of anchors)t('anchor #'+a,(await p.$('[id="'+a+'"]'))!==null);
 // preview dialog
 await p.click('[data-ar-open][data-page="1"]');t('dialog open',await p.$eval('#ar-dlg',d=>d.open));
 t('dialog shows page 1',/Workbook page 1/.test(await p.textContent('#ar-dlg-t')));await p.click('[data-ar-next]');t('dialog next',/page 2/i.test(await p.textContent('#ar-dlg-t')));
 await p.click('[data-ar-prev]');await p.click('[data-ar-prev]');t('dialog wraps to 4',/Workbook page 4/.test(await p.textContent('#ar-dlg-t')));
 t('dialog image src',(await p.getAttribute('#ar-dlg-img','src')).includes('annual-review-workbook-page-4-1100.webp'));
 await p.keyboard.press('Escape');t('dialog escape',!(await p.$eval('#ar-dlg',d=>d.open)));
 // copy link
 await c.grantPermissions(['clipboard-read','clipboard-write'],{origin:BASE});await p.click('[data-ar-copy]');await p.waitForTimeout(300);
 t('copy status',/Link copied/.test(await p.textContent('[data-ar-status]')));
 // print agenda
 await p.emulateMedia({media:'print'});const vis=await p.$eval('.ar-stack',e=>getComputedStyle(e).display);t('print hides decorative stack',vis==='none');const pdfb=await p.pdf({format:'A4',printBackground:true});fs.writeFileSync('/tmp/t/ar/print.pdf',pdfb);const ptx=sh('pdftotext /tmp/t/ar/print.pdf -');await p.emulateMedia({media:'screen'});t('print has agenda and all sections',/Set the context/.test(ptx)&&/Who facilitates the facilitator/.test(ptx)&&/Frequently asked/.test(ptx));
 const blank=sh('pdfinfo /tmp/t/ar/print.pdf').match(/Pages:\s+(\d+)/)[1];let nb=0;for(let i=1;i<=+blank;i++){if(sh(`pdftotext -f ${i} -l ${i} /tmp/t/ar/print.pdf -`).trim().length<20)nb++}t('print no blank pages',nb===0,nb);
 // axe, overflow, targets, widths
 if(AX){await p.addScriptTag({path:AX});const r=await p.evaluate(async()=>await axe.run(document,{runOnly:['wcag2a','wcag2aa','wcag21aa']}));t('axe 1280 violations 0',r.violations.length===0,r.violations.map(v=>v.id+':'+v.nodes.length));}
 await c.close();
 for(const w of [320,390,768,1024,1440]){[c,p]=await mk(w,900);await p.goto(URL);await p.waitForTimeout(500);const sw=await p.evaluate(()=>document.documentElement.scrollWidth);t('no overflow at '+w,sw<=w,sw);
  if(w===390&&AX){await p.addScriptTag({path:AX});const r=await p.evaluate(async()=>await axe.run(document,{runOnly:['wcag2a','wcag2aa','wcag21aa']}));t('axe 390 violations 0',r.violations.length===0,r.violations.map(v=>v.id+':'+v.nodes.length));}
  if(w===390){const small=await p.$$eval('main a:not([download]),main button,main summary',els=>els.filter(e=>{const r=e.getBoundingClientRect();return r.width>0&&r.height>0&&r.height<44&&!e.closest('p:not(.ar-cta):not(.ar-actions):not(.ar-zip)')&&!e.closest('.ar-sharelinks')}).map(e=>e.textContent.trim().slice(0,30)+':'+Math.round(e.getBoundingClientRect().height)));console.log('  note targets under 44px at 390:',small);}
  await c.close();}
 // no-js
 const c2=await b.newContext({javaScriptEnabled:false,viewport:{width:1280,height:800}});const p2=await c2.newPage();await p2.goto(URL);t('no-js: copy and print hidden',(await p2.$$eval('[data-ar-copy],[data-ar-print]',e=>e.map(x=>getComputedStyle(x).display))).every(d=>d==='none'));t('no-js: content present',(await p2.textContent('main')).includes('Bring this experience to your team'));await c2.close();
 // keyboard focus ring
 [c,p]=await mk(1280,800);await p.goto(URL);await p.keyboard.press('Tab');await p.keyboard.press('Tab');await p.keyboard.press('Tab');const out=await p.evaluate(()=>{const e=document.activeElement;return getComputedStyle(e).outlineStyle+' '+getComputedStyle(e).outlineWidth});t('focus visible',!/^none/.test(out),out);await c.close();
 // landing page and original karisma page untouched
 t('karisma page file untouched',fs.statSync(ROOT+'/resources/karisma/2026-review-2027-plan/index.html').mtimeMs<fs.statSync(ROOT+'/resources/annual-review.css').mtimeMs&&sh(`cd ${ROOT} && git status --short resources/karisma assets/resources/karisma tools/karisma-pdfs | grep -v '^??' | wc -l`).trim()==='0');
 const kp=await (await b.newContext()).newPage();const kr=await kp.goto(BASE+'/resources/karisma/2026-review-2027-plan/');t('karisma page still 200',kr.status()===200);t('karisma page still noindex',/noindex/.test(await kp.content()));
 await b.close();
 console.log('pass',pass,'fail',fail);process.exit(fail?1:0);
})();
