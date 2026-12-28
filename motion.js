/* SimplyWed Studio: scroll and page motion.
   Everything is visible without this file. It only runs when the visitor has not
   asked for reduced motion, and every "hidden" starting state is set from here. */
(function(){
  if(matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  var root=document.documentElement;
  var all=function(s,p){return [].slice.call((p||document).querySelectorAll(s));};
  var clamp=function(n){return n<0?0:n>1?1:n;};
  root.classList.add('mo');

  /* sentences that light up word by word as they pass the reader's eye line */
  var lit=all('[data-lit]').map(function(el){
    var words=[];
    (function walk(node){
      [].slice.call(node.childNodes).forEach(function(n){
        if(n.nodeType===1) return walk(n);
        if(n.nodeType!==3) return;
        var frag=document.createDocumentFragment();
        n.textContent.split(/(\s+)/).forEach(function(part){
          if(!part) return;
          if(/^\s+$/.test(part)){frag.appendChild(document.createTextNode(' '));return;}
          var s=document.createElement('span');s.className='w';s.textContent=part;
          words.push(s);frag.appendChild(s);
        });
        node.replaceChild(frag,n);
      });
    })(el);
    return {el:el,words:words};
  });

  var grows=all('[data-grow]'), panels=all('.panel'), rows=all('[data-drift]');
  var hero=document.querySelector('.hero'), nav=document.querySelector('[data-nav]');
  if(nav) nav.classList.add('live');
  var lastY=scrollY, queued=false;

  function frame(){
    queued=false;
    var vh=innerHeight, y=scrollY;

    lit.forEach(function(l){
      var r=l.el.getBoundingClientRect();
      if(r.bottom<-vh||r.top>vh*2) return;
      /* starts as the first line rises past 85% and is done by the middle of the screen */
      var p=clamp((vh*.85-r.top)/(vh*.4+r.height*.6));
      var on=Math.ceil(p*l.words.length);
      l.words.forEach(function(w,i){w.classList.toggle('on',i<on);});
    });

    grows.forEach(function(g){
      var r=g.getBoundingClientRect();
      if(r.bottom<0||r.top>vh*1.2) return;
      g.style.setProperty('--g',(1-clamp((vh-r.top)/(vh*.62))).toFixed(4));
    });

    panels.forEach(function(p,i){
      var next=panels[i+1]; if(!next) return;
      p.style.setProperty('--c',clamp(1-next.getBoundingClientRect().top/vh).toFixed(4));
    });

    rows.forEach(function(row){
      var r=row.parentNode.getBoundingClientRect();
      if(r.bottom<-50||r.top>vh+50) return;
      var spare=row.scrollWidth-innerWidth; if(spare<=0) return;
      var p=clamp((vh-r.top)/(vh+r.height));
      if(row.getAttribute('data-drift')==='right') p=1-p;
      /* travel is capped so a flick of the wheel never makes the photos race */
      var travel=Math.min(spare,innerWidth*.55), start=(spare-travel)/2;
      row.style.transform='translate3d('+(-(start+travel*p)).toFixed(1)+'px,0,0)';
    });

    if(hero) hero.style.setProperty('--c',clamp(y/vh).toFixed(4));

    if(nav){
      var past=y>vh*.8;
      nav.classList.toggle('transparent',!past);
      if(!past) nav.classList.toggle('away',y>vh*.35);
      else if(Math.abs(y-lastY)>6) nav.classList.toggle('away',y>lastY);
    }
    if(Math.abs(y-lastY)>6) lastY=y;
  }
  function ask(){ if(!queued){queued=true;requestAnimationFrame(frame);} }
  addEventListener('scroll',ask,{passive:true});
  addEventListener('resize',ask);
  addEventListener('load',ask);
  if(nav) nav.addEventListener('focusin',function(){nav.classList.remove('away');});
  frame();

  /* photos wipe open once, the first time they come into view */
  if('IntersectionObserver' in window){
    var io=new IntersectionObserver(function(es){
      es.forEach(function(e){ if(e.isIntersecting){e.target.classList.add('open');io.unobserve(e.target);} });
    },{threshold:.12});
    all('[data-wipe]').forEach(function(el){
      /* leave anything already on screen alone, so nothing blinks out after load */
      if(el.getBoundingClientRect().top<innerHeight) return;
      el.classList.add('wipe');io.observe(el);
    });
  }

  /* home panel -> portfolio: the photo you clicked travels to its place on the next page */
  addEventListener('pageswap',function(e){
    if(!e.viewTransition||!e.activation||!e.activation.entry) return;
    var to=e.activation.entry.url;
    panels.forEach(function(p){ if(p.href===to) p.querySelector('img').style.viewTransitionName='photo'; });
  });
  addEventListener('pageshow',function(){
    panels.forEach(function(p){p.querySelector('img').style.viewTransitionName='';});
  });
})();
