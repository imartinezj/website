// Relative space & the bathtub model: animation on relative-space.html.
// Adapted from relative_space_animation_tab1.html (standalone dashboard).
(function(){

'use strict';
const $ = id => document.getElementById(id);

/* ============================================================
   Theme & presentation
   ============================================================ */
let TH = {};
function readTheme(){
  const cs = getComputedStyle($('relativeSpace'));
  for (const k of ['bg','surface','surface2','border','text','muted','grid','A','B','accent','water1','water2','water3'])
    TH[k] = cs.getPropertyValue('--'+k).trim();
}
readTheme();
function hexA(hex,a){ // hex color + alpha
  const h=hex.replace('#',''); const n=parseInt(h.length===3?h.split('').map(c=>c+c).join(''):h,16);
  return `rgba(${n>>16&255},${n>>8&255},${n&255},${a})`; }
/* ============================================================
   TAB 1 — animation: network → relative space
   ============================================================ */
// AN.t is playback time; the scene script below is written in scene time (0–46 s).
// Playback runs at 2× in scene 0–12 s and 26–40 s, so the full animation lasts 33 s.
const WARP = [[0,0,2],[12,6,1],[26,20,2],[40,27,1]]; // [scene start, playback start, speed]
const AN = { T:33, t:0, playing:true };
function sceneT(p){ let k=0; while(k+1<WARP.length && p>=WARP[k+1][1]) k++; const [s0,p0,r]=WARP[k]; return Math.min(46, s0+(p-p0)*r); }
const GRID = { cols:7, rows:5, x0:440, y0:250, sp:120 };
const TRIPS = [ // waypoints in grid coords (col,row); start time (h)
  {pts:[[0,0],[6,0],[6,4]], T:0.00},
  {pts:[[1,4],[1,1],[5,1]], T:0.05},
  {pts:[[6,2],[2,2],[2,3]], T:0.12},
  {pts:[[0,3],[5,3]],       T:0.20},
  {pts:[[3,0],[4,0],[4,1]], T:0.27},
  {pts:[[5,4],[2,4],[2,0]], T:0.33},
];
const TRIP_COL = ['#1f6fd1','#e0700b','#2a9d4b','#c2338a','#7b4fd6','#0f8a8a'];
(function miniModel(){
  for(const tr of TRIPS){ let L=0; for(let i=1;i<tr.pts.length;i++) L+=Math.abs(tr.pts[i][0]-tr.pts[i-1][0])+Math.abs(tr.pts[i][1]-tr.pts[i-1][1]); tr.L=L; }
  const Vm = n => 30*Math.max(0.05,1-n/8); // km/h, toy NFD: speed falls with active trips
  const dt=0.0005; let t=0,z=0; const ts=[0],zs=[0],ns=[0];
  TRIPS.forEach(tr=>{ tr.exit=null; });
  while(t<3){ const n=TRIPS.filter(tr=>tr.T<=t && tr.exit===null).length; const v=Vm(n);
    for(const tr of TRIPS){ if(tr.T<=t && tr.exit===null){ if(tr.theta===undefined) tr.theta=tr.L+interpZ(tr.T); if(z+v*dt>=tr.theta) tr.exit=t+(tr.theta-z)/v; } }
    t+=dt; z+=v*dt; ts.push(t); zs.push(z); ns.push(TRIPS.filter(tr=>tr.T<=t && tr.exit===null).length);
    if(TRIPS.every(tr=>tr.exit!==null)) break; }
  function interpZ(tt){ const i=Math.min(zs.length-1,Math.floor(tt/dt)); return zs[i]; }
  AN.ts=ts; AN.zs=zs; AN.ns=ns; AN.dt=dt; AN.tEnd=t; AN.Vm=Vm;
  // overtaking pair (later start, earlier exit)
  AN.pair=null; let gap=0;
  for(let a=0;a<TRIPS.length;a++) for(let b=a+1;b<TRIPS.length;b++)
    if(TRIPS[b].T>TRIPS[a].T && TRIPS[b].exit<TRIPS[a].exit && TRIPS[b].T-TRIPS[a].T>gap){ gap=TRIPS[b].T-TRIPS[a].T; AN.pair=[a,b]; }
  AN.ymax = Math.max(10.5, 1.05*Math.max(...TRIPS.map(tr=>tr.theta)));
})();
function zAt(t){ const i=Math.max(0,Math.min(AN.zs.length-1,Math.floor(t/AN.dt))); return AN.zs[i]; }
function nAt(t){ const i=Math.max(0,Math.min(AN.ns.length-1,Math.floor(t/AN.dt))); return AN.ns[i]; }
function gpx(p){ return [GRID.x0+p[0]*GRID.sp, GRID.y0+p[1]*GRID.sp]; }
function routePoint(tr, s){ // pixel point after travelling s km (1 km = 1 grid unit)
  let rem=s; for(let i=1;i<tr.pts.length;i++){ const a=tr.pts[i-1], b=tr.pts[i]; const seg=Math.abs(b[0]-a[0])+Math.abs(b[1]-a[1]);
    if(rem<=seg){ const f=seg?rem/seg:0; return gpx([a[0]+(b[0]-a[0])*f, a[1]+(b[1]-a[1])*f]); } rem-=seg; }
  return gpx(tr.pts[tr.pts.length-1]); }
const ease = x => x<0?0:x>1?1:x*x*(3-2*x);
const seg = (t,a,b) => ease((t-a)/(b-a));
// layout constants for the relative-space views
const ROAD = { dx:1340, y:470, S:88 };          // horizontal virtual road: destination at dx, 1 km = S px
const PLOT = { dx:200, dy:790, S:(790-175)/AN.ymax, x0:340, x1:1520 }; // vertical road / x–t plot

function drawAnimFrame(){
  const cv=$('anim'); const ctx=cv.getContext('2d'); const W=1600,H=900; const t=sceneT(AN.t);
  ctx.setTransform(cv.width/W,0,0,cv.height/H,0,0);
  ctx.fillStyle=TH.surface; ctx.fillRect(0,0,W,H);
  const act = t<14?1 : t<24?2 : 3;
  const simT = t<14 ? AN.tEnd*Math.min(1,t/13) : t<24 ? AN.tEnd : AN.tEnd*Math.max(0,Math.min(1,(t-26.5)/13));
  // ---------- captions ----------
  let title, sub;
  if(act===1){ title='1 · Absolute space'; sub='Trips have origins, destinations and routes on a network. In the bathtub model all trips share one speed v(t), set by how many trips are active (network fundamental diagram).'; }
  else if(t<21){ title='2 · Collapsing the network topology'; sub='Unroll every route into a straight line and align all destinations at x = 0. Links, intersections and routes disappear: only each trip’s distance X(i) remains.'; }
  else if(t<24){ title='2 · One virtual road'; sub='All trips now share a single road: they enter at their trip distance X(i) and leave at x = 0. This is the relative space.'; }
  else if(t<40.5){ title='3 · Trajectories in the relative space'; sub='Each trip starts at (T(i), X(i)) and descends with slope −v(t). More active trips → lower speed → flatter slopes.'; }
  else { title='Who leaves first?'; sub='Not first-in-first-out: a short trip can finish before an earlier long one. Trips exit in order of their characteristic distance θ(i) = X(i) + z(T(i)).'; }
  ctx.fillStyle=TH.text; ctx.font='600 40px system-ui'; ctx.textAlign='left'; ctx.textBaseline='top'; ctx.fillText(title,60,36);
  ctx.font='24px system-ui'; ctx.fillStyle=TH.muted; wrapText(ctx,sub,60,92,1480,32);
  // ---------- Act 1: network ----------
  if(t<21){
    const fadeNet = 1-seg(t,14.5,16.5);
    ctx.globalAlpha=0.25+0.75*fadeNet; ctx.strokeStyle=TH.grid; ctx.lineWidth=10; ctx.lineCap='round';
    for(let r=0;r<GRID.rows;r++){ ctx.beginPath(); ctx.moveTo(...gpx([0,r])); ctx.lineTo(...gpx([GRID.cols-1,r])); ctx.stroke(); }
    for(let c=0;c<GRID.cols;c++){ ctx.beginPath(); ctx.moveTo(...gpx([c,0])); ctx.lineTo(...gpx([c,GRID.rows-1])); ctx.stroke(); }
    ctx.globalAlpha=fadeNet; ctx.fillStyle=TH.muted;
    for(let r=0;r<GRID.rows;r++) for(let c=0;c<GRID.cols;c++){ ctx.beginPath(); ctx.arc(...gpx([c,r]),5,0,7); ctx.fill(); }
    ctx.globalAlpha=1;
  }
  if(act===1){
    TRIPS.forEach((tr,i)=>{ const col=TRIP_COL[i]; const active = tr.T<=simT && simT<tr.exit, done = simT>=tr.exit;
      const o=gpx(tr.pts[0]), d=gpx(tr.pts[tr.pts.length-1]);
      if(active){ ctx.strokeStyle=hexA(col,0.35); ctx.lineWidth=6; ctx.beginPath(); ctx.moveTo(...o); for(const p of tr.pts.slice(1)) ctx.lineTo(...gpx(p)); ctx.stroke(); }
      ctx.globalAlpha = done?0.35:1;
      ctx.fillStyle=col; ctx.beginPath(); ctx.arc(o[0],o[1],13,0,7); ctx.fill();
      ctx.fillRect(d[0]-12,d[1]-12,24,24);
      ctx.fillStyle='#fff'; ctx.font='600 13px system-ui'; ctx.textAlign='center'; ctx.textBaseline='middle';
      ctx.fillText('O'+(i+1),o[0],o[1]); ctx.fillText('D'+(i+1),d[0],d[1]);
      ctx.globalAlpha=1;
      if(active){ const p=routePoint(tr, zAt(simT)-zAt(tr.T)); drawCar(ctx,p[0],p[1],col); }
    });
    drawHUD(ctx, simT);
  }
  // ---------- Act 2: morph routes → lines → one road ----------
  if(act===2){
    const m1=seg(t,15.5,19.5), m2=seg(t,21,23.5);
    if(m2>0){ // road band
      ctx.globalAlpha=m2; ctx.fillStyle=TH.surface2; ctx.fillRect(ROAD.dx-10*ROAD.S-30, ROAD.y-22, 10*ROAD.S+60, 44);
      ctx.strokeStyle=TH.muted; ctx.lineWidth=2; ctx.setLineDash([16,12]); ctx.beginPath(); ctx.moveTo(ROAD.dx-10*ROAD.S-30,ROAD.y); ctx.lineTo(ROAD.dx+30,ROAD.y); ctx.stroke(); ctx.setLineDash([]);
      ctx.globalAlpha=1; }
    TRIPS.forEach((tr,i)=>{ const col=TRIP_COL[i]; const N=80; const rowY=250+i*80;
      ctx.strokeStyle=col; ctx.lineWidth=7; ctx.lineCap='round'; ctx.lineJoin='round'; ctx.globalAlpha=0.9; ctx.beginPath();
      for(let j=0;j<=N;j++){ const u=j/N; const a=routePoint(tr,u*tr.L);
        const bx=ROAD.dx-tr.L*(1-u)*ROAD.S, by=rowY; const cx=bx, cy=ROAD.y;
        let x=a[0]+(bx-a[0])*m1, y=a[1]+(by-a[1])*m1; x=x+(cx-x)*m2; y=y+(cy-y)*m2;
        j?ctx.lineTo(x,y):ctx.moveTo(x,y); }
      ctx.stroke(); ctx.globalAlpha=1;
      // endpoints
      const ox0=routePoint(tr,0), dx0=routePoint(tr,tr.L);
      const ox=ROAD.dx-tr.L*ROAD.S, oy=rowY+(ROAD.y-rowY)*m2;
      const O=[ox0[0]+(ox-ox0[0])*m1, ox0[1]+(oy-ox0[1])*m1]; O[0]=O[0]; O[1]=ox0[1]+(rowY-ox0[1])*m1; O[1]=O[1]+(ROAD.y-O[1])*m2;
      const D=[dx0[0]+(ROAD.dx-dx0[0])*m1, dx0[1]+(rowY-dx0[1])*m1]; D[1]=D[1]+(ROAD.y-D[1])*m2;
      ctx.fillStyle=col; ctx.beginPath(); ctx.arc(O[0],O[1]-m2*(34+i%3*24),13,0,7); ctx.fill();
      if(m2>0.05){ ctx.strokeStyle=col; ctx.lineWidth=2; ctx.beginPath(); ctx.moveTo(O[0],O[1]); ctx.lineTo(O[0],O[1]-m2*(34+i%3*24)); ctx.stroke(); }
      ctx.fillStyle='#fff'; ctx.font='600 13px system-ui'; ctx.textAlign='center'; ctx.textBaseline='middle'; ctx.fillText('O'+(i+1),O[0],O[1]-m2*(34+i%3*24));
      if(m2<0.6){ ctx.globalAlpha=1-m2/0.6; ctx.fillStyle=col; ctx.fillRect(D[0]-12,D[1]-12,24,24); ctx.fillStyle='#fff'; ctx.fillText('D'+(i+1),D[0],D[1]); ctx.globalAlpha=1; }
      if(m1>0.9 && m2<0.2){ ctx.globalAlpha=(m1-0.9)*10*(1-m2*5); ctx.fillStyle=TH.text; ctx.font='20px system-ui'; ctx.textAlign='right'; ctx.fillText(`X(${i+1}) = ${tr.L} km`, ROAD.dx-tr.L*ROAD.S-24, rowY); ctx.globalAlpha=1; }
    });
    if(m1>0.5){ ctx.globalAlpha=Math.min(1,(m1-0.5)*2); ctx.strokeStyle=TH.text; ctx.lineWidth=2; ctx.setLineDash([8,6]);
      const top=250-40, botm = m2>0? (250+5*80+40)+(ROAD.y+60-(250+5*80+40))*m2 : 250+5*80+40;
      ctx.beginPath(); ctx.moveTo(ROAD.dx,top+(ROAD.y-60-top)*m2); ctx.lineTo(ROAD.dx,botm); ctx.stroke(); ctx.setLineDash([]);
      ctx.fillStyle=TH.text; ctx.font='600 22px system-ui'; ctx.textAlign='left'; ctx.fillText('all destinations', ROAD.dx+16, top+(ROAD.y-70-top)*m2+14); ctx.fillText('x = 0', ROAD.dx+16, top+(ROAD.y-70-top)*m2+42);
      ctx.globalAlpha=1; }
    if(m2>0.5){ ctx.globalAlpha=(m2-0.5)*2; drawKmAxisH(ctx); ctx.globalAlpha=1; }
  }
  // ---------- Act 3: rotate road, x–t plot ----------
  if(act===3){
    const rot=seg(t,24,26.2);
    const ang=rot*Math.PI/2, S=ROAD.S+(PLOT.S-ROAD.S)*rot;
    const dX=ROAD.dx+(PLOT.dx-ROAD.dx)*rot, dY=ROAD.y+(PLOT.dy-ROAD.y)*rot;
    const rp = x => [dX - x*S*Math.cos(ang), dY - x*S*Math.sin(ang)];
    // road
    const a=rp(10.4+(AN.ymax-10.4)*rot), b=rp(-0.3);
    ctx.strokeStyle=TH.surface2; ctx.lineWidth=44; ctx.lineCap='butt'; ctx.beginPath(); ctx.moveTo(...a); ctx.lineTo(...b); ctx.stroke();
    ctx.strokeStyle=TH.muted; ctx.lineWidth=2; ctx.setLineDash([16,12]); ctx.beginPath(); ctx.moveTo(...a); ctx.lineTo(...b); ctx.stroke(); ctx.setLineDash([]);
    // ticks on road
    ctx.fillStyle=TH.muted; ctx.font='18px system-ui';
    for(let x=0;x<=(rot>0.5?AN.ymax:10);x+=2){ const p=rp(x); ctx.textAlign= rot>0.5?'right':'center'; ctx.textBaseline= rot>0.5?'middle':'top';
      ctx.fillText(x+'', rot>0.5? p[0]-30 : p[0], rot>0.5? p[1] : p[1]+28); }
    if(rot>0.5){ ctx.save(); ctx.translate(PLOT.dx-80, PLOT.dy-AN.ymax/2*PLOT.S); ctx.rotate(-Math.PI/2); ctx.textAlign='center'; ctx.fillStyle=TH.text; ctx.font='22px system-ui'; ctx.fillText('remaining distance x (km)',0,0); ctx.restore(); }
    const pv = seg(t,25.5,26.5);
    // plot axes
    if(pv>0){ ctx.globalAlpha=pv;
      const tx = tt => PLOT.x0 + tt/(AN.tEnd*1.04)*(PLOT.x1-PLOT.x0), xy = x => PLOT.dy - x*PLOT.S;
      ctx.strokeStyle=TH.text; ctx.lineWidth=2; ctx.beginPath(); ctx.moveTo(PLOT.x0,xy(AN.ymax)); ctx.lineTo(PLOT.x0,PLOT.dy); ctx.lineTo(PLOT.x1+10,PLOT.dy); ctx.stroke();
      ctx.fillStyle=TH.muted; ctx.font='18px system-ui'; ctx.textAlign='center'; ctx.textBaseline='top';
      for(let m=0;m<=AN.tEnd*60;m+=10) ctx.fillText(m+'', tx(m/60), PLOT.dy+8);
      ctx.fillStyle=TH.text; ctx.font='22px system-ui'; ctx.fillText('time t (min)', (PLOT.x0+PLOT.x1)/2, PLOT.dy+36);
      ctx.strokeStyle=TH.grid; ctx.lineWidth=1; for(let x=2;x<=AN.ymax;x+=2){ ctx.beginPath(); ctx.moveTo(PLOT.x0,xy(x)); ctx.lineTo(PLOT.x1,xy(x)); ctx.stroke(); }
      const thetaPhase = seg(t,40.5,42.5);
      // θ label positions, spread so they do not overlap
      const labY={}; let prev=Infinity;
      TRIPS.map((tr,i)=>[tr.theta,i]).sort((a,b)=>a[0]-b[0]).forEach(([th,i])=>{ let y=xy(th); if(y>prev-22) y=prev-22; labY[i]=y; prev=y; });
      TRIPS.forEach((tr,i)=>{ const col=TRIP_COL[i];
        // extended trajectory (θ back-trace)
        if(thetaPhase>0){ ctx.globalAlpha=pv*thetaPhase; ctx.strokeStyle=col; ctx.lineWidth=2; ctx.setLineDash([6,6]); ctx.beginPath();
          for(let k=0;k<=40;k++){ const tt=tr.T*k/40; const xx=tr.theta-zAt(tt); k?ctx.lineTo(tx(tt),xy(xx)):ctx.moveTo(tx(tt),xy(xx)); } ctx.stroke(); ctx.setLineDash([]);
          ctx.fillStyle=col; ctx.font='600 18px system-ui'; ctx.textAlign='right'; ctx.textBaseline='middle'; ctx.fillText(`θ${i+1} = ${tr.theta.toFixed(1)}`, PLOT.x0-10, labY[i]);
          ctx.globalAlpha=pv; }
        if(simT<tr.T) return;
        ctx.fillStyle=col; ctx.beginPath(); ctx.arc(tx(tr.T),xy(tr.L),8,0,7); ctx.fill();
        ctx.strokeStyle=col; ctx.lineWidth=4; ctx.beginPath();
        const te=Math.min(simT,tr.exit); for(let k=0;k<=60;k++){ const tt=tr.T+(te-tr.T)*k/60; const xx=Math.max(0,tr.theta-zAt(tt)); k?ctx.lineTo(tx(tt),xy(xx)):ctx.moveTo(tx(tt),xy(xx)); } ctx.stroke();
        if(simT>=tr.exit){ ctx.beginPath(); ctx.arc(tx(tr.exit),xy(0),6,0,7); ctx.stroke(); }
      });
      if(thetaPhase>0 && AN.pair){ const [p,q]=AN.pair; ctx.globalAlpha=pv*thetaPhase;
        for(const i of [p,q]){ const tr=TRIPS[i]; ctx.strokeStyle=TH.text; ctx.lineWidth=3; ctx.beginPath(); ctx.arc(tx(tr.exit),xy(0),16,0,7); ctx.stroke(); }
        // message at the top of the plot, right-aligned against the HUD (clear of the θ back-traces), on its own background so no line crosses it
        const parts=[[`Trip ${q+1}`,TRIP_COL[q]],[' started after ',TH.text],[`trip ${p+1}`,TRIP_COL[p]],[` but finished first: θ${q+1} < θ${p+1}`,TH.text]];
        ctx.font='600 28px system-ui'; ctx.textAlign='left'; ctx.textBaseline='middle';
        const w=parts.reduce((s,[txt])=>s+ctx.measureText(txt).width,0), cy=xy(AN.ymax)+22; let x=1176-w;
        ctx.fillStyle=TH.surface; ctx.fillRect(x-14,cy-24,w+28,48);
        ctx.strokeStyle=TH.border; ctx.lineWidth=1; ctx.strokeRect(x-14,cy-24,w+28,48);
        for(const [txt,col] of parts){ ctx.fillStyle=col; ctx.fillText(txt,x,cy); x+=ctx.measureText(txt).width; } }
      ctx.globalAlpha=1; }
    // cars on the vertical road
    TRIPS.forEach((tr,i)=>{ if(t>=26.5 && tr.T<=simT && simT<tr.exit){ const p=rp(tr.theta-zAt(simT)); drawCar(ctx,p[0],p[1],TRIP_COL[i]); } });
    // on-ramp markers while rotating
    if(rot<1){ ctx.globalAlpha=1-rot; TRIPS.forEach((tr,i)=>{ const p=rp(tr.L); ctx.fillStyle=TRIP_COL[i]; ctx.beginPath(); ctx.arc(p[0],p[1]-34-(i%3)*24,13,0,7); ctx.fill(); }); ctx.globalAlpha=1; }
    if(t>=26.5) drawHUD(ctx, simT);
  }
}
function drawKmAxisH(ctx){
  ctx.fillStyle=TH.muted; ctx.font='18px system-ui'; ctx.textAlign='center'; ctx.textBaseline='top';
  for(let x=0;x<=10;x++){ const px=ROAD.dx-x*ROAD.S; ctx.fillRect(px-1,ROAD.y+24,2,8); ctx.fillText(x+'',px,ROAD.y+36); }
  ctx.fillStyle=TH.text; ctx.font='22px system-ui'; ctx.fillText('remaining distance to destination x (km)', ROAD.dx-5*ROAD.S, ROAD.y+66);
  ctx.textAlign='left'; ctx.fillText('on-ramps at X(i)', ROAD.dx-10*ROAD.S-30, ROAD.y-120);
}
function drawCar(ctx,x,y,col){ ctx.fillStyle=col; ctx.strokeStyle='#fff'; ctx.lineWidth=3; ctx.beginPath(); ctx.arc(x,y,12,0,7); ctx.fill(); ctx.stroke(); }
function drawHUD(ctx,simT){
  const n=nAt(simT), v=AN.Vm(n);
  ctx.fillStyle=hexA(TH.surface2,0.95); ctx.fillRect(1200,170,360,80);
  ctx.fillStyle=TH.text; ctx.font='22px system-ui'; ctx.textAlign='left'; ctx.textBaseline='top';
  ctx.fillText(`t = ${(simT*60).toFixed(1)} min`,1216,180);
  ctx.fillText(`active trips = ${n}   v = ${v.toFixed(0)} km/h`,1216,212);
}
function wrapText(ctx,txt,x,y,maxW,lh){ const words=txt.split(' '); let line=''; for(const w of words){ const tst=line?line+' '+w:w; if(ctx.measureText(tst).width>maxW){ ctx.fillText(line,x,y); y+=lh; line=w; } else line=tst; } ctx.fillText(line,x,y); }

function animTick(dts){
  if(AN.playing){ AN.t+=dts; if(AN.t>=AN.T){ AN.t=AN.T; AN.playing=false; $('aPlay').textContent='▶ Play'; } }
  $('aScrub').value=AN.t; $('aTime').textContent=AN.t.toFixed(1)+' s';
  drawAnimFrame();
}
$('aPlay').onclick=()=>{ AN.playing=!AN.playing; if(AN.playing && AN.t>=AN.T) AN.t=0; $('aPlay').textContent=AN.playing?'❚❚ Pause':'▶ Play'; };
$('aRestart').onclick=()=>{ AN.t=0; AN.playing=true; $('aPlay').textContent='❚❚ Pause'; };
$('aScrub').oninput=e=>{ AN.t=+e.target.value; drawAnimFrame(); };
document.querySelectorAll('[data-jump]').forEach(b=>b.onclick=()=>{ AN.t=+b.dataset.jump; AN.playing=true; $('aPlay').textContent='❚❚ Pause'; });

/* ============================================================
   Boot
   ============================================================ */
let lastTs=null;
function loop(ts){
  if(lastTs===null) lastTs=ts; const dts=Math.min(0.1,(ts-lastTs)/1000); lastTs=ts;
  animTick(dts);
  requestAnimationFrame(loop);
}
requestAnimationFrame(loop);
})();
