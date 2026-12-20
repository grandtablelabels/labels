(() => {
 const find = id => document.getElementById(id);
 const preset = find('in-preset'), name = find('in-name'), ingredients = find('in-ing'), print = find('btn-print');
 const row = find('gt-estimate-row'), toggle = find('gt-estimate-toggle'), pane = find('gt-estimate-pane'), proof = find('gt-estimate-proof');
 if (![preset,name,ingredients,print,row,toggle,pane,proof].every(Boolean)) return;
 const eligible = () => /^h\d+$/.test(preset.value) && preset.selectedOptions[0]?.textContent === 'Cooked White Rice' && name.value === 'Cooked White Rice';
 function update() {
  const rice = eligible();
  if (!rice) toggle.checked = false;
  const on = rice && toggle.checked;
  row.hidden = !rice;
  pane.hidden = !on;
  print.disabled = on;
  print.textContent = on ? 'Turn off preview to print the usual label' : 'Print label';
  ingredients.readOnly = on;
  document.body.classList.toggle('gt-estimate-on', on);
  if (on && !proof.getAttribute('src')) proof.src = './grand-white-rice-crescent.169757.png';
 }
 preset.addEventListener('change', () => { toggle.checked = false; update(); });
 name.addEventListener('input', update);
 toggle.addEventListener('change', update);
 new MutationObserver(update).observe(preset,{childList:true});
 window.addEventListener('pageshow',()=>{toggle.checked=false;update();});
 update();
})();
