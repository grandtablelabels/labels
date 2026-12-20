'use strict';
(() => {
 const get=id=>document.getElementById(id);
 const fields=['name','ingredients','size','supplier','expiration','frozen'];
 const isCheck=f=>f==='frozen';
 const blank={name:'',ingredients:'',size:'',supplier:'',expiration:'',frozen:false};
 const pizzaId='meat-pizza';
 const pizza={...blank,name:'Meat Pizza',ingredients:'Flour, salt, water, oil, beef, tomato sauce and mayo.'};
 const riceEditId='rice-edit';
 const riceOrigin='rice-balls-reference';
 const rice={...blank,name:'Pulled Beef Pastrami Rice Balls',ingredients:'Rice, beef, oil, spices, and salt.',size:'32 oz',supplier:"Made with Solomon's meat."};
 const newDesign='fixed-v1';
 const key='beyond-meals-site-preview-drafts-v1';
 let drafts=[], selected='reference', snapshot='', storageAvailable=true;
 try{const raw=JSON.parse(localStorage.getItem(key)||'[]');if(Array.isArray(raw))drafts=raw.filter(x=>x&&typeof x.id==='string'&&x.id.startsWith('draft-')&&typeof x.name==='string'&&x.name.trim());}catch{storageAvailable=false;}
 const control=f=>get('bm-'+f);
 const normalized=(x)=>JSON.stringify(fields.map(f=>x[f]));
 function values(){return Object.fromEntries(fields.map(f=>[f,isCheck(f)?control(f).checked:control(f).value.trim()]));}
 function options(){
  const list=get('bm-presets');
  const riceDraft=drafts.find(d=>d.sourcePreset===riceOrigin);
  const pizzaDraft=drafts.find(d=>d.sourcePreset===pizzaId);
  list.replaceChildren(new Option('Pulled Beef Pastrami Rice Balls','reference'),new Option(pizzaDraft?pizzaDraft.name+' (local draft)':pizza.name,pizzaDraft?.id||pizzaId),...(selected===riceEditId?[new Option('Rice balls (editable copy)',riceEditId)]:[]),...drafts.filter(d=>d.sourcePreset!==pizzaId).map(x=>new Option(x.name+(x.id===riceDraft?.id?' (editable copy)':' (local draft)'),x.id)),new Option('Custom (type your own)','custom'));
  list.value=selected;
 }
 function fit(id,limit,min){
  const el=get('art-'+id);el.style.fontSize='';
  let px=parseFloat(getComputedStyle(el).fontSize), max=el.closest('.sticker').clientWidth*limit;
  while(el.scrollHeight>max&&px>min){px=Math.max(px-.5,min);el.style.fontSize=px+'px';}
  return el.scrollHeight<=max||el.hidden;
 }
 function riceInEditor(){return selected===riceEditId||drafts.some(d=>d.id===selected&&d.sourcePreset===riceOrigin);}
 function printState(mode){
  document.body.dataset.bmPrint=mode;
  get('bm-proof-badge').textContent=mode==='reference'?'APPROVED ORIGINAL':mode==='edit'?'EDITABLE RICE BALLS COPY':'PREVIEW ONLY · NOT FOR PRINT';
  get('bm-print-approved').hidden=mode!=='reference';
  get('bm-print-edited').hidden=!riceInEditor();
  get('bm-print-edited').disabled=mode!=='edit';
  get('bm-print-disabled').hidden=riceInEditor();
 }
 function preview(){
  if(selected==='reference'){get('art-fit').textContent='';printState('reference');return;}
  const p=values();
  const fixed=selected==='custom'||selected===pizzaId||riceInEditor()||drafts.some(d=>d.id===selected&&d.certLayout===newDesign);
  get('art-seals').hidden=!fixed;
  const date=/^\d{4}-\d{2}-\d{2}$/.test(p.expiration)?p.expiration.split('-'):[];
  const storage=[p.frozen?'KEEP FROZEN':'',date.length?'Exp. '+date[1]+'/'+date[2]+'/'+date[0]:''].filter(Boolean).join(' · ');
  const texts={storage,name:p.name||'Item name',ingredients:p.ingredients,size:p.size?'Container size: '+p.size:'',supplier:p.supplier};
  for(const [f,text] of Object.entries(texts)){const el=get('art-'+f);el.textContent=text;el.hidden=!text;}
  get('art-heading').hidden=!p.ingredients;
  const ok=[fit('name',.168,11),fit('ingredients',.077,8),fit('size',.039,8),fit('supplier',.065,8)].every(Boolean);
  get('art-fit').textContent=ok?'':'Some text is too long for this layout. Shorten it or adjust the design before release.';
  const art=get('bm-custom-art'), width=art.getBoundingClientRect().width;
  if(riceInEditor()&&p.name&&p.ingredients&&ok&&width>0){
   const clone=art.cloneNode(true);
   clone.removeAttribute('id');clone.querySelectorAll('[id]').forEach(e=>e.removeAttribute('id'));
   clone.style.width=width+'px';clone.style.setProperty('--bm-proof-scale',String(282/width));
   get('bm-print-edited-art').replaceChildren(clone);printState('edit');
  }else{get('bm-print-edited-art').replaceChildren();printState('blocked');}
 }
 function apply(id){
  selected=id; options();
  const reference=id==='reference';
  get('bm-reference-art').hidden=!reference; get('bm-custom-art').hidden=reference;
  get('bm-reference-note').hidden=!reference; get('bm-form').hidden=reference;
  const row=drafts.find(x=>x.id===id)||(id===pizzaId?pizza:id===riceEditId?rice:blank);
  get('bm-edit-rice').hidden=!reference;get('bm-rice-note').hidden=!riceInEditor();
  get('bm-pizza-note').hidden=!(id===pizzaId||row.sourcePreset===pizzaId);
  for(const f of fields){if(isCheck(f))control(f).checked=row[f]===true;else control(f).value=typeof row[f]==='string'?row[f]:'';}
  preview();snapshot=normalized(values());
 }
 const status=(text)=>{get('bm-status').textContent=text};
 const askDiscard=()=>normalized(values())===snapshot||window.confirm('Discard the unsaved changes to this Beyond Meals label?');
 get('bm-presets').addEventListener('change',e=>{const next=e.target.value;if(!askDiscard()){options();return;}apply(next);status('');});
 get('bm-new').addEventListener('click',()=>{if(!askDiscard())return;apply('custom');status('');control('name').focus();});
 get('bm-edit-rice').addEventListener('click',()=>{if(!askDiscard())return;apply(drafts.find(d=>d.sourcePreset===riceOrigin)?.id||riceEditId);status('');control('name').focus();});
 const print=(mode)=>{if(document.body.dataset.bmPrint===mode){const asset=mode==='reference'?get('bm-reference-art'):get('bm-print-edited-art').querySelector('.bm-seals');if(!asset?.complete||!asset.naturalWidth){status('Wait for the artwork to load before printing.');return;}window.print();}};
 get('bm-print-approved').addEventListener('click',()=>print('reference'));
 get('bm-print-edited').addEventListener('click',()=>print('edit'));
 get('bm-form').addEventListener('submit',e=>{
  e.preventDefault();if(selected==='reference')return;const p=values();
  if(!p.name){status('Type an item name first.');control('name').focus();return;}
  if(!storageAvailable){status('Browser storage could not be read. This draft was not saved.');return;}
  const old=selected.startsWith('draft-')?selected:null;
  if(drafts.some(x=>x.id!==old&&x.name.toLocaleLowerCase()===p.name.toLocaleLowerCase())){status('Another local draft already uses that name.');return;}
  const row={...p,id:old||'draft-'+crypto.randomUUID()};
  const prior=drafts.find(d=>d.id===old);
  if(!old||prior?.certLayout===newDesign)row.certLayout=newDesign;
  if(selected===pizzaId||prior?.sourcePreset===pizzaId)row.sourcePreset=pizzaId;
  if(selected===riceEditId||prior?.sourcePreset===riceOrigin)row.sourcePreset=riceOrigin;
  const next=old?drafts.map(x=>x.id===old?row:x):[...drafts,row];
  try{localStorage.setItem(key,JSON.stringify(next));}catch{status('Browser storage is unavailable or full. This draft was not saved.');return;}
  drafts=next;apply(row.id);status('Saved on this device: '+row.name);
 });
 get('bm-form').addEventListener('input',preview);
 get('bm-form').addEventListener('change',preview);
 window.addEventListener('beforeunload',e=>{if(normalized(values())!==snapshot){e.preventDefault();e.returnValue='';}});
 new ResizeObserver(preview).observe(document.querySelector('.sticker'));
 apply('reference');
})();
