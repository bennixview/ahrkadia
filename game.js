/* ============================================================
   AHRKADIA — Ein Solarpunk-Hof an der Ahr  ·  Spiellogik
   Rundenbasierte Energie-Wirtschaftssimulation. Energie (Solar/Wind
   → Akku) treibt alle KI-Anlagen & Roboter an; zu wenig Strom drosselt
   die Produktion. Ein einziges globales mutierbares S ist die Quelle
   der Wahrheit; datengetriebenes Design (ANLAGEN, LINIEN, ROBOTER,
   EVENTS, MEILEN, NPCS). Kein Hard-Game-Over — Fortschritt über
   Meilensteine bis zum klimapositiven Hof.
   ============================================================ */

/* ---------- Hilfsfunktionen ---------- */
const $   = id => document.getElementById(id);
const rnd = (a,b) => Math.floor(Math.random()*(b-a+1))+a;
const rndf= (a,b) => Math.random()*(b-a)+a;
const pick= arr => arr[Math.floor(Math.random()*arr.length)];
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
const intval=id=>{ const el=$(id); if(!el) return 0; const v=parseInt(el.value,10); return isNaN(v)||v<0?0:v; };

/* ---------- Energie-Anlagen ----------
   gen = kWh/Jahr Erzeugung, store = +Akkukapazität, cap = Wechselrichter-Durchsatz */
const ANLAGEN = {
  solar:          {name:'Solar-Modulfeld', icon:'🔆', cost:1200, max:20, gen:14, store:0, cap:0,  upkeep:25,
    req:()=>true, reqText:'', desc:'PV auf den Südhängen. +14 kWh/Jahr (sonnenabhängig).'},
  wind:           {name:'Kleinwindrad', icon:'🌀', cost:2600, max:6, gen:20, store:0, cap:0, upkeep:90,
    req:s=>s.anlagen.solar>=4, reqText:'≥ 4 Solarfelder', desc:'Windrad am Hangkamm. +20 kWh/Jahr (windabhängig). Hilft bei trüben Jahren.'},
  akku:           {name:'Speicher-Batterie', icon:'🔋', cost:1500, max:12, gen:0, store:30, cap:0, upkeep:15,
    req:()=>true, reqText:'', desc:'Puffert Überschuss. +30 kWh Speicher. Glättet schlechte Jahre.'},
  wechselrichter: {name:'Wechselrichter', icon:'⚡', cost:900, max:8, gen:0, store:0, cap:60, upkeep:20,
    req:()=>true, reqText:'', desc:'+60 kWh nutzbarer Durchsatz/Jahr. Ohne genug Durchsatz bringt mehr Solar nichts.'},
  trafo:          {name:'Netzanschluss (Trafo + Leitung)', icon:'🔌', cost:9000, max:1, gen:0, store:0, cap:0, upkeep:120,
    req:s=>s.meilen.netzreif, reqText:'Meilenstein „Netzreif" nötig',
    desc:'Leitung & Trafostation hinauf ins Tal. Schaltet Stromverkauf (Einspeisung) und Notbezug frei. Einmalig.'},
};
const ANLAGEN_ORDER=['solar','wind','akku','wechselrichter','trafo'];

/* ---------- Produktionslinien ---------- */
const LINIEN = {
  weinberg: {name:'Weinberg (Spätburgunder)', icon:'🍇', gut:'wein', bauKost:0, eDemand:6, rDemand:1,
    out:[900,1500], maxStufe:4, ausbauKost:1800, wetterKey:'reben', defektRisiko:0.10,
    req:()=>true, reqText:'', desc:'Schiefer-Terrassen wie am Pfarrwingert. Handlese, Burgunder.'},
  wald: {name:'Wald (Holz & Brennholz)', icon:'🌲', gut:'holz', bauKost:1400, eDemand:5, rDemand:1,
    out:[500,800], maxStufe:3, ausbauKost:1200, wetterKey:'neutral', defektRisiko:0.05,
    req:()=>true, reqText:'', desc:'Nachhaltige Forstwirtschaft am Talhang. Wetterfestes Einkommen.'},
  lachs: {name:'Lachszucht (Lachs 2000)', icon:'🐟', gut:'fisch', bauKost:3200, eDemand:22, rDemand:1,
    out:[1600,2600], maxStufe:3, ausbauKost:2600, wetterKey:'fisch', defektRisiko:0.16,
    req:s=>s.anlagen.wechselrichter>=2, reqText:'≥ 2 Wechselrichter',
    desc:'Teiche entlang der Ahr — wie das echte „Lachs 2000". STROMHUNGRIG (Pumpen & Sauerstoff).'},
  wild: {name:'Jagd & Wildgehege', icon:'🦌', gut:'wild', bauKost:1600, eDemand:4, rDemand:1,
    out:[700,1200], maxStufe:2, ausbauKost:1500, wetterKey:'neutral', defektRisiko:0.06,
    req:s=>s.linien.wald.gebaut, reqText:'Wald nötig',
    desc:'Reh & Wildschwein → Wildbret. Hält Wildschweine vom Weinberg fern (Synergie).'},
  gemuese: {name:'Gemüse & Vertikalgarten', icon:'🥬', gut:'gemuese', bauKost:2000, eDemand:14, rDemand:1,
    out:[1100,1700], maxStufe:4, ausbauKost:1400, wetterKey:'neutral', defektRisiko:0.08,
    req:()=>true, reqText:'', desc:'Gewächshaus & Vertikalbeete. Wetterunabhängig, dafür stromabhängig.'},
  imkerei: {name:'Imkerei (Honig)', icon:'🐝', gut:'honig', bauKost:700, eDemand:1, rDemand:0,
    out:[300,600], maxStufe:3, ausbauKost:600, wetterKey:'reben', defektRisiko:0.07,
    req:()=>true, reqText:'', desc:'Bienenvölker. Fast kein Strom, kein Roboter. Sonne = mehr Honig.'},
  vieh: {name:'Vieh (Milch & Käse)', icon:'🐄', gut:'kaese', bauKost:2400, eDemand:10, rDemand:1,
    out:[1300,2000], maxStufe:3, ausbauKost:1800, wetterKey:'neutral', defektRisiko:0.07,
    req:s=>s.linien.gemuese.gebaut, reqText:'Gemüse (Futter) nötig',
    desc:'Kühe → Milch → Hofkäse. Melkroboter & Kühlung brauchen Strom.'},
};
const LINIEN_ORDER=['weinberg','wald','lachs','wild','gemuese','imkerei','vieh'];
/* Energie-Priorität bei Knappheit: stromabhängige Tier-Linien zuerst */
const LINIEN_PRIO=['lachs','vieh','gemuese','weinberg','imkerei','wald','wild'];
const GUETER=['wein','holz','fisch','wild','gemuese','honig','kaese'];
const GUT_NAME={wein:'Wein',holz:'Holz',fisch:'Lachs',wild:'Wildbret',gemuese:'Gemüse',honig:'Honig',kaese:'Käse'};

/* ---------- Roboter (Arbeitskraft) ---------- */
const ROBOTER = {
  allzweck:{name:'Allzweck-Bot „Heinz"', icon:'🤖', cost:1500, max:8, slots:1, eDraw:4, upkeep:30,
    req:()=>true, reqText:'', desc:'Bedient eine Produktionslinie. Zieht 4 kWh/Jahr. Hat Meinungen.'},
  ernte:{name:'Erntebot „Traudel"', icon:'🦾', cost:2200, max:6, slots:1, eDraw:6, upkeep:40,
    req:s=>s.roboter.allzweck>=1, reqText:'≥ 1 Allzweck-Bot', desc:'+12 % Gesamtertrag je Erntebot. Etwas hungriger (6 kWh).'},
  wartung:{name:'Wartungsbot „Bruno"', icon:'🛠️', cost:1900, max:4, slots:0, eDraw:3, upkeep:35,
    req:s=>s.roboter.allzweck>=1, reqText:'≥ 1 Allzweck-Bot', desc:'Senkt Defektrisiko (−5 %/Bot) & halbiert Reparaturkosten. Bedient keine Linie.'},
};
const ROBOTER_ORDER=['allzweck','ernte','wartung'];

/* ---------- Wetter (pro Jahr) ---------- */
const WETTER=[
  {key:'normal', name:'⛅ Durchwachsen', w:8, genMul:1.00},
  {key:'sonnig', name:'☀ Sonnig',       w:5, genMul:1.25, reben:1.08},
  {key:'truebe', name:'☁ Trüb',          w:4, genMul:0.72},
  {key:'windig', name:'🌬 Windig',        w:3, genMul:0.95},
  {key:'hitze',  name:'🔥 Hitzesommer',   w:2, genMul:1.18, reben:0.90, fisch:0.85},
];

/* ---------- Ereignisse ---------- */
const EVENTS = [
  {w:14, name:'Ruhiges Jahr', cls:'', run:()=>'Die Reben reifen, die Roboter surren, irgendwo blökt ein Schaf. Ein erstaunlich guter, gewöhnlicher Tag im Tal.'},
  {w:7, name:'Wechselrichter defekt', cls:'bad', run:s=>{ s._anlageDefekt='wechselrichter'; return 'Ein Wechselrichter verabschiedet sich (rauchte kurz, roch nach Toast). Nutzbarer Strom dieses Jahr halbiert.'; }},
  {w:5, name:'Sturm beschädigt Windrad', cls:'bad', run:s=>{ if(s.anlagen.wind>0){ s._anlageDefekt='wind'; return 'Ein Herbststurm verbiegt ein Rotorblatt. Das Windrad liefert dieses Jahr kaum etwas.'; } return 'Ein Sturm fegt durchs Tal — zum Glück steht (noch) kein Windrad im Wind.'; }},
  {w:4, name:'Marder im Solarkasten', cls:'bad', run:s=>{ s._wetterGen*=0.9; return 'Ein Marder hat an den Solarkabeln geknabbert. Etwas weniger Ertrag — und ein sehr satter Marder.'; }},
  {w:6, name:'Algenblüte im Lachsteich', cls:'bad', run:s=>{ if(s.linien.lachs.gebaut){ s.linien.lachs.defekt=Math.max(s.linien.lachs.defekt,1); return 'Algenblüte! Der Lachsteich kippt fast. Reparatur/Reinigung nötig, sonst sinkt der Ertrag.'; } return 'Im Nachbarteich blüht die Alge. Gut, dass wir (noch) keine Lachse halten.'; }},
  {w:5, name:'Wildschweine im Weinberg', cls:'bad', run:s=>{ const schutz=s.linien.wild.gebaut?0.5:1; s._stress.reben=(s._stress.reben||1)*(1-0.25*schutz); return s.linien.wild.gebaut?'Wildschweine wollten in den Weinberg — das Wildgehege lenkte sie um (halber Schaden).':'Eine Rotte Wildschweine pflügt durch die Burgunder-Reben. Ärgerlich.'; }},
  {w:5, name:'Peronospora (Pilzbefall)', cls:'bad', run:s=>{ s._stress.reben=(s._stress.reben||1)*0.80; return 'Falscher Mehltau in den Reben. Die Spritzdrohne begrenzt den Schaden — aber er bleibt.'; }},
  {w:3, name:'Roboter-Software-Update', cls:'', run:s=>{ if(Math.random()<0.5){ s._stress.alle=1.06; return 'Nächtliches Update: Heinz spricht jetzt rheinisches Platt und arbeitet 6 % flotter. Niemand weiß, warum.'; } s._stress.alle=0.95; return 'Update schiefgelaufen: Heinz hat den ganzen Tag Tutorials geschaut. Leicht reduzierte Leistung.'; }},
  {w:5, name:'Marktlaune: Wein gefragt', cls:'good', run:s=>{ s._preisBoom.wein=1.5; return 'Ein Kölner Sommelier entdeckt deinen Ahr-Burgunder. Die Weinpreise gehen durch die Decke!'; }},
  {w:4, name:'Preissturz', cls:'bad', run:s=>{ const g=pick(['gemuese','fisch','kaese','holz']); s._preisBoom[g]=0.7; return `Überangebot drückt die Preise für ${GUT_NAME[g]}. Dieses Jahr lohnt der Verkauf weniger.`; }},
  {w:4, name:'Spitzenjahrgang', cls:'epic', run:s=>{ s._stress.reben=(s._stress.reben||1)*1.4; s._preisBoom.wein=Math.max(s._preisBoom.wein||1,1.3); return 'Jahrhundert-Sommer am richtigen Hang: ein Spitzenjahrgang Spätburgunder! Die Genossenschaft Mayschoß ist beeindruckt.'; }},
  {w:3, name:'Lachsrückkehr', cls:'epic', run:s=>{ if(s.linien.lachs.gebaut){ s._stress.fisch=(s._stress.fisch||1)*1.35; return 'Erstmals seit Jahren steigen wieder wilde Lachse die Ahr hinauf — die Natur kehrt zurück. Bonus auf die Zucht und beste Presse.'; } s.geld+=200; return 'Wilde Lachse in der Ahr gesichtet! Die Gemeinde feiert; du bekommst 200 € Naturschutz-Prämie.'; }},
  {w:3, name:'Drohnen-Sale', cls:'good', run:s=>{ s._roboRabatt=0.7; return 'Räumungsverkauf beim Robotik-Händler: Roboter diese Saison 30 % günstiger. „Nur heute, Ehrenwort!" (sagt er jedes Jahr).'; }},
  {w:3, name:'Förderprogramm', cls:'good', run:s=>{ s._anlageRabatt=0.8; return 'Ein Solarpunk-Förderprogramm des Landes: Solar & Akku diese Saison 20 % günstiger.'; }},
  {w:3, name:'Genossenschaft hilft', cls:'good', run:s=>{ if(s.geld<300){ const g=rnd(300,600); s.geld+=g; return `Die Winzergenossenschaft Mayschoß-Altenahr (gegr. 1868) überbrückt deine Klemme mit ${g} € — Solidarität im Tal.`; } s._gratisRepair=true; return 'Die Genossenschaft schickt einen Techniker vorbei: eine Anlagen-Reparatur dieses Jahr geht aufs Haus.'; }},
];
function rollEvent(){ const total=EVENTS.reduce((a,e)=>a+e.w,0); let r=Math.random()*total; for(const e of EVENTS){ if((r-=e.w)<0) return e; } return EVENTS[0]; }

/* ---------- Meilensteine / Errungenschaften ---------- */
const MEILEN = [
  {key:'erstesModul', name:'Erstes Watt', cls:'tech', test:s=>s.anlagen.solar>=3, blurb:'Drei Solarfelder am Hang. Das Tal beginnt zu summen.'},
  {key:'zweiLinien', name:'Vielfalt im Tal', cls:'good', test:s=>builtLinien(s)>=3, blurb:'Drei Produktionslinien laufen parallel — ein echter Hof.'},
  {key:'robotercrew', name:'Roboter-Crew', cls:'tech', test:s=>botTotal(s)>=3, blurb:'Heinz, Traudel und Bruno: dein Blechtrupp ist komplett.'},
  {key:'netzreif', name:'Netzreif', cls:'epic', test:s=>surplusSchnitt(s)>=40 && s.anlagen.wind>=1 && s.anlagen.akku>=2, blurb:'Genug Überschuss & Infrastruktur, um die Leitung ins Tal zu rechtfertigen. Der Netzanschluss ist jetzt baubar!'},
  {key:'exporteur', name:'Sauberer Exporteur', cls:'epic', test:s=>s.netz && s._lastEinspeise>=100, blurb:'Du speist sauberen Ahr-Strom ins Netz und wirst dafür bezahlt. Vom Selbstversorger zum Exporteur.'},
  {key:'spitzenwinzer', name:'Spitzenwinzer', cls:'good', test:s=>s.linien.weinberg.stufe>=3, blurb:'Dein Burgunder hängt in Berliner Restaurants.'},
  {key:'lachshueter', name:'Hüter der Ahr-Lachse', cls:'epic', test:s=>s.linien.lachs.gebaut && s.linien.lachs.stufe>=2, blurb:'Eine stabile, gesunde Lachszucht — Symbol der zurückkehrenden Natur.'},
  {key:'klimapositiv', name:'Klimapositiver Hof', cls:'epic', capstone:true, test:s=>s.netz && s._lastEinspeise>=300 && builtLinien(s)>=5 && s.anlagen.solar>=12, blurb:'Der Sonnenhof versorgt sich selbst, ernährt das Tal und speist mehr sauberen Strom ein, als er je verbraucht — die klimapositive Energiezentrale des Ahrtals.'},
];

/* ---------- NPCs / Markt-Dialog ---------- */
const NPCS = {
  gerlinde:{name:'Marktweib Gerlinde', lines:[
    'Gerlinde mustert deinen Wein: „Ahr-Burgunder? Von dir? Na, probier’n wir mal — aber erwart keine Wunder."',
    '„Honig, Käse, Wein — du fehlst nur noch als Käse selber, dann hätt ich die volle Brotzeit."',
    '„Roboter ernten jetzt? Schmeckt man das? … Nein? Schade, hätt mir ’nen Rabatt erhofft."']},
  ewald:{name:'Nachbar Ewald', lines:[
    'Ewald über den Zaun: „Solar am Nordhang hätt ich ja NIE gemacht. Hast du aber auch nicht. … Trotzdem."',
    '„Lachse? Im Ahrtal? Also DAS hat dir bestimmt wieder so ein Internet gesagt." (Es war das echte „Lachs 2000".)',
    '„In meiner Jugend gab’s noch echte Winter. Und echten Empfang. Beides weg."']},
  heinz:{name:'Bot Heinz', lines:[
    'Heinz piept: „Verkauf abgeschlossen. Zufriedenheit simuliert. Trinkgeld? … Verstanden, kein Trinkgeld."',
    'Heinz: „Ich hätte den Burgunder noch zwei Wochen hängen lassen. Aber wer bin ich schon. Ein Roboter. Genau."',
    'Heinz: „Energiestand kritisch-ish. Ich sag’s ja nur. Ungefragt. Wie immer."']},
  bertram:{name:'Vorständin Bertram', lines:[
    '„Die Genossenschaft Mayschoß-Altenahr feiert nächstes Jahr — wieder ein Jahr älter als die meisten Staaten."',
    '„Schöner Überschuss. Schon mal über einen Netzanschluss nachgedacht? Nur so, ganz unverbindlich. Jedes Jahr."']},
};
const VERHANDLUNG = {
  frage:'Gerlinde: „Für die ganze Charge — was soll’s denn kosten, du Schlitzohr?"',
  optionen:[
    {text:'Selbstbewusst Höchstpreis fordern', eff:()=> Math.random()<0.5 ? {bonus:0.20,msg:'„Frechheit! … Na gut, abgemacht." (+20 % auf den Jahreserlös)'} : {bonus:-0.10,msg:'„Pff. Dann kauf ich heut woanders." (−10 %)'}},
    {text:'Fair handeln', eff:()=>({bonus:0.05,msg:'„Ehrlicher Preis, ehrliches Geschäft." (+5 %)'})},
    {text:'„Was du für richtig hältst, Gerlinde."', eff:()=>({bonus:0.10,msg:'Gerlinde gerührt: „So einer wie du!" (+10 %)'})},
  ],
};

/* ============================================================
   ABLEITUNGEN
   ============================================================ */
function builtLinien(s){ return LINIEN_ORDER.filter(k=>s.linien[k].gebaut).length; }
function botTotal(s){ return s.roboter.allzweck+s.roboter.ernte+s.roboter.wartung; }
function roboterDraw(s){ let d=0; ROBOTER_ORDER.forEach(k=>d+=s.roboter[k]*ROBOTER[k].eDraw); return d; }
function roboterSlots(s){ return s.roboter.allzweck*ROBOTER.allzweck.slots + s.roboter.ernte*ROBOTER.ernte.slots; }
function rDemandTotal(s){ let d=0; LINIEN_ORDER.forEach(k=>{ if(s.linien[k].gebaut) d+=LINIEN[k].rDemand; }); return d; }
function lineNeed(s,k){ return Math.round(LINIEN[k].eDemand*Math.pow(1.4, s.linien[k].stufe-1)); }
function sumLineNeeds(s){ let d=0; LINIEN_ORDER.forEach(k=>{ if(s.linien[k].gebaut) d+=lineNeed(s,k); }); return d; }
function akkuKapazitaet(s){ return s.anlagen.akku*ANLAGEN.akku.store; }
function durchsatz(s){ return s.anlagen.wechselrichter*ANLAGEN.wechselrichter.cap; }
function windFaktor(s){ const k=s.wetter?s.wetter.key:'normal'; return k==='windig'?1.4:k==='truebe'?1.1:(k==='sonnig'||k==='hitze')?0.88:1.0; }
function surplusSchnitt(s){ const h=s._surplusHist; if(!h.length) return 0; return h.reduce((a,b)=>a+b,0)/h.length; }
function genUsable(s, wetterGen){ const raw=Math.round(s.anlagen.solar*ANLAGEN.solar.gen*wetterGen + s.anlagen.wind*ANLAGEN.wind.gen*windFaktor(s)); return {raw, usable:Math.min(raw, durchsatz(s))}; }
function anlageKost(s,key){ let c=ANLAGEN[key].cost; if((key==='solar'||key==='akku') && s._anlageRabatt) c=Math.round(c*s._anlageRabatt); return c; }
function roboterKost(s,key){ let c=ROBOTER[key].cost; if(s._roboRabatt) c=Math.round(c*s._roboRabatt); return c; }
function ernteBonusMul(s){ return 1+0.12*s.roboter.ernte; }
function marketMul(s,gut){ return (s.preise[gut]||1)*((s._preisBoom&&s._preisBoom[gut])||1); }

/* ============================================================
   ZUSTAND
   ============================================================ */
let S;
function newGame(){
  S={
    year:2035, betreiber:'Robin', over:false, gewonnen:false,
    geld:4000, akku:8,
    roboter:{allzweck:1, ernte:0, wartung:0},
    anlagen:{solar:2, wind:0, akku:1, wechselrichter:1, trafo:0},
    linien:{
      weinberg:{gebaut:true, stufe:1, defekt:0},
      wald:{gebaut:false, stufe:0, defekt:0},
      lachs:{gebaut:false, stufe:0, defekt:0},
      wild:{gebaut:false, stufe:0, defekt:0},
      gemuese:{gebaut:false, stufe:0, defekt:0},
      imkerei:{gebaut:false, stufe:0, defekt:0},
      vieh:{gebaut:false, stufe:0, defekt:0},
    },
    netz:false, meilen:{}, einspeiseVerg:1.10,
    wetter:null, preise:{},
    lastGen:0, lastVerbrauch:0, autarkie:100,
    akkuKapazitaet:30,
    _surplusHist:[], _lastEinspeise:0, npcSeen:{},
    _preisBoom:{}, _stress:{}, _anlageDefekt:null,
    log:[],
  };
  newWetter(); newPreise();
  logMsg(`Anno ${S.year}: ${S.betreiber} übernimmt den Sonnenhof in einem steilen Ahr-Seitental. Solaranlage läuft, das Tal ist ruhig — und das Stromnetz endet zwei Kilometer talwärts.`,'epic');
}
function newWetter(){ const total=WETTER.reduce((a,w)=>a+w.w,0); let r=Math.random()*total; for(const w of WETTER){ if((r-=w.w)<0){ S.wetter=w; return; } } S.wetter=WETTER[0]; }
function newPreise(){ S.preise={}; GUETER.forEach(g=>S.preise[g]=rndf(0.82,1.22)); }

/* ============================================================
   ANZEIGE
   ============================================================ */
function logMsg(t,cls){ S.log.unshift({t,cls:cls||''}); if(S.log.length>40) S.log.pop(); }
function renderLog(){ $('log').innerHTML=S.log.map(l=>`<li class="${l.cls}">${l.t}</li>`).join(''); }
function flash(msg){ logMsg('⚠ '+msg,'bad'); renderLog(); }

function refresh(){
  S.akkuKapazitaet=akkuKapazitaet(S);
  // Energie-Vorschau fürs kommende Jahr (ohne Event-Mods)
  const gu=genUsable(S, S.wetter?S.wetter.genMul:1);
  const bedarf=roboterDraw(S)+sumLineNeeds(S);
  const available=gu.usable+S.akku;
  const autarkie=clamp(bedarf>0?Math.round(Math.min(available,bedarf)/bedarf*100):100,0,100);

  $('st-betreiber').textContent=S.betreiber;
  $('st-year').textContent=S.year;
  $('st-autarkie').textContent=autarkie;
  $('st-akku').textContent=S.akku;
  $('st-roboter').textContent=botTotal(S);
  $('st-geld').textContent=S.geld;

  $('o-gen').textContent=gu.usable;
  $('o-verbrauch').textContent=bedarf;
  $('o-solar').textContent=S.anlagen.solar;
  $('o-wind').textContent=S.anlagen.wind;
  $('o-akku').textContent=S.anlagen.akku;
  $('o-wr').textContent=S.anlagen.wechselrichter;
  $('o-netz').textContent=S.netz?'ja':'nein';
  $('o-linien').textContent=builtLinien(S);

  setMeter('m-autarkie','autarkie-val',autarkie,100,true,autarkie+'%');
  setMeter('m-akku','akku-val',S.akku,S.akkuKapazitaet,false,`${S.akku}/${S.akkuKapazitaet} kWh`);
  const wt=$('wetter-tag'); if(wt) wt.textContent=S.wetter?S.wetter.name:'';

  $('robo-slots').textContent=roboterSlots(S);
  $('robo-need').textContent=rDemandTotal(S);

  renderHofOverview();
  renderAnlagen();
  renderLinien();
  renderRoboter();
  renderMarkt();
  renderMeilen();
  renderLog();
  drawScene($('scene'),S);
}

function setMeter(meterId,valId,val,max,low,label){
  const pct=clamp(val/max*100,0,100);
  const m=$(meterId);
  m.querySelector('.fill').style.width=pct+'%';
  $(valId).textContent=label!=null?label:Math.round(val);
  if(low) m.classList.toggle('low', val<60);
}

function renderHofOverview(){
  let html='';
  LINIEN_ORDER.forEach(k=>{ if(S.linien[k].gebaut){ const L=S.linien[k]; html+=`<span>${LINIEN[k].icon} ${LINIEN[k].name.split(' ')[0]} <b>St.${L.stufe}</b>${L.defekt>0?' <span class="defekt">⚠</span>':''}</span>`; } });
  ROBOTER_ORDER.forEach(k=>{ if(S.roboter[k]>0) html+=`<span>${ROBOTER[k].icon} ${ROBOTER[k].name.split(' ')[0].replace('-Bot','')} <b>${S.roboter[k]}</b></span>`; });
  $('hof-overview').innerHTML=html||'<span>Noch nichts gebaut.</span>';
}

function renderAnlagen(){
  let html='';
  ANLAGEN_ORDER.forEach(key=>{
    const a=ANLAGEN[key];
    if(key==='trafo' && !S.meilen.netzreif && !S.netz) return; // erst ab Netzreif sichtbar
    const owned=key==='trafo'?(S.netz?1:0):S.anlagen[key];
    const maxed=owned>=a.max, canReq=a.req(S), cost=anlageKost(S,key), canPay=S.geld>=cost;
    const dis=maxed||!canReq||!canPay;
    const reason=maxed?'vorhanden':!canReq?a.reqText:!canPay?'zu teuer':'';
    html+=`<div class="build-item">
      <div class="bi-info">
        <div class="bi-name">${a.icon} ${a.name} <span style="color:var(--ink-dim)">(${owned}${key==='trafo'?'':'/'+a.max})</span></div>
        <div class="bi-desc">${a.desc}</div>
        <div class="bi-desc">Preis: ${cost} €${a.upkeep?` · Wartung ${a.upkeep}/J`:''}${reason?` · <span class="defekt">${reason}</span>`:''}</div>
      </div>
      <button class="btn build ${dis?'disabled':''}" ${dis?'disabled':''} data-build="${key}">${key==='trafo'?'Anschließen':'Bauen'}</button>
    </div>`;
  });
  $('anlagen-list').innerHTML=html;
}

function renderLinien(){
  let html='';
  LINIEN_ORDER.forEach(key=>{
    const L=LINIEN[key], st=S.linien[key];
    const need=`⚡${L.eDemand} kWh · 🤖${L.rDemand}`;
    if(!st.gebaut){
      const canReq=L.req(S), canPay=S.geld>=L.bauKost, dis=!canReq||!canPay;
      const reason=!canReq?L.reqText:!canPay?'zu teuer':'';
      html+=`<div class="build-item">
        <div class="bi-info">
          <div class="bi-name">${L.icon} ${L.name}</div>
          <div class="bi-desc">${L.desc}</div>
          <div class="bi-desc">Bau: ${L.bauKost} € · ${need} · Ertrag ~${L.out[0]}–${L.out[1]} €${reason?` · <span class="defekt">${reason}</span>`:''}</div>
        </div>
        <button class="btn build ${dis?'disabled':''}" ${dis?'disabled':''} data-buildlinie="${key}">Bauen</button>
      </div>`;
    } else {
      const ausbauC=Math.round(L.ausbauKost*st.stufe);
      const canAusbau=st.stufe<L.maxStufe && S.geld>=ausbauC;
      const repC=Math.round(L.bauKost*0.25*(S.roboter.wartung>0?0.5:1));
      let btns='';
      if(st.stufe<L.maxStufe) btns+=`<button class="btn build ${canAusbau?'':'disabled'}" ${canAusbau?'':'disabled'} data-ausbau="${key}">Ausbau ${ausbauC}€</button>`;
      if(st.defekt>0) btns+=`<button class="btn tech ${S.geld>=repC?'':'disabled'}" ${S.geld>=repC?'':'disabled'} data-repair="${key}">Reparieren ${repC}€</button>`;
      html+=`<div class="build-item">
        <div class="bi-info">
          <div class="bi-name">${L.icon} ${L.name} <span style="color:var(--ink-dim)">St.${st.stufe}/${L.maxStufe}</span> ${st.defekt>0?'<span class="defekt">⚠ defekt</span>':'<span class="ok">● läuft</span>'}</div>
          <div class="bi-desc">Bedarf ⚡${lineNeed(S,key)} kWh · 🤖${L.rDemand}${st.stufe>1?` · Ertrag ×${(Math.pow(1.6,st.stufe-1)).toFixed(1)}`:''}</div>
        </div>
        <div class="bi-btns">${btns||'<span class="bi-desc">max</span>'}</div>
      </div>`;
    }
  });
  $('linien-list').innerHTML=html;
}

function renderRoboter(){
  let html='';
  ROBOTER_ORDER.forEach(key=>{
    const r=ROBOTER[key], owned=S.roboter[key], maxed=owned>=r.max, canReq=r.req(S), cost=roboterKost(S,key), canPay=S.geld>=cost;
    const dis=maxed||!canReq||!canPay, reason=maxed?'max':!canReq?r.reqText:!canPay?'zu teuer':'';
    html+=`<div class="build-item">
      <div class="bi-info">
        <div class="bi-name">${r.icon} ${r.name} <span style="color:var(--ink-dim)">(${owned}/${r.max})</span></div>
        <div class="bi-desc">${r.desc}</div>
        <div class="bi-desc">Preis: ${cost} € · zieht ${r.eDraw} kWh · Wartung ${r.upkeep}/J${reason?` · <span class="defekt">${reason}</span>`:''}</div>
      </div>
      <button class="btn ${dis?'disabled':''}" ${dis?'disabled':''} data-buyrobo="${key}">Kaufen</button>
    </div>`;
  });
  $('roboter-list').innerHTML=html;
}

function renderMarkt(){
  let html='<table class="markt"><tr><th>Gut</th><th>Preislage</th></tr>';
  GUETER.forEach(g=>{
    const m=marketMul(S,g), pct=Math.round(m*100);
    const boom=S._preisBoom&&S._preisBoom[g];
    const col=pct>=110?'var(--green)':pct<=90?'var(--red)':'var(--ink)';
    html+=`<tr><td>${GUT_NAME[g]}</td><td class="num" style="color:${col}">${pct}%${boom?(boom>1?' ↑':' ↓'):''}</td></tr>`;
  });
  html+='</table>';
  $('markt-list').innerHTML=html;
}

function renderMeilen(){
  let html='';
  MEILEN.forEach(m=>{
    const done=S.meilen[m.key];
    const mark=done?'✓':(m.test(S)?'▶':'·');
    const col=done?'var(--green)':(m.test(S)?'var(--gold)':'var(--ink-dim)');
    html+=`<div class="meilen-item" style="color:${col}">${mark} <b style="color:${col}">${m.name}</b>${m.capstone?' 👑':''}<br><span class="mb">${m.blurb}</span></div>`;
  });
  $('meilen-list').innerHTML=html;
}

/* ============================================================
   AKTIONEN (sofortige Anwendung)
   ============================================================ */
function doBuild(key){
  const a=ANLAGEN[key], cost=anlageKost(S,key);
  if(key==='trafo'){
    if(S.netz||!a.req(S)||S.geld<cost) return;
    S.geld-=cost; S.netz=true;
    logMsg(`🔌 Netzanschluss gebaut (−${cost} €)! Ab jetzt verkaufst du Überschussstrom und kannst im Notfall Strom beziehen.`,'epic');
    refresh(); return;
  }
  if(S.anlagen[key]>=a.max||!a.req(S)||S.geld<cost) return;
  S.geld-=cost; S.anlagen[key]++;
  logMsg(`${a.icon} ${a.name} gebaut (−${cost} €).`,'good');
  refresh();
}
function doBuildLinie(key){
  const L=LINIEN[key], st=S.linien[key];
  if(st.gebaut||!L.req(S)||S.geld<L.bauKost) return;
  S.geld-=L.bauKost; st.gebaut=true; st.stufe=1;
  logMsg(`${L.icon} Neue Linie: ${L.name} angelegt (−${L.bauKost} €).`,'good');
  refresh();
}
function doAusbau(key){
  const L=LINIEN[key], st=S.linien[key];
  if(!st.gebaut||st.stufe>=L.maxStufe) return;
  const cost=Math.round(L.ausbauKost*st.stufe);
  if(S.geld<cost) return;
  S.geld-=cost; st.stufe++;
  logMsg(`${L.icon} ${L.name} auf Stufe ${st.stufe} ausgebaut (−${cost} €).`,'good');
  refresh();
}
function doRepair(key){
  const L=LINIEN[key], st=S.linien[key];
  if(st.defekt<=0) return;
  const cost=Math.round(L.bauKost*0.25*(S.roboter.wartung>0?0.5:1));
  if(S.geld<cost){ flash(`Reparatur kostet ${cost} €.`); return; }
  S.geld-=cost; st.defekt=0;
  logMsg(`🛠️ ${L.name} repariert (−${cost} €). Läuft wieder rund.`,'tech');
  refresh();
}
function doBuyRobot(key){
  const r=ROBOTER[key], cost=roboterKost(S,key);
  if(S.roboter[key]>=r.max||!r.req(S)||S.geld<cost) return;
  S.geld-=cost; S.roboter[key]++;
  logMsg(`${r.icon} ${r.name} angeschafft (−${cost} €).`,'good');
  refresh();
}

/* ============================================================
   JAHRESABSCHLUSS
   ============================================================ */
function endTurn(){
  if(S.over) return;
  // 1) Per-Jahr-Modifikatoren zurücksetzen
  S._wetterGen=1.0; S._stress={}; S._preisBoom={}; S._anlageDefekt=null;
  S._roboRabatt=null; S._anlageRabatt=null; S._gratisRepair=false; S._lastEinspeise=0;
  // Wetter dieses Jahres anwenden
  S._wetterGen=S.wetter.genMul;
  if(S.wetter.reben) S._stress.reben=S.wetter.reben;
  if(S.wetter.fisch) S._stress.fisch=S.wetter.fisch;

  // 2) Ereignis
  const ev=rollEvent(); const txt=ev.run(S);
  logMsg(`⚑ ${ev.name}: ${txt}`, ev.cls);

  // 3) Energie-Erzeugung (mit Defekten)
  const gu=genUsable(S, S._wetterGen);
  let usable=gu.usable;
  if(S._anlageDefekt==='wechselrichter') usable=Math.round(Math.min(gu.raw, durchsatz(S)*0.5));
  if(S._anlageDefekt==='wind') usable=Math.max(0, usable - Math.round(S.anlagen.wind*ANLAGEN.wind.gen*windFaktor(S)*0.85));
  S.lastGen=usable;
  const available=usable+S.akku;

  // 4) Bedarf
  const roboNeed=roboterDraw(S);
  const needs={}; LINIEN_ORDER.forEach(k=>{ if(S.linien[k].gebaut) needs[k]=lineNeed(S,k); });
  const bedarf=roboNeed+Object.values(needs).reduce((a,b)=>a+b,0);
  S.lastVerbrauch=bedarf;

  // 5) Gating (Priorität: Roboter, dann Linien nach LINIEN_PRIO)
  const factor={}; let roboFactor=1; let akkuNew=0, surplus=0, defizit=0;
  if(available>=bedarf){
    LINIEN_ORDER.forEach(k=>{ if(S.linien[k].gebaut) factor[k]=1; });
    const leftover=available-bedarf;
    akkuNew=Math.min(leftover, S.akkuKapazitaet); surplus=Math.max(0,leftover-S.akkuKapazitaet);
  } else {
    let pot=available;
    const rcov=Math.min(pot, roboNeed); pot-=rcov; roboFactor=roboNeed>0?rcov/roboNeed:1;
    LINIEN_PRIO.forEach(k=>{ if(!S.linien[k].gebaut) return; const n=needs[k]; const give=Math.min(pot,n); factor[k]=n>0?give/n:1; pot-=give; });
    defizit=bedarf-available;
  }

  // 6) Netz: Notbezug deckt Defizit (volle Produktion), Akku bleibt 0
  let notbezugKost=0;
  if(S.netz && defizit>0){
    notbezugKost=Math.round(defizit*1.5);   // teuer: eigener Ausbau lohnt sich klar mehr
    LINIEN_ORDER.forEach(k=>{ if(S.linien[k].gebaut) factor[k]=1; }); roboFactor=1;
  }
  S.akku=clamp(akkuNew,0,S.akkuKapazitaet);

  // 7) Roboter-Arbeitskraft-Deckung (zu wenige Bots → alle Linien gedrosselt)
  const cov=rDemandTotal(S)>0?Math.min(1, roboterSlots(S)/rDemandTotal(S)):1;
  const ernteMul=ernteBonusMul(S);

  // 8) Produktion je Linie
  let erlös=0; const teile=[];
  LINIEN_ORDER.forEach(k=>{ const st=S.linien[k]; if(!st.gebaut) return;
    let ef=(factor[k]!=null?factor[k]:0); if(ef<=0) ef=0.10; // Notbetrieb
    const stress=(S._stress.alle||1) * (LINIEN[k].wetterKey==='reben'?(S._stress.reben||1):LINIEN[k].wetterKey==='fisch'?(S._stress.fisch||1):1);
    const def=st.defekt>0?0.4:1;
    let base=rnd(LINIEN[k].out[0],LINIEN[k].out[1])*Math.pow(1.6, st.stufe-1);
    let val=Math.round(base*ef*roboFactor*cov*stress*def*ernteMul*marketMul(S,LINIEN[k].gut));
    erlös+=val; teile.push(`${LINIEN[k].icon}${val}`);
  });

  // 9) Markt-Dialog (Flavour) + evtl. Verhandlung später
  marktFlavour();

  // 10) Geld: Erlös − Wartung − Reparaturen − Notbezug
  const wartung=wartungsKosten();
  let autoRepair=0;
  if(S._anlageDefekt){ // Anlagen-Eventdefekt wird automatisch behoben
    autoRepair=Math.round(150*(S.roboter.wartung>0?0.5:1));
    if(S._gratisRepair){ autoRepair=0; logMsg('🛠️ Die Genossenschaft repariert die Anlage gratis.','tech'); }
  }
  S.geld += erlös - wartung - autoRepair - notbezugKost;

  // 11) Neue Defekte für nächstes Jahr würfeln
  rollDefekte();

  // 12) Netz-Einkommen
  if(S.netz){
    if(surplus>0){ const verg=Math.round(surplus*S.einspeiseVerg); S._lastEinspeise=verg; S.geld+=verg;
      if(verg>0) logMsg(`🔌 ${surplus} kWh ins Netz eingespeist → +${verg} € Einspeisevergütung.`,'tech'); }
    if(notbezugKost>0) logMsg(`🔌 Notbezug ${defizit} kWh aus dem Netz (−${notbezugKost} €) — teurer als selbst erzeugen.`,'bad');
  } else {
    if(surplus>0) logMsg(`🔋 ${surplus} kWh ungenutzt verpufft — ein Netzanschluss würde das zu Geld machen.`,'');
    if(defizit>0) logMsg(`🔋 Energiedefizit ${defizit} kWh — Anlagen liefen gedrosselt. Ohne Netz keine Aushilfe.`,'bad');
  }

  // 13) Autarkie + Überschuss-Historie
  S.autarkie=clamp(bedarf>0?Math.round(Math.min(available,bedarf)/bedarf*100):100,0,100);
  S._surplusHist.push(available-bedarf); if(S._surplusHist.length>3) S._surplusHist.shift();

  // 14) Jahresabschluss-Log
  const netY=erlös-wartung-autoRepair-notbezugKost;
  logMsg(`Anno ${S.year}: Erlös ${erlös} € (${teile.join(' ')}) · Wartung −${wartung}${autoRepair?` · Reparatur −${autoRepair}`:''}${notbezugKost?` · Netzbezug −${notbezugKost}`:''} ⇒ ${S.geld} € · Autarkie ${S.autarkie} %.`, netY>=0?'good':'bad');

  // 15) Jahr/Preise/Wetter weiter
  S.year++; newWetter(); newPreise(); S.einspeiseVerg=rndf(0.9,1.4);

  // 16) Meilensteine prüfen (kann Capstone auslösen) — sonst evtl. Verhandlung
  const meilenGezeigt=checkMeilen();
  if(!meilenGezeigt && erlös>500 && Math.random()<0.18){ refresh(); showVerhandlung(); return; }
  refresh();
}

function wartungsKosten(){
  let w=0;
  ANLAGEN_ORDER.forEach(k=>{ if(k==='trafo'){ if(S.netz) w+=ANLAGEN.trafo.upkeep; } else w+=S.anlagen[k]*ANLAGEN[k].upkeep; });
  ROBOTER_ORDER.forEach(k=>w+=S.roboter[k]*ROBOTER[k].upkeep);
  LINIEN_ORDER.forEach(k=>{ if(S.linien[k].gebaut) w+=20; });
  return w;
}
function rollDefekte(){
  LINIEN_ORDER.forEach(k=>{ const st=S.linien[k]; if(!st.gebaut||st.defekt>0) return;
    const risk=Math.max(0.01, LINIEN[k].defektRisiko - 0.05*S.roboter.wartung);
    if(Math.random()<risk){ st.defekt=1; logMsg(`⚠ ${LINIEN[k].name}: eine Anlage zeigt einen Defekt — repariere sie, sonst sinkt der Ertrag.`,'bad'); }
  });
}
function marktFlavour(){
  const keys=Object.keys(NPCS);
  const npc=pick(keys);
  const lines=NPCS[npc].lines;
  // Anti-Wiederholung pro NPC
  const seen=S.npcSeen[npc]||[];
  const avail=lines.map((_,i)=>i).filter(i=>!seen.includes(i));
  const idx=avail.length?pick(avail):rnd(0,lines.length-1);
  S.npcSeen[npc]=seen.concat(idx).slice(-(lines.length-1));
  logMsg(`🛒 ${NPCS[npc].name}: ${lines[idx].replace(NPCS[npc].name+': ','')}`, '');
}

/* ============================================================
   MEILENSTEINE / SIEG
   ============================================================ */
function checkMeilen(){
  let shown=false;
  for(const m of MEILEN){
    if(S.meilen[m.key]) continue;
    if(m.test(S)){
      S.meilen[m.key]=true;
      logMsg(`🏆 Errungenschaft: ${m.name} — ${m.blurb}`,'epic');
      if(m.capstone){ winGame(); return true; }
      if(!shown){ shown=true; showScene(()=>drawMeilenstein($('overlay-canvas'),m.key), `🏆 ${m.name}`, m.blurb, ()=>{ refresh(); }); }
    }
  }
  return shown;
}
function winGame(){
  S.gewonnen=true;
  logMsg(`👑 Anno ${S.year}: Der Sonnenhof ist klimapositiv — er speist mehr sauberen Strom ein, als das ganze Tal verbraucht!`,'epic');
  showScene(()=>drawCapstone($('overlay-canvas')),
    '👑 Klimapositiver Hof',
    `Aus einem abgelegenen Selbstversorger im Ahr-Seitental ist die <b>klimapositive Energiezentrale des Tals</b> geworden: Solar & Wind im Überfluss, volle Speicher, Weinberg, Lachs, Wald und Wiese im Einklang — und sauberer Strom fließt ins Netz, mehr als je verbraucht wird.<br><br>Marktweib Gerlinde gibt sogar zu, dass dein Burgunder „ganz passabel" ist. Höher geht das Lob im Ahrtal nicht.<br><br><b>Du hast gewonnen!</b> (Der Hof läuft weiter — bau ihn aus, so weit du magst.)`,
    ()=>{ refresh(); }, 'Weiterspielen');
}

/* ============================================================
   OVERLAYS
   ============================================================ */
function showOverlay(title,text,onClose){
  $('overlay-canvas').classList.add('hidden');
  $('overlay-title').textContent=title;
  $('overlay-text').innerHTML=text;
  const btn=$('overlay-btn'); btn.style.display=''; btn.textContent='Weiter';
  btn.onclick=()=>{ hideOverlay(); if(onClose) onClose(); };
  $('overlay').classList.remove('hidden');
}
function showScene(drawFn,title,text,onClose,btnLabel){
  const oc=$('overlay-canvas'); oc.classList.remove('hidden'); drawFn();
  $('overlay-title').innerHTML=title;
  $('overlay-text').innerHTML=text;
  const btn=$('overlay-btn'); btn.style.display=''; btn.textContent=btnLabel||'Weiter';
  btn.onclick=()=>{ hideOverlay(); oc.classList.add('hidden'); if(onClose) onClose(); };
  $('overlay').classList.remove('hidden');
}
function hideOverlay(){ $('overlay').classList.add('hidden'); }

/* wahlbasierte Verhandlung mit Gerlinde (Buttons im Overlay) */
function showVerhandlung(){
  $('overlay-canvas').classList.add('hidden');
  $('overlay-title').textContent='🛒 Markt-Verhandlung';
  const opts=VERHANDLUNG.optionen.map((o,i)=>`<button class="btn" id="verh-${i}">${o.text}</button>`).join('');
  $('overlay-text').innerHTML=`${VERHANDLUNG.frage}<div class="choice">${opts}</div>`;
  $('overlay-btn').style.display='none';
  $('overlay').classList.remove('hidden');
  VERHANDLUNG.optionen.forEach((o,i)=>{ $('verh-'+i).onclick=()=>{
    const r=o.eff(); const bonus=Math.round(Math.abs(r.bonus)* (lastErlösForVerh()) )*(r.bonus<0?-1:1);
    S.geld+=bonus;
    logMsg(`🛒 ${r.msg} (${bonus>=0?'+':''}${bonus} €).`, r.bonus>=0?'good':'bad');
    $('overlay-btn').style.display=''; hideOverlay(); refresh();
  }; });
}
function lastErlösForVerh(){ // grobe Basis: letzter Jahreserlös aus dem Log schwer greifbar → nimm 8% vom Geld als Näherung, min 50
  return Math.max(50, Math.round(S.geld*0.08));
}

/* ============================================================
   TABS & INIT
   ============================================================ */
function initTabs(){
  document.querySelectorAll('.tab').forEach(t=>{
    t.onclick=()=>{
      document.querySelectorAll('.tab').forEach(x=>x.classList.remove('active'));
      document.querySelectorAll('.tabpane').forEach(x=>x.classList.remove('active'));
      t.classList.add('active');
      $('tab-'+t.dataset.tab).classList.add('active');
    };
  });
}
function startGame(){
  if(window.AhrkadiaMusik) AhrkadiaMusik.start();
  newGame();
  $('title-screen').classList.add('hidden');
  $('game-screen').classList.remove('hidden');
  hideOverlay(); $('overlay-canvas').classList.add('hidden');
  refresh();
}

window.addEventListener('DOMContentLoaded',()=>{
  drawTitle($('title-canvas'));
  initTabs();
  $('btn-start').onclick=startGame;
  $('btn-endturn').onclick=endTurn;
  $('btn-music').onclick=()=>{ if(window.AhrkadiaMusik) AhrkadiaMusik.toggle(); };
  // delegierte Klicks
  $('anlagen-list').addEventListener('click',e=>{ const b=e.target.closest('[data-build]'); if(b) doBuild(b.dataset.build); });
  $('linien-list').addEventListener('click',e=>{
    let b=e.target.closest('[data-buildlinie]'); if(b){ doBuildLinie(b.dataset.buildlinie); return; }
    b=e.target.closest('[data-ausbau]'); if(b){ doAusbau(b.dataset.ausbau); return; }
    b=e.target.closest('[data-repair]'); if(b){ doRepair(b.dataset.repair); return; }
  });
  $('roboter-list').addEventListener('click',e=>{ const b=e.target.closest('[data-buyrobo]'); if(b) doBuyRobot(b.dataset.buyrobo); });
});
