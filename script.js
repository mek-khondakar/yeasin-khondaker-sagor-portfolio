/* MEK DevHub — portfolio interactions, no external animation libraries. */
(function(){
  "use strict";
  const root=document.documentElement;
  const motion=window.matchMedia("(prefers-reduced-motion: reduce)");
  const theme=document.querySelector("#theme-toggle");
  const readTheme=()=>root.dataset.theme==="dark"?"dark":"light";
  function syncTheme(){
    const dark=readTheme()==="dark";
    theme.setAttribute("aria-checked",String(dark));
    theme.title=dark?"Switch to light mode":"Switch to dark mode";
    document.querySelector('meta[name="theme-color"]').content=dark?"#101e2a":"#f8f7f3";
  }
  const pops=new WeakMap();
  function pop(orb){
    if(!orb||motion.matches||typeof orb.animate!=="function")return;
    pops.get(orb)?.cancel();
    pops.set(orb,orb.animate([{transform:"scale(.92)"},{transform:"scale(1.18)",offset:.48},{transform:"scale(1)"}],{duration:430,easing:"cubic-bezier(.22,.7,.3,1)"}));
  }
  theme.addEventListener("click",()=>{
    root.dataset.theme=readTheme()==="dark"?"light":"dark";
    try{localStorage.setItem("sagor-theme",readTheme())}catch(e){}
    syncTheme();pop(theme.querySelector(".theme-orb"));
  });
  syncTheme();
  document.querySelectorAll(".glass-action").forEach(link=>link.addEventListener("click",()=>pop(link.querySelector(".action-orb"))));

  // Single, elastic glass highlight. Coordinates are relative to the scrollable track.
  const header=document.querySelector("#site-header");
  const nav=document.querySelector("#navigation");
  const track=nav.querySelector(".nav-track");
  const indicator=track.querySelector(".nav-indicator");
  const entries=[...track.querySelectorAll(".nav-link")].map(link=>({link,section:document.getElementById(link.hash.slice(1))})).filter(e=>e.section);
  let current=-1,animation=null,pending=-1,settle=0,deadline=0,frame=0;
  const rect=el=>{
    const r=el.getBoundingClientRect(),p=track.getBoundingClientRect();
    return {x:r.left-p.left,y:r.top-p.top,w:r.width,h:r.height};
  };
  function style(r){return {transform:`translate3d(${r.x}px,${r.y}px,0)`,width:r.w+"px",height:r.h+"px"}}
  function stretch(from,to){
    const a=from.x+from.w/2,b=to.x+to.w/2;
    const w=Math.max(from.w,to.w)+Math.min(Math.abs(b-a)*.36,94);
    return [{...style(from),offset:0},{...style({x:(a+b)/2-w/2,y:(from.y+to.y)/2,w,h:(from.h+to.h)/2}),offset:.48},{...style(to),offset:1}];
  }
  function keepVisible(link,animate){
    const outer=nav.getBoundingClientRect(),inner=link.getBoundingClientRect();
    if(inner.left>=outer.left+5&&inner.right<=outer.right-5)return;
    const center=nav.scrollLeft+inner.left-outer.left+inner.width/2-nav.clientWidth/2;
    nav.scrollTo({left:Math.max(0,center),behavior:animate&&!motion.matches?"smooth":"auto"});
  }
  function move(index,animate=true){
    if(!entries[index])return;
    if(index===current&&animate)return;
    const first=current<0,changed=current!==index,to=rect(entries[index].link),from=first?to:rect(indicator);
    if(!to.w||!to.h)return;
    animation?.cancel();animation=null;
    Object.assign(indicator.style,style(to));
    entries.forEach(({link},i)=>{
      link.classList.toggle("active-link",i===index);
      if(i===index)link.setAttribute("aria-current","location");else link.removeAttribute("aria-current");
    });
    current=index;track.classList.add("nav-enhanced");
    if(!first&&changed&&animate&&!motion.matches&&typeof indicator.animate==="function"){
      animation=indicator.animate(stretch(from,to),{duration:470,easing:"cubic-bezier(.22,.75,.28,1)"});
    }
    if(changed)keepVisible(entries[index].link,animate);
  }
  function visibleIndex(){
    const threshold=header.getBoundingClientRect().height+Math.min(115,window.innerHeight*.18);
    if(window.scrollY+window.innerHeight>=root.scrollHeight-3&&root.scrollHeight>window.innerHeight)return entries.length-1;
    let index=0;entries.forEach((entry,i)=>{if(entry.section.getBoundingClientRect().top<=threshold)index=i});
    return index;
  }
  function clearPending(){pending=-1;clearTimeout(settle);clearTimeout(deadline)}
  function sync(){frame=0;const index=visibleIndex();if(pending>=0){if(pending!==index)return;clearPending()}move(index)}
  function finish(){clearPending();sync()}
  function onScroll(){if(pending>=0){clearTimeout(settle);settle=setTimeout(finish,180)}if(!frame)frame=requestAnimationFrame(sync)}
  function select(index){clearPending();pending=index;move(index);deadline=setTimeout(finish,1800)}
  function indexForHash(){return entries.findIndex(e=>e.link.hash===location.hash)}
  track.addEventListener("click",event=>{
    if(event.defaultPrevented||event.button!==0||event.metaKey||event.ctrlKey||event.altKey||event.shiftKey)return;
    const index=entries.findIndex(e=>e.link===event.target.closest(".nav-link"));
    if(index>=0)select(index);
  });
  window.addEventListener("hashchange",()=>{const i=indexForHash();if(i>=0&&pending!==i)select(i)});
  window.addEventListener("scroll",onScroll,{passive:true});
  function resize(){
    root.style.setProperty("--header-offset",(header.offsetHeight+14)+"px");
    move(current<0?visibleIndex():current,false);
  }
  window.addEventListener("resize",resize,{passive:true});
  window.addEventListener("load",resize);
  if("ResizeObserver" in window)new ResizeObserver(resize).observe(header);
  resize();
  const start=indexForHash();if(start>=0){move(start,false);select(start)}else move(visibleIndex(),false);

  // Reveal on entry, never permanently hide content if scripts or motion are unavailable.
  const targets=[...document.querySelectorAll(".hero-visual,.hero-copy,.summary-grid>div,.about-copy,.facts>div,.section-heading,.cv-entry,.subsection,.cv-skill-list>li,.gallery-head,.gallery-image,.contact-link")];
  if("IntersectionObserver" in window&&typeof Element.prototype.animate==="function"&&!motion.matches){
    const seen=new WeakSet();
    const observer=new IntersectionObserver(list=>{
      list.forEach((entry)=>{
        if(!entry.isIntersecting||seen.has(entry.target))return;
        seen.add(entry.target);observer.unobserve(entry.target);
        if(motion.matches)return;
        entry.target.animate(
          [{opacity:.12,transform:"translateY(28px) scale(.985)"},{opacity:1,transform:"translateY(0) scale(1)"}],
          {duration:650,easing:"cubic-bezier(.2,.72,.3,1)",delay:Math.min(120,[...entry.target.parentElement.children].indexOf(entry.target)*35),fill:"backwards"}
        );
      });
    },{threshold:.07,rootMargin:"0px 0px -18px 0px"});
    targets.forEach(node=>observer.observe(node));
  }
  // Existing photo gallery and all original contact details are retained.
  const lightbox=document.querySelector("#lightbox"),photo=document.querySelector("#lightbox-img"),caption=document.querySelector("#lightbox-caption");
  document.querySelectorAll(".gallery-image").forEach(button=>button.addEventListener("click",()=>{
    photo.src=button.dataset.image;photo.alt=button.querySelector("img").alt;caption.textContent=button.dataset.caption;lightbox.showModal();
    if(!motion.matches&&typeof lightbox.animate==="function")lightbox.animate([{opacity:0,transform:"scale(.94)"},{opacity:1,transform:"scale(1)"}],{duration:280,easing:"ease-out"});
  }));
  document.querySelector("#close-lightbox").addEventListener("click",()=>lightbox.close());
  lightbox.addEventListener("click",event=>{if(event.target===lightbox)lightbox.close()});
  document.querySelector("#year").textContent=new Date().getFullYear();
})();
