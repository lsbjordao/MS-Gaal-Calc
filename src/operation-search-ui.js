/** Painel de busca sem interferir no teclado da calculadora. */
import {searchOperations} from './operation-search.js';
import {tr} from './i18n.js';

export function mountOperationSearch(root,index,onSelect){
 const toggle=root.querySelector('[data-search-toggle]'),panel=root.querySelector('[data-search-panel]');
 const input=root.querySelector('[data-search-input]'),list=root.querySelector('[data-search-results]'),status=root.querySelector('[data-search-status]');
 let results=[],active=-1;
 const isOpen=()=>!panel.hidden;
 function setActive(next,scroll=false){
  active=next;
  [...list.children].forEach((button,i)=>button.setAttribute('aria-selected',String(i===active)));
  if(active>=0){input.setAttribute('aria-activedescendant',list.children[active].id);if(scroll)list.children[active].scrollIntoView({block:'nearest'});}
  else input.removeAttribute('aria-activedescendant');
 }
 function render(){
  results=searchOperations(index,input.value);list.replaceChildren();
  results.forEach((entry,i)=>{
   const button=document.createElement('button');button.type='button';button.className='operation-search-result';button.id=`operation-search-result-${i}`;button.dataset.searchResult=String(i);button.tabIndex=-1;button.setAttribute('role','option');
   const name=document.createElement('span');name.className='operation-search-name';name.textContent=entry.name;
   const mode=document.createElement('span');mode.className='operation-search-mode';mode.textContent=entry.modeName;
   button.append(name,mode);list.append(button);
  });
  setActive(results.length?0:-1);
  status.textContent=tr(!input.value.trim()?'Digite um termo, como “ortogonal”, “quadrado” ou “determinante”.':results.length?`${results.length} ${results.length===1?'resultado encontrado':'resultados encontrados'}.`:'Nenhuma operação encontrada. Tente outro termo.');
 }
 function close(restoreFocus=true){
  panel.hidden=true;toggle.setAttribute('aria-expanded','false');input.setAttribute('aria-expanded','false');input.removeAttribute('aria-activedescendant');
  if(restoreFocus)toggle.focus();
 }
 function open(){
  panel.hidden=false;toggle.setAttribute('aria-expanded','true');input.setAttribute('aria-expanded','true');render();input.focus();input.select();
 }
 function select(i){const entry=results[i];if(!entry)return;close(false);onSelect(entry);}
 toggle.addEventListener('click',()=>isOpen()?close():open());
 toggle.addEventListener('keydown',event=>{if(event.key==='Enter'||event.key===' ')event.stopPropagation();});
 input.addEventListener('input',render);
 input.addEventListener('keydown',event=>{
  if(event.isComposing){event.stopPropagation();return;}
  if(!['ArrowDown','ArrowUp','Enter','Escape'].includes(event.key))return;
  event.preventDefault();event.stopPropagation();
  if(event.key==='Escape'){close();return;}
  if(event.key==='Enter'){if(!event.isComposing)select(active);return;}
  if(results.length)setActive((active+(event.key==='ArrowDown'?1:-1)+results.length)%results.length,true);
 });
 root.addEventListener('keydown',event=>{
  if(isOpen()&&event.key==='Escape'){event.preventDefault();event.stopPropagation();close();}
 });
 list.addEventListener('click',event=>{const button=event.target.closest('[data-search-result]');if(button)select(Number(button.dataset.searchResult));});
 document.addEventListener('pointerdown',event=>{if(isOpen()&&!root.contains(event.target))close(false);});
 document.addEventListener('focusin',event=>{if(isOpen()&&!root.contains(event.target))close(false);});
 document.addEventListener('keydown',event=>{
  if((event.ctrlKey||event.metaKey)&&event.key.toLowerCase()==='k'){
   event.preventDefault();isOpen()?close():open();
  }
 });
}
