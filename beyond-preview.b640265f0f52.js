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
 const importKey='beyond-meals-private-preset-pack-v1';
 const localPrefix='local-pack-';
 let imported=[], reviewed=false;
 function parsePack(text){
  if(typeof text!=='string'||text.length>12000)throw Error('This file is too large for a Beyond label pack.');
  const pack=JSON.parse(text);
  if(pack?.type!=='beyond-meals-label-pack'||pack.version!==1||!Array.isArray(pack.labels)||!pack.labels.length||pack.labels.length>25)throw Error('Pick a valid Beyond Meals label pack.');
  const ids=new Set(), names=new Set();
  return pack.labels.map(p=>{
   if(!p||typeof p.id!=='string'||!/^local-pack-[a-z0-9-]{1,32}$/.test(p.id)||ids.has(p.id))throw Error('Each label must have a unique ID.');
   const row={...blank,id:p.id,recipeReview:p.recipeReview===true};
   for(const [k,max] of Object.entries({name:120,ingredients:300,size:45,supplier:100})){
    if(typeof p[k]!=='string'||p[k].length>max)throw Error('Invalid preset text: '+k+'.');
    row[k]=p[k].trim();
   }
   if(!row.name||!row.ingredients||names.has(row.name.toLowerCase()))throw Error('Each label needs a unique name and ingredients.');
   ids.add(row.id);names.add(row.name.toLowerCase());
   return row;
  });
 }
 try{const text=localStorage.getItem(importKey);if(text)imported=parsePack(text);}catch{}
 let drafts=[], selected='reference', snapshot='', storageAvailable=true;
 try{const raw=JSON.parse(localStorage.getItem(key)||'[]');if(Array.isArray(raw))drafts=raw.filter(x=>x&&typeof x.id==='string'&&x.id.startsWith('draft-')&&typeof x.name==='string'&&x.name.trim());}catch{storageAvailable=false;}
 const sourceOf=(id=selected)=>id.startsWith(localPrefix)?id:drafts.find(d=>d.id===id)?.sourcePreset;
 const importedRow=(id=selected)=>imported.find(d=>d.id===sourceOf(id));
 const canEditPrint=()=>riceInEditor()||!!importedRow();
 const control=f=>get('bm-'+f);
 const normalized=(x)=>JSON.stringify(fields.map(f=>x[f]));
 function values(){return Object.fromEntries(fields.map(f=>[f,isCheck(f)?control(f).checked:control(f).value.trim()]));}
 function options(){
  const list=get('bm-presets');
  const riceDraft=drafts.find(d=>d.sourcePreset===riceOrigin);
  const pizzaDraft=drafts.find(d=>d.sourcePreset===pizzaId);
  const localOptions=imported.map(p=>{const d=drafts.find(x=>x.sourcePreset===p.id);return new Option(d?.name||p.name,d?.id||p.id);});
  list.replaceChildren(new Option('Pulled Beef Pastrami Rice Balls','reference'),...((!imported.some(x=>x.id==='local-pack-pizza')||pizzaDraft||selected===pizzaId)?[new Option(pizzaDraft?pizzaDraft.name+' (earlier local draft)':pizza.name,pizzaDraft?.id||pizzaId)]:[]),...(selected===riceEditId?[new Option('Rice balls (editable copy)',riceEditId)]:[]),...localOptions,...drafts.filter(d=>d.sourcePreset!==pizzaId&&!importedRow(d.id)).map(x=>new Option(x.name+(x.id===riceDraft?.id?' (editable copy)':' (local draft)'),x.id)),new Option('Custom (type your own)','custom'));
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
  get('bm-proof-badge').textContent=mode==='reference'?'APPROVED ORIGINAL':mode==='edit'?(riceInEditor()?'EDITABLE RICE BALLS COPY':'PRIVATE EDITABLE LABEL'):'PREVIEW ONLY · NOT FOR PRINT';
  get('bm-print-approved').hidden=mode!=='reference';
  get('bm-print-edited').hidden=!canEditPrint();
  get('bm-print-edited').disabled=mode!=='edit';
  get('bm-print-disabled').hidden=canEditPrint();
 }
 function preview(){
  if(window.matchMedia('print').matches)return;
  if(selected==='reference'){get('art-fit').textContent='';printState('reference');return;}
  const p=values();
  const fixed=selected==='custom'||selected===pizzaId||canEditPrint()||drafts.some(d=>d.id===selected&&d.certLayout===newDesign);
  get('art-seals').hidden=!fixed;
  const date=/^\d{4}-\d{2}-\d{2}$/.test(p.expiration)?p.expiration.split('-'):[];
  const storage=[p.frozen?'KEEP FROZEN':'',date.length?'Exp. '+date[1]+'/'+date[2]+'/'+date[0]:''].filter(Boolean).join(' · ');
  const texts={storage,name:p.name||'Item name',ingredients:p.ingredients,size:p.size?'Container size: '+p.size:'',supplier:p.supplier};
  for(const [f,text] of Object.entries(texts)){const el=get('art-'+f);el.textContent=text;el.hidden=!text;}
  get('art-heading').hidden=!p.ingredients;
  const ok=[fit('name',.168,11),fit('ingredients',.077,8),fit('size',.039,8),fit('supplier',.065,8)].every(Boolean);
  get('art-fit').textContent=ok?'':'Some text is too long for this layout. Shorten it or adjust the design before release.';
  const art=get('bm-custom-art'), width=art.getBoundingClientRect().width;
  if(canEditPrint()&&(!importedRow()||reviewed)&&p.name&&p.ingredients&&ok&&width>0){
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
  const row=drafts.find(x=>x.id===id)||(importedRow(id)|| (id===pizzaId?pizza:id===riceEditId?rice:blank));
  get('bm-edit-rice').hidden=!reference;get('bm-rice-note').hidden=!riceInEditor();
  const local=importedRow(id);reviewed=false;get('bm-review-check').checked=false;
  get('bm-review-wrap').hidden=!local;
  get('bm-recipe-note').hidden=local?.recipeReview!==true;
  get('bm-print-edited').textContent=local?'Print this label':'Print edited rice balls';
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
  if(importedRow())row.sourcePreset=sourceOf();
  const next=old?drafts.map(x=>x.id===old?row:x):[...drafts,row];
  try{localStorage.setItem(key,JSON.stringify(next));}catch{status('Browser storage is unavailable or full. This draft was not saved.');return;}
  drafts=next;apply(row.id);status('Saved on this device: '+row.name);
 });
 const packStatus=text=>get('bm-pack-status').textContent=text;
 get('bm-pack-file').addEventListener('change',async e=>{
  const f=e.target.files?.[0];e.target.value='';if(!f)return;
  if(f.size>12000){packStatus('This file is too large for a Beyond label pack.');return;}
  if(!askDiscard())return;
  try{
   const pack=parsePack(await f.text());
   const next=[...imported];
   for(const row of pack){if(!next.some(x=>x.id===row.id))next.push(row);}
   if(next.length>25)throw Error('This browser already holds the maximum of 25 imported presets.');
   localStorage.setItem(importKey,JSON.stringify({type:'beyond-meals-label-pack',version:1,labels:next}));
   imported=next;apply(selected);
   packStatus('Imported '+pack.filter(row=>next.includes(row)).length+' new label(s) on this device. Existing labels and edits are unchanged.');
  }catch(err){packStatus(err instanceof SyntaxError?'Pick a valid Beyond Meals label pack.':err.message||'The pack was not imported.');}
 });
 get('bm-form').addEventListener('input',e=>{if(e.target.id==='bm-review-check')reviewed=e.target.checked;else{reviewed=false;get('bm-review-check').checked=false;}preview();});
 get('bm-form').addEventListener('change',preview);
 window.addEventListener('beforeunload',e=>{if(normalized(values())!==snapshot){e.preventDefault();e.returnValue='';}});
 new ResizeObserver(preview).observe(document.querySelector('.sticker'));
 apply('reference');
})();
