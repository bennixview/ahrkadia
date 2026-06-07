/* ============================================================
   AHRKADIA — Hintergrundmusik
   Eine warme, optimistische „cosy" Solarpunk-Melodie, prozedural
   per Web Audio API erzeugt (keine externen Audiodateien). C-Dur
   mit lydischem Schimmer (erhöhte Quarte F#), sanftes Arpeggio-Pad
   und weicher Bass — runder Dreieck-/Sinus-Klang statt harter Beeps.
   ============================================================ */
(function(){
  const STORE_KEY = 'ahrkadia-musik';   // 'an' | 'aus' in localStorage

  let ctx       = null;
  let master    = null;
  let schedTimer= null;
  let cursors   = [];
  let enabled   = (localStorage.getItem(STORE_KEY) !== 'aus');

  /* ---- Tonhöhen (Hz) ---- C-Dur / lydisch + Bass ---- */
  const F = {
    R:0,
    C3:130.81, D3:146.83, E3:164.81, F3:174.61, G3:196.00, A3:220.00, B3:246.94,
    C4:261.63, D4:293.66, E4:329.63, F4:349.23, G4:392.00, A4:440.00, B4:493.88,
    C5:523.25, D5:587.33, E5:659.25, 'F#5':739.99, G5:783.99, A5:880.00,
  };

  const TEMPO = 96;
  const SPB   = 60 / TEMPO;

  /* ---- Melodie [Ton, Schläge] ---- 32 Schläge, hell & hoffnungsvoll ---- */
  const MELODY = [
    ['C5',1],['E5',1],['G5',1],['E5',1],
    ['F#5',.5],['E5',.5],['D5',1],['C5',2],
    ['D5',1],['F#5',1],['A5',1],['F#5',1],
    ['E5',1],['D5',1],['C5',2],
    ['E5',.5],['G5',.5],['E5',.5],['C5',.5],['D5',1],['B4',1],
    ['C5',1],['E5',1],['G5',2],
    ['A4',1],['C5',1],['E5',1],['D5',1],
    ['C5',2],['G4',1],['C5',1],
  ];

  /* ---- Arpeggio-Pad ---- C G Am F C G F C, Viertel ---- */
  const ARP = [
    ['C4',1],['E4',1],['G4',1],['E4',1],
    ['D4',1],['G4',1],['B4',1],['G4',1],
    ['E4',1],['A4',1],['C5',1],['A4',1],
    ['C4',1],['F4',1],['A4',1],['F4',1],
    ['C4',1],['E4',1],['G4',1],['C5',1],
    ['D4',1],['G4',1],['B4',1],['D5',1],
    ['C4',1],['F4',1],['A4',1],['C5',1],
    ['C4',1],['G4',1],['E4',1],['C4',1],
  ];

  /* ---- Bass ---- Grundton/Quinte je Takt ---- */
  const BASS = [
    ['C3',2],['G3',2],
    ['G3',2],['D3',2],
    ['A3',2],['E3',2],
    ['F3',2],['C3',2],
    ['C3',2],['G3',2],
    ['G3',2],['D3',2],
    ['F3',2],['C3',2],
    ['C3',2],['G3',2],
  ];

  const VOICES = [
    { seq:MELODY, type:'triangle', cut:3000, peak:0.15, pluck:true  },
    { seq:ARP,    type:'triangle', cut:2200, peak:0.07, pluck:true  },
    { seq:BASS,   type:'sine',     cut:600,  peak:0.13, pluck:false },
  ];

  function scheduleNote(v, name, time, beats){
    if(name === 'R' || !F[name]) return;
    const dur = beats * SPB;
    const osc = ctx.createOscillator();
    const gn  = ctx.createGain();
    const lp  = ctx.createBiquadFilter();
    osc.type = v.type;
    osc.frequency.value = F[name];
    lp.type = 'lowpass';
    lp.frequency.value = v.cut;
    gn.gain.setValueAtTime(0.0001, time);
    gn.gain.exponentialRampToValueAtTime(v.peak, time + 0.012);
    if(v.pluck){
      gn.gain.exponentialRampToValueAtTime(v.peak * 0.45, time + Math.min(0.16, dur * 0.5));
    } else {
      gn.gain.exponentialRampToValueAtTime(v.peak * 0.8, time + dur * 0.6);
    }
    gn.gain.exponentialRampToValueAtTime(0.0001, time + dur * 0.95);
    osc.connect(lp); lp.connect(gn); gn.connect(master);
    osc.start(time);
    osc.stop(time + dur + 0.05);
  }

  function scheduler(){
    const horizon = ctx.currentTime + 0.15;
    VOICES.forEach((v, vi) => {
      const c = cursors[vi];
      while(c.t < horizon){
        const [name, beats] = v.seq[c.i];
        scheduleNote(v, name, c.t, beats);
        c.t += beats * SPB;
        c.i = (c.i + 1) % v.seq.length;
      }
    });
  }

  function applyVolume(){
    if(!master) return;
    const t = ctx.currentTime;
    master.gain.cancelScheduledValues(t);
    master.gain.linearRampToValueAtTime(enabled ? 0.42 : 0.0, t + 0.3);
  }

  function start(){
    if(ctx){ if(ctx.state === 'suspended') ctx.resume(); return; }
    const AC = window.AudioContext || window.webkitAudioContext;
    if(!AC) return;
    ctx = new AC();
    master = ctx.createGain();
    master.gain.value = enabled ? 0.42 : 0.0;
    master.connect(ctx.destination);
    const t0 = ctx.currentTime + 0.1;
    cursors = VOICES.map(() => ({ i: 0, t: t0 }));
    scheduler();
    schedTimer = setInterval(scheduler, 60);
    updateButton();
  }

  function toggle(){
    enabled = !enabled;
    localStorage.setItem(STORE_KEY, enabled ? 'an' : 'aus');
    if(enabled && !ctx) start();
    else if(enabled && ctx.state === 'suspended') ctx.resume();
    applyVolume();
    updateButton();
  }

  function updateButton(){
    const btn = document.getElementById('btn-music');
    if(!btn) return;
    btn.textContent = enabled ? '🎵' : '🔇';
    btn.title = enabled ? 'Musik aus' : 'Musik an';
    btn.setAttribute('aria-label', enabled ? 'Musik ausschalten' : 'Musik einschalten');
    btn.setAttribute('aria-pressed', String(enabled));
  }

  window.AhrkadiaMusik = {
    start, toggle, isEnabled: () => enabled, updateButton,
    state: () => (ctx ? ctx.state : 'none'),
  };

  window.addEventListener('DOMContentLoaded', updateButton);
})();
