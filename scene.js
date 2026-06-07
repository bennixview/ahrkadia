/* ============================================================
   AHRKADIA — Pixel-Art-Renderer
   Zeichnet die wachsende Solarpunk-Hofszene im Ahrtal sowie
   Titel-, Meilenstein-, Defekt- und Capstone-Bilder.
   Interne Auflösung klein, per CSS hochskaliert (pixelated).
   Liest den Zustand S, mutiert ihn aber nie.
   ============================================================ */

const PAL = {
  skyTop:'#5aa9e0', skyMid:'#8fd0ee', skyLow:'#cdeefb',
  skyGrey1:'#8a99a6', skyGrey2:'#b3c0c8',
  sun:'#ffd24a', sunCore:'#fff3b0',
  hillFar:'#5a9e4e', hillMid:'#4f9442', hillNear:'#3f8038',
  grass:'#7cc24a', grassDk:'#5aa233', grassLt:'#a6e06a',
  slate:'#6b6f7a', slateDk:'#4a4e58', slateLt:'#9aa0ad',
  vine:'#3f7d34', vineLt:'#5aa23f', grape:'#6a3b8a',
  water:'#3f8fc0', waterLt:'#76c0e4', salmon:'#e08a5a', algae:'#6fae44',
  trunk:'#5a3a1a', leaf:'#2f8a44', leafLt:'#57b85a', leafDk:'#236b33',
  solar:'#2b5fb0', solarLt:'#5a9be0', solarFrame:'#cfd6e0',
  windPole:'#cfd6e0', windBlade:'#eef3fb',
  teal:'#2bbfae', tealLt:'#7fe6da', gold:'#ffcc44',
  roofGreen:'#5aa24a', roofGreenLt:'#7cc24a', wall:'#e8dcc0', wallDk:'#c8b78c',
  wood:'#9a6a3a', woodDk:'#5e3c18',
  bot:'#cfd6e0', botDk:'#9aa4b0', botEye:'#2bbfae',
  glass:'#bfe6e0', glassFrame:'#8aa0a0',
  honey:'#f0b13a', hive:'#caa14a',
  cow:'#f4efe0', cowSpot:'#3a2a20', deer:'#b07a48',
  white:'#f4efe0', black:'#1a2230', terracotta:'#c8693f',
};

function rectPx(ctx,x,y,w,h,c){ ctx.fillStyle=c; ctx.fillRect(x|0,y|0,w|0,h|0); }
/* seeded-ish jitter aus einem Index, damit Elemente nicht flackern */
function jit(i,m){ return (Math.sin(i*12.9898)*43758.5453 % 1 + 1) % 1 * m; }
function botTotal(s){ return (s.roboter.allzweck||0)+(s.roboter.ernte||0)+(s.roboter.wartung||0); }

/* ---------------- Bausteine ---------------- */
function drawSun(ctx,x,y,bright){
  rectPx(ctx,x,y,16,16,PAL.sun);
  rectPx(ctx,x+4,y-4,8,24,PAL.sun);
  rectPx(ctx,x-4,y+4,24,8,PAL.sun);
  rectPx(ctx,x+4,y+4,8,8,PAL.sunCore);
  if(bright){ // Strahlenkranz bei Sonnenwetter
    rectPx(ctx,x-7,y-7,3,3,PAL.sun); rectPx(ctx,x+20,y-7,3,3,PAL.sun);
    rectPx(ctx,x-7,y+20,3,3,PAL.sun); rectPx(ctx,x+20,y+20,3,3,PAL.sun);
  }
}
function drawCloud(ctx,x,y){ rectPx(ctx,x,y,28,6,PAL.white); rectPx(ctx,x+8,y-4,16,6,PAL.white); }

function drawSolar(ctx,x,y){
  // angeschrägtes blaues Panel mit Glanz + Bein
  rectPx(ctx,x,y,12,7,PAL.solarFrame);
  rectPx(ctx,x+1,y+1,10,5,PAL.solar);
  rectPx(ctx,x+1,y+1,10,1,PAL.solarLt);
  rectPx(ctx,x+3,y+2,1,3,PAL.solarLt);
  rectPx(ctx,x+7,y+2,1,3,PAL.solarLt);
  rectPx(ctx,x+5,y+7,2,3,PAL.slateDk); // Bein
}
function drawWind(ctx,x,y){
  rectPx(ctx,x+1,y,2,22,PAL.windPole);       // Mast
  rectPx(ctx,x,y-2,4,3,PAL.windPole);        // Nabe
  rectPx(ctx,x+1,y-9,2,8,PAL.windBlade);     // Blatt hoch
  rectPx(ctx,x+3,y,8,2,PAL.windBlade);       // Blatt rechts
  rectPx(ctx,x-7,y+1,8,2,PAL.windBlade);     // Blatt links
}
function drawTerrasse(ctx,x,y,rows){
  // Schiefer-Stützmauern + Rebzeilen, gestaffelt den Hang hinauf
  for(let r=0;r<rows;r++){
    const ty=y-r*9, tx=x+r*5;
    rectPx(ctx,tx,ty,40,3,PAL.slate);
    rectPx(ctx,tx,ty,40,1,PAL.slateLt);
    rectPx(ctx,tx+2,ty-4,36,4,PAL.vine);
    rectPx(ctx,tx+2,ty-4,36,1,PAL.vineLt);
    for(let g=tx+4; g<tx+38; g+=7) rectPx(ctx,g,ty-3,1,1,PAL.grape);
  }
}
function drawTree(ctx,x,y){
  rectPx(ctx,x+2,y+7,2,4,PAL.trunk);
  rectPx(ctx,x,y+1,6,7,PAL.leaf);
  rectPx(ctx,x+1,y-1,4,3,PAL.leafLt);
  rectPx(ctx,x,y+6,6,2,PAL.leafDk);
}
function drawPond(ctx,x,y,algae){
  const w=PAL.water, wl=PAL.waterLt;
  rectPx(ctx,x,y,18,8,algae?PAL.algae:w);
  rectPx(ctx,x+2,y-1,14,2,algae?PAL.algae:wl);
  rectPx(ctx,x,y+1,18,1,wl);
  if(!algae){ rectPx(ctx,x+4,y+3,3,1,PAL.salmon); rectPx(ctx,x+10,y+5,3,1,PAL.salmon); }
}
function drawGreenhouse(ctx,x,y){
  rectPx(ctx,x,y,20,12,PAL.glass);
  rectPx(ctx,x,y,20,12,PAL.glass);
  rectPx(ctx,x,y,20,1,PAL.glassFrame);
  rectPx(ctx,x,y,1,12,PAL.glassFrame); rectPx(ctx,x+19,y,1,12,PAL.glassFrame);
  rectPx(ctx,x+9,y,1,12,PAL.glassFrame); rectPx(ctx,x,y+6,20,1,PAL.glassFrame);
  rectPx(ctx,x+2,y+8,5,3,PAL.leafLt); rectPx(ctx,x+12,y+8,5,3,PAL.leafLt); // Pflanzen
  // gewölbtes Dach
  rectPx(ctx,x+2,y-2,16,2,PAL.glass); rectPx(ctx,x+6,y-4,8,2,PAL.glass);
}
function drawHive(ctx,x,y){
  rectPx(ctx,x,y,6,8,PAL.hive); rectPx(ctx,x,y+2,6,1,PAL.woodDk); rectPx(ctx,x,y+5,6,1,PAL.woodDk);
  rectPx(ctx,x-1,y-1,8,2,PAL.honey);
}
function drawDeer(ctx,x,y){
  rectPx(ctx,x,y+2,7,4,PAL.deer); rectPx(ctx,x+6,y,3,3,PAL.deer);
  rectPx(ctx,x+8,y-2,1,2,PAL.woodDk); rectPx(ctx,x+1,y+6,1,2,PAL.deer); rectPx(ctx,x+5,y+6,1,2,PAL.deer);
}
function drawCow(ctx,x,y){
  rectPx(ctx,x,y+2,9,5,PAL.cow); rectPx(ctx,x+8,y,4,4,PAL.cow);
  rectPx(ctx,x+2,y+3,2,2,PAL.cowSpot); rectPx(ctx,x+5,y+2,2,2,PAL.cowSpot);
  rectPx(ctx,x+1,y+7,2,2,PAL.cowSpot); rectPx(ctx,x+6,y+7,2,2,PAL.cowSpot);
}
function drawFarmhouse(ctx,x,y,big){
  const w=big?34:28, h=18;
  rectPx(ctx,x,y,w,h,PAL.wall);
  rectPx(ctx,x,y,w,2,PAL.wallDk);
  // Gründach
  rectPx(ctx,x-3,y-7,w+6,8,PAL.roofGreen);
  rectPx(ctx,x-3,y-7,w+6,2,PAL.roofGreenLt);
  for(let g=x-1; g<x+w+2; g+=5) rectPx(ctx,g,y-7,1,2,PAL.leafLt);
  // Solar-Dachziegel-Andeutung
  rectPx(ctx,x+2,y-5,8,3,PAL.solar); rectPx(ctx,x+2,y-5,8,1,PAL.solarLt);
  // Tür + Fenster
  rectPx(ctx,x+w/2-2,y+10,5,8,PAL.woodDk);
  rectPx(ctx,x+4,y+5,5,4,PAL.glass); rectPx(ctx,x+w-9,y+5,5,4,PAL.glass);
  if(big){ rectPx(ctx,x+w,y+6,10,12,PAL.wood); rectPx(ctx,x+w-2,y+1,14,6,PAL.roofGreen); } // Anbau
}
function drawBot(ctx,x,y){
  rectPx(ctx,x,y,6,6,PAL.bot); rectPx(ctx,x,y+5,6,1,PAL.botDk);
  rectPx(ctx,x+2,y+2,2,2,PAL.botEye);
  rectPx(ctx,x+1,y+6,1,2,PAL.botDk); rectPx(ctx,x+4,y+6,1,2,PAL.botDk);
  rectPx(ctx,x+2,y-2,1,2,PAL.botDk); rectPx(ctx,x+2,y-3,2,1,PAL.tealLt); // Antenne
}
function drawDrone(ctx,x,y){
  rectPx(ctx,x,y,5,2,PAL.botDk); rectPx(ctx,x-2,y-1,2,1,PAL.bot); rectPx(ctx,x+5,y-1,2,1,PAL.bot);
  rectPx(ctx,x+1,y+2,1,1,PAL.botEye);
}
function drawPylon(ctx,x,y){
  rectPx(ctx,x+2,y,2,20,PAL.slateLt);
  rectPx(ctx,x,y+3,6,1,PAL.slateLt); rectPx(ctx,x,y+7,6,1,PAL.slateLt);
}

/* ============================================================
   HAUPTSZENE — wächst mit dem Hof
   ============================================================ */
function drawScene(canvas,state){
  const ctx=canvas.getContext('2d');
  const W=256,H=144; canvas.width=W; canvas.height=H;
  ctx.imageSmoothingEnabled=false;

  const w = state.wetter || {key:'normal'};
  const sunny = (w.key==='sonnig'||w.key==='hitze');
  const dull  = (w.key==='truebe');

  // Himmel
  rectPx(ctx,0,0,W,40, dull?PAL.skyGrey1:PAL.skyTop);
  rectPx(ctx,0,40,W,14, dull?PAL.skyGrey2:PAL.skyMid);
  rectPx(ctx,0,54,W,8, dull?PAL.skyGrey2:PAL.skyLow);
  drawSun(ctx,28,12,sunny);
  if(dull){ drawCloud(ctx,150,16); drawCloud(ctx,90,26); drawCloud(ctx,200,30); }
  else { drawCloud(ctx,120,18); drawCloud(ctx,196,12); }

  // ferne Hügel
  for(let x=0;x<W;x+=2){ const h=10+Math.sin(x/26)*6; rectPx(ctx,x,58-h,2,h+10,PAL.hillFar); }
  // Talwiese
  rectPx(ctx,0,62,W,82,PAL.grass);
  rectPx(ctx,0,62,W,3,PAL.grassLt);
  // sanfter linker Südhang (Solarhang) + rechter Weinberghang
  for(let x=0;x<96;x+=2){ const h=Math.max(0,18-x/6); rectPx(ctx,x,62,2,h,PAL.hillMid); }
  for(let x=164;x<W;x+=2){ const h=Math.max(0,(x-164)/4); rectPx(ctx,x,62,2,h+6,PAL.hillMid); }

  // Wind am Kamm
  const nW=Math.min(4,state.anlagen.wind);
  for(let i=0;i<nW;i++) drawWind(ctx,40+i*48+jit(i,6),34);

  // Solarfelder am linken Südhang
  const nS=Math.min(12,state.anlagen.solar);
  for(let i=0;i<nS;i++){
    const sx=4+(i%4)*20 + jit(i,3);
    const sy=66+Math.floor(i/4)*12 + jit(i+5,2);
    drawSolar(ctx,sx,sy);
  }

  // Weinberg-Terrassen am rechten Hang
  if(state.linien.weinberg.gebaut){
    drawTerrasse(ctx,176,118, Math.min(5, 1+state.linien.weinberg.stufe));
  }

  // Wald links unten
  if(state.linien.wald.gebaut){
    const nT=Math.min(8, 3+state.linien.wald.stufe*2);
    for(let i=0;i<nT;i++) drawTree(ctx,2+(i%4)*9+jit(i,3), 110+Math.floor(i/4)*12);
  }

  // Ahr — fließt diagonal durchs Tal
  for(let t=0;t<=64;t++){
    const x=10+t*3.4, y=104+t*0.28;
    rectPx(ctx,x,y,10,4,PAL.water);
    rectPx(ctx,x,y,10,1,PAL.waterLt);
  }

  // Lachsteiche am Flusslauf
  if(state.linien.lachs.gebaut){
    const algae = state.linien.lachs.defekt>0;
    drawPond(ctx,120,120,algae);
    if(state.linien.lachs.stufe>=2) drawPond(ctx,146,126,algae);
  }

  // Gewächshaus / Imkerei / Wildgehege / Vieh
  if(state.linien.gemuese.gebaut) drawGreenhouse(ctx,30,124);
  if(state.linien.imkerei.gebaut){ drawHive(ctx,212,118); drawHive(ctx,222,120); }
  if(state.linien.wild.gebaut){
    rectPx(ctx,196,128,40,1,PAL.woodDk); // Zaun
    drawDeer(ctx,202,120); if(state.linien.wild.stufe>=2) drawDeer(ctx,220,122);
  }
  if(state.linien.vieh.gebaut){
    drawCow(ctx,80,128); if(state.linien.vieh.stufe>=2) drawCow(ctx,100,132);
  }

  // Eco-Farmhaus mittig
  const builtLines = Object.values(state.linien).filter(l=>l.gebaut).length;
  drawFarmhouse(ctx,108,98, builtLines>=4);

  // Roboter & Drohne
  const nB=Math.min(5, botTotal(state));
  for(let i=0;i<nB;i++) drawBot(ctx, 96+i*12 + jit(i,4), 122+jit(i+3,3));
  if(state.roboter.ernte>0) drawDrone(ctx,150,40);

  // Netzanschluss: Leitung + Trafomast rechts
  if(state.netz){
    drawPylon(ctx,240,58); drawPylon(ctx,228,62);
    ctx.strokeStyle=PAL.slateLt; ctx.lineWidth=1;
    ctx.beginPath(); ctx.moveTo(230,61); ctx.lineTo(242,59); ctx.stroke();
    rectPx(ctx,236,78,10,8,PAL.teal); rectPx(ctx,236,78,10,1,PAL.tealLt); // Trafostation
  }

  // Akku-Indikator am Hof (Füllstand)
  const cap = state.akkuKapazitaet || 30;
  const fill = Math.round(6 * Math.min(1, (state.akku||0)/cap));
  rectPx(ctx,103,108,4,8,PAL.black);
  rectPx(ctx,103,114-fill,4,fill,PAL.teal);
}

/* ============================================================
   TITELBILD — Ahrtal im warmen Morgenlicht
   ============================================================ */
function drawTitle(canvas){
  const ctx=canvas.getContext('2d');
  const W=256,H=120; canvas.width=W; canvas.height=H;
  ctx.imageSmoothingEnabled=false;
  // Morgenhimmel
  rectPx(ctx,0,0,W,36,'#7ab5e0');
  rectPx(ctx,0,36,W,14,'#bfe2c8');
  rectPx(ctx,0,50,W,10,'#ffe6b0');
  drawSun(ctx,116,40,true);
  // Hügelsilhouette
  for(let x=0;x<W;x+=2){ const h=16+Math.sin(x/28)*9; rectPx(ctx,x,60-h,2,h+60,'#3f8038'); }
  rectPx(ctx,0,60,W,60,PAL.grass); rectPx(ctx,0,60,W,3,PAL.grassLt);
  // Solarhang links, Weinterrassen rechts, Windrad
  for(let i=0;i<4;i++) drawSolar(ctx,8+i*16,64);
  drawTerrasse(ctx,180,108,4);
  drawWind(ctx,150,30);
  // Ahr
  for(let t=0;t<40;t++) rectPx(ctx,60+t*4,92+t*0.3,8,3,PAL.water);
  // Hof + winkender Roboter
  drawFarmhouse(ctx,104,72,true);
  drawBot(ctx,150,96); rectPx(ctx,156,90,1,4,PAL.bot); rectPx(ctx,156,89,2,1,PAL.tealLt); // winkender Arm
}

/* ============================================================
   OVERLAY-SZENEN
   ============================================================ */
function drawMeilenstein(canvas,key){
  const ctx=canvas.getContext('2d');
  const W=200,H=120; canvas.width=W; canvas.height=H;
  ctx.imageSmoothingEnabled=false;
  rectPx(ctx,0,0,W,72,'#7ab5e0'); rectPx(ctx,0,52,W,20,'#bfe2c8');
  rectPx(ctx,0,72,W,48,PAL.grass); rectPx(ctx,0,72,W,3,PAL.grassLt);
  drawSun(ctx,150,12,true);
  drawFarmhouse(ctx,76,46,true);
  if(key==='netzreif'||key==='exporteur'){ drawPylon(ctx,150,40); drawPylon(ctx,170,44); }
  if(key==='lachshueter'){ drawPond(ctx,20,92,false); drawPond(ctx,40,98,false); }
  if(key==='spitzenwinzer'){ drawTerrasse(ctx,150,104,4); }
  for(let i=0;i<5;i++) drawSolar(ctx,8+i*14,86);
}
function drawCapstone(canvas){
  const ctx=canvas.getContext('2d');
  const W=200,H=120; canvas.width=W; canvas.height=H;
  ctx.imageSmoothingEnabled=false;
  rectPx(ctx,0,0,W,72,'#6aa0d8'); rectPx(ctx,0,50,W,22,'#9ec8ee');
  rectPx(ctx,0,72,W,48,PAL.grass); rectPx(ctx,0,72,W,3,PAL.grassLt);
  // Strahlende Sonne
  rectPx(ctx,86,6,28,28,PAL.sun); rectPx(ctx,80,12,40,16,PAL.sun); rectPx(ctx,92,12,16,16,PAL.sunCore);
  // voller Hof
  drawWind(ctx,30,40); drawWind(ctx,168,40);
  drawTerrasse(ctx,150,106,5);
  for(let i=0;i<6;i++) drawSolar(ctx,6+i*13,84);
  drawPond(ctx,70,104,false); drawPond(ctx,92,108,false);
  drawFarmhouse(ctx,96,68,true);
  drawPylon(ctx,182,44);
  for(let i=0;i<4;i++) drawBot(ctx,40+i*16,100);
}
function drawMalfunction(canvas,kind){
  const ctx=canvas.getContext('2d');
  const W=200,H=120; canvas.width=W; canvas.height=H;
  ctx.imageSmoothingEnabled=false;
  rectPx(ctx,0,0,W,72,'#8a99a6'); rectPx(ctx,0,72,W,48,PAL.grassDk);
  // rauchender Wechselrichter / Kasten
  rectPx(ctx,86,70,28,26,PAL.slate); rectPx(ctx,86,70,28,2,PAL.slateLt);
  rectPx(ctx,94,78,12,10,PAL.black);
  rectPx(ctx,96,80,3,3,PAL.red); rectPx(ctx,102,82,3,3,PAL.gold); // Funken
  // Rauch
  rectPx(ctx,98,60,6,8,'#cfd6e0'); rectPx(ctx,102,52,6,8,'#b3c0c8'); rectPx(ctx,96,46,6,6,'#cfd6e0');
  // ratloser Bot
  drawBot(ctx,140,90); rectPx(ctx,148,86,4,1,PAL.botDk); // kratzt sich
}
