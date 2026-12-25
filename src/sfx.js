// Sons: sintetizados na hora (Web Audio) + alguns golpes gravados.
export const Sfx = (()=>{
  let ctx=null, out=null, on=true;
  try{ on = localStorage.getItem('m3d_sound')!=='0'; }catch(e){}
  function ac(){
    if(!ctx){ const C=window.AudioContext||window.webkitAudioContext; if(!C) return null;
      ctx=new C(); out=ctx.createGain(); out.gain.value=.55; out.connect(ctx.destination); }
    if(ctx.state==='suspended') ctx.resume().catch(()=>{});
    return ctx;
  }
  // o iPhone só libera o som depois de um toque
  document.addEventListener('pointerdown',()=>{ if(on) ac(); },{passive:true});
  function tone(f,t,d,o={}){
    const {type='triangle',g=.22,to=null,a=.006}=o;
    const os=ctx.createOscillator(), v=ctx.createGain();
    os.type=type; os.frequency.setValueAtTime(f,t); if(to) os.frequency.exponentialRampToValueAtTime(to,t+d);
    v.gain.setValueAtTime(0,t); v.gain.linearRampToValueAtTime(g,t+a); v.gain.exponentialRampToValueAtTime(.0008,t+d);
    os.connect(v); v.connect(out); os.start(t); os.stop(t+d+.03);
  }
  function noise(t,d,g=.18,freq=1800){
    const n=Math.ceil(ctx.sampleRate*d), buf=ctx.createBuffer(1,n,ctx.sampleRate), ch=buf.getChannelData(0);
    for(let i=0;i<n;i++) ch[i]=Math.random()*2-1;
    const src=ctx.createBufferSource(), bp=ctx.createBiquadFilter(), v=ctx.createGain();
    src.buffer=buf; bp.type='bandpass'; bp.frequency.value=freq; bp.Q.value=1.2;
    v.gain.setValueAtTime(g,t); v.gain.exponentialRampToValueAtTime(.0008,t+d);
    src.connect(bp); bp.connect(v); v.connect(out); src.start(t); src.stop(t+d+.02);
  }
  const notes=(t,list,step,o)=>list.forEach((f,i)=>tone(f,t+i*step,o&&o.d||.18,o));
  const SND = {
    tap:    t=>tone(700,t,.05,{type:'sine',g:.1}),
    equip:  t=>{ tone(900,t,.1,{type:'square',g:.05}); tone(1350,t+.025,.22,{g:.12}); },
    unequip:t=>tone(520,t,.12,{g:.12,to:330}),
    tier:   t=>notes(t,[660,880,1175,1568],.07,{g:.14,d:.3}),
    up:     t=>notes(t,[523,659,784],.075,{g:.17,d:.22}),
    down:   t=>tone(392,t,.32,{g:.15,to:220}),
    ok:     t=>notes(t,[784,1047],.09,{g:.16,d:.28}),
    bad:    t=>{ tone(220,t,.45,{type:'sawtooth',g:.09,to:98}); tone(110,t,.5,{type:'sine',g:.2,to:70}); },
    win:    t=>notes(t,[523,659,784,1047],.085,{g:.16,d:.3}),
    fanfare:t=>{ notes(t,[392,523,659],.12,{g:.13,d:.25}); [523,659,784,1047].forEach(f=>tone(f,t+.4,1.1,{g:.08})); },
    coins:  t=>{ for(let i=0;i<6;i++) tone(1800+Math.random()*900,t+i*.07+Math.random()*.03,.12,{type:'sine',g:.06}); },
    curse:  t=>{ tone(620,t,.6,{type:'sine',g:.12,to:180}); tone(640,t+.05,.6,{type:'sine',g:.08,to:190}); },
    death:  t=>notes(t,[392,349,311,262],.22,{g:.14,d:.4}),
    flip:   t=>{ noise(t,.25,.12,3000); tone(1500,t+.15,.12,{type:'sine',g:.06}); }
  };
  // golpes e moedas gravados (Kenney, CC0); se o arquivo não carregar, fica só o som sintetizado
  const FILES=['impact','kill','hurt','dash','coin','level'], buf={}; let asked=false;
  function fetchAll(){ if(asked||!ctx) return; asked=true; FILES.forEach(async n=>{ try{ const b=globalThis.__BIN&&globalThis.__BIN[n+'.mp3']; const a=b?Uint8Array.from(atob(b),c=>c.charCodeAt(0)).buffer:await (await fetch('assets/'+n+'.mp3')).arrayBuffer(); ctx.decodeAudioData(a,d=>{ buf[n]=d; },()=>{}); }catch(e){} }); }
  function sample(n,g=.5,rate=1){ if(!on||!ctx||!buf[n]) return; try{ const s=ctx.createBufferSource(), v=ctx.createGain(); s.buffer=buf[n]; s.playbackRate.value=rate; v.gain.value=g; s.connect(v); v.connect(out); s.start(); }catch(e){} }
  function knock(k){ if(!on||!ctx) return; try{ const t=ctx.currentTime+.005; noise(t,.06,.34*k+.08,1500+Math.random()*900); tone(190+Math.random()*60,t,.07,{type:'sine',g:.3*k+.05,to:110}); }catch(e){} }
  function play(name){ if(!on || !SND[name]) return; try{ const c=ac(); if(!c) return; fetchAll(); SND[name](c.currentTime+.01); }catch(e){} }
  function toggle(){ on=!on; try{ localStorage.setItem('m3d_sound', on?'1':'0'); }catch(e){} if(on) play('ok'); return on; }
  document.addEventListener('pointerdown',()=>{ if(on&&ctx) fetchAll(); },{passive:true});
  return { play, sample, knock, toggle, get on(){ return on; } };
})();
