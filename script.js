const toggle = document.querySelector('.menu-toggle');
const nav = document.querySelector('#navigation');
const selector = document.querySelector('#language-switch');
const theme = document.querySelector('#theme-toggle');
const root = document.documentElement;
const lightbox = document.querySelector('#lightbox');
const display = document.querySelector('#lightbox-img');
const caption = document.querySelector('#lightbox-caption');
const supported = ['en','fr','bn'];
let language = 'en';
let activeGallery = null;

function getPreference(key) { try { return localStorage.getItem(key); } catch(e) { return null; } }
function setPreference(key,value) { try { localStorage.setItem(key,value); } catch(e) {} }
function t(key) { return TRANSLATIONS[key]?.[language] ?? TRANSLATIONS[key]?.en ?? ''; }

function updateMenuLabel() {
  toggle.setAttribute('aria-label',t(nav.classList.contains('open') ? 'menu_close' : 'menu_open'));
}
function closeMenu(){
  nav.classList.remove('open');
  toggle.setAttribute('aria-expanded','false');
  updateMenuLabel();
}
toggle.addEventListener('click',()=>{
  if (nav.classList.contains('open')) closeMenu();
  else { nav.classList.add('open'); toggle.setAttribute('aria-expanded','true'); updateMenuLabel(); }
});
nav.querySelectorAll('a').forEach(a=>a.addEventListener('click',closeMenu));
document.addEventListener('keydown',e=>{if(e.key==='Escape')closeMenu()});
const desktopNav = window.matchMedia('(min-width: 901px)');
if (desktopNav.addEventListener) desktopNav.addEventListener('change',e=>{if(e.matches)closeMenu()});
else if (desktopNav.addListener) desktopNav.addListener(e=>{if(e.matches)closeMenu()});

function updateThemeButton(){
  const dark = root.dataset.theme === 'dark';
  const label = t(dark ? 'theme_light' : 'theme_dark');
  theme.setAttribute('aria-label',label);
  theme.setAttribute('title',label);
  theme.setAttribute('aria-pressed',String(dark));
  document.querySelector('#theme-symbol').setAttribute('href',dark ? '#sun' : '#moon');
  document.querySelector('meta[name="theme-color"]').setAttribute('content',dark ? '#11212c' : '#faf9f6');
}
theme.addEventListener('click',()=>{
  root.dataset.theme = root.dataset.theme === 'dark' ? 'light' : 'dark';
  setPreference('sagor-theme',root.dataset.theme);
  updateThemeButton();
});

function applyLanguage(next){
  language = supported.includes(next) ? next : 'en';
  root.lang = language;
  selector.value = language;
  document.querySelectorAll('[data-i18n]').forEach(el=>{el.textContent=t(el.dataset.i18n)});
  for (const attr of ['aria-label','alt','data-caption']) {
    document.querySelectorAll('[data-i18n-'+attr+']').forEach(el=>{el.setAttribute(attr,t(el.getAttribute('data-i18n-'+attr)))});
  }
  document.title = t('page_title');
  document.querySelector('meta[name="description"]').setAttribute('content',t('page_description'));
  if(activeGallery){
    display.alt = activeGallery.querySelector('img').alt;
    caption.textContent = activeGallery.dataset.caption;
  }
  updateMenuLabel();
  updateThemeButton();
}
selector.addEventListener('change',()=>{
  applyLanguage(selector.value);
  setPreference('sagor-language',language);
});
document.querySelectorAll('.gallery-image').forEach(button=>button.addEventListener('click',()=>{
  activeGallery = button;
  display.src = button.dataset.image;
  display.alt = button.querySelector('img').alt;
  caption.textContent = button.dataset.caption;
  lightbox.showModal();
}));
document.querySelector('#close-lightbox').addEventListener('click',()=>lightbox.close());
lightbox.addEventListener('click',e=>{if(e.target===lightbox)lightbox.close()});
lightbox.addEventListener('close',()=>{activeGallery=null});
document.querySelector('#year').textContent=new Date().getFullYear();
applyLanguage(getPreference('sagor-language') || 'en');
