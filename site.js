/* Shared behaviour for humanseeker.io
   1. In-page links scroll without writing a #hash into the address bar, so a click
      never leaves the page reopening mid-document on later reloads.
   2. Mobile nav toggle.
   3. The hero behavioural-trace field, on pages that have a #field canvas. */

(function(){
  var reduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* ---- in-page links ---- */
  document.addEventListener('click', function(e){
    var a = e.target.closest ? e.target.closest('a[href^="#"]') : null;
    if(!a) return;
    var id = a.getAttribute('href').slice(1);
    if(!id) return;
    var el = document.getElementById(id);
    if(!el) return;
    e.preventDefault();
    var behavior = reduce ? 'auto' : 'smooth';
    if(id === 'top') window.scrollTo({ top:0, behavior:behavior });
    else el.scrollIntoView({ behavior:behavior, block:'start' });
  });

  /* ---- mobile nav ---- */
  var toggle = document.querySelector('.navtoggle');
  if(toggle){
    toggle.addEventListener('click', function(){
      var nav = document.querySelector('.nav');
      var open = nav.classList.toggle('open');
      toggle.setAttribute('aria-expanded', open ? 'true' : 'false');
    });
  }

  /* ---- hero field ---- */
  var cv = document.getElementById('field');
  if(!cv) return;
  var ctx = cv.getContext('2d');
  var lamp = document.getElementById('lamp');
  var verdict = document.getElementById('verdict');
  var zOut = document.getElementById('z');

  function rng(s){ return function(){ s = (s*1664525 + 1013904223) % 4294967296; return s/4294967296; }; }
  var COL = { low:'#3FB950', med:'#D8A32A', high:'#F85149', base:'#1C3A44' };
  var lanes = [], W = 0, H = 0, span = 0, LANES = 7;

  function build(){
    lanes = []; span = 0;
    for(var L=0; L<LANES; L++){
      var r = rng(70913 + L*4871), row = [], x = r()*120;
      while(x < 2600){
        var d = 7 + r()*4;
        var at = x/2600;
        var drift = at < .46 ? 0 : Math.min(1,(at-.46)/.42);
        row.push({ x:x, d:d, s:Math.max(3, d + drift*(r()*10-2)), drift:drift });
        x += d + 15 + r()*16 + drift*r()*22;
      }
      lanes.push(row);
      if(x > span) span = x;
    }
  }
  function colFor(d){ return d < .24 ? COL.low : d < .62 ? COL.med : COL.high; }

  function resize(){
    var dpr = Math.min(window.devicePixelRatio||1, 2);
    W = cv.clientWidth; H = cv.clientHeight;
    if(!W || !H) return;
    cv.width = Math.round(W*dpr); cv.height = Math.round(H*dpr);
    ctx.setTransform(dpr,0,0,dpr,0,0);
  }

  function draw(p){
    if(!W || !H) return 0;
    ctx.clearRect(0,0,W,H);
    var scale = W/span*1.06, gap = H/(LANES+1), head = W*p, maxD = 0;
    var bh = Math.max(7, gap*0.30);
    for(var L=0; L<LANES; L++){
      var y = gap*(L+1), row = lanes[L];
      var fade = 0.30 + 0.62*(1 - Math.abs(L-(LANES-1)/2)/((LANES-1)/2));
      for(var i=0;i<row.length;i++){
        var k = row[i], px = k.x*scale;
        if(px > W) break;
        if(px <= head){
          ctx.globalAlpha = fade*0.92; ctx.fillStyle = colFor(k.drift);
          ctx.fillRect(px, y-bh/2, Math.max(2,k.s*scale), bh);
          if(k.drift > maxD) maxD = k.drift;
        } else {
          ctx.globalAlpha = fade*0.34; ctx.fillStyle = COL.base;
          ctx.fillRect(px, y-bh/2, Math.max(2,k.d*scale), bh);
        }
      }
    }
    ctx.globalAlpha = 1;
    if(p < 1){
      var g = ctx.createLinearGradient(head-70,0,head,0);
      g.addColorStop(0,'rgba(54,200,216,0)');
      g.addColorStop(1,'rgba(54,200,216,.42)');
      ctx.fillStyle = g; ctx.fillRect(head-70,0,70,H);
      ctx.fillStyle = 'rgba(54,200,216,.55)'; ctx.fillRect(head,0,1,H);
    }
    return maxD;
  }

  function status(d){
    if(zOut) zOut.textContent = (d*3.6).toFixed(2);
    var label = d < .24 ? 'Low risk' : d < .62 ? 'Medium risk' : 'High risk';
    if(verdict && verdict.textContent !== label){
      verdict.textContent = label;
      if(lamp) lamp.style.background = colFor(d);
    }
  }

  var t0 = null, RUN = 7200, HOLD = 2600;
  function frame(ts){
    if(t0 === null) t0 = ts;
    var t = (ts - t0) % (RUN + HOLD);
    status(draw(t < RUN ? t/RUN : 1));
    requestAnimationFrame(frame);
  }

  function boot(){
    resize(); build();
    if(!location.hash) window.scrollTo(0,0);
    if(reduce) status(draw(1)); else requestAnimationFrame(frame);
  }

  var rt;
  window.addEventListener('resize', function(){
    clearTimeout(rt);
    rt = setTimeout(function(){ resize(); if(reduce) status(draw(1)); }, 150);
  });

  if(document.fonts && document.fonts.ready) document.fonts.ready.then(boot); else boot();
})();
