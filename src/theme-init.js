// Aplica o tema antes da primeira pintura, para a página não piscar clara no tema escuro.
// Script clássico e síncrono no <head>; o restante fica em src/theme.js.
(()=>{
 let theme=null;
 try{theme=localStorage.getItem('gaal-theme-v1');}catch{}
 if(theme!=='light'&&theme!=='dark')theme=matchMedia('(prefers-color-scheme: dark)').matches?'dark':'light';
 document.documentElement.dataset.theme=theme;
 const meta=document.querySelector('meta[name="theme-color"]');
 if(meta)meta.content=theme==='dark'?'#202020':'#f3f3f3';
})();
