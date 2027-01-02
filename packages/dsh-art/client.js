/**
 * dshen-art — Client half (no build step, plain JS + React via ModuleLoader)
 */
window.__ModuleLoader__.load({
  id: 'dshen-art',
  factory(require) {
    const React = require('react')
    const h = React.createElement
    const useState = React.useState
    const useEffect = React.useEffect
    const useRef = React.useRef
    const useMemo = React.useMemo
    const useCallback = React.useCallback

    const ART_TAB_ID = 'dshen-art/library'
    const ART_TAB_KIND = 'art-library'
    const PANEL_ID = 'dsh-art-library'
    const FENCE_SLOT = 'conversation.chat.markdown.fence'

    const PAPER_CSS = `
html,body{margin:0;padding:0;background:#fbfaf7;color:#1f2328;}
body{font-family:-apple-system,BlinkMacSystemFont,"Segoe UI","PingFang SC","Hiragino Sans GB","Microsoft YaHei",sans-serif;font-size:15px;line-height:1.8;-webkit-font-smoothing:antialiased;padding:20px 24px 28px;}
article,.art-paper{max-width:840px;margin:0 auto;}
h1{font-size:26px;line-height:1.35;margin:0 0 14px;font-weight:700;letter-spacing:-.01em;}
h2{font-size:20px;line-height:1.45;margin:28px 0 12px;font-weight:700;color:#111827;}
h3{font-size:16.5px;line-height:1.5;margin:20px 0 8px;font-weight:650;color:#1f2937;}
p{margin:0 0 13px;}ul,ol{margin:0 0 14px;padding-left:22px;}li{margin-bottom:5px;}
blockquote{margin:16px 0;padding:10px 16px;border-left:4px solid #6366f1;background:#f5f7ff;border-radius:0 8px 8px 0;color:#374151;}
table{border-collapse:collapse;width:100%;margin:16px 0;font-size:14px;}
th,td{border-bottom:1px solid #e5e7eb;padding:9px 12px;text-align:left;vertical-align:top;}
th{background:#f8fafc;font-weight:600;color:#374151;}
code{font-family:ui-monospace,SFMono-Regular,Menlo,Consolas,monospace;font-size:.88em;background:#f3f4f6;border-radius:5px;padding:2px 5px;color:#1e3a8a;}
pre{background:#f8fafc;border:1px solid #e5e7eb;border-radius:10px;padding:14px 16px;overflow:auto;line-height:1.6;}pre code{background:transparent;padding:0;color:inherit;}
img{max-width:100%;height:auto;border-radius:8px;display:block;margin:14px auto;}
hr{border:0;border-top:1px solid #e5e7eb;margin:24px 0;}
a{color:#2563eb;text-decoration:none;}a:hover{text-decoration:underline;}
button{font-family:inherit;cursor:pointer;}
.badge,.art-badge{display:inline-block;padding:2px 10px;border-radius:999px;font-size:12px;font-weight:500;line-height:1.7;}
`

    // Built-in Art Kit: semantic classes the model can use without writing CSS.
    const ART_KIT_CSS = `
:root{--art-ink:#1d1d1f;--art-ink2:#515154;--art-ink3:#86868b;--art-line:#e6e6ea;--art-bg:#fbfaf7;--art-card:#ffffff;--art-accent:#0a84ff;--art-green:#1aa260;--art-amber:#c97a00;--art-red:#d94848;--art-purple:#6e5de7;--art-radius:18px;}
.art-hero{position:relative;margin:4px 0 22px;padding:26px 26px 24px;border-radius:24px;border:1px solid var(--art-line);background:radial-gradient(120% 140% at 100% 0%,rgba(10,132,255,.13),transparent 55%),radial-gradient(90% 120% at 0% 100%,rgba(26,162,96,.12),transparent 55%),#fff;box-shadow:0 10px 30px rgba(15,23,42,.06);overflow:hidden;}
.art-hero h1,.art-hero h2{margin:8px 0 10px;font-size:30px;line-height:1.25;letter-spacing:-.02em;color:var(--art-ink);}
.art-hero p{margin:0 0 8px;font-size:15px;line-height:1.75;color:var(--art-ink2);max-width:66ch;}
.art-kicker{display:inline-block;font-size:11px;font-weight:700;letter-spacing:.12em;text-transform:uppercase;color:var(--art-accent);margin-bottom:2px;}
.art-lead{font-size:16px!important;color:var(--art-ink2);}
.art-section{margin-top:30px;}
.art-section-title{display:flex;align-items:center;gap:8px;font-size:19px;font-weight:700;letter-spacing:-.01em;margin:0 0 12px;}
.art-section-title::before{content:"";width:4px;height:18px;border-radius:2px;background:var(--art-accent);flex:none;}
.art-grid{display:grid;gap:14px;grid-template-columns:repeat(auto-fit,minmax(200px,1fr));margin:16px 0;align-items:stretch;}
.art-grid.cols-2{grid-template-columns:repeat(auto-fit,minmax(260px,1fr));}
.art-grid.cols-3{grid-template-columns:repeat(auto-fit,minmax(170px,1fr));}
.art-grid.cols-4{grid-template-columns:repeat(auto-fit,minmax(140px,1fr));}
.art-cols{display:grid;grid-template-columns:1.1fr .9fr;gap:16px;margin:16px 0;align-items:start;}
.art-card{display:flex;flex-direction:column;gap:4px;border:1px solid var(--art-line);border-radius:var(--art-radius);padding:16px 18px;background:var(--art-card);box-shadow:0 1px 2px rgba(15,23,42,.03),0 8px 24px rgba(15,23,42,.04);margin:0;min-width:0;}
.art-card h3{margin:0 0 4px;font-size:15.5px;}
.art-card p{margin:0;font-size:13.5px;line-height:1.7;color:var(--art-ink2);}
.art-card p+p{margin-top:6px;}
.art-card.blue{border-color:#d6e4ff;background:linear-gradient(160deg,#f7fbff,#fff);}
.art-card.green{border-color:#c9efd9;background:linear-gradient(160deg,#f6fff9,#fff);}
.art-card.amber{border-color:#f3e0b8;background:linear-gradient(160deg,#fffbf2,#fff);}
.art-card.red{border-color:#f5cfcf;background:linear-gradient(160deg,#fff7f7,#fff);}
.art-card.purple{border-color:#e0d9ff;background:linear-gradient(160deg,#faf8ff,#fff);}
.art-kpi{align-items:flex-start;gap:2px;}
.art-kpi .value{font-size:30px;font-weight:750;letter-spacing:-.02em;line-height:1.2;color:var(--art-accent);}
.art-kpi .label{font-size:11.5px;font-weight:600;color:var(--art-ink3);letter-spacing:.03em;}
.art-kpi .delta{font-size:11.5px;font-weight:650;color:var(--art-green);}
.art-kpi.down .delta{color:var(--art-red);}
.art-callout{margin:16px 0;padding:13px 16px;border-radius:0 14px 14px 0;border-left:4px solid var(--art-accent);background:rgba(10,132,255,.07);font-size:13.5px;line-height:1.75;color:var(--art-ink2);}
.art-callout.warn{border-left-color:var(--art-amber);background:rgba(201,122,0,.08);}
.art-callout.success{border-left-color:var(--art-green);background:rgba(26,162,96,.08);}
.art-callout.danger{border-left-color:var(--art-red);background:rgba(217,72,72,.07);}
.art-steps{list-style:none;counter-reset:artstep;padding:0;margin:14px 0;display:grid;gap:8px;}
.art-steps>li{counter-increment:artstep;position:relative;padding:10px 14px 10px 48px;border:1px solid var(--art-line);border-radius:14px;background:#fff;font-size:13.5px;line-height:1.7;margin:0;}
.art-steps>li::before{content:counter(artstep);position:absolute;left:12px;top:10px;width:24px;height:24px;border-radius:50%;display:flex;align-items:center;justify-content:center;background:rgba(10,132,255,.1);color:var(--art-accent);font-size:12px;font-weight:700;border:1px solid rgba(10,132,255,.2);}
.art-flow{display:flex;align-items:center;justify-content:center;gap:8px;flex-wrap:wrap;margin:16px 0;padding:14px;border-radius:16px;background:#f5f7ff;border:1px solid #e3e9ff;}
.art-node{background:#fff;border:1px solid #cdd8f5;border-radius:10px;padding:7px 12px;font-size:13px;font-weight:600;color:#24407c;white-space:nowrap;}
.art-arrow{color:#7b93c9;font-weight:700;font-size:14px;}
.art-tabs{margin:16px 0;}
.art-tabbar{display:flex;gap:6px;flex-wrap:wrap;margin-bottom:12px;}
.art-tab{border:1px solid var(--art-line);background:#fff;border-radius:999px;padding:6px 15px;font-size:13px;font-weight:500;color:var(--art-ink2);cursor:pointer;font-family:inherit;transition:all .15s ease;}
.art-tab:hover{border-color:#bcd5ff;color:var(--art-ink);}
.art-tab.is-active{background:var(--art-accent);border-color:transparent;color:#fff;font-weight:600;box-shadow:0 4px 12px rgba(10,132,255,.25);}
.art-panel{display:none;}
.art-panel.is-active{display:block;animation:artFade .18s ease;}
@keyframes artFade{from{opacity:0;transform:translateY(3px);}to{opacity:1;transform:none;}}
.art-toc{margin:14px 0 18px;padding:12px 16px 10px;border:1px solid var(--art-line);border-radius:16px;background:rgba(255,255,255,.78);}
.art-toc-title{font-size:11px;font-weight:700;letter-spacing:.1em;text-transform:uppercase;color:var(--art-ink3);margin-bottom:4px;}
.art-toc a{display:block;padding:3px 0;font-size:13px;color:var(--art-ink2);text-decoration:none;border-radius:6px;}
.art-toc a.sub{padding-left:16px;font-size:12.5px;color:var(--art-ink3);}
.art-toc a:hover{color:var(--art-accent);}
.art-quiz{border:1px solid var(--art-line);border-radius:14px;background:#fff;margin:10px 0;overflow:hidden;box-shadow:0 1px 2px rgba(15,23,42,.03);}
.art-quiz summary{cursor:pointer;padding:12px 16px;font-weight:600;font-size:14px;list-style:none;display:flex;align-items:center;gap:9px;line-height:1.55;}
.art-quiz summary::-webkit-details-marker{display:none;}
.art-quiz summary::before{content:"?";width:22px;height:22px;border-radius:50%;background:#eef4ff;color:var(--art-accent);display:inline-flex;align-items:center;justify-content:center;font-size:12px;font-weight:700;flex:none;}
.art-quiz[open] summary{border-bottom:1px solid var(--art-line);}
.art-quiz-answer{padding:12px 16px;font-size:13.5px;line-height:1.75;color:var(--art-ink2);}
.art-badge{display:inline-flex;align-items:center;gap:4px;padding:2px 10px;border-radius:999px;font-size:11.5px;font-weight:600;line-height:1.7;background:rgba(10,132,255,.1);color:var(--art-accent);border:1px solid rgba(10,132,255,.16);}
.art-badge.green{background:rgba(26,162,96,.1);color:var(--art-green);border-color:rgba(26,162,96,.18);}
.art-badge.amber{background:rgba(201,122,0,.1);color:var(--art-amber);border-color:rgba(201,122,0,.18);}
.art-badge.red{background:rgba(217,72,72,.09);color:var(--art-red);border-color:rgba(217,72,72,.18);}
.art-badge.purple{background:rgba(110,93,231,.1);color:var(--art-purple);border-color:rgba(110,93,231,.18);}
.art-badge.gray{background:#f2f2f7;color:var(--art-ink2);border-color:var(--art-line);}
.art-chip-row{display:flex;align-items:center;flex-wrap:wrap;gap:6px;margin:8px 0;}
.art-chip{display:inline-flex;align-items:center;padding:2px 9px;border-radius:999px;background:#f2f2f7;color:var(--art-ink2);font-size:11.5px;line-height:1.7;}
.art-btn-row{display:flex;align-items:center;flex-wrap:wrap;gap:10px;margin:14px 0;}
.art-btn{display:inline-flex;align-items:center;justify-content:center;gap:6px;background:var(--art-accent);color:#fff;border:0;border-radius:999px;padding:9px 18px;font-size:13.5px;font-weight:600;cursor:pointer;font-family:inherit;line-height:1.3;box-shadow:0 4px 14px rgba(10,132,255,.25);transition:transform .12s ease,filter .12s ease;}
.art-btn:hover{filter:brightness(.94);}
.art-btn:active{transform:scale(.97);}
.art-btn.ghost{background:#fff;color:var(--art-accent);border:1px solid #cfe0ff;box-shadow:none;}
.art-btn.secondary{background:#f2f2f7;color:var(--art-ink);box-shadow:none;}
.art-btn.danger{background:var(--art-red);box-shadow:0 4px 14px rgba(217,72,72,.25);}
.art-table-wrap{overflow-x:auto;margin:16px 0;border:1px solid var(--art-line);border-radius:14px;background:#fff;}
.art-table{border-collapse:collapse;width:100%;margin:0;font-size:13px;}
.art-table th{background:#f7f8fb;font-size:12px;letter-spacing:.02em;color:var(--art-ink2);font-weight:600;padding:10px 12px;border-bottom:1px solid var(--art-line);text-align:left;}
.art-table td{padding:9px 12px;border-bottom:1px solid #f0f0f3;vertical-align:top;line-height:1.6;}
.art-table tr:last-child td{border-bottom:0;}
.art-table tr:nth-child(even) td{background:#fcfcfd;}
.art-figure{margin:16px 0;padding:0;}
.art-figure img,.art-figure svg{width:100%;height:auto;border-radius:14px;border:1px solid var(--art-line);background:#fff;}
.art-figure figcaption{margin-top:7px;text-align:center;font-size:12px;color:var(--art-ink3);}
.art-math{display:inline-block;color:var(--art-ink);}
.art-math-block{display:block;text-align:center;margin:14px 0;font-size:1.06em;overflow-x:auto;overflow-y:hidden;}
.art-muted{color:var(--art-ink3);font-size:12px;line-height:1.6;}
.art-sim{border:1px solid var(--art-line);border-radius:16px;padding:16px 18px;background:#fff;margin:16px 0;}
.art-sim label{display:flex;justify-content:space-between;align-items:baseline;gap:10px;font-size:13px;font-weight:600;color:var(--art-ink);margin:10px 0 4px;}
.art-sim input[type=range]{width:100%;accent-color:var(--art-accent);cursor:pointer;}
.art-sim .art-readout{display:flex;flex-wrap:wrap;gap:12px;margin-top:12px;}
.art-sim .art-readout strong{font-size:18px;color:var(--art-accent);letter-spacing:-.01em;}
.art-sim .art-readout span{font-size:11.5px;color:var(--art-ink3);display:block;}
.art-sim select,.art-sim input[type=number]{font-family:inherit;font-size:13px;padding:5px 9px;border-radius:9px;border:1px solid var(--art-line);background:#fff;color:var(--art-ink);}
.art-sim canvas{width:100%;max-width:100%;height:auto;border-radius:12px;background:#fafbfc;border:1px solid var(--art-line);display:block;margin-top:12px;}
.art-hr{border:0;border-top:1px solid var(--art-line);margin:26px 0;}
.art-cite{font-size:.72em;line-height:1;vertical-align:super;color:var(--art-accent);font-weight:600;margin-left:1px;}
.art-sources{list-style:none;margin:12px 0;padding:0;display:grid;gap:8px;}
.art-source{display:flex;align-items:flex-start;gap:10px;margin:0;padding:10px 13px;border:1px solid var(--art-line);border-radius:13px;background:#fff;font-size:12.5px;line-height:1.65;color:var(--art-ink2);}
.art-source .n{flex:none;width:22px;height:22px;border-radius:50%;background:rgba(10,132,255,.1);color:var(--art-accent);font-size:11px;font-weight:700;display:inline-flex;align-items:center;justify-content:center;margin-top:1px;}
.art-source a{color:var(--art-accent);font-weight:600;text-decoration:none;}
.art-source a:hover{text-decoration:underline;}
.art-source .meta{font-size:11.5px;color:var(--art-ink3);margin-top:2px;}
.art-media-note{display:inline-flex;align-items:center;gap:5px;font-size:11px;color:var(--art-ink3);margin-top:4px;}
.art-media-note.ai::before{content:"AI";font-weight:700;font-size:9.5px;padding:1px 5px;border-radius:4px;background:#f2f2f7;color:var(--art-ink2);}
.art-codeblock{position:relative;margin:14px 0;}
.art-codeblock pre{margin:0;}
.art-copy-btn{position:absolute;top:8px;right:8px;z-index:2;height:26px;padding:0 11px;border-radius:999px;border:1px solid var(--art-line);background:rgba(255,255,255,.86);backdrop-filter:blur(10px);-webkit-backdrop-filter:blur(10px);color:var(--art-ink2);font-family:inherit;font-size:11.5px;font-weight:600;cursor:pointer;box-shadow:0 1px 3px rgba(15,23,42,.08);transition:color .15s,border-color .15s;}
.art-copy-btn:hover{color:var(--art-accent);border-color:#cfe0ff;}
.art-toy-title{font-size:14px;font-weight:700;color:var(--art-ink);margin:0 0 4px;}
@media (max-width:640px){.art-cols{grid-template-columns:1fr;}.art-hero{padding:20px 18px;}.art-hero h1,.art-hero h2{font-size:24px;}}
@media print{.art-hero{box-shadow:none;}.art-btn,.art-tabbar,.art-toc{display:none!important;}.art-panel{display:block!important;}}
`

    // Runs inside the sandboxed iframe; communicates with host only via postMessage.
    const BRIDGE_SCRIPT = `(function(){
if(window.__dshArtBridgeLoaded)return;window.__dshArtBridgeLoaded=true;
var pickMode=false,lastEl=null,lastOutline='',lastCopyBtn=null;
var errors=[],warnings=[];
function post(m){try{window.parent.postMessage(m,'*');}catch(e){}}
function reportHeight(){var de=document.documentElement,b=document.body;var h=Math.max(de?de.scrollHeight:0,b?b.scrollHeight:0);post({type:'dsh-art:height',height:h});}
function sendText(t){if(t&&String(t).trim())post({type:'dsh-art:send',text:String(t).slice(0,8000)});}
window.dshArt={send:sendText};
function pushErr(msg){if(!msg)return;msg=String(msg).slice(0,300);if(errors.indexOf(msg)<0)errors.push(msg);if(errors.length>6)errors.shift();post({type:'dsh-art:diag',errors:errors.slice(0),warnings:warnings.slice(0)});}
function pushWarn(msg){if(!msg)return;msg=String(msg).slice(0,300);if(warnings.indexOf(msg)<0)warnings.push(msg);if(warnings.length>6)warnings.shift();post({type:'dsh-art:diag',errors:errors.slice(0),warnings:warnings.slice(0)});}
function clearOutline(){if(lastEl){lastEl.style.outline=lastOutline;lastEl=null;}}
function setPick(on){pickMode=!!on;if(!pickMode){clearOutline();document.documentElement.style.cursor='';}}
window.addEventListener('error',function(ev){if(ev&&ev.target&&ev.target!==window&&!ev.message)return;var msg=ev&&ev.message?ev.message:'脚本错误';pushErr(msg);},true);
window.addEventListener('unhandledrejection',function(ev){var r=ev&&ev.reason;pushErr('Promise 异常: '+(r&&r.message?r.message:String(r)));});
window.addEventListener('message',function(ev){if(ev.source!==window.parent)return;var d=ev.data;if(d&&d.type==='dsh-art:pick')setPick(d.enabled);if(d&&d.type==='dsh-art:copied'&&lastCopyBtn){var b=lastCopyBtn;b.textContent=d.ok?'已复制':'复制失败';setTimeout(function(){if(b&&(b.textContent==='已复制'||b.textContent==='复制失败'))b.textContent='复制';},1300);}});
document.addEventListener('mouseover',function(ev){if(!pickMode)return;clearOutline();lastEl=ev.target;if(lastEl&&lastEl.style){lastOutline=lastEl.style.outline||'';lastEl.style.outline='2px solid #2563eb';}},true);
document.addEventListener('mouseout',function(ev){if(pickMode&&ev.target===lastEl)clearOutline();},true);
document.addEventListener('click',function(ev){
  var t=ev.target;
  if(pickMode){
    if(t&&t.closest&&t.closest('.art-copy-btn'))return;
    ev.preventDefault();ev.stopPropagation();
    var txt=((t.innerText||t.textContent||'').replace(/\\s+/g,' ').trim()).slice(0,500);
    var head='';
    try{var scope=t.closest('section,div,article')||document;var hs=scope.querySelectorAll('h1,h2,h3,h4');for(var i=0;i<hs.length;i++){if(hs[i].compareDocumentPosition(t)&Node.DOCUMENT_POSITION_FOLLOWING)head=hs[i].innerText.trim();}}catch(e){}
    setPick(false);post({type:'dsh-art:pick',enabled:false});post({type:'dsh-art:picked',heading:head,text:txt});
    return;
  }
  var btn=t&&t.closest?t.closest('[data-art-send]'):null;
  if(btn){ev.preventDefault();ev.stopPropagation();var msg=btn.getAttribute('data-art-send');sendText(msg);if(btn.tagName==='BUTTON'){var old=btn.textContent;btn.textContent='已发送 ↗';btn.style.opacity='0.75';setTimeout(function(){btn.textContent=old;btn.style.opacity='';},1100);}return;}
  var link=t&&t.closest?t.closest('a'):null;
  if(link){var href=link.getAttribute('href')||'';if(/^https?:\\/\\//i.test(href)){ev.preventDefault();ev.stopPropagation();post({type:'dsh-art:open-url',url:href});return;}}
  var tab=t&&t.closest?t.closest('[data-art-tab]'):null;
  if(tab){var root=tab.closest('[data-art-tabs]');if(root){ev.preventDefault();var name=tab.getAttribute('data-art-tab');root.querySelectorAll('[data-art-tab]').forEach(function(b){b.classList.toggle('is-active',b===tab);});root.querySelectorAll('[data-art-panel]').forEach(function(p){p.classList.toggle('is-active',p.getAttribute('data-art-panel')===name);});setTimeout(reportHeight,30);}}
},true);
document.addEventListener('submit',function(ev){var f=ev.target;if(f&&f.hasAttribute('data-art-form')){ev.preventDefault();var lines=[];f.querySelectorAll('input,select,textarea').forEach(function(el){if(el.name)lines.push(el.name+': '+el.value);});sendText(lines.join('\\n')||'用户提交了一个表单');}},true);
function loadAny(urls){return new Promise(function(resolve,reject){var i=0;function next(){if(i>=urls.length){reject(new Error('CDN 不可用'));return;}var s=document.createElement('script');s.src=urls[i++];s.onload=function(){resolve(true);};s.onerror=function(){try{s.remove();}catch(e){}next();};document.head.appendChild(s);}next();});}
var katexPromise=null,chartPromise=null;
function ensureKatex(){if(window.katex)return Promise.resolve();if(!katexPromise){var l=document.createElement('link');l.rel='stylesheet';l.href='https://cdn.jsdelivr.net/npm/katex@0.16/dist/katex.min.css';document.head.appendChild(l);katexPromise=loadAny(['https://cdn.jsdelivr.net/npm/katex@0.16/dist/katex.min.js','https://unpkg.com/katex@0.16/dist/katex.min.js']).then(function(){if(!window.katex)throw new Error('KaTeX 未就绪');});}return katexPromise;}
function renderMath(){var nodes=document.querySelectorAll('[data-art-math]');if(!nodes.length)return;ensureKatex().then(function(){nodes.forEach(function(el){try{var src=el.getAttribute('data-art-math')||el.textContent||'';window.katex.render(src,el,{throwOnError:false,displayMode:el.hasAttribute('data-art-display')||el.classList.contains('art-math-block')});}catch(e){pushErr('公式渲染失败: '+(e&&e.message?e.message:e));}});}).catch(function(){pushWarn('KaTeX 未加载（可能离线），公式以原文显示');});}
function ensureChart(){if(window.Chart)return Promise.resolve();if(!chartPromise){chartPromise=loadAny(['https://cdn.jsdelivr.net/npm/chart.js@4/dist/chart.umd.min.js','https://unpkg.com/chart.js@4/dist/chart.umd.min.js']).then(function(){if(!window.Chart)throw new Error('Chart.js 未就绪');});}return chartPromise;}
function renderCharts(){var nodes=document.querySelectorAll('canvas[data-art-chart]');if(!nodes.length)return;ensureChart().then(function(){try{window.Chart.defaults.font.family='-apple-system,BlinkMacSystemFont,"Segoe UI","PingFang SC","Microsoft YaHei",sans-serif';window.Chart.defaults.color='#515154';window.Chart.defaults.borderColor='rgba(15,23,42,.08)';}catch(e){}nodes.forEach(function(cv){if(cv.__artChart)return;try{var cfg=JSON.parse(cv.getAttribute('data-art-chart')||'{}');if(!cfg||typeof cfg!=='object'||!cfg.type)throw new Error('图表 JSON 缺少 type');cv.__artChart=new window.Chart(cv.getContext('2d'),cfg);}catch(e){pushErr('图表配置错误: '+(e&&e.message?e.message:e));}});}).catch(function(){pushWarn('Chart.js 未加载（可能离线），图表未绘制');});}
function initToc(){var nav=document.querySelector('[data-art-toc]');if(!nav)return;var hs=document.querySelectorAll('article h2,article h3,.art-paper h2,.art-paper h3');if(!hs.length)hs=document.querySelectorAll('h2,h3');if(!hs.length)return;nav.innerHTML='';var title=document.createElement('div');title.className='art-toc-title';title.textContent=nav.getAttribute('data-art-toc')||'目录';nav.appendChild(title);hs.forEach(function(h,i){if(!h.id)h.id='art-sec-'+i;var a=document.createElement('a');a.href='#'+h.id;a.textContent=(h.innerText||h.textContent||'').trim().slice(0,80);if(h.tagName==='H3')a.className='sub';a.addEventListener('click',function(ev){ev.preventDefault();var target=document.getElementById(h.id);if(target)target.scrollIntoView({behavior:'smooth',block:'start'});});nav.appendChild(a);});}
function runDiag(){try{var body=document.body,de=document.documentElement;if(!body)return;var txt=(body.innerText||body.textContent||'').replace(/\\s+/g,'').trim();var media=document.querySelector('canvas,svg,img,video,iframe');if(!txt&&!media)pushWarn('页面似乎没有可见内容');if(de.scrollWidth>window.innerWidth+16)pushWarn('内容横向溢出，可能被截断');}catch(e){}}
function initCodeCopy(){document.querySelectorAll('pre').forEach(function(pre){if(pre.parentNode&&pre.parentNode.classList&&pre.parentNode.classList.contains('art-codeblock'))return;var wrap=document.createElement('div');wrap.className='art-codeblock';pre.parentNode.insertBefore(wrap,pre);wrap.appendChild(pre);var btn=document.createElement('button');btn.type='button';btn.className='art-copy-btn';btn.textContent='复制';btn.setAttribute('aria-label','复制代码');btn.addEventListener('click',function(ev){ev.preventDefault();ev.stopPropagation();var text=(pre.innerText||pre.textContent||'').replace(/^\\s+|\\s+$/g,'');if(!text)return;lastCopyBtn=btn;btn.textContent='复制中…';try{if(navigator.clipboard&&navigator.clipboard.writeText){navigator.clipboard.writeText(text).then(function(){btn.textContent='已复制';setTimeout(function(){if(btn.textContent==='已复制')btn.textContent='复制';},1300);}).catch(function(){post({type:'dsh-art:copy',text:text});});}else{post({type:'dsh-art:copy',text:text});}}catch(e){post({type:'dsh-art:copy',text:text});}});wrap.appendChild(btn);});}
function formatNum(v){if(!isFinite(v))return '—';var a=Math.abs(v);if(a>=100)return Number(v).toFixed(0);if(a>=10)return Number(v).toFixed(1);return Number(v).toFixed(2).replace(/0+$/,'').replace(/\\.$/,'');}
function makeExprFn(expr,varNames){var helpers=['x','t','i','sin','cos','tan','exp','log','sqrt','abs','pow','min','max','PI','E','floor','round'];var names=varNames.concat(helpers);var raw=Function.apply(null,names.concat('return ('+String(expr)+');'));return function(vars,x,i){var args=varNames.map(function(n){return vars[n];}).concat([x,x,i,Math.sin,Math.cos,Math.tan,Math.exp,Math.log,Math.sqrt,Math.abs,Math.pow,Math.min,Math.max,Math.PI,Math.E,Math.floor,Math.round]);var v=raw.apply(null,args);return (typeof v==='number'&&isFinite(v))?v:NaN;};}
function addToyRange(host,labelText,min,max,step,value,onChange,fmt){var lab=document.createElement('label');var a=document.createElement('span');a.textContent=labelText;var b=document.createElement('span');b.textContent=fmt?fmt(Number(value)):formatNum(Number(value));lab.appendChild(a);lab.appendChild(b);host.appendChild(lab);var inp=document.createElement('input');inp.type='range';inp.min=min;inp.max=max;inp.step=step;inp.value=value;inp.style.width='100%';inp.style.accentColor='#0a84ff';host.appendChild(inp);inp.addEventListener('input',function(){var v=Number(inp.value);b.textContent=fmt?fmt(v):formatNum(v);onChange(v);});return inp;}
function drawPlot(cv,xs,series){var W=cv.width,H=cv.height,padL=46,padR=14,padT=24,padB=30;var ctx=cv.getContext('2d');ctx.clearRect(0,0,W,H);var minY=Infinity,maxY=-Infinity;series.forEach(function(s){s.ys.forEach(function(v){if(isFinite(v)){if(v<minY)minY=v;if(v>maxY)maxY=v;}});});if(!isFinite(minY)||!isFinite(maxY)){minY=-1;maxY=1;}if(Math.abs(maxY-minY)<1e-6){maxY+=1;minY-=1;}var pad=(maxY-minY)*0.1;minY-=pad;maxY+=pad;ctx.font='11px -apple-system,BlinkMacSystemFont,"Segoe UI",sans-serif';ctx.lineWidth=1;ctx.strokeStyle='rgba(15,23,42,.08)';ctx.fillStyle='#86868b';for(var g=0;g<=4;g++){var gy=padT+(H-padT-padB)*g/4;ctx.beginPath();ctx.moveTo(padL,gy);ctx.lineTo(W-padR,gy);ctx.stroke();ctx.textAlign='right';ctx.textBaseline='middle';ctx.fillText(formatNum(maxY-(maxY-minY)*g/4),padL-7,gy);}var xmin=xs[0],xmax=xs[xs.length-1];ctx.textAlign='center';ctx.textBaseline='top';ctx.fillText(formatNum(xmin),padL,H-padB+8);ctx.fillText(formatNum(xmax),W-padR-10,H-padB+8);function X(x){return padL+(W-padL-padR)*(x-xmin)/((xmax-xmin)||1);}function Y(y){return padT+(H-padT-padB)*(1-(y-minY)/(maxY-minY));}series.forEach(function(s){ctx.beginPath();var started=false;for(var i=0;i<s.ys.length;i++){var y=s.ys[i],x=xs[i];if(!isFinite(y)){started=false;continue;}if(!started){ctx.moveTo(X(x),Y(y));started=true;}else{ctx.lineTo(X(x),Y(y));}}ctx.strokeStyle=s.color||'#0a84ff';ctx.lineWidth=s.width||2.2;ctx.setLineDash(s.dash||[]);ctx.lineJoin='round';ctx.stroke();});ctx.setLineDash([]);var lx=padL,ly=12;ctx.textAlign='left';ctx.textBaseline='middle';series.forEach(function(s){ctx.fillStyle=s.color||'#0a84ff';ctx.fillRect(lx,ly,13,3);ctx.fillStyle='#515154';ctx.fillText(s.name||'',lx+18,ly+1);lx+=18+ctx.measureText(s.name||'').width+16;});}
function setupPlotToy(host,cfg){host.innerHTML='';host.classList.add('art-sim');if(cfg.title){var t=document.createElement('div');t.className='art-toy-title';t.textContent=cfg.title;host.appendChild(t);}var vars={};(cfg.vars||[]).forEach(function(spec){var id=spec.name;vars[id]=Number(spec.value);addToyRange(host,spec.label||id,spec.min,spec.max,spec.step||0.01,spec.value,function(v){vars[id]=v;update();});});var readout=document.createElement('div');readout.className='art-readout';host.appendChild(readout);var cv=document.createElement('canvas');cv.width=720;cv.height=Number(cfg.height)||280;host.appendChild(cv);if(cfg.note){var p=document.createElement('p');p.className='art-muted';p.textContent=cfg.note;host.appendChild(p);}var xcfg=Object.assign({min:-5,max:5,samples:200},cfg.x||{});var varNames=Object.keys(vars);var funcs=(cfg.funcs||[]).map(function(f){return{name:f.name||f.expr,color:f.color||'#0a84ff',dash:f.dash?[5,5]:null,fn:makeExprFn(f.expr,varNames)};});if(!funcs.length)funcs=[{name:'y = x',color:'#0a84ff',fn:makeExprFn('x',varNames)}];var reads=(cfg.readout||[]).map(function(r){return{label:r.label||r.name||'',fn:makeExprFn(r.expr,varNames)};});function update(){var n=Math.max(2,Math.min(2000,Number(xcfg.samples)||200));var xs=[];for(var i=0;i<n;i++)xs.push(Number(xcfg.min)+(Number(xcfg.max)-Number(xcfg.min))*i/(n-1));var series=funcs.map(function(f){var ys=[];for(var i=0;i<n;i++)ys.push(f.fn(vars,xs[i],i));return{name:f.name,color:f.color,dash:f.dash,ys:ys};});drawPlot(cv,xs,series);readout.innerHTML='';reads.forEach(function(r){var d=document.createElement('div');var st=document.createElement('strong');st.textContent=formatNum(r.fn(vars,0,0));var sp=document.createElement('span');sp.textContent=r.label;d.appendChild(st);d.appendChild(sp);readout.appendChild(d);});}update();}
function setupSmoothToy(host,cfg){host.innerHTML='';host.classList.add('art-sim');if(cfg.title){var t=document.createElement('div');t.className='art-toy-title';t.textContent=cfg.title;host.appendChild(t);}var alpha=isFinite(Number(cfg.alpha))?Number(cfg.alpha):0.35;var noise=isFinite(Number(cfg.noise))?Number(cfg.noise):4;var n=Math.max(8,Math.min(300,Number(cfg.samples)||64));var seed=Number(cfg.seed)||7;var truth;try{truth=makeExprFn(cfg.truth||'sin(x*6.283*2.2)*28 + x*18',[]);}catch(e){pushWarn('互动实验台 truth 表达式无效，使用默认轨迹');truth=makeExprFn('sin(x*6.283*2.2)*28 + x*18',[]);}var trueY=[];for(var i=0;i<n;i++)trueY.push(truth({},i/(n-1),i));addToyRange(host,'平滑强度 α',0,1,0.01,alpha,function(v){alpha=v;update();},function(v){return Math.round(v*100)+'%';});addToyRange(host,'观测噪声 σ',0,12,0.5,noise,function(v){noise=v;update();},function(v){return v.toFixed(1);});var readout=document.createElement('div');readout.className='art-readout';host.appendChild(readout);var cv=document.createElement('canvas');cv.width=720;cv.height=Number(cfg.height)||260;host.appendChild(cv);var note=document.createElement('p');note.className='art-muted';note.textContent=cfg.note||'示意模型：真实轨迹 + 确定性随机抖动；拖动滑块观察轨迹抖动、平均残差与综合代价的变化。';host.appendChild(note);function update(){var obs=[];for(var i=0;i<n;i++){var r=Math.sin((i+1)*12.9898+seed*78.233)*43758.5453;r=r-Math.floor(r);obs.push(trueY[i]+(r-0.5)*2*noise);}var s=[],y=obs[0];for(var i=0;i<n;i++){y=y+(1-alpha)*(obs[i]-y);s.push(y);}var jitter=0,resid=0;for(var i=1;i<n;i++){jitter+=Math.abs((s[i]-s[i-1])-(trueY[i]-trueY[i-1]));resid+=Math.abs(s[i]-trueY[i]);}jitter/=(n-1);resid/=n;var loss=jitter*0.55+resid*0.45;readout.innerHTML='';[['轨迹抖动',jitter],['平均残差',resid],['综合代价',loss]].forEach(function(pair){var d=document.createElement('div');var st=document.createElement('strong');st.textContent=pair[1].toFixed(2);var sp=document.createElement('span');sp.textContent=pair[0];d.appendChild(st);d.appendChild(sp);readout.appendChild(d);});var xs=[];for(var i=0;i<n;i++)xs.push(i/(n-1));drawPlot(cv,xs,[{name:'真实轨迹',color:'rgba(26,162,96,.85)',width:2,ys:trueY},{name:'观测',color:'rgba(134,134,139,.4)',width:1.2,ys:obs},{name:'稳定轨迹',color:'#0a84ff',width:2.4,ys:s}]);}update();}
function initToys(){document.querySelectorAll('[data-art-toy]').forEach(function(host){try{var kind=host.getAttribute('data-art-toy');var cfg=JSON.parse(host.getAttribute('data-art-config')||'{}');if(kind==='plot')setupPlotToy(host,cfg);else if(kind==='smooth')setupSmoothToy(host,cfg);else{host.textContent='未知的互动实验台：'+kind;}}catch(e){pushErr('互动实验台配置错误: '+(e&&e.message?e.message:e));host.textContent='互动实验台配置错误：'+(e&&e.message?e.message:e);}});}
function initKit(){try{renderMath();renderCharts();initToc();initCodeCopy();initToys();}catch(e){pushErr(e&&e.message?e.message:e);}setTimeout(runDiag,900);setTimeout(runDiag,2200);setTimeout(runDiag,4200);}
if(window.ResizeObserver){try{new ResizeObserver(reportHeight).observe(document.documentElement);}catch(e){}}
window.addEventListener('load',function(){reportHeight();setTimeout(runDiag,500);});
if(document.readyState==='loading'){document.addEventListener('DOMContentLoaded',initKit);}else{initKit();}
setTimeout(reportHeight,150);setTimeout(reportHeight,800);setTimeout(reportHeight,2000);
})();`

    function addToHead(html, tags) {
      if (/<\/head>/i.test(html)) return html.replace(/<\/head>/i, tags + '</head>')
      const bodyOpen = /<body[\s>]/i.exec(html)
      if (bodyOpen) return html.slice(0, bodyOpen.index) + '<head>' + tags + '</head>' + html.slice(bodyOpen.index)
      return tags + html
    }

    function buildDocHtml(rawHtml) {
      const str = String(rawHtml || '')
      const bridgeTag = '<script>' + BRIDGE_SCRIPT + '</scr' + 'ipt>'
      const kitTag = '<style data-dsh-art-kit="1">' + ART_KIT_CSS + '</style>'
      if (/^\s*<!doctype\s+html|^\s*<html[\s>]/i.test(str)) {
        return addToHead(str, kitTag + bridgeTag)
      }
      const inner = /<article[\s>]/i.test(str) ? str : `<article class="art-paper">${str}</article>`
      return `<!doctype html><html lang="zh-CN"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><style>${PAPER_CSS}</style>${kitTag}${bridgeTag}</head><body>${inner}</body></html>`
    }

    function buildStandaloneHtml(title, rawHtml) {
      const str = String(rawHtml || '')
      const kitTag = '<style data-dsh-art-kit="1">' + ART_KIT_CSS + '</style>'
      if (/^\s*<!doctype\s+html|^\s*<html[\s>]/i.test(str)) return addToHead(str, kitTag)
      const safeTitle = String(title || 'Art 作品').replace(/[<>&"]/g, '')
      const inner = /<article[\s>]/i.test(str) ? str : `<article class="art-paper">${str}</article>`
      return `<!doctype html><html lang="zh-CN"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>${safeTitle}</title><style>${PAPER_CSS}</style>${kitTag}</head><body>${inner}</body></html>`
    }

    function downloadHtml(filename, content) {
      const blob = new Blob([content], { type: 'text/html;charset=utf-8' })
      const url = URL.createObjectURL(blob)
      const a = document.createElement('a')
      a.href = url
      a.download = filename || 'art.html'
      document.body.appendChild(a)
      a.click()
      a.remove()
      setTimeout(() => URL.revokeObjectURL(url), 3000)
    }

    function copyToClipboard(text) {
      const value = String(text || '')
      if (typeof navigator !== 'undefined' && navigator.clipboard && typeof navigator.clipboard.writeText === 'function') {
        return navigator.clipboard.writeText(value)
      }
      return new Promise((resolve, reject) => {
        try {
          const ta = document.createElement('textarea')
          ta.value = value
          ta.style.position = 'fixed'
          ta.style.opacity = '0'
          document.body.appendChild(ta)
          ta.select()
          const ok = document.execCommand('copy')
          ta.remove()
          if (ok) resolve(); else reject(new Error('copy unavailable'))
        } catch (err) { reject(err) }
      })
    }

    function stripFenceWrapper(code) {
      let t = String(code || '').trim()
      const m = /^```[a-zA-Z-]*\s*\n([\s\S]*?)\n?```$/.exec(t)
      if (m) t = m[1].trim()
      return t
    }

    /** Supports: (1) meta JSON first line + raw HTML body; (2) pure JSON {title,html}; (3) {ref}. */
    function parseArtCode(code) {
      const t = stripFenceWrapper(code)
      if (!t) return null
      try {
        const obj = JSON.parse(t)
        if (obj && typeof obj === 'object' && !Array.isArray(obj)) {
          if (obj.ref) return { kind: 'ref', ref: String(obj.ref), title: obj.title || '作品引用' }
          if (typeof obj.html === 'string') return { kind: 'html', id: obj.id, title: obj.title || '未命名作品', summary: obj.summary || '', tags: Array.isArray(obj.tags) ? obj.tags : [], html: obj.html }
        }
      } catch { /* try hybrid */ }
      const nl = t.indexOf('\n')
      if (nl > 0) {
        const head = t.slice(0, nl).trim()
        try {
          const meta = JSON.parse(head)
          if (meta && typeof meta === 'object' && !Array.isArray(meta)) {
            if (meta.ref) return { kind: 'ref', ref: String(meta.ref), title: meta.title || '作品引用' }
            let body = t.slice(nl + 1).trim()
            body = body.replace(/^```html\s*\n/i, '').replace(/\n?```$/, '').trim()
            if (body) return { kind: 'html', id: meta.id, title: meta.title || '未命名作品', summary: meta.summary || '', tags: Array.isArray(meta.tags) ? meta.tags : [], html: body }
          }
        } catch { /* not hybrid either */ }
      }
      return null
    }

    // Cache in-flight/resolved library operations by content signature so React remounts never duplicate or hang.
    const autoStoreCache = new Map()
    // Thumbnails: cache html per item version (id -> { version, html, pending }).
    const artThumbCache = new Map()

    function folderName(p) {
      const s = String(p || '').replace(/[\\/]+$/, '')
      const i = Math.max(s.lastIndexOf('/'), s.lastIndexOf('\\'))
      return i >= 0 ? s.slice(i + 1) : s
    }

    function buildArtGroups(items, catalog, query, filter, currentSessionId) {
      const workspaces = (catalog && catalog.workspaces) || []
      const sessionsById = (catalog && catalog.sessionsById) || {}
      const wsBySession = new Map()
      for (const w of workspaces) {
        for (const sid of (w.sessionIds || [])) wsBySession.set(sid, w)
      }
      const q = String(query || '').trim().toLowerCase()
      const groups = []
      const seen = new Map()
      for (const it of items) {
        if (filter === 'session' && currentSessionId && !(it.sessionIds || []).includes(currentSessionId)) continue
        if (filter === 'fav' && !it.favorite) continue
        const sids = Array.isArray(it.sessionIds) ? it.sessionIds : []
        const sid = it.lastSessionId || sids[sids.length - 1] || null
        const sess = sid ? sessionsById[sid] : null
        const ws = (sid && wsBySession.get(sid)) || (sess && sess.cwd ? workspaces.find(w => w.path === sess.cwd) : null)
        const wsLabel = ws ? (ws.title || folderName(ws.path) || '未命名项目') : '未归属作品'
        const sessLabel = sess
          ? (sess.title || (sess.blank ? '新会话' : '未命名会话'))
          : (sid === 'demo-seed' ? '示例 / 未关联会话' : (sid ? '未找到对应会话' : '未关联会话'))
        if (q) {
          const hay = [it.title, it.summary, (it.tags || []).join(' '), wsLabel, sessLabel].join(' ').toLowerCase()
          if (!hay.includes(q)) continue
        }
        const wsKey = ws ? 'w:' + ws.workspaceId : 'w:unassigned'
        const sessKey = (ws ? ws.workspaceId : 'unassigned') + '|' + (sid || 'none')
        let g = seen.get(wsKey)
        if (!g) {
          g = { key: wsKey, label: wsLabel, path: (ws && ws.path) || '', count: 0, sessions: [], sessionSeen: new Map() }
          seen.set(wsKey, g)
          groups.push(g)
        }
        let s = g.sessionSeen.get(sessKey)
        if (!s) {
          s = { key: sessKey, label: sessLabel, items: [] }
          g.sessionSeen.set(sessKey, s)
          g.sessions.push(s)
        }
        s.items.push(it)
        g.count++
      }
      return groups
    }

    function buildThumbHtml(rawHtml) {
      const base = buildStandaloneHtml('Art 缩略图', rawHtml)
      const css = '<style>html,body{overflow:hidden!important;height:100%!important;}body{pointer-events:none!important;}*{animation:none!important;transition:none!important;}::-webkit-scrollbar{display:none!important;width:0!important;height:0!important;}</style>'
      return base.includes('</head>') ? base.replace('</head>', css + '</head>') : css + base
    }

    function ArtThumb(props) {
      const { html, title, large, variant } = props
      const cover = variant === 'cover'
      const wrapRef = useRef(null)
      const [boxWidth, setBoxWidth] = useState(280)
      useEffect(() => {
        if (!cover) return undefined
        const el = wrapRef.current
        if (!el) return undefined
        const update = () => {
          const w = Math.round(el.clientWidth || 0)
          if (w > 60) setBoxWidth(w)
        }
        update()
        if (typeof ResizeObserver !== 'undefined') {
          const ro = new ResizeObserver(update)
          ro.observe(el)
          return () => ro.disconnect()
        }
        return undefined
      }, [cover])
      const width = cover ? boxWidth : (large ? 200 : 96)
      const height = Math.round(width * 563 / 900)
      const wrapClass = 'da-thumb' + (cover ? ' da-thumb-cover' : '') + (!html ? ' da-thumb-fallback' : '')
      const wrapStyle = cover
        ? { width: '100%', aspectRatio: '16 / 10', fontSize: '28px' }
        : { width: width + 'px', height: height + 'px', fontSize: large ? 30 : 18 }
      if (!html) {
        return h('div', {
          ref: cover ? wrapRef : undefined,
          className: wrapClass,
          style: wrapStyle,
          'aria-hidden': 'true',
        }, 'A')
      }
      return h('div', { ref: cover ? wrapRef : undefined, className: wrapClass, style: wrapStyle, 'aria-hidden': 'true' }, h('iframe', {
        title: '作品缩略图：' + (title || ''),
        sandbox: '',
        loading: 'lazy',
        referrerPolicy: 'no-referrer',
        srcDoc: buildThumbHtml(html),
        tabIndex: -1,
        style: {
          width: '900px', height: '563px', border: '0', display: 'block', pointerEvents: 'none',
          transform: 'scale(' + (width / 900) + ')', transformOrigin: 'top left', background: '#fbfaf7',
        },
      }))
    }

    function FolderGlyph(props) {
      const size = (props && props.size) || 13
      return h('svg', {
        width: size, height: size, viewBox: '0 0 24 24', fill: 'none', stroke: 'currentColor',
        strokeWidth: 1.8, strokeLinecap: 'round', strokeLinejoin: 'round',
        'aria-hidden': 'true', style: { flex: 'none', opacity: 0.8 },
      }, h('path', { d: 'M3 7a2 2 0 0 1 2-2h4l2 2h8a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z' }))
    }
    function cacheKeyOf(parsed, sessionId) {
      return 'html:' + (parsed.id || '') + ':' + parsed.html + '|s:' + (sessionId || '')
    }
    function mapRefItem(r, parsed) {
      return {
        id: r.meta.id, version: r.meta.version, html: r.html,
        title: parsed.title && parsed.title !== '作品引用' ? parsed.title : r.meta.title,
        tags: r.meta.tags || [], summary: r.meta.summary || '', status: 'saved',
      }
    }

    function resolveArtForFence(parsed, sessionId) {
      if (parsed.kind === 'ref') {
        // ref cards are NOT cached forever: callers poll so live updates to the library item propagate.
        apiJson('/dsh-art/api/meta', { method: 'POST', body: JSON.stringify({ id: parsed.ref, sessionId }) }).catch(() => {})
        return apiJson('/dsh-art/api/item?id=' + encodeURIComponent(parsed.ref)).then(r => mapRefItem(r, parsed))
      }
      const key = cacheKeyOf(parsed, sessionId)
      if (autoStoreCache.has(key)) return autoStoreCache.get(key)
      const p = (async () => {
        const r = await apiJson('/dsh-art/api/save', {
          method: 'POST',
          body: JSON.stringify({ id: parsed.id, title: parsed.title, summary: parsed.summary, tags: parsed.tags, html: parsed.html, sessionId }),
        })
        return {
          id: r.id, version: r.version, html: parsed.html, title: parsed.title,
          tags: parsed.tags || [], summary: parsed.summary, status: 'saved',
        }
      })()
      autoStoreCache.set(key, p)
      p.catch(() => autoStoreCache.delete(key))
      return p
    }

    function hostApiUrl(relPath) {
      return new URL('api/dsh-art/' + relPath.replace(/^\/+/, ''), document.baseURI).toString()
    }

    async function apiJson(pathname, options) {
      // Callers pass '/dsh-art/api/<op>'; normalize onto the shared connection /api bridge.
      const op = pathname.startsWith('/dsh-art/api/') ? pathname.slice('/dsh-art/api/'.length) : pathname.replace(/^\/+/, '')
      const qIndex = op.indexOf('?')
      const base = qIndex >= 0 ? op.slice(0, qIndex) : op
      const query = qIndex >= 0 ? op.slice(qIndex) : ''
      const url = new URL('api/dsh-art/' + base, document.baseURI)
      if (query) url.search = query.slice(1)
      const res = await fetch(url.toString(), {
        headers: { 'content-type': 'application/json' },
        credentials: 'same-origin',
        ...options,
      })
      const data = await res.json().catch(() => ({}))
      if (!res.ok) throw new Error(data.error || ('HTTP ' + res.status))
      return data
    }

    function sendChatMessage(ctx, sessionId, text) {
      const sessions = ctx.get('sessions', false)
      if (!sessions || !sessionId) throw new Error('当前会话服务不可用')
      const conv = sessions.scope(sessionId).get('conversation')
      return Promise.resolve(conv.send(text))
    }

    function insertComposerDraft(ctx, sessionId, text) {
      const sessions = ctx.get('sessions', false)
      if (!sessions || !sessionId) throw new Error('当前会话服务不可用')
      const scoped = sessions.scope(sessionId)
      const conv = scoped.get('conversation')
      if (conv?.input?.for) {
        conv.input.for(scoped).setDraft(text)
      } else if (conv?.input?.setDraft) {
        conv.input.setDraft(text)
      } else {
        throw new Error('输入框接口不可用')
      }
    }

    const UI_CSS = `
.da-root{font-family:-apple-system,BlinkMacSystemFont,"SF Pro Text","SF Pro Display","Segoe UI","PingFang SC","Hiragino Sans GB","Microsoft YaHei",sans-serif;-webkit-font-smoothing:antialiased;
  --da-ink:var(--dsw-alias-label-primary,#1d1d1f);
  --da-ink2:var(--dsw-alias-label-secondary,#6e6e73);
  --da-ink3:var(--dsw-alias-label-tertiary,#8e8e93);
  --da-accent:var(--dsw-alias-state-business-primary,#0a84ff);
  --da-bg:var(--dsw-alias-bg-layer-1,#ffffff);
  --da-line:color-mix(in srgb,var(--da-ink) 11%,transparent);
  --da-fill:color-mix(in srgb,var(--da-ink) 5%,transparent);
  --da-glass:color-mix(in srgb,var(--da-bg) 58%,transparent);
  --da-glass-strong:color-mix(in srgb,var(--da-bg) 84%,transparent);
  --da-shadow:0 12px 34px color-mix(in srgb,#0b1220 10%,transparent),0 1px 2px color-mix(in srgb,#0b1220 6%,transparent);
  --da-inset:inset 0 1px 0 color-mix(in srgb,white 22%,transparent);
}
.da-card{position:relative;margin:14px 0;border-radius:22px;border:1px solid var(--da-line);background:linear-gradient(140deg,color-mix(in srgb,var(--da-accent) 7%,var(--da-bg)),var(--da-bg) 48%,color-mix(in srgb,#34d399 5%,var(--da-bg)));box-shadow:var(--da-shadow);}
.da-bar{display:flex;align-items:center;gap:7px;flex-wrap:wrap;padding:9px 11px;background:linear-gradient(180deg,color-mix(in srgb,var(--da-bg) 72%,transparent),color-mix(in srgb,var(--da-bg) 48%,transparent));backdrop-filter:blur(26px) saturate(180%);-webkit-backdrop-filter:blur(26px) saturate(180%);border-bottom:1px solid var(--da-line);border-radius:21px 21px 0 0;box-shadow:var(--da-inset);}
.da-cardbody{border-radius:0 0 21px 21px;overflow:hidden;background:#fbfaf7;}
.da-logo{width:26px;height:26px;border-radius:8px;background:linear-gradient(135deg,#6f8cff,#2f6bff 52%,#2dd4bf);color:#fff;font-weight:800;font-size:14px;display:inline-flex;align-items:center;justify-content:center;flex-shrink:0;box-shadow:0 3px 8px color-mix(in srgb,#2f6bff 35%,transparent),var(--da-inset);}
.da-title{font-size:13.5px;font-weight:650;color:var(--da-ink);overflow:hidden;text-overflow:ellipsis;white-space:nowrap;max-width:230px;letter-spacing:-.01em;}
.da-badge{font-size:10.5px;padding:2px 8px;border-radius:999px;background:color-mix(in srgb,var(--da-accent) 11%,transparent);color:var(--da-accent);white-space:nowrap;border:1px solid color-mix(in srgb,var(--da-accent) 16%,transparent);}
.da-saved{font-size:10.5px;padding:2px 8px;border-radius:999px;background:color-mix(in srgb,var(--dsw-alias-state-success-primary,#1a9e5c) 11%,transparent);color:var(--dsw-alias-state-success-primary,#16803c);white-space:nowrap;border:1px solid color-mix(in srgb,var(--dsw-alias-state-success-primary,#1a9e5c) 16%,transparent);}
.da-muted{font-size:11px;color:var(--da-ink3);white-space:nowrap;}
.da-spacer{flex:1;min-width:4px;}
.da-btn{display:inline-flex;align-items:center;justify-content:center;gap:5px;height:30px;padding:0 12px;border-radius:999px;border:1px solid var(--da-line);background:color-mix(in srgb,var(--da-bg) 55%,transparent);backdrop-filter:blur(16px) saturate(160%);-webkit-backdrop-filter:blur(16px) saturate(160%);color:var(--da-ink2);font-family:inherit;font-size:12.5px;font-weight:500;line-height:1;cursor:pointer;white-space:nowrap;transition:background .16s,color .16s,border-color .16s,transform .12s;}
.da-btn:hover{background:var(--da-glass-strong);color:var(--da-ink);border-color:color-mix(in srgb,var(--da-accent) 30%,var(--da-line));}
.da-btn:active{transform:scale(.97);}
.da-btn:disabled{opacity:.4;cursor:default;transform:none;}
.da-btn-on{background:color-mix(in srgb,var(--da-accent) 14%,var(--da-bg));border-color:color-mix(in srgb,var(--da-accent) 40%,transparent);color:var(--da-accent);}
.da-btn-primary{background:var(--da-accent);border-color:transparent;color:#fff;font-weight:600;box-shadow:0 4px 14px color-mix(in srgb,var(--da-accent) 35%,transparent);}
.da-btn-primary:hover{background:color-mix(in srgb,var(--da-accent) 88%,#000);color:#fff;border-color:transparent;}
.da-iconbtn{display:inline-flex;align-items:center;justify-content:center;width:30px;height:30px;padding:0;border-radius:50%;border:1px solid var(--da-line);background:color-mix(in srgb,var(--da-bg) 55%,transparent);backdrop-filter:blur(16px) saturate(160%);-webkit-backdrop-filter:blur(16px) saturate(160%);color:var(--da-ink2);cursor:pointer;flex:none;transition:background .16s,color .16s,border-color .16s,transform .12s;}
.da-iconbtn:hover{background:var(--da-glass-strong);color:var(--da-ink);border-color:color-mix(in srgb,var(--da-accent) 30%,var(--da-line));}
.da-iconbtn:active{transform:scale(.94);}
.da-iconbtn-on{background:color-mix(in srgb,#f5b400 16%,var(--da-bg));color:#c28a00;border-color:color-mix(in srgb,#f5b400 35%,transparent);}
.da-iconbtn-danger:hover{color:var(--dsw-alias-state-error-primary,#d94848);border-color:color-mix(in srgb,var(--dsw-alias-state-error-primary,#d94848) 35%,transparent);}
.da-iconbtn.da-btn-on{background:color-mix(in srgb,var(--da-accent) 14%,var(--da-bg));border-color:color-mix(in srgb,var(--da-accent) 40%,transparent);color:var(--da-accent);}
.da-menu{position:absolute;top:calc(100% + 8px);right:0;z-index:30;min-width:158px;padding:6px;border-radius:16px;border:1px solid var(--da-line);background:var(--da-glass-strong);backdrop-filter:blur(30px) saturate(190%);-webkit-backdrop-filter:blur(30px) saturate(190%);box-shadow:0 16px 40px color-mix(in srgb,#0b1220 18%,transparent),var(--da-inset);display:flex;flex-direction:column;gap:2px;animation:daPop .14s ease-out;}
@keyframes daPop{from{opacity:0;transform:translateY(-4px) scale(.98)}to{opacity:1;transform:none}}
.da-menu-item{display:flex;align-items:center;gap:8px;height:32px;padding:0 10px;border:0;border-radius:10px;background:transparent;color:var(--da-ink);font-family:inherit;font-size:12.5px;text-align:left;cursor:pointer;white-space:nowrap;}
.da-menu-item:hover{background:var(--da-fill);}
.da-notice{font-size:12px;padding:7px 14px;background:color-mix(in srgb,var(--da-accent) 8%,transparent);color:var(--da-ink);border-bottom:1px solid var(--da-line);}
.da-diag{display:flex;align-items:center;gap:8px;flex-wrap:wrap;padding:8px 12px;font-size:12px;line-height:1.5;background:color-mix(in srgb,var(--dsw-alias-state-warn-primary,#c97a00) 9%,transparent);border-bottom:1px solid var(--da-line);color:var(--da-ink);}
.da-diag-text{flex:1;min-width:160px;color:var(--da-ink2);word-break:break-word;}
.da-diag-icon{flex:none;color:var(--dsw-alias-state-warn-primary,#c97a00);font-size:14px;}
.da-theater{position:fixed;inset:0;width:100%;height:100vh;height:100dvh;box-sizing:border-box;max-width:none;max-height:none;margin:0;padding:0;border:0;background:#fbfaf7;color:var(--da-ink);display:flex;flex-direction:column;z-index:9999;}
.da-theater::backdrop{background:rgba(15,23,42,.35);}
html[data-windows-titlebar]:not([data-fullscreen]) .da-theater{padding-top:var(--dsh-windows-titlebar-height, 0px);background:var(--dsw-specific-sidebar-fill, #fbfaf7);}
.da-theater-bar{display:flex;align-items:center;gap:9px;flex:none;height:54px;padding:0 16px;border-bottom:1px solid var(--da-line);background:linear-gradient(180deg,color-mix(in srgb,var(--da-bg) 82%,transparent),color-mix(in srgb,var(--da-bg) 66%,transparent));backdrop-filter:blur(24px) saturate(180%);-webkit-backdrop-filter:blur(24px) saturate(180%);}
.da-theater-title{font-size:14px;font-weight:650;letter-spacing:-.01em;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;}
.da-pre{margin:0;padding:14px 16px;max-height:460px;overflow:auto;font-size:12px;font-family:ui-monospace,SFMono-Regular,Menlo,monospace;color:var(--da-ink2);background:#fbfaf7;white-space:pre-wrap;word-break:break-word;}
.da-skeleton{padding:28px 22px;color:var(--da-ink2);font-size:13px;}
@keyframes daPulse{0%,100%{opacity:.35}50%{opacity:1}}
.da-pulse{animation:daPulse 1.3s infinite ease-in-out;}
/* Library — liquid glass */
.da-lib{position:relative;display:flex;flex-direction:column;width:100%;height:100%;min-height:0;color:var(--da-ink);font-size:13px;overflow:hidden;background:var(--dsw-alias-bg-base,#f5f5f7);}
.da-lib::before{content:"";position:absolute;inset:-25%;pointer-events:none;z-index:0;background:radial-gradient(34% 42% at 16% 10%,color-mix(in srgb,#6d8dff 27%,transparent) 0%,transparent 70%),radial-gradient(34% 40% at 86% 4%,color-mix(in srgb,#c084fc 22%,transparent) 0%,transparent 70%),radial-gradient(40% 46% at 72% 92%,color-mix(in srgb,#34d399 18%,transparent) 0%,transparent 72%);filter:blur(46px);opacity:.85;}
.da-lib>*{position:relative;z-index:1;}
.da-lib-inner{flex:1;min-height:0;display:flex;flex-direction:column;width:100%;max-width:1280px;margin:0 auto;padding:12px 16px 14px;box-sizing:border-box;}
.da-view-list .da-lib-inner{max-width:960px;}
.da-view-detail .da-lib-inner{max-width:1040px;}
.da-lib-top{margin:0 0 6px;padding:12px 14px;border-radius:22px;border:1px solid var(--da-line);background:linear-gradient(150deg,color-mix(in srgb,var(--da-bg) 75%,transparent),color-mix(in srgb,var(--da-bg) 48%,transparent));backdrop-filter:blur(30px) saturate(190%);-webkit-backdrop-filter:blur(30px) saturate(190%);box-shadow:var(--da-shadow),var(--da-inset);display:flex;flex-direction:column;gap:10px;flex-shrink:0;}
.da-row{display:flex;align-items:center;gap:6px;min-width:0;}
.da-search{position:relative;flex:1;display:flex;align-items:center;min-width:0;}
.da-search-icon{position:absolute;left:11px;top:50%;transform:translateY(-50%);color:var(--da-ink3);pointer-events:none;display:inline-flex;}
.da-input{width:100%;height:32px;min-width:0;font-family:inherit;font-size:12.5px;padding:0 12px 0 33px;border-radius:999px;border:1px solid var(--da-line);background:color-mix(in srgb,var(--da-bg) 50%,transparent);color:var(--da-ink);outline:none;transition:border-color .15s,box-shadow .15s,background .15s;}
.da-input::placeholder{color:var(--da-ink3);}
.da-input:focus{border-color:color-mix(in srgb,var(--da-accent) 50%,transparent);box-shadow:0 0 0 3px color-mix(in srgb,var(--da-accent) 16%,transparent);background:color-mix(in srgb,var(--da-bg) 72%,transparent);}
.da-seg{display:inline-flex;align-items:center;gap:2px;padding:3px;border-radius:999px;border:1px solid var(--da-line);background:color-mix(in srgb,var(--da-ink) 4%,transparent);}
.da-seg-btn{height:26px;padding:0 12px;border-radius:999px;border:0;background:transparent;color:var(--da-ink2);font-family:inherit;font-size:12px;font-weight:500;cursor:pointer;white-space:nowrap;transition:background .15s,color .15s,box-shadow .15s;}
.da-seg-btn:hover{color:var(--da-ink);}
.da-seg-on{background:var(--da-bg);color:var(--da-ink);font-weight:650;box-shadow:0 1px 4px color-mix(in srgb,#0b1220 13%,transparent),var(--da-inset);}
.da-list{flex:1;overflow:auto;padding:6px 2px 24px;}
.da-group{margin-bottom:20px;}
.da-group-head{display:flex;align-items:center;gap:9px;padding:4px 4px 9px;}
.da-group-icon{width:28px;height:28px;border-radius:9px;display:inline-flex;align-items:center;justify-content:center;background:color-mix(in srgb,var(--da-accent) 13%,var(--da-bg));color:var(--da-accent);border:1px solid color-mix(in srgb,var(--da-accent) 18%,transparent);flex:none;box-shadow:var(--da-inset);}
.da-group-name{flex:0 1 auto;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;font-size:15px;font-weight:700;letter-spacing:-.015em;color:var(--da-ink);}
.da-group-count{font-size:11px;font-weight:500;color:var(--da-ink3);white-space:nowrap;}
.da-session{margin-bottom:15px;}
.da-sess-head{display:flex;align-items:center;gap:6px;width:fit-content;max-width:100%;padding:4px 11px;margin:0 0 8px 2px;border-radius:999px;border:1px solid var(--da-line);background:color-mix(in srgb,var(--da-bg) 52%,transparent);backdrop-filter:blur(18px) saturate(170%);-webkit-backdrop-filter:blur(18px) saturate(170%);font-size:11.5px;color:var(--da-ink2);}
.da-sess-dot{width:6px;height:6px;border-radius:50%;flex:none;background:var(--da-accent);opacity:.7;}
.da-sess-name{min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;}
.da-sess-count{font-size:10.5px;color:var(--da-ink3);}
.da-item{display:flex;align-items:center;gap:14px;padding:10px;margin-bottom:10px;border-radius:20px;border:1px solid var(--da-line);cursor:pointer;background:linear-gradient(140deg,color-mix(in srgb,var(--da-bg) 72%,transparent),color-mix(in srgb,var(--da-bg) 44%,transparent));backdrop-filter:blur(26px) saturate(180%);-webkit-backdrop-filter:blur(26px) saturate(180%);box-shadow:var(--da-shadow),var(--da-inset);transition:border-color .16s,box-shadow .16s,transform .16s;}
.da-item:hover{border-color:color-mix(in srgb,var(--da-accent) 40%,var(--da-line));box-shadow:0 16px 38px color-mix(in srgb,#0b1220 14%,transparent),var(--da-inset);transform:translateY(-1px);}
.da-item:active{transform:scale(.995);}
.da-thumb{flex:none;border-radius:14px;overflow:hidden;border:1px solid var(--da-line);background:#fbfaf7;box-shadow:0 4px 12px color-mix(in srgb,#0b1220 12%,transparent);position:relative;}
.da-thumb-cover{width:100%;aspect-ratio:16 / 10;border-radius:16px;}
.da-thumb-cover iframe{position:absolute;top:0;left:0;}
.da-thumb-fallback{display:flex;align-items:center;justify-content:center;background:linear-gradient(140deg,#e0e7ff,#ecfdf5);color:#4f46e5;font-weight:800;font-family:-apple-system,sans-serif;}
.da-info{flex:1;min-width:0;display:flex;flex-direction:column;justify-content:center;gap:3px;}
.da-item-title{font-weight:650;font-size:14px;letter-spacing:-.01em;line-height:1.4;color:var(--da-ink);overflow:hidden;text-overflow:ellipsis;white-space:nowrap;}
.da-summary{font-size:12px;line-height:1.55;color:var(--da-ink2);display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden;}
.da-meta{display:flex;align-items:center;gap:5px;flex-wrap:wrap;margin-top:5px;}
.da-tag{font-size:10px;line-height:1.6;padding:1px 8px;border-radius:999px;background:var(--da-fill);color:var(--da-ink2);border:1px solid color-mix(in srgb,var(--da-ink) 5%,transparent);}
.da-grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(250px,1fr));gap:16px;align-items:stretch;}
.da-item-grid{flex-direction:column;align-items:stretch;gap:10px;margin-bottom:0;padding:10px;}
.da-item-grid .da-info{padding:0 3px 3px;gap:4px;}
.da-item-grid .da-item-title{white-space:normal;display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;font-size:14.5px;line-height:1.45;}
.da-item-grid .da-summary{-webkit-line-clamp:2;}
.da-scroll{flex:1;min-height:0;overflow:auto;padding:6px 2px 18px;}
.da-pre-box{margin:0;padding:14px;font-size:11.5px;line-height:1.6;font-family:ui-monospace,Menlo,monospace;white-space:pre-wrap;word-break:break-word;background:color-mix(in srgb,var(--da-bg) 55%,transparent);border:1px solid var(--da-line);border-radius:16px;backdrop-filter:blur(20px) saturate(160%);-webkit-backdrop-filter:blur(20px) saturate(160%);}
.da-paper{flex:1;min-height:0;margin:8px 0 2px;border-radius:22px;overflow:hidden;border:1px solid var(--da-line);background:#fbfaf7;box-shadow:var(--da-shadow);display:flex;}
.da-ver{padding:12px 14px;border-radius:16px;border:1px solid var(--da-line);margin-bottom:8px;background:color-mix(in srgb,var(--da-bg) 55%,transparent);backdrop-filter:blur(20px) saturate(160%);-webkit-backdrop-filter:blur(20px) saturate(160%);}
.da-detail-head{display:flex;align-items:center;gap:10px;min-width:0;}
.da-detail-titles{flex:1;min-width:0;display:flex;flex-direction:column;gap:2px;}
.da-detail-title{margin:0;font-size:15px;font-weight:700;letter-spacing:-.015em;color:var(--da-ink);overflow:hidden;text-overflow:ellipsis;white-space:nowrap;}
.da-detail-sub{display:flex;align-items:center;gap:6px;flex-wrap:wrap;font-size:11px;color:var(--da-ink3);}
.da-detail-bar{display:flex;align-items:center;gap:7px;flex-wrap:wrap;}
/* Folder-first home (资料空间) */
.da-crumb{display:flex;align-items:center;gap:8px;flex-wrap:wrap;padding:6px 4px 12px;font-size:13px;color:var(--da-ink2);}
.da-crumb-btn{display:inline-flex;align-items:center;gap:5px;height:30px;padding:0 12px;border-radius:999px;border:1px solid var(--da-line);background:color-mix(in srgb,var(--da-bg) 55%,transparent);color:var(--da-ink2);font-family:inherit;font-size:12.5px;font-weight:500;cursor:pointer;white-space:nowrap;}
.da-crumb-btn:hover{background:var(--da-glass-strong);color:var(--da-ink);}
.da-crumb-sep{color:var(--da-ink3);opacity:.7;}
.da-crumb-cur{display:inline-flex;align-items:center;gap:7px;min-width:0;font-size:14px;font-weight:700;letter-spacing:-.01em;color:var(--da-ink);}
.da-crumb-cur span{overflow:hidden;text-overflow:ellipsis;white-space:nowrap;}
.da-crumb-count{font-size:11px;font-weight:500;color:var(--da-ink3);margin-left:2px;}
.da-home-section{margin:0 0 2px;}
.da-sec-head{display:flex;align-items:center;gap:8px;padding:4px 4px 11px;min-width:0;}
.da-sec-title{margin:0;font-size:15px;font-weight:700;letter-spacing:-.015em;color:var(--da-ink);}
.da-sec-count{font-size:11px;color:var(--da-ink3);white-space:nowrap;}
.da-home-divider{height:1px;margin:6px 4px 18px;background:linear-gradient(90deg,transparent,var(--da-line) 10%,var(--da-line) 90%,transparent);}
.da-recent-origin{font-size:10.5px;color:var(--da-ink3);overflow:hidden;text-overflow:ellipsis;white-space:nowrap;}
.da-empty{padding:28px 16px;text-align:center;color:var(--da-ink3);font-size:12.5px;line-height:1.8;}
.da-empty-title{font-size:13px;font-weight:600;color:var(--da-ink2);}
.da-folder-grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(220px,1fr));gap:20px;padding:2px 2px 16px;}
.da-folder-card{display:flex;flex-direction:column;gap:9px;padding:0;border:0;background:transparent;text-align:left;font-family:inherit;cursor:pointer;min-width:0;}
.da-folder-cover{position:relative;width:100%;aspect-ratio:4 / 3;border-radius:22px;overflow:hidden;border:1px solid var(--da-line);background:linear-gradient(150deg,color-mix(in srgb,var(--da-bg) 82%,#eef2ff),color-mix(in srgb,var(--da-bg) 72%,#ecfdf5));box-shadow:var(--da-shadow),var(--da-inset);transition:transform .16s ease,box-shadow .16s ease,border-color .16s ease;display:flex;align-items:center;justify-content:center;}
.da-folder-card:hover .da-folder-cover{transform:translateY(-2px);border-color:color-mix(in srgb,var(--da-accent) 38%,var(--da-line));box-shadow:0 16px 40px color-mix(in srgb,#0b1220 14%,transparent),var(--da-inset);}
.da-folder-card:active .da-folder-cover{transform:scale(.99);}
.da-folder-empty{color:var(--da-ink3);opacity:.65;display:inline-flex;}
.da-folder-minis{position:absolute;inset:0;}
.da-folder-mini{position:absolute;width:56%;left:22%;top:16%;filter:drop-shadow(0 8px 16px rgba(15,23,42,.14));}
.da-folder-mini .da-thumb{border-radius:10px;box-shadow:none;border-color:rgba(255,255,255,.7);}
.da-folder-mini-0{transform:rotate(-6deg) translate(-11%,3%);}
.da-folder-mini-1{transform:rotate(4deg) translate(10%,1%);}
.da-folder-mini-2{transform:rotate(-1deg) translate(0,-3%);}
.da-folder-mini:only-child{transform:rotate(-2deg) translate(0,2%);}
.da-folder-badge{position:absolute;left:50%;bottom:12px;transform:translateX(-50%);width:38px;height:38px;border-radius:12px;display:flex;align-items:center;justify-content:center;background:var(--da-glass-strong);backdrop-filter:blur(18px) saturate(170%);-webkit-backdrop-filter:blur(18px) saturate(170%);border:1px solid var(--da-line);color:var(--da-accent);box-shadow:0 4px 12px rgba(15,23,42,.14),var(--da-inset);}
.da-folder-name{font-size:14px;font-weight:650;letter-spacing:-.01em;color:var(--da-ink);overflow:hidden;text-overflow:ellipsis;white-space:nowrap;}
.da-folder-meta{font-size:11.5px;color:var(--da-ink3);overflow:hidden;text-overflow:ellipsis;white-space:nowrap;margin-top:-4px;}
.da-folder-list{display:flex;flex-direction:column;gap:4px;padding:0 2px 16px;}
.da-folder-row{display:flex;align-items:center;gap:14px;width:100%;padding:11px 12px;border:0;border-radius:16px;background:transparent;font-family:inherit;text-align:left;cursor:pointer;color:var(--da-ink);transition:background .15s ease;}
.da-folder-row:hover{background:color-mix(in srgb,var(--da-bg) 62%,transparent);}
.da-folder-row + .da-folder-row{border-top:1px solid var(--da-line);border-radius:0;}
.da-folder-row-icon{flex:none;width:46px;height:46px;border-radius:13px;display:flex;align-items:center;justify-content:center;background:linear-gradient(150deg,color-mix(in srgb,var(--da-bg) 90%,#eef2ff),color-mix(in srgb,var(--da-bg) 78%,#ecfdf5));border:1px solid var(--da-line);color:var(--da-ink2);box-shadow:var(--da-inset);}
.da-folder-row-main{flex:1;min-width:0;display:flex;flex-direction:column;gap:2px;}
.da-folder-row-title{font-size:14px;font-weight:650;letter-spacing:-.01em;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;}
.da-folder-row-sub{font-size:11.5px;color:var(--da-ink3);overflow:hidden;text-overflow:ellipsis;white-space:nowrap;}
.da-folder-row-trail{display:flex;align-items:center;gap:8px;flex:none;color:var(--da-ink3);font-size:11.5px;}
.da-folder-row-count{font-size:11px;padding:1px 8px;border-radius:999px;background:var(--da-fill);color:var(--da-ink2);}
/* Typography, comfort and polish (v0.6) */
.da-root{font-size:13.5px;}
.da-lib-top{padding:16px 18px;gap:12px;border-radius:24px;}
.da-row{gap:8px;}
.da-logo{width:28px;height:28px;border-radius:9px;font-size:15px;}
.da-lib-title{font-size:19px;font-weight:700;letter-spacing:-.02em;color:var(--da-ink);white-space:nowrap;}
.da-count-pill{font-size:11.5px;line-height:1.6;padding:2px 9px;border-radius:999px;background:var(--da-fill);color:var(--da-ink2);white-space:nowrap;}
.da-search-icon{left:12px;}
.da-input{height:36px;font-size:13px;padding:0 14px 0 35px;background:color-mix(in srgb,var(--da-bg) 56%,transparent);}
.da-search-icon svg{width:16px;height:16px;}
.da-btn{height:34px;padding:0 14px;font-size:13px;font-weight:550;gap:6px;}
.da-iconbtn{width:34px;height:34px;}
.da-btn-primary{background:linear-gradient(135deg,#1b8cff,#0a6fe8);box-shadow:0 6px 16px color-mix(in srgb,#0a84ff 30%,transparent);}
.da-btn-primary:hover{background:linear-gradient(135deg,#0d7ff2,#005fd1);}
.da-seg{gap:3px;padding:3px;align-items:center;}
.da-seg-btn{display:inline-flex;align-items:center;justify-content:center;height:28px;padding:0 14px;font-size:12.5px;font-weight:550;line-height:1;flex:none;}
.da-seg-btn.da-seg-icon{width:34px;min-width:34px;height:28px;padding:0;}
.da-seg-btn.da-seg-icon svg{display:block;margin:0;}
.da-seg-btn svg{width:16px;height:16px;}
.da-list{padding:14px 14px 28px;}
.da-sec-head{gap:9px;padding:2px 4px 12px;}
.da-sec-title{font-size:17px;font-weight:700;letter-spacing:-.02em;}
.da-sec-count{font-size:11.5px;line-height:1.6;padding:1px 8px;border-radius:999px;background:var(--da-fill);color:var(--da-ink2);}
.da-muted{font-size:11.5px;}
.da-folder-grid{gap:22px;}
.da-folder-cover{border-radius:24px;}
.da-folder-name{font-size:15px;font-weight:700;letter-spacing:-.015em;}
.da-folder-meta{font-size:12px;margin-top:-5px;}
.da-folder-row{padding:12px 14px;gap:15px;min-height:70px;border-radius:18px;}
.da-folder-row-icon{width:48px;height:48px;border-radius:14px;}
.da-folder-row-title{font-size:15px;font-weight:650;}
.da-folder-row-sub{font-size:12px;}
.da-folder-row-count{font-size:11.5px;padding:2px 9px;}
.da-crumb{flex-shrink:0;margin:0;padding:2px 4px 10px;gap:9px;}
.da-crumb-btn{height:34px;padding:0 14px;font-size:13px;gap:6px;}
.da-crumb-cur{font-size:16px;gap:8px;}
.da-crumb-count{font-size:11.5px;padding:2px 9px;border-radius:999px;background:var(--da-fill);color:var(--da-ink2);}
.da-sess-head{font-size:12px;padding:5px 12px;gap:7px;margin:0 0 10px 2px;}
.da-item{border-radius:22px;padding:11px;gap:15px;margin-bottom:12px;}
.da-item-title{font-size:14.5px;font-weight:650;}
.da-summary{font-size:12.5px;line-height:1.6;}
.da-recent-origin{font-size:11px;margin-bottom:1px;}
.da-tag{font-size:10.5px;padding:2px 9px;}
.da-detail-title{font-size:17px;}
.da-detail-sub{font-size:11.5px;}
.da-detail-head{gap:12px;}
.da-detail-bar{gap:8px;}
.da-menu-item{height:34px;font-size:13px;padding:0 11px;}
.da-theater-bar{height:56px;gap:10px;padding:0 18px;}
.da-theater-title{font-size:15px;min-width:0;}
@media (max-width:640px){.da-theater-bar{height:50px;gap:8px;padding:0 10px;}.da-theater-title{font-size:13.5px;}.da-theater-bar .da-btn{height:32px;padding:0 11px;font-size:12.5px;gap:4px;}.da-theater-bar .da-logo{width:24px;height:24px;border-radius:8px;font-size:13px;}}
@media (max-height:480px){.da-theater-bar{height:46px;}}
.da-btn:focus-visible,.da-iconbtn:focus-visible,.da-seg-btn:focus-visible,.da-crumb-btn:focus-visible,.da-folder-row:focus-visible,.da-item:focus-visible{outline:2px solid color-mix(in srgb,var(--da-accent) 70%,transparent);outline-offset:2px;}
.da-folder-card:focus-visible{outline:none;}
.da-folder-card:focus-visible .da-folder-cover{outline:2px solid color-mix(in srgb,var(--da-accent) 70%,transparent);outline-offset:3px;}
`

    function ArtIcon() {
      return h('span', { className: 'da-logo', 'aria-hidden': 'true' }, 'A')
    }

    function ArtPanelIcon(props) {
      const size = (props && props.size) || 18
      return h('svg', {
        width: size, height: size, viewBox: '0 0 24 24', fill: 'none',
        stroke: 'currentColor', strokeWidth: 1.7, strokeLinecap: 'round', strokeLinejoin: 'round',
        'aria-hidden': 'true', style: { display: 'block' },
      }, [
        h('rect', { key: 'r', x: 3.5, y: 3.5, width: 17, height: 17, rx: 4 }),
        h('path', { key: 'a', d: 'M8.2 16.2 L12 7.8 L15.8 16.2 M9.7 13.4 H14.3' }),
        h('circle', { key: 'd', cx: 17.6, cy: 6.6, r: 1.3, fill: 'currentColor', stroke: 'none' }),
      ])
    }

    function Glyph(props) {
      const size = props.size || 16
      const s = {
        width: size, height: size, viewBox: '0 0 24 24', fill: 'none', stroke: 'currentColor',
        strokeWidth: 1.8, strokeLinecap: 'round', strokeLinejoin: 'round',
        'aria-hidden': 'true', style: { display: 'block', flex: 'none' },
      }
      const p = (d, key) => h('path', { key: key || d.slice(0, 8), d })
      switch (props.name) {
        case 'search': return h('svg', s, [h('circle', { key: 'c', cx: 11, cy: 11, r: 7 }), h('path', { key: 'l', d: 'M20 20l-3.6-3.6' })])
        case 'refresh': return h('svg', s, [p('M20 11a8 8 0 0 0-14.8-3.2', 'a'), p('M5 4.5v4h4', 'b'), p('M4 13a8 8 0 0 0 14.8 3.2', 'c'), p('M19 19.5v-4h-4', 'd')])
        case 'back': return h('svg', s, p('M14.5 5.5L8 12l6.5 6.5'))
        case 'star': return h('svg', Object.assign({}, s, { fill: props.filled ? 'currentColor' : 'none' }), p('M12 3.6l2.6 5.3 5.8.8-4.2 4.1 1 5.8L12 16.9 6.8 19.6l1-5.8L3.6 9.7l5.8-.8z'))
        case 'download': return h('svg', s, [p('M12 4v11', 'a'), p('M8 11l4 4 4-4', 'b'), p('M5 19.5h14', 'c')])
        case 'trash': return h('svg', s, [p('M4 7h16', 'a'), p('M9.5 7V5.2A1.2 1.2 0 0 1 10.7 4h2.6a1.2 1.2 0 0 1 1.2 1.2V7', 'b'), p('M6.5 7l.9 12.1A1.2 1.2 0 0 0 8.6 20.3h6.8a1.2 1.2 0 0 0 1.2-1.2L17.5 7', 'c'), p('M10 11v5.5', 'd'), p('M14 11v5.5', 'e')])
        case 'code': return h('svg', s, [p('M8.5 8L4.5 12l4 4', 'a'), p('M15.5 8l4 4-4 4', 'b'), p('M13.5 6l-3 12', 'c')])
        case 'pick': return h('svg', s, [h('circle', { key: 'c', cx: 12, cy: 12, r: 6.5 }), p('M12 2.8v3.4', 'a'), p('M12 17.8v3.4', 'b'), p('M2.8 12h3.4', 'c'), p('M17.8 12h3.4', 'd')])
        case 'expand': return h('svg', s, [p('M7 9.2l5-5 5 5', 'a'), p('M7 14.8l5 5 5-5', 'b')])
        case 'library': return h('svg', s, [h('rect', { key: 'a', x: 4, y: 4, width: 6.5, height: 6.5, rx: 1.6 }), h('rect', { key: 'b', x: 13.5, y: 4, width: 6.5, height: 6.5, rx: 1.6 }), h('rect', { key: 'c', x: 4, y: 13.5, width: 6.5, height: 6.5, rx: 1.6 }), h('rect', { key: 'd', x: 13.5, y: 13.5, width: 6.5, height: 6.5, rx: 1.6 })])
        case 'more': return h('svg', Object.assign({}, s, { fill: 'currentColor', stroke: 'none' }), [h('circle', { key: 'a', cx: 5.5, cy: 12, r: 1.6 }), h('circle', { key: 'b', cx: 12, cy: 12, r: 1.6 }), h('circle', { key: 'c', cx: 18.5, cy: 12, r: 1.6 })])
        case 'play': return h('svg', s, h('path', { key: 'p', d: 'M8 5.2l11 6.8-11 6.8z', fill: 'currentColor', stroke: 'none' }))
        case 'grid': return h('svg', s, [h('rect', { key: 'a', x: 4, y: 4, width: 6.5, height: 6.5, rx: 1.6 }), h('rect', { key: 'b', x: 13.5, y: 4, width: 6.5, height: 6.5, rx: 1.6 }), h('rect', { key: 'c', x: 4, y: 13.5, width: 6.5, height: 6.5, rx: 1.6 }), h('rect', { key: 'd', x: 13.5, y: 13.5, width: 6.5, height: 6.5, rx: 1.6 })])
        case 'list': return h('svg', s, [p('M8 6h12', 'a'), p('M8 12h12', 'b'), p('M8 18h12', 'c'), h('circle', { key: 'd', cx: 4, cy: 6, r: 1.1, fill: 'currentColor', stroke: 'none' }), h('circle', { key: 'e', cx: 4, cy: 12, r: 1.1, fill: 'currentColor', stroke: 'none' }), h('circle', { key: 'f', cx: 4, cy: 18, r: 1.1, fill: 'currentColor', stroke: 'none' })])
        case 'quote': return h('svg', s, p('M9 11H5.5A1.5 1.5 0 0 0 4 12.5v3A1.5 1.5 0 0 0 5.5 17H8a1 1 0 0 0 1-1v-5zm10 0h-3.5A1.5 1.5 0 0 0 14 12.5v3a1.5 1.5 0 0 0 1.5 1.5H18a1 1 0 0 0 1-1v-5z'))
        default: return null
      }
    }

    function ArtTheater(props) {
      const { title, html, itemId, sendText, insertDraftText, onClose, onDiag } = props
      const dialogRef = useRef(null)
      const frameRef = useRef(null)
      useEffect(() => {
        const d = dialogRef.current
        if (!d) return undefined
        const onCancel = (ev) => { ev.preventDefault(); onClose() }
        d.addEventListener('cancel', onCancel)
        try {
          if (!d.open) {
            if (typeof d.showModal === 'function') d.showModal()
            else d.setAttribute('open', '')
          }
        } catch { try { d.setAttribute('open', '') } catch { /* ignore */ } }
        return () => {
          d.removeEventListener('cancel', onCancel)
          try { if (d.open && typeof d.close === 'function') d.close() } catch { /* ignore */ }
        }
      }, [])
      useEffect(() => {
        const onMsg = (ev) => {
          const cw = frameRef.current ? frameRef.current.contentWindow : null
          if (!cw || ev.source !== cw) return
          const d = ev.data
          if (!d || typeof d.type !== 'string' || d.type.indexOf('dsh-art:') !== 0) return
          if (d.type === 'dsh-art:send' && d.text) {
            const idPart = itemId ? '（id=' + itemId + '）' : ''
            sendText('[来自 Art 作品《' + (title || '') + '》' + idPart + '的互动] ' + d.text)
              .catch((e) => { try { insertDraftText(d.text) } catch { /* ignore */ } })
          } else if (d.type === 'dsh-art:open-url') {
            try {
              const u = new URL(String(d.url || ''))
              if (u.protocol === 'https:' || u.protocol === 'http:') window.open(u.toString(), '_blank', 'noopener,noreferrer')
            } catch { /* ignore */ }
          } else if (d.type === 'dsh-art:diag' && typeof onDiag === 'function') {
            onDiag(d)
          } else if (d.type === 'dsh-art:copy' && typeof d.text === 'string') {
            copyToClipboard(d.text.slice(0, 200000)).then(() => {
              try { cw.postMessage({ type: 'dsh-art:copied', ok: true }, '*') } catch { /* ignore */ }
            }).catch(() => {
              try { cw.postMessage({ type: 'dsh-art:copied', ok: false }, '*') } catch { /* ignore */ }
            })
          }
        }
        window.addEventListener('message', onMsg)
        return () => window.removeEventListener('message', onMsg)
      }, [title, itemId, sendText, insertDraftText, onDiag])
      return h('dialog', { ref: dialogRef, className: 'da-theater', 'aria-label': 'Art 全屏演示' }, [
        h('div', { key: 'bar', className: 'da-theater-bar' }, [
          h('button', { key: 'x', className: 'da-btn', onClick: onClose, title: '退出全屏演示', 'aria-label': '退出全屏演示' }, [
            h(Glyph, { key: 'g', name: 'back', size: 15 }), '退出演示',
          ]),
          h(ArtIcon, { key: 'logo' }),
          h('strong', { key: 't', className: 'da-theater-title' }, title || 'Art 演示'),
          h('span', { key: 'sp', style: { flex: 1 } }),
        ]),
        h('iframe', {
          key: 'frame', ref: frameRef, title: title || 'Art 全屏演示',
          sandbox: 'allow-scripts', referrerPolicy: 'no-referrer',
          srcDoc: buildDocHtml(html),
          style: { flex: 1, width: '100%', minHeight: 0, border: '0', background: '#fbfaf7', display: 'block' },
        }),
      ])
    }

    function ArtFenceCard(props) {
      const { code, streaming, sessionId, sendText, insertDraftText, openLibrary } = props
      const parsed = useMemo(() => parseArtCode(code), [code])
      const [resolved, setResolved] = useState(null)
      const [height, setHeight] = useState(520)
      const [expanded, setExpanded] = useState(false)
      const [mode, setMode] = useState('preview')
      const [pickOn, setPickOn] = useState(false)
      const [notice, setNotice] = useState('')
      const [retryTick, setRetryTick] = useState(0)
      const [moreOpen, setMoreOpen] = useState(false)
      const [diag, setDiag] = useState(null)
      const [theater, setTheater] = useState(false)
      const iframeRef = useRef(null)
      const noticeTimer = useRef(null)
      const menuRef = useRef(null)

      const flash = useCallback((msg) => {
        setNotice(msg)
        if (noticeTimer.current) clearTimeout(noticeTimer.current)
        noticeTimer.current = setTimeout(() => setNotice(''), 3800)
      }, [])

      const contentKey = parsed ? JSON.stringify(parsed) : ''

      useEffect(() => {
        setDiag(null)
        setTheater(false)
      }, [contentKey])

      useEffect(() => {
        if (!moreOpen) return undefined
        const onDown = (ev) => {
          if (menuRef.current && !menuRef.current.contains(ev.target)) setMoreOpen(false)
        }
        const onKey = (ev) => { if (ev.key === 'Escape') setMoreOpen(false) }
        document.addEventListener('mousedown', onDown)
        document.addEventListener('keydown', onKey)
        return () => {
          document.removeEventListener('mousedown', onDown)
          document.removeEventListener('keydown', onKey)
        }
      }, [moreOpen])

      useEffect(() => {
        if (!parsed || streaming) return undefined
        let cancelled = false
        resolveArtForFence(parsed, sessionId)
          .then((val) => { if (!cancelled) setResolved(val) })
          .catch((err) => {
            if (!cancelled) {
              setResolved({ id: null, version: 0, html: parsed.html || '', title: parsed.title, tags: parsed.tags || [], summary: parsed.summary || '', status: 'untracked' })
              flash('作品库同步失败（内联展示不受影响）：' + String(err.message || err))
            }
          })
        return () => { cancelled = true }
      }, [contentKey, streaming, retryTick])

      // Live-sync referenced library items so old chat cards update in place on new versions.
      useEffect(() => {
        if (!parsed || parsed.kind !== 'ref' || streaming) return undefined
        let cancelled = false
        const timer = setInterval(() => {
          if (typeof document !== 'undefined' && document.visibilityState === 'hidden') return
          apiJson('/dsh-art/api/item?id=' + encodeURIComponent(parsed.ref))
            .then(r => {
              if (cancelled) return
              setResolved(prev => (!prev || prev.version !== r.meta.version || prev.html !== r.html) ? mapRefItem(r, parsed) : prev)
            })
            .catch(() => {})
        }, 6000)
        return () => { cancelled = true; clearInterval(timer) }
      }, [contentKey, streaming])

      useEffect(() => {
        const onMsg = (ev) => {
          const cw = iframeRef.current ? iframeRef.current.contentWindow : null
          if (!cw || ev.source !== cw) return
          const d = ev.data
          if (!d || typeof d.type !== 'string' || d.type.indexOf('dsh-art:') !== 0) return
          if (d.type === 'dsh-art:height') {
            const hpx = Math.round(Number(d.height) || 520)
            setHeight(Math.max(120, Math.min(20000, hpx)))
          } else if (d.type === 'dsh-art:diag') {
            const errs = Array.isArray(d.errors) ? d.errors : []
            const warns = Array.isArray(d.warnings) ? d.warnings : []
            setDiag(errs.length || warns.length ? { errors: errs, warnings: warns } : null)
          } else if (d.type === 'dsh-art:open-url') {
            try {
              const u = new URL(String(d.url || ''))
              if (u.protocol === 'https:' || u.protocol === 'http:') window.open(u.toString(), '_blank', 'noopener,noreferrer')
            } catch { /* ignore malformed url */ }
          } else if (d.type === 'dsh-art:send') {
            const idPart = resolved?.id ? '（id=' + resolved.id + '）' : ''
            sendText('[来自 Art 作品《' + (resolved?.title || parsed?.title || '') + '》' + idPart + '的互动] ' + d.text)
              .then(() => flash('已把这条指令发给 Agent，它会在下方回复 ↓'))
              .catch((e) => {
                try { insertDraftText(d.text); flash('已放入输入框，确认后发送') }
                catch (err) { flash('发送失败：' + (e.message || e)) }
              })
          } else if (d.type === 'dsh-art:picked') {
            setPickOn(false)
            const quote = (d.heading ? '（小节：' + d.heading + '）\n' : '') + '> ' + d.text
            try {
              insertDraftText('关于文章《' + (resolved?.title || parsed?.title || '') + '》中的这段内容：\n' + quote + '\n\n我的问题/想法：')
              flash('已摘录选中段落并放入输入框，补充你的想法后回车发送即可')
            } catch (e) {
              flash('回填输入框失败：' + (e.message || e))
            }
          } else if (d.type === 'dsh-art:pick') {
            setPickOn(Boolean(d.enabled))
          } else if (d.type === 'dsh-art:copy' && typeof d.text === 'string') {
            copyToClipboard(d.text.slice(0, 200000)).then(() => {
              flash('代码已复制到剪贴板')
              try { cw.postMessage({ type: 'dsh-art:copied', ok: true }, '*') } catch { /* ignore */ }
            }).catch(() => {
              flash('复制失败，可在源码视图手动复制')
              try { cw.postMessage({ type: 'dsh-art:copied', ok: false }, '*') } catch { /* ignore */ }
            })
          }
        }
        window.addEventListener('message', onMsg)
        return () => window.removeEventListener('message', onMsg)
      }, [sendText, insertDraftText, resolved?.title, parsed?.title])

      const docHtml = useMemo(() => {
        const raw = resolved ? resolved.html : parsed?.html || ''
        return raw ? buildDocHtml(raw) : ''
      }, [resolved?.html, parsed?.html])

      const togglePick = () => {
        const next = !pickOn
        setPickOn(next)
        const cw = iframeRef.current && iframeRef.current.contentWindow
        if (cw) cw.postMessage({ type: 'dsh-art:pick', enabled: next }, '*')
        if (next) flash('点选模式已开启：在下方文章里点击任意段落或卡片即可摘录')
      }

      const exportCurrent = () => {
        const raw = resolved ? resolved.html : parsed?.html || ''
        if (!raw) return
        downloadHtml((resolved?.title || parsed?.title || 'art-article') + '.html', buildStandaloneHtml(resolved?.title || parsed?.title, raw))
      }

      const title = resolved?.title || parsed?.title || 'Art 文章'
      const tags = (resolved?.tags || parsed?.tags || []).slice(0, 3)
      const iframeHeight = Math.min(height + 4, expanded ? 20000 : 760)

      const body = (() => {
        if (streaming) {
          return h('div', { className: 'da-skeleton da-pulse' }, [
            h('div', { key: '1', style: { fontWeight: 600, marginBottom: 8 } }, 'Art 正在生成「' + (parsed?.title || '图文卡片') + '」…'),
            h('div', { key: '2', style: { fontSize: 12, opacity: 0.8 } }, '已接收 ' + String(code || '').length + ' 字符，排版完成后自动呈现完整页面'),
          ])
        }
        if (!parsed) {
          return h('div', { className: 'da-skeleton' }, 'Art 代码块格式未识别：首行写 JSON 元数据（如 {"title":"标题"}），换行后写 HTML。')
        }
        if (parsed.kind === 'ref' && !resolved) {
          return h('div', { className: 'da-skeleton da-pulse' }, '正在从 Art 作品库载入「' + parsed.ref + '」…')
        }
        if (mode === 'source') {
          return h('pre', { className: 'da-pre' }, (resolved ? resolved.html : parsed.html) || code)
        }
        return h('iframe', {
          ref: iframeRef,
          title: title,
          sandbox: 'allow-scripts',
          referrerPolicy: 'no-referrer',
          srcDoc: docHtml,
          style: { display: 'block', width: '100%', border: '0', background: '#fbfaf7', height: iframeHeight + 'px', transition: 'height .2s ease' },
        })
      })()

      const saveBadge = resolved?.status === 'saved'
        ? h('span', { className: 'da-saved', key: 'saved' }, '● 已入库 v' + resolved.version)
        : (resolved?.status === 'untracked'
            ? h('button', {
                key: 'untracked', className: 'da-btn', style: { color: 'var(--dsw-alias-state-error-primary,#dc2626)', borderColor: 'var(--dsw-alias-state-error-primary,#dc2626)' },
                title: '作品库未同步成功，点击重试', onClick: () => { autoStoreCache.delete(cacheKeyOf(parsed, sessionId)); setRetryTick(t => t + 1) },
              }, '未入库 · 重试')
            : (streaming ? h('span', { className: 'da-muted', key: 'stream' }, '生成中') : null))

      const itemId = resolved?.id || (parsed?.kind === 'ref' ? parsed.ref : null)
      const diagEntries = diag ? [...(diag.errors || []), ...(diag.warnings || [])] : []
      const diagBar = diagEntries.length ? h('div', { className: 'da-diag', key: 'diag' }, [
        h('span', { key: 'i', className: 'da-diag-icon', 'aria-hidden': 'true' }, '⚠'),
        h('span', { key: 't', className: 'da-diag-text' }, (diag.errors?.length ? '渲染报错：' : '渲染提示：') + diagEntries.slice(0, 2).join('；')),
        h('button', {
          key: 'fix', className: 'da-btn',
          onClick: () => {
            const idPart = itemId ? '（id=' + itemId + '）' : ''
            const msg = '[Art 渲染修复] 作品《' + title + '》' + idPart + ' 渲染时出现问题：\n' + diagEntries.join('\n')
              + '\n请用 art_get 读取并按报错修复后，用相同的 id 调用 art_publish 保存新版本，并用 dsh-art 围栏引用该 id 展示。'
            sendText(msg).catch(e => flash('发送失败：' + (e.message || e)))
          },
        }, '让 Art 修复'),
        h('button', { key: 'x', className: 'da-iconbtn', title: '忽略', 'aria-label': '忽略渲染提示', onClick: () => setDiag(null) }, '×'),
      ]) : null

      return h('div', { className: 'da-root da-card', 'data-dsh-art-card': 'true' }, [
        h('style', { key: 'css' }, UI_CSS),
        h('div', { className: 'da-bar', key: 'bar' }, [
          h(ArtIcon, { key: 'logo' }),
          h('span', { className: 'da-title', key: 'title', title }, title),
          ...tags.map((t, i) => h('span', { className: 'da-badge', key: 'tag' + i }, t)),
          saveBadge,
          h('span', { className: 'da-spacer', key: 'sp' }),
          h('button', {
            key: 'pick', className: 'da-btn' + (pickOn ? ' da-btn-on' : ''),
            onClick: togglePick, title: '点选文章任意段落后回填到输入框',
            'aria-pressed': pickOn,
          }, [h(Glyph, { key: 'g', name: 'pick', size: 15 }), pickOn ? '退出点选' : '点选追问']),
          h('button', {
            key: 'exp', className: 'da-iconbtn', onClick: () => setExpanded(!expanded),
            title: expanded ? '收起高度' : '展开全篇', 'aria-label': expanded ? '收起高度' : '展开全篇',
          }, h(Glyph, { name: 'expand', size: 16 })),
          h('button', {
            key: 'lib', className: 'da-iconbtn',
            onClick: () => openLibrary(resolved?.id || (parsed?.kind === 'ref' ? parsed.ref : null)),
            title: '在作品库打开', 'aria-label': '在作品库打开',
          }, h(Glyph, { name: 'library', size: 16 })),
          h('div', { key: 'morewrap', ref: menuRef, style: { position: 'relative', display: 'inline-flex' } }, [
            h('button', {
              key: 'morebtn', className: 'da-iconbtn' + (moreOpen ? ' da-btn-on' : ''),
              onClick: () => setMoreOpen(!moreOpen), title: '更多操作', 'aria-label': '更多操作',
              'aria-expanded': moreOpen, 'aria-haspopup': 'menu',
            }, h(Glyph, { name: 'more', size: 16 })),
            moreOpen ? h('div', { key: 'menu', className: 'da-menu', role: 'menu' }, [
              h('button', {
                key: 'theater', className: 'da-menu-item', role: 'menuitem',
                onClick: () => { setTheater(true); setMoreOpen(false) },
              }, [h(Glyph, { key: 'g', name: 'play', size: 14 }), '全屏演示']),
              h('button', {
                key: 'mode', className: 'da-menu-item', role: 'menuitem',
                onClick: () => { setMode(mode === 'preview' ? 'source' : 'preview'); setMoreOpen(false) },
              }, [h(Glyph, { key: 'g', name: 'code', size: 15 }), mode === 'preview' ? '查看源码' : '回到预览']),
              h('button', {
                key: 'dl', className: 'da-menu-item', role: 'menuitem',
                onClick: () => { exportCurrent(); setMoreOpen(false) },
              }, [h(Glyph, { key: 'g', name: 'download', size: 15 }), '导出 HTML']),
            ]) : null,
          ]),
        ]),
        notice ? h('div', { className: 'da-notice', key: 'notice' }, notice) : null,
        diagBar,
        h('div', { key: 'body', className: 'da-cardbody' }, body),
        theater ? h(ArtTheater, {
          key: 'theater', title,
          html: (resolved ? resolved.html : parsed?.html) || '',
          itemId, sendText, insertDraftText,
          onClose: () => setTheater(false),
          onDiag: (d) => {
            const errs = Array.isArray(d.errors) ? d.errors : []
            const warns = Array.isArray(d.warnings) ? d.warnings : []
            setDiag(errs.length || warns.length ? { errors: errs, warnings: warns } : null)
          },
        }) : null,
      ])
    }

    function formatTime(iso) {
      if (!iso) return ''
      try {
        const d = new Date(iso)
        return (d.getMonth() + 1) + '/' + d.getDate() + ' ' + String(d.getHours()).padStart(2, '0') + ':' + String(d.getMinutes()).padStart(2, '0')
      } catch { return '' }
    }

    function ArtLibraryBody(props) {
      const { useTabInfo, sessionId, insertDraftText, sendText, getCatalog, subscribeCatalog, largeThumb } = props
      const tabInfo = typeof useTabInfo === 'function' ? useTabInfo() : null
      const navParams = tabInfo?.tab?.navigation?.params || null
      const navRevision = tabInfo?.tab?.navigation?.revision
      const [catalogTick, setCatalogTick] = useState(0)
      const [thumbTick, setThumbTick] = useState(0)
      const [viewMode, setViewMode] = useState(() => {
        try { return localStorage.getItem('dsh-art-view-mode') === 'grid' ? 'grid' : 'list' } catch { return 'list' }
      })
      const chooseViewMode = (mode) => {
        setViewMode(mode)
        try { localStorage.setItem('dsh-art-view-mode', mode) } catch { /* ignore */ }
      }

      const [items, setItems] = useState([])
      const [loading, setLoading] = useState(true)
      const [query, setQuery] = useState('')
      const [filter, setFilter] = useState('all')
      const [activeProject, setActiveProject] = useState(null)
      const [selectedId, setSelectedId] = useState(null)
      const [detail, setDetail] = useState(null)
      const [detailTab, setDetailTab] = useState('read')
      const [previewVersion, setPreviewVersion] = useState(null)
      const [versionHtml, setVersionHtml] = useState(null)
      const [msg, setMsg] = useState('')
      const [diag, setDiag] = useState(null)
      const [theater, setTheater] = useState(false)
      const iframeRef = useRef(null)
      const listRef = useRef(null)
      const msgTimer = useRef(null)

      const flash = useCallback((m) => {
        setMsg(m)
        if (msgTimer.current) clearTimeout(msgTimer.current)
        msgTimer.current = setTimeout(() => setMsg(''), 4200)
      }, [])

      const loadList = useCallback(async (silent) => {
        try {
          const r = await apiJson('/dsh-art/api/list')
          setItems(r.items || [])
          if (!silent) setLoading(false)
        } catch (e) {
          if (!silent) { setLoading(false); flash('读取作品库失败：' + (e.message || e)) }
        }
      }, [flash])

      useEffect(() => {
        loadList(false)
        const t = setInterval(() => loadList(true), 4000)
        return () => clearInterval(t)
      }, [loadList])

      useEffect(() => {
        if (listRef.current) listRef.current.scrollTop = 0
      }, [activeProject])

      // Keep project/session grouping in sync with workspace renames and session titles.
      useEffect(() => {
        if (typeof subscribeCatalog !== 'function') return undefined
        let unsub
        try { unsub = subscribeCatalog(() => setCatalogTick(t => t + 1)) } catch { /* ignore */ }
        setCatalogTick(t => t + 1)
        return () => { try { if (typeof unsub === 'function') unsub() } catch { /* ignore */ } }
      }, [subscribeCatalog])

      // Lazily load the HTML behind each item's current version and cache it for thumbnail iframes.
      useEffect(() => {
        let cancelled = false
        for (const it of items) {
          const cached = artThumbCache.get(it.id)
          if (cached && (cached.version === it.version || cached.pending === it.version)) continue
          artThumbCache.set(it.id, { version: cached && cached.version, html: cached && cached.html, pending: it.version })
          apiJson('/dsh-art/api/item?id=' + encodeURIComponent(it.id))
            .then(r => {
              const cur = artThumbCache.get(it.id)
              if (cur && cur.pending !== it.version) return
              artThumbCache.set(it.id, { version: it.version, html: r.html })
              if (!cancelled) setThumbTick(t => t + 1)
            })
            .catch(() => {
              if (!cancelled) { artThumbCache.delete(it.id); setThumbTick(t => t + 1) }
            })
        }
        return () => { cancelled = true }
      }, [items])

      useEffect(() => {
        if (navParams && typeof navParams.selectedId === 'string' && navParams.selectedId) {
          setSelectedId(navParams.selectedId)
        }
      }, [navParams?.selectedId, navRevision])

      const loadDetail = useCallback(async (id, version) => {
        if (!id) { setDetail(null); return }
        try {
          const r = await apiJson('/dsh-art/api/item?id=' + encodeURIComponent(id) + (version ? '&version=' + version : ''))
          setDetail(r)
          setPreviewVersion(version || null)
          setVersionHtml(null)
        } catch (e) {
          flash('载入作品失败：' + (e.message || e))
          setDetail(null)
        }
      }, [flash])

      useEffect(() => {
        setDetailTab('read')
        setVersionHtml(null)
        setPreviewVersion(null)
        setDiag(null)
        setTheater(false)
        loadDetail(selectedId, null)
      }, [selectedId, loadDetail])

      // Follow live version growth when Agent updates the same work (without interrupting history preview).
      useEffect(() => {
        if (!selectedId || versionHtml !== null || !detail?.meta?.version) return
        const fresh = items.find(it => it.id === selectedId)
        if (fresh && fresh.version !== detail.meta.version) loadDetail(selectedId, null)
      }, [items, selectedId, versionHtml, detail?.meta?.version, loadDetail])

      useEffect(() => {
        const onMsg = (ev) => {
          const cw = iframeRef.current ? iframeRef.current.contentWindow : null
          if (!cw || ev.source !== cw) return
          const d = ev.data
          if (!d || typeof d !== 'object') return
          if (d.type === 'dsh-art:send' && d.text) {
            const libIdPart = detail?.meta?.id ? '（id=' + detail.meta.id + '）' : ''
            sendText('[来自 Art 作品《' + (detail?.meta?.title || '') + '》' + libIdPart + '的互动] ' + d.text)
              .then(() => flash('已把互动指令发送给 Agent'))
              .catch(() => {
                try { insertDraftText(d.text); flash('已放入输入框，确认后发送') } catch (e) { flash('发送失败：' + e.message) }
              })
          } else if (d.type === 'dsh-art:open-url') {
            try {
              const u = new URL(String(d.url || ''))
              if (u.protocol === 'https:' || u.protocol === 'http:') window.open(u.toString(), '_blank', 'noopener,noreferrer')
            } catch { /* ignore */ }
          } else if (d.type === 'dsh-art:diag') {
            const errs = Array.isArray(d.errors) ? d.errors : []
            const warns = Array.isArray(d.warnings) ? d.warnings : []
            setDiag(errs.length || warns.length ? { errors: errs, warnings: warns } : null)
          } else if (d.type === 'dsh-art:copy' && typeof d.text === 'string') {
            copyToClipboard(d.text.slice(0, 200000)).then(() => {
              flash('代码已复制到剪贴板')
              try { cw.postMessage({ type: 'dsh-art:copied', ok: true }, '*') } catch { /* ignore */ }
            }).catch(() => {
              flash('复制失败，可在源码视图手动复制')
              try { cw.postMessage({ type: 'dsh-art:copied', ok: false }, '*') } catch { /* ignore */ }
            })
          }
        }
        window.addEventListener('message', onMsg)
        return () => window.removeEventListener('message', onMsg)
      }, [sendText, insertDraftText, detail?.meta?.title])

      const catalog = typeof getCatalog === 'function' ? getCatalog() : null
      const allGroups = buildArtGroups(items, catalog, '', 'all', sessionId)
      const groups = buildArtGroups(items, catalog, query, filter, sessionId)
      const activeGroup = activeProject ? allGroups.find(g => g.key === activeProject) : null
      const originById = new Map()
      for (const g of allGroups) {
        for (const s of g.sessions) {
          for (const it of s.items) {
            if (!originById.has(it.id)) originById.set(it.id, g.label + ' · ' + s.label)
          }
        }
      }

      const renderArtCard = (it, showOrigin) => {
        const tc = artThumbCache.get(it.id)
        const thumbHtml = tc && tc.version === it.version ? tc.html : null
        const origin = showOrigin ? originById.get(it.id) : ''
        return h('div', {
          key: it.id,
          className: 'da-item' + (viewMode === 'grid' ? ' da-item-grid' : ''),
          role: 'button',
          tabIndex: 0,
          onClick: () => setSelectedId(it.id),
          onKeyDown: (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); setSelectedId(it.id) } },
        }, [
          h(ArtThumb, {
            key: 'thumb', html: thumbHtml, title: it.title,
            large: Boolean(largeThumb), variant: viewMode === 'grid' ? 'cover' : undefined,
          }),
          h('div', { key: 'info', className: 'da-info' }, [
            origin ? h('div', { key: 'o', className: 'da-recent-origin', title: origin }, origin) : null,
            h('div', { key: 't', className: 'da-item-title', title: it.title }, it.title),
            it.summary ? h('div', { key: 's', className: 'da-summary' }, it.summary) : null,
            h('div', { key: 'm', className: 'da-meta' }, [
              ...(it.tags || []).slice(0, 3).map(t => h('span', { className: 'da-tag', key: t }, t)),
              it.favorite ? h('span', { key: 'fav', style: { color: '#eab308', fontSize: 11 } }, '★') : null,
              h('span', { key: 'v', className: 'da-muted', style: { marginLeft: 'auto' } }, 'v' + it.version + ' · ' + formatTime(it.updatedAt)),
            ]),
          ]),
        ])
      }

      const renderSessionGroup = (s) => h('div', { key: s.key, className: 'da-session' }, [
        h('div', { key: 'sh', className: 'da-sess-head', title: s.label }, [
          h('span', { key: 'dot', className: 'da-sess-dot', 'aria-hidden': 'true' }),
          h('span', { key: 'sn', className: 'da-sess-name' }, s.label),
          h('span', { key: 'sc', className: 'da-sess-count' }, s.items.length),
        ]),
        viewMode === 'grid'
          ? h('div', { key: 'grid', className: 'da-grid' }, s.items.map(it => renderArtCard(it, false)))
          : s.items.map(it => renderArtCard(it, false)),
      ])

      const renderProjectGroup = (g) => h('div', { key: g.key, className: 'da-group' }, [
        h('div', { key: 'gh', className: 'da-group-head', title: g.path || g.label }, [
          h('span', { key: 'glyph', className: 'da-group-icon' }, h(FolderGlyph)),
          h('span', { key: 'name', className: 'da-group-name' }, g.label),
          h('span', { key: 'count', className: 'da-group-count' }, g.count + ' 件'),
        ]),
        ...g.sessions.map(renderSessionGroup),
      ])

      const renderFolderCard = (g) => {
        const gItems = []
        const seenIds = new Set()
        for (const s of g.sessions) {
          for (const it of s.items) {
            if (!seenIds.has(it.id)) { seenIds.add(it.id); gItems.push(it) }
          }
        }
        const previews = gItems.slice(0, 3)
        const open = () => setActiveProject(g.key)
        const onKey = (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); open() } }
        if (viewMode === 'grid') {
          return h('div', { key: g.key, className: 'da-folder-card', role: 'button', tabIndex: 0, onClick: open, onKeyDown: onKey, title: g.path || g.label }, [
            h('div', { key: 'cover', className: 'da-folder-cover' }, [
              previews.length
                ? h('div', { key: 'minis', className: 'da-folder-minis' }, previews.map((it, idx) => {
                    const tc = artThumbCache.get(it.id)
                    const th = tc && tc.version === it.version ? tc.html : null
                    return h('div', { key: it.id, className: 'da-folder-mini da-folder-mini-' + idx },
                      h(ArtThumb, { html: th, title: it.title, variant: 'cover' }))
                  }))
                : h('span', { key: 'empty', className: 'da-folder-empty' }, h(FolderGlyph, { size: 46 })),
              h('span', { key: 'badge', className: 'da-folder-badge' }, h(FolderGlyph, { size: 19 })),
            ]),
            h('div', { key: 'name', className: 'da-folder-name' }, g.label),
            h('div', { key: 'meta', className: 'da-folder-meta' }, g.count + ' 件作品 · ' + g.sessions.length + ' 个会话'),
          ])
        }
        return h('div', { key: g.key, className: 'da-folder-row', role: 'button', tabIndex: 0, onClick: open, onKeyDown: onKey, title: g.path || g.label }, [
          h('span', { key: 'icon', className: 'da-folder-row-icon' }, h(FolderGlyph, { size: 21 })),
          h('div', { key: 'main', className: 'da-folder-row-main' }, [
            h('span', { key: 'title', className: 'da-folder-row-title' }, g.label),
            h('span', { key: 'sub', className: 'da-folder-row-sub' }, g.count + ' 件作品 · ' + g.sessions.length + ' 个会话' + (g.path ? ' · ' + g.path : '')),
          ]),
          h('div', { key: 'trail', className: 'da-folder-row-trail' }, [
            h('span', { key: 'count', className: 'da-folder-row-count' }, g.count + ' 件'),
            h('span', { key: 'arrow', 'aria-hidden': 'true', style: { fontSize: '18px', lineHeight: 1, color: 'var(--da-ink3)' } }, '›'),
          ]),
        ])
      }

      const toggleFav = async (it) => {
        try {
          await apiJson('/dsh-art/api/meta', { method: 'POST', body: JSON.stringify({ id: it.id, favorite: !it.favorite }) })
          loadList(true)
          if (selectedId === it.id) loadDetail(it.id, previewVersion)
        } catch (e) { flash('收藏失败：' + (e.message || e)) }
      }

      const restoreVersion = async (v) => {
        if (!selectedId) return
        try {
          const r = await apiJson('/dsh-art/api/restore', { method: 'POST', body: JSON.stringify({ id: selectedId, version: v }) })
          flash('已把 v' + v + ' 恢复为新版本 v' + r.version + '（原内容均保留）')
          await loadDetail(selectedId, null)
          loadList(true)
        } catch (e) { flash('回滚失败：' + (e.message || e)) }
      }

      const trashItem = async (id) => {
        try {
          await apiJson('/dsh-art/api/trash', { method: 'POST', body: JSON.stringify({ id }) })
          flash('已移入回收站（~/.dsh/dsh-art/trash 可找回）')
          setSelectedId(null)
          setDetail(null)
          loadList(true)
        } catch (e) { flash('删除失败：' + (e.message || e)) }
      }

      const quoteToAgent = (id, title) => {
        try {
          insertDraftText('请用 dsh-art 围栏引用作品库里的作品 {"ref":"' + id + '"}（标题：《' + title + '》）并展示给我们看：')
          flash('引用指令已放入输入框')
        } catch (e) { flash('无法写入输入框：' + (e.message || e)) }
      }

      if (selectedId && detail) {
        const meta = detail.meta
        const shownHtml = versionHtml !== null ? versionHtml : detail.html
        const diagEntries = diag ? [...(diag.errors || []), ...(diag.warnings || [])] : []
        return h('div', { className: 'da-root da-lib da-view-detail' }, [
          h('style', { key: 'css' }, UI_CSS),
          h('div', { key: 'inner', className: 'da-lib-inner' }, [
          h('div', { className: 'da-lib-top', key: 'top' }, [
            h('div', { className: 'da-detail-head', key: 'head' }, [
              h('button', {
                key: 'back', className: 'da-iconbtn', title: '返回作品库', 'aria-label': '返回作品库',
                onClick: () => { setSelectedId(null); setDetail(null) },
              }, h(Glyph, { name: 'back', size: 17 })),
              h('div', { className: 'da-detail-titles', key: 'titles' }, [
                h('h2', { key: 'title', className: 'da-detail-title', title: meta.title }, meta.title),
                h('div', { key: 'sub', className: 'da-detail-sub' }, [
                  ...(meta.tags || []).slice(0, 3).map(t => h('span', { key: t, className: 'da-tag' }, t)),
                  h('span', { key: 'v' }, 'v' + meta.version),
                  h('span', { key: 'd' }, formatTime(meta.updatedAt)),
                ]),
              ]),
              h('button', {
                key: 'fav', className: 'da-iconbtn' + (meta.favorite ? ' da-iconbtn-on' : ''),
                title: meta.favorite ? '取消收藏' : '收藏', 'aria-label': meta.favorite ? '取消收藏' : '收藏',
                onClick: () => toggleFav(meta),
              }, h(Glyph, { name: 'star', size: 16, filled: meta.favorite })),
            ]),
            h('div', { className: 'da-detail-bar', key: 'bar' }, [
              h('div', { className: 'da-seg', key: 'seg' }, [
                h('button', {
                  key: 'read', className: 'da-seg-btn' + (detailTab === 'read' ? ' da-seg-on' : ''),
                  onClick: () => { setDetailTab('read'); setVersionHtml(null); setPreviewVersion(null) },
                }, versionHtml !== null ? '回到最新版' : '阅读'),
                h('button', {
                  key: 'versions', className: 'da-seg-btn' + (detailTab === 'versions' ? ' da-seg-on' : ''),
                  onClick: () => setDetailTab('versions'),
                }, '版本 ' + detail.versions.length),
                h('button', {
                  key: 'source', className: 'da-seg-btn' + (detailTab === 'source' ? ' da-seg-on' : ''),
                  onClick: () => setDetailTab('source'),
                }, '源码'),
              ]),
              h('span', { key: 'sp', style: { flex: 1 } }),
              h('button', {
                key: 'theater', className: 'da-iconbtn', title: '全屏演示', 'aria-label': '全屏演示',
                onClick: () => setTheater(true),
              }, h(Glyph, { name: 'play', size: 15 })),
              h('button', {
                key: 'quote', className: 'da-btn da-btn-primary', title: '把引用指令放入输入框',
                onClick: () => quoteToAgent(meta.id, meta.title),
              }, [h(Glyph, { key: 'g', name: 'quote', size: 14 }), '引用']),
              h('button', {
                key: 'dl', className: 'da-iconbtn', title: '导出 HTML', 'aria-label': '导出 HTML',
                onClick: () => downloadHtml(meta.title + '.html', buildStandaloneHtml(meta.title, shownHtml)),
              }, h(Glyph, { name: 'download', size: 16 })),
              h('button', {
                key: 'del', className: 'da-iconbtn da-iconbtn-danger', title: '移入回收站', 'aria-label': '移入回收站',
                onClick: () => { if (window.confirm('将「' + meta.title + '」移入回收站？（可手动找回）')) trashItem(meta.id) },
              }, h(Glyph, { name: 'trash', size: 16 })),
            ]),
            versionHtml !== null ? h('div', { key: 'vnote', style: { fontSize: 11, color: 'var(--da-ink3)' } }, '正在预览历史版本 v' + previewVersion + '，当前最新为 v' + meta.version) : null,
            msg ? h('div', { key: 'msg', style: { fontSize: 11.5, color: 'var(--da-accent)' } }, msg) : null,
          ]),
          diagEntries.length ? h('div', { key: 'diag', className: 'da-diag' }, [
            h('span', { key: 'i', className: 'da-diag-icon', 'aria-hidden': 'true' }, '⚠'),
            h('span', { key: 't', className: 'da-diag-text' }, (diag.errors?.length ? '渲染报错：' : '渲染提示：') + diagEntries.slice(0, 2).join('；')),
            h('button', {
              key: 'fix', className: 'da-btn',
              onClick: () => {
                const msgFix = '[Art 渲染修复] 作品《' + meta.title + '》（id=' + meta.id + '）渲染时出现问题：\n' + diagEntries.join('\n')
                  + '\n请用 art_get 读取并按报错修复后，用相同的 id 调用 art_publish 保存新版本，并用 dsh-art 围栏引用该 id 展示。'
                sendText(msgFix).catch(e => flash('发送失败：' + (e.message || e)))
              },
            }, '让 Art 修复'),
            h('button', { key: 'x', className: 'da-iconbtn', title: '忽略', 'aria-label': '忽略渲染提示', onClick: () => setDiag(null) }, '×'),
          ]) : null,
          detailTab === 'versions'
            ? h('div', { className: 'da-scroll' }, detail.versions.map(v => h('div', {
                key: v.version,
                className: 'da-ver',
              }, [
                h('div', { className: 'da-row', style: { justifyContent: 'space-between' } }, [
                  h('strong', { style: { fontSize: 12.5 } }, 'v' + v.version + (v.version === meta.version ? '（当前）' : '')),
                  h('span', { className: 'da-muted' }, Math.round(v.size / 1024) + ' KB · ' + formatTime(v.mtime)),
                ]),
                h('div', { className: 'da-row', style: { marginTop: 8 } }, [
                  h('button', {
                    className: 'da-btn',
                    onClick: () => {
                      apiJson('/dsh-art/api/item?id=' + encodeURIComponent(meta.id) + '&version=' + v.version)
                        .then(r => { setVersionHtml(r.html); setPreviewVersion(v.version); setDetailTab('read'); setDiag(null) })
                        .catch(e => flash(e.message))
                    },
                  }, '预览此版本'),
                  v.version !== meta.version ? h('button', { className: 'da-btn', onClick: () => restoreVersion(v.version) }, '恢复为新版本') : null,
                ]),
              ])))
            : detailTab === 'source'
              ? h('div', { className: 'da-scroll' }, [
                  h('div', { className: 'da-row', style: { marginBottom: 8 } }, [
                    h('button', { className: 'da-btn', onClick: () => { navigator.clipboard?.writeText(shownHtml).then(() => flash('已复制 HTML 源码')).catch(() => {}) } }, '复制源码'),
                  ]),
                  h('pre', { className: 'da-pre-box' }, shownHtml),
                ])
              : h('div', { className: 'da-paper', key: 'paper' }, h('iframe', {
                  ref: iframeRef,
                  title: meta.title,
                  sandbox: 'allow-scripts',
                  referrerPolicy: 'no-referrer',
                  srcDoc: buildDocHtml(shownHtml),
                  style: { flex: 1, minHeight: 0, width: '100%', height: '100%', border: '0', background: '#fbfaf7', display: 'block' },
                })),
          ]),
          theater ? h(ArtTheater, {
            key: 'theater', title: meta.title, html: shownHtml, itemId: meta.id,
            sendText, insertDraftText,
            onClose: () => setTheater(false),
            onDiag: (d) => {
              const errs = Array.isArray(d.errors) ? d.errors : []
              const warns = Array.isArray(d.warnings) ? d.warnings : []
              setDiag(errs.length || warns.length ? { errors: errs, warnings: warns } : null)
            },
          }) : null,
        ])
      }

      const searching = query.trim() !== '' || filter !== 'all'
      const emptyResults = h('div', { className: 'da-empty' }, [
        h('div', { key: 't', className: 'da-empty-title' }, '没有匹配的作品。'),
        h('div', { key: 'b', style: { display: 'flex', gap: '8px', justifyContent: 'center', marginTop: '10px' } }, [
          query.trim() ? h('button', { key: 'clear', className: 'da-btn', onClick: () => setQuery('') }, '清除搜索') : null,
          filter !== 'all' ? h('button', { key: 'all', className: 'da-btn', onClick: () => setFilter('all') }, '查看全部') : null,
        ]),
      ])
      const crumb = activeGroup ? h('div', { className: 'da-crumb', key: 'crumb' }, [
        h('button', { key: 'back', className: 'da-crumb-btn', onClick: () => setActiveProject(null), title: '返回全部作品' }, [
          h(Glyph, { key: 'g', name: 'back', size: 14 }), '全部作品',
        ]),
        h('span', { key: 'sep', className: 'da-crumb-sep' }, '/'),
        h('span', { key: 'cur', className: 'da-crumb-cur', title: activeGroup.path || activeGroup.label }, [
          h(FolderGlyph, { key: 'f', size: 16 }), h('span', { key: 'n' }, activeGroup.label),
        ]),
        h('span', { key: 'cnt', className: 'da-crumb-count' }, activeGroup.count + ' 件 · ' + activeGroup.sessions.length + ' 个会话'),
      ]) : null

      let listContent
      if (loading) {
        listContent = h('div', { style: { padding: '20px', textAlign: 'center', color: 'var(--dsw-alias-label-tertiary)' } }, '加载中…')
      } else if (items.length === 0) {
        listContent = h('div', { style: { padding: '24px', textAlign: 'center', color: 'var(--dsw-alias-label-tertiary)', fontSize: '12.5px', lineHeight: '1.8' } }, [
          h('div', { key: '1' }, '这里还没有作品。'),
          h('div', { key: '2', style: { marginTop: '6px' } }, '在对话里让 AI 输出 dsh-art 卡片，生成后会自动按项目/会话归档到这里。'),
          h('button', {
            key: 'demo', className: 'da-btn', style: { marginTop: '12px' },
            onClick: () => {
              try {
                insertDraftText('用 dsh-art 围栏做一张关于「傅里叶变换的直觉」的精美图文卡片，带彩色徽章、架构流程框，并放一个带 data-art-send 的互动按钮')
                flash('示例指令已放入输入框，回车即可生成第一张作品')
              } catch (e) { flash('无法填入输入框：' + e.message) }
            },
          }, '生成一张示例卡片试试'),
        ])
      } else if (activeGroup) {
        const folderGroups = groups.filter(g => g.key === activeGroup.key)
        listContent = h('div', { key: 'folder', className: 'da-folder-view' }, [
          folderGroups.length === 0
            ? emptyResults
            : folderGroups.map(g => h('div', { key: g.key, className: 'da-folder-sessions' }, g.sessions.map(renderSessionGroup))),
        ])
      } else if (searching) {
        listContent = groups.length === 0 ? emptyResults : h('div', { key: 'results' }, [
          h('div', { key: 'head', className: 'da-sec-head' }, [
            h('h2', { key: 't', className: 'da-sec-title' }, query.trim() ? '搜索结果' : (filter === 'fav' ? '已收藏作品' : '本会话作品')),
            h('span', { key: 'c', className: 'da-sec-count' }, groups.reduce((n, g) => n + g.count, 0) + ' 件'),
          ]),
          ...groups.map(renderProjectGroup),
        ])
      } else {
        const recent = items.slice(0, viewMode === 'grid' ? 4 : 3)
        listContent = h('div', { key: 'home' }, [
          h('section', { key: 'recent', className: 'da-home-section' }, [
            h('div', { key: 'head', className: 'da-sec-head' }, [
              h('h2', { key: 't', className: 'da-sec-title' }, '最近生成'),
              h('span', { key: 'c', className: 'da-sec-count' }, recent.length + ' 件'),
              h('span', { key: 'sp', style: { flex: 1 } }),
              items.length > recent.length ? h('span', { key: 'hint', className: 'da-muted' }, '共 ' + items.length + ' 件 · 进工作区看全部') : null,
            ]),
            viewMode === 'grid'
              ? h('div', { key: 'g', className: 'da-grid da-recent-grid' }, recent.map(it => renderArtCard(it, true)))
              : h('div', { key: 'l', className: 'da-recent-list' }, recent.map(it => renderArtCard(it, true))),
          ]),
          h('div', { key: 'div', className: 'da-home-divider' }),
          h('section', { key: 'folders', className: 'da-home-section' }, [
            h('div', { key: 'head', className: 'da-sec-head' }, [
              h('h2', { key: 't', className: 'da-sec-title' }, '工作区'),
              h('span', { key: 'c', className: 'da-sec-count' }, allGroups.length + ' 个'),
            ]),
            viewMode === 'grid'
              ? h('div', { key: 'fg', className: 'da-folder-grid' }, allGroups.map(renderFolderCard))
              : h('div', { key: 'fl', className: 'da-folder-list' }, allGroups.map(renderFolderCard)),
          ]),
        ])
      }

      return h('div', { className: 'da-root da-lib da-view-' + viewMode }, [
        h('style', { key: 'css' }, UI_CSS),
        h('div', { key: 'inner', className: 'da-lib-inner' }, [
          h('div', { className: 'da-lib-top', key: 'top' }, [
            h('div', { className: 'da-row', key: 'head', style: { flexWrap: 'wrap', rowGap: '8px' } }, [
              h('div', { className: 'da-row', key: 'brand' }, [
                h(ArtIcon, { key: 'logo' }),
                h('strong', { key: 't', className: 'da-lib-title' }, 'Art 作品库'),
                h('span', { key: 'c', className: 'da-count-pill' }, items.length + ' 件'),
              ]),
              h('div', { key: 'search', className: 'da-search', style: { flex: '1 1 170px', maxWidth: '380px', marginLeft: 'auto', minWidth: '140px' } }, [
                h('span', { key: 'icon', className: 'da-search-icon' }, h(Glyph, { name: 'search', size: 16 })),
                h('input', {
                  key: 'input', className: 'da-input', value: query,
                  placeholder: '搜索作品、项目或会话…',
                  onChange: (e) => setQuery(e.target.value),
                }),
              ]),
              h('div', { key: 'view', className: 'da-seg', role: 'group', 'aria-label': '排布方式' }, [
                h('button', {
                  key: 'list', className: 'da-seg-btn da-seg-icon' + (viewMode === 'list' ? ' da-seg-on' : ''),
                  onClick: () => chooseViewMode('list'), title: '列表式', 'aria-label': '列表式',
                  'aria-pressed': viewMode === 'list',
                }, h(Glyph, { name: 'list', size: 15 })),
                h('button', {
                  key: 'grid', className: 'da-seg-btn da-seg-icon' + (viewMode === 'grid' ? ' da-seg-on' : ''),
                  onClick: () => chooseViewMode('grid'), title: '魔方式', 'aria-label': '魔方式',
                  'aria-pressed': viewMode === 'grid',
                }, h(Glyph, { name: 'grid', size: 15 })),
              ]),
              h('button', {
                key: 'new', className: 'da-btn da-btn-primary', title: '新建 Art 作品',
                onClick: () => {
                  try {
                    insertDraftText('请用 dsh-art 围栏创建一个新的 Art 作品，主题是：')
                    flash('已把新建 Art 的指令放入输入框，补充主题后回车生成')
                  } catch (e) { flash('无法写入输入框：' + e.message) }
                },
              }, '＋ 新建'),
              h('button', {
                key: 'refresh', className: 'da-iconbtn', title: '刷新作品库', 'aria-label': '刷新作品库',
                onClick: () => loadList(false),
              }, h(Glyph, { name: 'refresh', size: 15 })),
            ]),
            h('div', { className: 'da-row', key: 'filters', style: { flexWrap: 'wrap', rowGap: '8px' } }, [
              h('div', { key: 'seg', className: 'da-seg' }, [
                h('button', { key: 'all', className: 'da-seg-btn' + (filter === 'all' ? ' da-seg-on' : ''), onClick: () => setFilter('all') }, '全部'),
                h('button', { key: 'session', className: 'da-seg-btn' + (filter === 'session' ? ' da-seg-on' : ''), onClick: () => setFilter('session') }, '本会话'),
                h('button', { key: 'fav', className: 'da-seg-btn' + (filter === 'fav' ? ' da-seg-on' : ''), onClick: () => setFilter('fav') }, '★ 已收藏'),
              ]),
              activeGroup ? h('span', { key: 'ctx', className: 'da-muted', style: { marginLeft: 'auto' } }, '正在浏览：' + activeGroup.label) : null,
            ]),
            msg ? h('div', { key: 'msg', style: { fontSize: 11.5, color: 'var(--da-accent)' } }, msg) : null,
          ]),
          activeGroup ? crumb : null,
          h('div', { className: 'da-list', ref: listRef }, listContent),
        ]),
      ])
    }

    function ping(stage, extra) {
      try {
        fetch(new URL('api/dsh-art/diag', document.baseURI).toString(), {
          method: 'POST',
          credentials: 'same-origin',
          headers: { 'content-type': 'application/json' },
          body: JSON.stringify(Object.assign({ stage, href: String(window.location && window.location.href || '').slice(0, 120) }, extra || {})),
        }).catch(() => {})
      } catch { /* ignore */ }
    }

    function apply(ctx) {
      ping('client:ready')
      const lastSentAt = new Map()

      const readCatalog = () => {
        let workspaces = []
        let sessionsById = {}
        try {
          const ws = ctx.get('uiWorkspace', false)
          const snap = ws?.workspaces?.list?.getSnapshot?.()
          workspaces = (snap && snap.items) || []
        } catch { /* ignore */ }
        try {
          const sess = ctx.get('sessions', false)
          const snap = sess?.list?.getSnapshot?.()
          sessionsById = (snap && snap.byId) || {}
        } catch { /* ignore */ }
        return { workspaces, sessionsById }
      }
      const subscribeCatalog = (listener) => {
        const disposers = []
        try {
          const ws = ctx.get('uiWorkspace', false)
          if (ws?.workspaces?.list?.subscribe) disposers.push(ws.workspaces.list.subscribe(listener))
        } catch { /* ignore */ }
        try {
          const sess = ctx.get('sessions', false)
          if (sess?.list?.subscribe) disposers.push(sess.list.subscribe(listener))
        } catch { /* ignore */ }
        return () => {
          for (const d of disposers) { try { if (typeof d === 'function') d() } catch { /* ignore */ } }
        }
      }

      const callbackCache = new Map()
      function makeSessionCallbacks(sessionId) {
        const cacheKey = sessionId || '__none__'
        if (callbackCache.has(cacheKey)) return callbackCache.get(cacheKey)
        const sendText = (text) => {
          const now = Date.now()
          if (now - (lastSentAt.get(sessionId) || 0) < 700) return Promise.resolve()
          lastSentAt.set(sessionId, now)
          return sendChatMessage(ctx, sessionId, text)
        }
        const insertDraftText = (text) => insertComposerDraft(ctx, sessionId, text)
        const openLibrary = (itemId) => {
          try {
            const sr = ctx.get('sidebarRight', false)
            if (!sr) throw new Error('官方右侧栏服务不可用')
            const opts = itemId ? { params: { selectedId: itemId } } : undefined
            if (sessionId && typeof sr.openTabIn === 'function') {
              const tid = sr.openTabIn(sessionId, ART_TAB_KIND, opts)
              if (tid !== undefined) return Promise.resolve(tid)
            }
            return Promise.resolve(sr.openTab(ART_TAB_KIND, opts))
          } catch (err) {
            return Promise.reject(err)
          }
        }
        const bundle = { sendText, insertDraftText, openLibrary, getCatalog: readCatalog, subscribeCatalog }
        callbackCache.set(cacheKey, bundle)
        return bundle
      }

      const readSelectedSessionId = () => {
        try {
          const ws = ctx.get('uiWorkspace', false)
          return ws?.selection?.getSnapshot?.()?.sessionId || null
        } catch { return null }
      }

      function ArtLibraryMainPanel() {
        const [sessionId, setSessionId] = useState(() => readSelectedSessionId())
        useEffect(() => {
          let unsub = null
          try {
            const ws = ctx.get('uiWorkspace', false)
            const store = ws?.selection
            if (store && typeof store.subscribe === 'function') {
              const sync = () => setSessionId((store.getSnapshot?.() || {}).sessionId || null)
              unsub = store.subscribe(sync)
              sync()
            }
          } catch { /* ignore */ }
          return () => { try { if (typeof unsub === 'function') unsub() } catch { /* ignore */ } }
        }, [])

        const jumpToConversation = (sid) => {
          try {
            const ws = ctx.get('uiWorkspace', false)
            if (sid && ws && typeof ws.openSession === 'function') ws.openSession(sid)
          } catch { /* ignore */ }
        }
        const insertForCurrent = (text) => {
          const sid = sessionId || readSelectedSessionId()
          if (!sid) throw new Error('请先在左侧选择一个会话')
          insertComposerDraft(ctx, sid, text)
          jumpToConversation(sid)
        }
        const sendForCurrent = (text) => {
          const sid = sessionId || readSelectedSessionId()
          if (!sid) return Promise.reject(new Error('请先在左侧选择一个会话'))
          return Promise.resolve(sendChatMessage(ctx, sid, text)).then(() => jumpToConversation(sid))
        }
        return h('div', {
          className: 'da-root',
          style: { height: '100%', minHeight: 0, display: 'flex', flexDirection: 'column', background: 'var(--dsw-alias-bg-base, transparent)' },
        }, [
          h('style', { key: 'css' }, UI_CSS),
          h('div', {
            key: 'wrap',
            style: { flex: 1, minHeight: 0, width: '100%', display: 'flex', flexDirection: 'column' },
          }, h(ArtLibraryBody, {
            sessionId, insertDraftText: insertForCurrent, sendText: sendForCurrent,
            getCatalog: readCatalog, subscribeCatalog, largeThumb: true,
          })),
        ])
      }

      // 1) Inline ```dsh-art fence via official Markdown fence HOC slot.
      ctx.effect(() => ctx.slots.inject(FENCE_SLOT, () => ctx.slots.register({
        name: FENCE_SLOT,
        key: 'dsh-art',
        id: ART_TAB_ID + '/fence',
        inject: (sessionId) => Object.assign({ sessionId }, makeSessionCallbacks(sessionId)),
      }, ArtFenceCard)), 'dsh-art: inline fence slot')

      // 2) Left-sidebar global panel ("自动化任务 / 代码评审 / 回收站" style entry).
      try {
        ctx.effect(() => ctx.slots.inject('main', () => {
          ping('panel:main:slot-active')
          return ctx.slots.register({ name: 'main', key: PANEL_ID }, ArtLibraryMainPanel)
        }), 'dsh-art: main panel')
        ctx.effect(() => ctx.slots.inject('sidebar.panellist', () => {
          ping('panel:panellist:slot-active')
          return ctx.slots.register({ name: 'sidebar.panellist', id: PANEL_ID, order: 15, label: 'Art 作品库' }, ArtPanelIcon)
        }), 'dsh-art: left sidebar entry')
        ping('panel:registered')
      } catch (err) {
        ping('panel:error', { message: String(err && err.message || err), stack: String(err && err.stack || '').slice(0, 800) })
      }

      // 3) Official right-sidebar repository tab (no better-sidebar needed).
      // sidebarRightTabs may arrive after this plugin on a cold start; ctx.inject
      // waits for it instead of throwing on an unavailable Cordis property.
      ctx.inject(['sidebarRightTabs'], (scope) => {
        try {
          const srTabs = scope.get('sidebarRightTabs', false)
          if (!srTabs || typeof srTabs.register !== 'function') return
          scope.effect(() => srTabs.register({
            id: ART_TAB_ID,
            kind: ART_TAB_KIND,
            priority: 'extension',
            title: () => 'Art 作品库',
            keepMounted: true,
            guide: [
              { id: 'art-library-entry', title: () => 'Art 作品库', description: () => '浏览、检索与回滚生成的文章和卡片', order: 30 },
            ],
          }), 'dsh-art: sidebar tab type')

          scope.effect(() => scope.slots.inject('sidebar.right.pane.tab', () => scope.slots.register({
              name: 'sidebar.right.pane.tab',
              key: ART_TAB_ID,
              inject: (sessionId) => Object.assign({ sessionId }, makeSessionCallbacks(sessionId)),
            }, ArtLibraryBody)), 'dsh-art: sidebar tab body')
        } catch (err) {
          ping('client:apply:error', { message: String(err && err.message || err), stack: String(err && err.stack || '').slice(0, 800) })
        }
      })
    }

    return { inject: ['slots'], apply }
  },
})
