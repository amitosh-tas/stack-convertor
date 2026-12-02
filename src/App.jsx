import React,{useEffect,useRef,useState}from'react';import{ArrowDownToLine,ArrowRight,ArrowUpRight,Check,ChevronDown,ChevronRight,CircleHelp,Code2,Columns2,Eye,FileCode2,Grip,Image,Layers,Link2,LoaderCircle,Monitor,MousePointer2,Plus,Redo2,Search,Settings2,Smartphone,Tablet,Type,Undo2,X}from'lucide-react';
import {editText} from './editText.js';
const defaults=[{id:'a',type:'hero',title:'Bring your ideas to life.',text:'A considered digital experience, rebuilt for the modern web.',button:'Explore our work',image:''},{id:'b',type:'text',title:'Made to move you forward.',text:'Good things happen when thoughtful design meets the right technology. This is where your story starts.'},{id:'c',type:'features',title:'Everything, in its right place.',text:'A flexible foundation for what comes next.'},{id:'d',type:'cta',title:'Ready when you are.',text:'Let’s make something worth remembering.',button:'Get in touch'}];const kinds=[['Hero','hero',MousePointer2],['Heading','heading',Type],['Text','text',FileCode2],['Image','image',Image],['Features','features',Columns2],['Call to action','cta',ArrowUpRight]];
export default function App(){const[url,setUrl]=useState(''),[stage,S]=useState('home'),[error,E]=useState(''),[job,J]=useState(''),[pages,P]=useState([]),[page,Page]=useState(0),[blocks,B]=useState(defaults),[selected,Sel]=useState('a'),[tab,T]=useState('blocks'),[filter,F]=useState(''),[device,D]=useState('desktop'),[notice,N]=useState(''),[sidebar,Side]=useState(true),[history,H]=useState([defaults]),[hi,HI]=useState(0),[selectedText,ST]=useState(null),[hasEdits,setHasEdits]=useState(false);const frame=useRef(null),editedPages=useRef({});let host='your website';try{host=new URL(url).hostname.replace(/^www\./,'')}catch{}const chosen=blocks.find(b=>b.id===selected),source=pages[page];
useEffect(()=>{if(stage!=='crawl'||!job)return;let live=true;const poll=async()=>{try{const r=await fetch('/api/jobs/'+job),d=await r.json();if(!r.ok)throw Error(d.error);if(!live)return;if(d.status==='crawling')setTimeout(poll,1200);else if(d.status==='complete'){const captured=d.pages.filter(x=>x.html);if(!captured.length)throw Error('No pages could be captured.');P(captured);Page(0);S('editor')}else throw Error(d.error||'Could not read that website.')}catch(e){if(live){E(e.message);S('home')}}};poll();return()=>{live=false}},[stage,job]);
useEffect(()=>{if(stage!=='editor'||!source?.html)return;const iframe=frame.current;if(!iframe)return;const html=editedPages.current[page]||source.html;const loaded=()=>frameLoaded();iframe.addEventListener('load',loaded);if(iframe.srcdoc!==html)iframe.srcdoc=html;else if(iframe.contentDocument?.readyState==='complete')loaded();return()=>iframe.removeEventListener('load',loaded)},[stage,page,source?.html]);
useEffect(()=>{if(stage!=='editor'||!source?.html)return;const preview=document.querySelector('.preview'),iframe=frame.current||document.querySelector('.preview iframe');if(!preview||!iframe)return;const size=device==='mobile'?{width:390,height:844}:device==='tablet'?{width:768,height:1024}:{width:1440,height:900};const fit=()=>{const scale=Math.min(1,preview.clientWidth/size.width);iframe.style.width=size.width+'px';iframe.style.height=size.height+'px';iframe.style.transformOrigin='top left';iframe.style.transform=`scale(${scale})`;preview.style.height=(size.height*scale+29)+'px'};fit();const observer=new ResizeObserver(fit);observer.observe(preview);return()=>observer.disconnect()},[stage,device,page,source?.html]);
function selectPage(index) {
  if (index === page || !pages[index]?.html) return;
  ST(null);
  Page(index);
}

function recordEdit(doc) {
  editedPages.current[page] = serializePage(doc);
  setHasEdits(true);
}
useEffect(()=>{if(stage!=='editor')return;const canvas=document.querySelector('.canvas');if(!canvas)return;const over=e=>e.preventDefault(),drop=e=>{e.preventDefault();const type=e.dataTransfer.getData('type');if(type)add(type)};canvas.addEventListener('dragover',over);canvas.addEventListener('drop',drop);return()=>{canvas.removeEventListener('dragover',over);canvas.removeEventListener('drop',drop)}},[stage,page,source?.html]);
useEffect(()=>{if(stage!=='editor')return;const live=document.querySelector('.live');if(!live)return;const hint=document.createElement('span');hint.className='preview-hint';hint.textContent='Scroll inside preview · links navigate · double-click text to edit';live.append(hint);return()=>hint.remove()},[stage]);
function save(a){B(a);let h=history.slice(0,hi+1);h.push(a);H(h);HI(h.length-1)}async function start(e){e.preventDefault();E('');try{new URL(url)}catch{E('Add a valid website URL to get started.');return}
  editedPages.current = {};
  P([]);
  Page(0);
  ST(null);
  setHasEdits(false);
  J('');
  B(defaults);
  Sel('a');
  H([defaults]);
  HI(0);
  T('blocks');
  F('');
  D('desktop');
  Side(true);
  N('');
  S('crawl');
  try{let r=await fetch('/api/crawl',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({url})}),d=await r.json();if(!r.ok)throw Error(d.error);J(d.id)}catch(e){E(e.message);S('home')}}function addCaptured(type){const doc=frame.current?.contentDocument;if(!doc?.documentElement.dataset.stackEditorAttached)return;const el=doc.createElement('section');el.setAttribute('data-stack-added','true');el.style.cssText='padding:56px 8%;margin:0;background:#f5f6f2;color:#1d3027;font:16px/1.6 system-ui,sans-serif';const title=doc.createElement(type==='hero'?'h1':'h2');title.textContent=type==='hero'?'Your new headline':'A new section';title.style.cssText='font-size:clamp(28px,4vw,52px);margin:0 0 12px';const body=doc.createElement('p');body.textContent='Click here to add your text.';body.style.cssText='max-width:680px;margin:0 0 12px';el.append(title,body);if(type==='image'){const img=doc.createElement('img');img.alt='';img.src='';img.style.cssText='display:block;width:100%;min-height:160px;object-fit:cover;background:#e1e7df';el.append(img)}if(type==='cta'){const button=doc.createElement('button');button.textContent='Get started';button.style.cssText='padding:12px 20px;background:#193a2f;color:white;border:0;border-radius:4px';el.append(button)}doc.body.append(el);clearTextSelection(doc);title.setAttribute('data-stack-selected','');title.setAttribute('contenteditable','true');title.focus();ST(title.textContent);T('settings');recordEdit(doc)}function add(type){if(source?.html){addCaptured(type);return}let b={id:crypto.randomUUID(),type,title:type==='hero'?'Your next big idea.':type==='heading'?'A new headline':'A little more about us.',text:'Start with a sentence that says what matters.',button:['hero','cta'].includes(type)?'Get started':'',image:''};save([...blocks,b]);Sel(b.id);T('settings')}function update(k,v){save(blocks.map(b=>b.id===selected?{...b,[k]:v}:b))}
const editableTextSelector = 'h1,h2,h3,h4,p,li,blockquote,figcaption';
function frameLoaded() {
  const doc = frame.current?.contentDocument;
  if (doc?.URL !== 'about:srcdoc' || doc.documentElement.dataset.stackEditorAttached) return;
  doc.documentElement.dataset.stackEditorAttached = 'true';

  const style = doc.createElement('style');
  style.textContent = ':is(' + editableTextSelector + '):empty { min-height: 1em; }';
  style.setAttribute('data-stack-editor-style', '');
  doc.head.append(style);

  doc.addEventListener('click', e => {
    const link = e.target.closest('a[href]');
    if (link) {
      let target;
      let current;
      try {
        target = new URL(link.href, doc.baseURI);
        current = new URL(source.url);
      } catch {
        return;
      }
      const matchesPage = url => {
        const normalize = pathname => pathname.replace(/\/+$/, '') || '/';
        return url.origin === target.origin && url.search === target.search &&
          normalize(url.pathname) === normalize(target.pathname);
      };
      if (target.hash && matchesPage(current)) return;
      const found = pages.findIndex(p => matchesPage(new URL(p.url)));
      e.preventDefault();
      e.stopPropagation();
      if (found >= 0) selectPage(found);
      else window.open(target.href, '_blank', 'noopener');
      return;
    }

    const element = e.target.closest(editableTextSelector);
    if (!element || e.detail < 2) return;
    e.preventDefault();
    e.stopPropagation();
    clearTextSelection(doc);
    element.setAttribute('data-stack-selected', '');
    element.setAttribute('contenteditable', 'true');
    element.focus();
    ST(element.textContent);
    T('settings');
  }, true);

  doc.addEventListener('input', e => {
    const element = e.target.closest('[data-stack-selected]');
    if (!element) return;
    ST(element.textContent);
    recordEdit(doc);
  }, true);
}

function serializePage(doc) {
  const html = doc.documentElement.cloneNode(true);
  html.removeAttribute('data-stack-editor-attached');
  html.querySelector('[data-stack-editor-style]')?.remove();
  clearTextSelection(html);
  return '<!doctype html>\n' + html.outerHTML;
}

function clearTextSelection(root) {
  for (const element of root.querySelectorAll('[data-stack-selected]')) {
    element.removeAttribute('data-stack-selected');
    element.removeAttribute('contenteditable');
  }
}

function editCapturedText(value) {
  const doc = frame.current?.contentDocument;
  const element = doc?.querySelector('[data-stack-selected]');
  if (!element) return;
  editText(element, value);
  ST(value);
  recordEdit(doc);
}
async function downloadCaptured(){const captured=pages.map((p,i)=>({...p,html:editedPages.current[i]??p.html}));const serialized=JSON.stringify(captured).replace(/</g,'\\u003c');const generated=`import React,{useState}from'react';import pages from './pages.js';import './site.css';export default function App(){const[i,setI]=useState(0);return <div style={{height:'100vh',display:'flex',flexDirection:'column'}}><nav style={{padding:'10px 16px',display:'flex',gap:8,borderBottom:'1px solid #ddd',fontFamily:'system-ui'}}>{pages.map((p,n)=><button key={p.url} onClick={()=>setI(n)} style={{padding:'8px 12px',cursor:'pointer',fontWeight:i===n?700:400}}>{p.title||new URL(p.url).pathname}</button>)}</nav><iframe title={pages[i].title} srcDoc={pages[i].html} style={{border:0,flex:1,width:'100%'}}/></div>}`;const files={'package.json':JSON.stringify({name:'converted-react-site',version:'1.0.0',private:true,type:'module',scripts:{dev:'vite',build:'vite build'},dependencies:{'@vitejs/plugin-react':'^4.3.4',vite:'^6.0.5',react:'^18.3.1','react-dom':'^18.3.1'}},null,2),'index.html':'<!doctype html><html><head><meta charset="UTF-8"/><meta name="viewport" content="width=device-width,initial-scale=1.0"/><title>Converted website</title></head><body><div id="root"></div><script type="module" src="/src/main.jsx"></script></body></html>','src/main.jsx':"import React from 'react';import{createRoot}from'react-dom/client';import App from './App.jsx';createRoot(document.getElementById('root')).render(<App/>);",'src/App.jsx':generated,'src/pages.js':`const pages=${serialized};export default pages;`,'src/site.css':'html,body,#root{margin:0;width:100%;height:100%;font-family:system-ui,sans-serif}*{box-sizing:border-box}button{background:#fff;border:1px solid #ddd;border-radius:4px}button:hover{background:#f4f6f3}', 'README.md':'# Converted React website\n\nRun `npm install` and `npm run dev` to start. Captured page content and page navigation are included.'};try{const r=await fetch('/api/export',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({name:host+'-react',files})});if(!r.ok)throw Error();const a=document.createElement('a'),blob=await r.blob();a.href=URL.createObjectURL(blob);a.download=host.replace(/[^a-z0-9-]/gi,'-')+'-react.zip';a.click();URL.revokeObjectURL(a.href);N('Your React project with the captured pages is ready.')}catch{N('Could not prepare the ZIP. Start the app server and try again.')}setTimeout(()=>N(''),3500)}function download(){return downloadCaptured()}
async function downloadLegacy(){return downloadCaptured()}
if(stage!=='editor')return <div className="home"><header className="topbar"><a className="brand"><span className="brand-mark"><Layers size={18}/></span> stack<span className="dot">.</span></a><nav><span>WordPress to React</span><a href="#workspace">How it works <ArrowUpRight size={14}/></a><span className="beta">BETA <i/></span></nav><button className="icon"><CircleHelp size={18}/></button></header><main className="home-main"><div className="eyebrow"><i/> YOUR SITE, A FRESH START</div><h1>Your website,<br/><span>in a whole new stack.</span></h1><p className="home-copy">Turn any WordPress website into a React project you can actually make your own. Paste a link; we’ll take it from there.</p><form className="url-form" onSubmit={start}><Link2 size={18}/><input aria-label="WordPress website URL" placeholder="Paste your WordPress website URL" value={url} onChange={e=>setUrl(e.target.value)} disabled={stage==='crawl'}/><button disabled={stage==='crawl'}>{stage==='crawl'?<><LoaderCircle className="spin" size={16}/> Scanning…</>:<>Convert website <ArrowRight size={16}/></>}</button></form>{error&&<div className="error">{error}</div>}<div className="trust"><span><Check/> No WordPress login needed</span><span><Check/> Export a real React project</span><span><Check/> Design with drag and drop</span></div>{stage==='crawl'&&<p className="crawl-note"><LoaderCircle className="spin"/> Visiting public pages and collecting styles and images…</p>}<section className="teaser" id="workspace"><div className="teaser-caption"><span>THE WORKSPACE</span><span>01 — 03</span></div><div className="teaser-ui"><aside><div className="teaser-tabs">BLOCKS <span>SETTINGS</span></div>{['Heading','Image','Text','Features'].map((x,i)=><div className="teaser-row" key={x}><b>{['T','▧','≡','⊞'][i]}</b>{x}<Plus size={13}/></div>)}</aside><div className="teaser-preview"><div className="mini-bar"><span>⌘ &nbsp; Untitled project</span><span>Desktop &nbsp; · &nbsp; Save</span></div><div className="mini-content"><small>A LITTLE MORE YOU</small><div>Made for the<br/>next chapter<span>.</span></div><p>Everything you’ve built, with room to grow.</p><button>Explore the new site&nbsp; →</button><div className="mini-art"/></div></div></div></section><footer className="home-footer"><span>Thoughtful tools for the open web.</span><span>DESIGNED TO START SOMEWHERE <ArrowUpRight/></span></footer></main></div>;
return <div className="editor"><header className="editor-top"><a className="brand" onClick={()=>S('home')}><span className="brand-mark"><Layers size={18}/></span> stack<span className="dot">.</span></a><span className="crumb"><ChevronRight/>{host}<span className="saved"><Check/> {hasEdits?'Session edits':'Source captured'}</span></span><div className="grow"/><button className="icon" aria-label="Undo" disabled={Boolean(source?.html)||hi===0} onClick={()=>{if(hi){HI(hi-1);B(history[hi-1])}}}><Undo2/></button><button className="icon" aria-label="Redo" disabled={Boolean(source?.html)||hi>=history.length-1} onClick={()=>{if(hi<history.length-1){HI(hi+1);B(history[hi+1])}}}><Redo2/></button><span className="vline"/><button className="outline" onClick={()=>window.open(source?.url||url,'_blank')}><Eye/> View source</button><button className="download" onClick={download}><ArrowDownToLine/> Download React ZIP</button></header><div className="edit-layout">{sidebar&&<aside className="left"><div className="panel-title"><div><small>YOUR WORKSPACE</small><h2>Elements</h2></div><button className="icon" onClick={()=>Side(false)}><X/></button></div><div className="tabs"><button className={tab==='blocks'?'on':''} onClick={()=>T('blocks')}>Blocks</button><button className={tab==='settings'?'on':''} onClick={()=>T('settings')}>Settings</button></div>{tab==='blocks'?<><label className="search"><Search/><input placeholder="Find an element…" value={filter} onChange={e=>F(e.target.value)}/></label><div className="group">BUILD YOUR PAGE <ChevronDown/></div><div className="tiles">{kinds.filter(x=>x[0].toLowerCase().includes(filter.toLowerCase())).map(([name,type,Icon])=><button draggable onDragStart={e=>e.dataTransfer.setData('type',type)} onClick={()=>add(type)} key={type}><Icon/>{name}<Plus/></button>)}</div><p className="drag-hint"><Grip/> Drag a block onto your page</p><div className="group pages-title">YOUR PAGES <span>{pages.length}</span></div><div className="pages">{pages.map((p,i)=><button className={page===i?'selected-page':''} onClick={()=>selectPage(i)} key={p.url}><FileCode2/>{p.title||new URL(p.url).pathname}<ArrowUpRight/></button>)}</div><div className="panel-bottom"><span><i/> SOURCE CAPTURED</span><small>{pages.length>=12?'12-page crawl limit reached · ':'Site crawl complete · '}{pages.length} {pages.length===1?'page':'pages'} captured</small></div></>:<div className="fields">{source?.html ? (selectedText === null ? <p>Double-click text on the page to edit it.</p> : <>
  <div className="field-heading"><Settings2/><b>EDIT SELECTED TEXT</b></div>
  <label>TEXT<textarea rows="6" value={selectedText} onChange={e=>editCapturedText(e.target.value)}/></label>
  <p className="edit-tip">Your change is applied directly to the captured page and included in the React ZIP.</p>
</>) : chosen?<><div className="field-heading"><Settings2/><b>EDIT SECTION</b><button onClick={()=>save(blocks.filter(b=>b.id!==selected))}><X/></button></div>{[['HEADING','title'],['BODY TEXT','text'],['IMAGE URL','image'],['BUTTON LABEL','button']].filter(([,k])=>chosen[k]!==undefined).map(([label,k])=><label key={k}>{label}{k==='text'?<textarea rows="5" value={chosen[k]||''} onChange={e=>update(k,e.target.value)}/>:<input value={chosen[k]||''} onChange={e=>update(k,e.target.value)}/>}</label>)}</>:<p>Select a section on the canvas to edit.</p>}</div>}</aside>}<main className="workspace"><div className="toolbar">{!sidebar&&<button className="icon" onClick={()=>Side(true)}><Layers/></button>}<span className="live"><i/> LIVE PREVIEW <ChevronRight/> {source?.title||'Home page'}</span><div className="devices">{[['desktop',Monitor],['tablet',Tablet],['mobile',Smartphone]].map(([x,I])=><button className={device===x?'active':''} onClick={()=>D(x)} key={x}><I/></button>)}</div><button className="icon" onClick={()=>window.open(source?.url||url,'_blank')}><ArrowUpRight/></button></div><div className="canvas"><div className={'preview '+device}><div className="browser-bar"><i/><i/><i/><span>{(source?.url||url).replace(/^https?:\/\//,'')}</span></div>{source?.html?<iframe key={page} ref={frame} title="Crawled WordPress preview" sandbox="allow-same-origin allow-popups allow-popups-to-escape-sandbox"/>:<div className="mock-site"><header className="site-nav"><b>{host.split('.')[0]}<i>.</i></b><span>Our story &nbsp;&nbsp; What we do &nbsp;&nbsp; Journal</span><button>Let’s talk <ArrowUpRight/></button></header>{blocks.map((b,i)=><section className={'block '+b.type+(b.id===selected?' focused':'')} key={b.id} onClick={()=>{Sel(b.id);T('settings')}} onDragOver={e=>e.preventDefault()} onDrop={e=>{e.preventDefault();const id=e.dataTransfer.getData('move');if(id){let n=[...blocks],from=n.findIndex(x=>x.id===id),to=n.findIndex(x=>x.id===b.id);n.splice(to,0,n.splice(from,1)[0]);save(n)}}}><div className="block-tools"><span>{String(i+1).padStart(2,'0')} — {b.type.toUpperCase()}</span><span><button onClick={e=>{e.stopPropagation();let n=[...blocks],j=Math.max(0,i-1);[n[i],n[j]]=[n[j],n[i]];save(n)}}>↑</button><Grip/><button onClick={e=>{e.stopPropagation();let n=[...blocks],j=Math.min(n.length-1,i+1);[n[i],n[j]]=[n[j],n[i]];save(n)}}>↓</button></span></div>{b.type==='hero'?<div className="hero-block"><div><small>✳ &nbsp; A NEW PERSPECTIVE FOR {host.toUpperCase()}</small><h1>{b.title}</h1><p>{b.text}</p>{b.button&&<button className="site-cta">{b.button} <ArrowRight/></button>}<footer>SCROLL TO DISCOVER <span>01 / 04 &nbsp; →</span></footer></div><div className="art" style={b.image?{backgroundImage:`url(${b.image})`}:{}}><i/><span>Good things<br/>are taking shape.</span></div></div>:<div className="generic"><small>THOUGHTFULLY PUT TOGETHER</small><h2>{b.title}</h2><p>{b.text}</p>{b.type==='features'&&<div className="feature-grid"><div>01<br/><b>Made for people</b><p>Clear, considered and easy to use.</p></div><div>02<br/><b>Built to grow</b><p>A good foundation goes a long way.</p></div><div>03<br/><b>Yours to shape</b><p>Make it your own, down to the details.</p></div></div>}{b.type==='image'&&(b.image?<img className="inline-img" src={b.image}/>:<div className="image-placeholder"><Image/> Your image will appear here</div>)}{b.button&&<button className="site-cta">{b.button} <ArrowRight/></button>}</div>}</section>)}<footer className="site-footer"><b>{host.split('.')[0]}.</b><span>MADE FOR WHAT COMES NEXT.</span><span>© 2026</span></footer><button className="insert" onClick={()=>add('text')}><Plus/></button></div>}</div></div></main><aside className="rail"><small>PAGE<br/>STRUCTURE</small>{blocks.map((b,i)=><button className={selected===b.id?'on':''} key={b.id} onClick={()=>{Sel(b.id);T('settings')}}>{String(i+1).padStart(2,'0')}</button>)}<button onClick={()=>add('text')}><Plus/></button></aside></div><footer className="edit-foot"><span><i/> {hasEdits?'CHANGES KEPT FOR THIS SESSION':'NO SESSION EDITS'}</span><span>BUILDING WITH BLOCKS ✳</span><span>PAGE {String(page+1).padStart(2,'0')} OF {String(pages.length).padStart(2,'0')}</span></footer>{notice&&<div className="notice"><Check/>{notice}</div>}</div>}
