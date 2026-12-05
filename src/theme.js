/**
 * Tema claro ou escuro. A escolha fica em localStorage (gaal-theme-v1); sem escolha,
 * segue o sistema. src/theme-init.js aplica o tema antes da primeira pintura.
 * As cores do CSS escuro estão em dark.css (gerado por scripts/build-dark-css.mjs);
 * os gráficos, desenhados em SVG e canvas, trocam as cores por themeColor().
 */
const STORAGE_KEY='gaal-theme-v1';
export const THEME_EVENT='gaal-themechange';

// Cores dos gráficos no tema escuro: fundos e grades escuros, séries mais claras.
export const DARK_PLOT_COLORS={
 '#fff':'#2a2a2a','#ffffff':'#2a2a2a','white':'#2a2a2a',
 '#e9edf1':'#3a3d40','#e9ebef':'#3a3d40',
 '#8c969f':'#7d868e','#86909a':'#9aa3ab','#65707a':'#b4bcc4','#737d89':'#9aa3ab','#606a74':'#a9b1b9',
 '#0067c0':'#60cdff','#0067c012':'#60cdff1f','#5097d0':'#7fbef0','#78a6cc':'#7fb2e0','rgba(0,103,192,.10)':'rgba(96,205,255,.12)',
 '#cf4c50':'#ff8a8d','#ce4d49':'#ff8a8d','#c13b45':'#ff8a8d','#b65453':'#f08a88',
 '#15986b':'#4fd6a0','#17946d':'#4fd6a0','#17946d10':'#4fd6a01a','#0c8c65':'#4fd6a0','#13835e':'#4fd6a0','#3c9970':'#62c99a',
 '#a760d4':'#cf9bf2','#9054bf':'#c69cf0','#9254ad':'#c69cf0',
 '#bf6b00':'#ffb35c','#007d87':'#4fd8e0','#3a74bf':'#7fb2f0',
 '#222222':'#f0f0f0'
};

export const currentTheme=()=>document.documentElement.dataset.theme==='dark'?'dark':'light';
export const isDark=()=>currentTheme()==='dark';
/** Cor de um gráfico no tema atual. */
export const themeColor=color=>isDark()&&typeof color==='string'?DARK_PLOT_COLORS[color.toLowerCase()]??color:color;

export function setTheme(theme){
 if(theme!=='light'&&theme!=='dark')return;
 document.documentElement.dataset.theme=theme;
 const meta=document.querySelector('meta[name="theme-color"]');
 if(meta)meta.content=theme==='dark'?'#202020':'#f3f3f3';
 try{localStorage.setItem(STORAGE_KEY,theme);}catch{}
 document.dispatchEvent(new CustomEvent(THEME_EVENT,{detail:{theme}}));
}

/** Sem escolha salva, acompanha a troca de tema do sistema. */
export function followSystemTheme(){
 let saved=null;try{saved=localStorage.getItem(STORAGE_KEY);}catch{}
 if(saved==='light'||saved==='dark')return;
 const query=matchMedia('(prefers-color-scheme: dark)');
 query.addEventListener?.('change',event=>{
  let chosen=null;try{chosen=localStorage.getItem(STORAGE_KEY);}catch{}
  if(chosen)return;
  document.documentElement.dataset.theme=event.matches?'dark':'light';
  document.dispatchEvent(new CustomEvent(THEME_EVENT,{detail:{theme:currentTheme()}}));
 });
}
