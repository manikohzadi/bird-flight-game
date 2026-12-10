(() => {
  const scene = document.querySelector('#scene');
  const character = document.querySelector('#character');
  const bird = document.querySelector('#bird');
  const audio = document.querySelector('#flapAudio');
  const status = document.querySelector('.status');
  const statusText = document.querySelector('#statusText');
  const hint = document.querySelector('#hint');
  const soundBtn = document.querySelector('#soundBtn');
  const pauseBtn = document.querySelector('#pauseBtn');
  const againBtn = document.querySelector('#againBtn');
  const seated = 'assets/Sitting_position.webp';
  const flying = 'assets/Airplane_Mode.webp';
  const SOUND_CYCLE = 7;
  let pos = {x: 0, y: 0}, route = [], segment = 0, segmentStarted = 0;
  let flightStarted = 0, nextSoundAt = 0, flyingNow = false, paused = false;
  let pauseStarted = 0, muted = false, frame = 0;
  const clamp = (v,lo,hi) => Math.max(lo,Math.min(hi,v));
  const rand = (lo,hi) => lo + Math.random()*(hi-lo);
  function bounds(){
    const r=scene.getBoundingClientRect(), w=character.offsetWidth, h=w*(1265/1243);
    return {w:r.width,h:r.height,padX:Math.min(w*.62,r.width*.22),padY:Math.min(h*.5,r.height*.23)};
  }
  function place(p){pos=p;character.style.left=p.x+'px';character.style.top=p.y+'px'}
  function randomPoint(from){
    const b=bounds(), safe={x:Math.min(b.padX,b.w*.3),y:Math.min(b.padY,b.h*.3)};
    let x=rand(safe.x,Math.max(safe.x,b.w-safe.x)), y=rand(safe.y,Math.max(safe.y,b.h-safe.y));
    if(from && Math.hypot(x-from.x,y-from.y)<Math.min(b.w,b.h)*.25){x=clamp(x+b.w*.38,safe.x,b.w-safe.x);y=clamp(y+b.h*.24,safe.y,b.h-safe.y)}
    return {x,y};
  }
  function setStatus(text, active){statusText.textContent=text;status.classList.toggle('flying',active)}
  function startAudio(){
    if(muted)return;
    audio.currentTime=0; nextSoundAt=performance.now()+SOUND_CYCLE*1000;
    const p=audio.play(); if(p && p.catch)p.catch(()=>setStatus('برای صدا، دوباره روی پرنده بزن',true));
  }
  function stopAudio(){audio.pause();try{audio.currentTime=0}catch{}}
  function makeRoute(){
    const points=[pos]; const count=2+Math.floor(Math.random()*3);
    for(let i=0;i<count;i++)points.push(randomPoint(points.at(-1)));
    const duration=rand(10000,17000), weights=[];
    for(let i=0;i<count;i++)weights.push(rand(.72,1.28));
    const total=weights.reduce((a,b)=>a+b,0);
    route=[]; let elapsed=0;
    for(let i=0;i<count;i++){
      const a=points[i], b=points[i+1], dx=b.x-a.x, dy=b.y-a.y, dist=Math.hypot(dx,dy)||1;
      const bend=rand(-.24,.24)*Math.min(bounds().w,bounds().h);
      const curve=()=>clamp(rand(.22,.38),.18,.42);
      const c1={x:clamp(a.x+dx*curve()-dy/dist*bend,0,bounds().w),y:clamp(a.y+dy*curve()+dx/dist*bend,0,bounds().h)};
      const c2={x:clamp(b.x-dx*curve()-dy/dist*bend,0,bounds().w),y:clamp(b.y-dy*curve()+dx/dist*bend,0,bounds().h)};
      const span=duration*weights[i]/total;
      route.push({a,c1,c2,b,start:elapsed,end:elapsed+span});elapsed+=span;
    }
    segment=0;segmentStarted=performance.now();
  }
  function beginFlight(){
    if(flyingNow){if(paused){paused=false;pauseStarted=0;pauseBtn.textContent='Ⅱ';audio.play().catch(()=>{});frame=requestAnimationFrame(tick)}return}
    flyingNow=true;paused=false;flightStarted=performance.now();
    character.classList.remove('ready');character.classList.add('flying');bird.src=flying;hint.classList.add('hidden');
    setStatus('در حال پرواز…',true);pauseBtn.textContent='Ⅱ';makeRoute();startAudio();
    cancelAnimationFrame(frame);frame=requestAnimationFrame(tick);
  }
  function tick(now){
    if(!flyingNow||paused)return;
    if(now>=nextSoundAt){startAudio()}
    while(segment<route.length-1 && now-segmentStarted>=route[segment].end)segment++;
    const s=route[segment], local=clamp((now-segmentStarted-s.start)/(s.end-s.start),0,1), t=local;
    const mt=1-t, p={x:mt*mt*mt*s.a.x+3*mt*mt*t*s.c1.x+3*mt*t*t*s.c2.x+t*t*t*s.b.x,y:mt*mt*mt*s.a.y+3*mt*mt*t*s.c1.y+3*mt*t*t*s.c2.y+t*t*t*s.b.y};
    place(p);
    if(now-segmentStarted>=route.at(-1).end){land();return}
    frame=requestAnimationFrame(tick);
  }
  function land(){
    flyingNow=false;paused=false;cancelAnimationFrame(frame);stopAudio();
    bird.src=seated;character.classList.remove('flying');character.classList.add('ready');
    setStatus('فرود آمد؛ آمادهٔ پرواز',false);pauseBtn.textContent='Ⅱ';
  }
  function reset(){
    flyingNow=false;paused=false;cancelAnimationFrame(frame);stopAudio();
    bird.src=seated;character.classList.remove('flying');character.classList.add('ready');
    const b=bounds();place({x:rand(b.padX,b.w-b.padX),y:rand(b.padY,b.h-b.padY)});
    hint.classList.remove('hidden');setStatus('آمادهٔ پرواز',false);pauseBtn.textContent='Ⅱ';
  }
  character.addEventListener('click',()=>{if(!flyingNow)beginFlight()});
  pauseBtn.addEventListener('click',()=>{
    if(!flyingNow)return;
    if(!paused){paused=true;pauseStarted=performance.now();audio.pause();cancelAnimationFrame(frame);pauseBtn.textContent='▶';setStatus('پرواز مکث شده',true)}
    else{const delta=performance.now()-pauseStarted;segmentStarted+=delta;nextSoundAt+=delta;paused=false;pauseBtn.textContent='Ⅱ';setStatus('در حال پرواز…',true);if(!muted)audio.play().catch(()=>{});frame=requestAnimationFrame(tick)}
  });
  soundBtn.addEventListener('click',()=>{muted=!muted;audio.muted=muted;soundBtn.textContent=muted?'🔇':'🔊';soundBtn.setAttribute('aria-label',muted?'روشن کردن صدا':'خاموش کردن صدا');if(muted)audio.pause();else if(flyingNow&&!paused)startAudio()});
  againBtn.addEventListener('click',reset);
  addEventListener('resize',()=>{if(!flyingNow){const b=bounds();place({x:clamp(pos.x,b.padX,b.w-b.padX),y:clamp(pos.y,b.padY,b.h-b.padY)})}});
  bird.addEventListener('error',()=>setStatus('تصویر بارگذاری نشد',false));
  reset();
})();
