const VERSION="Versjon 1.1";
/* flagg som ser (nesten) like ut: vises aldri samtidig, og begge godtas på kartet */
const TWINS=[["MC","ID"],["RO","TD"]];
const twin=(a,b)=>TWINS.some(g=>g.includes(a)&&g.includes(b));
const $=(s,el=document)=>el.querySelector(s);
const app=$("#app"),top_=$("#top");
const shuffle=a=>{a=[...a];for(let i=a.length-1;i>0;i--){const j=Math.random()*(i+1)|0;[a[i],a[j]]=[a[j],a[i]];}return a;};
const sample=(a,n)=>shuffle(a).slice(0,n);
const flagURL=c=>"data:image/svg+xml;charset=utf-8,"+encodeURIComponent(FLAGS[c]);
const flagImg=(c,cls="")=>`<img class="flagimg ${cls}" src="${flagURL(c)}" alt="" draggable="false">`;
const store={get(k,d){try{return JSON.parse(localStorage.getItem("flagg-"+k))??d}catch{return d}},set(k,v){try{localStorage.setItem("flagg-"+k,JSON.stringify(v))}catch{}}};
let level=store.get("level",1), region=store.get("region","eu");
const LEVELS=[[1,"Lett"],[2,"Middels"],[3,"Alle"]];
const REGIONS={eu:"Europa",as:"Asia",af:"Afrika",na:"Nord-Am.",sa:"Sør-Am.",oc:"Oseania",world:"Verden"};
const pool=()=>Object.keys(C).filter(c=>C[c].d<=level);
let timers=[];
const later=(f,ms)=>timers.push(setTimeout(f,ms));

function header(title,score=""){
  timers.forEach(clearTimeout);timers=[];
  top_.innerHTML=title?`<button id="back">‹ Meny</button><span class="title">${title}</span><span class="score">${score}</span>`:"";
  if(title) $("#back").onclick=home;
}
const setScore=t=>{const e=$(".score",top_);if(e)e.textContent=t;};

const MODES=[
  ["quiz","🏳️","Gjett landet","Ett flagg, fire alternativer",()=>quiz()],
  ["match","🔗","Koble sammen","Fire flagg og fire land",()=>match()],
  ["build","🧩","Bygg flagget","Sett sammen delene riktig",()=>build()],
  ["map","🗺️","Finn på kartet","Plasser flagget på riktig land",()=>mapGame()]];
const bestKey=id=>id==="map"?`${id}-${region}-${level}`:`${id}-${level}`;

function home(){
  header("");
  app.innerHTML=`<h1>🏁 Flaggspill</h1>
  <div class="label">Nivå</div><div class="seg" id="lv">${LEVELS.map(([v,n])=>`<button data-v="${v}" class="${v===level?"on":""}">${n}</button>`).join("")}</div>
  ${MODES.map(([id,i,n,d])=>{const b=store.get("best",{})[bestKey(id)];return `<button class="mode" data-m="${id}"><span class="ico">${i}</span><span><b>${n}</b><small>${d}</small></span><span class="best">${b?"★ "+b:""}</span></button>`}).join("")}
  <div class="label">Verdensdel (for kartet)</div><div class="seg" id="rg">${Object.entries(REGIONS).map(([v,n])=>`<button data-v="${v}" class="${v===region?"on":""}">${n}</button>`).join("")}</div>
  <div class="label" style="text-align:center;margin-top:6px">${VERSION}</div>`;
  $("#lv").onclick=e=>{const v=e.target.dataset.v;if(v){level=+v;store.set("level",level);home();}};
  $("#rg").onclick=e=>{const v=e.target.dataset.v;if(v){region=v;store.set("region",v);home();}};
  app.querySelectorAll(".mode").forEach(b=>b.onclick=()=>MODES.find(m=>m[0]===b.dataset.m)[4]());
  app.scrollTop=0;
}

function finish(id,title,got,max,missed,again){
  header(title);
  const best=store.get("best",{}),k=bestKey(id),prev=best[k],pct=got/max;
  const isNew=!prev||pct>parseInt(prev)/parseInt(prev.split("/")[1]);
  if(isNew&&got){best[k]=got+"/"+max;store.set("best",best);}
  app.innerHTML=`<div class="end"><div style="font-size:54px">${pct===1?"🏆":pct>=.6?"🎉":"💪"}</div><div class="n">${got}/${max}</div>
  <div>${isNew&&got?"Ny rekord!":"Rekord: "+(prev||"–")}</div>
  ${missed.length?`<div class="label">Øv på disse</div><div class="missed">${[...new Set(missed)].map(c=>`<figure>${flagImg(c)}<figcaption>${C[c].n}</figcaption></figure>`).join("")}</div>`:""}
  <button class="big" id="again">Spill igjen</button><button class="big alt" id="menu">Til menyen</button></div>`;
  $("#again").onclick=again;$("#menu").onclick=home;app.scrollTop=0;
}

/* ---------- 1: fire alternativer ---------- */
function quiz(){
  const list=sample(pool(),10);let i=0,got=0;const missed=[];
  header("Gjett landet");
  (function next(){
    if(i>=list.length) return finish("quiz","Gjett landet",got,list.length,missed,quiz);
    const c=list[i];setScore(`${i+1}/${list.length} · ${got} riktige`);
    const same=shuffle(pool().filter(x=>x!==c&&!twin(x,c)&&C[x].k===C[c].k));
    const rest=shuffle(pool().filter(x=>x!==c&&!twin(x,c)&&C[x].k!==C[c].k));
    const opts=shuffle([c,...[...same,...rest].slice(0,3)]);
    app.innerHTML=`${flagImg(c,"hero")}<div class="opts">${opts.map(o=>`<button class="opt" data-c="${o}">${C[o].n}</button>`).join("")}</div><div class="msg"></div>`;
    app.querySelectorAll(".opt").forEach(b=>b.onclick=()=>{
      if(app.dataset.lock) return;app.dataset.lock=1;
      const ok=b.dataset.c===c;b.classList.add(ok?"ok":"bad");
      if(ok)got++;else{missed.push(c);$(`.opt[data-c="${c}"]`).classList.add("ok");}
      $(".msg").textContent=ok?"Riktig!":"Feil – det var "+C[c].n;
      setScore(`${i+1}/${list.length} · ${got} riktige`);
      later(()=>{delete app.dataset.lock;i++;next();},ok?800:1700);
    });
    delete app.dataset.lock;
  })();
}

/* ---------- dra eller trykk ---------- */
function draggable(el,{ghost,onTap,onDrop}){
  el.onpointerdown=e=>{
    e.preventDefault();el.setPointerCapture(e.pointerId);
    const x0=e.clientX,y0=e.clientY;let g=null;
    const move=ev=>{
      if(!g&&Math.hypot(ev.clientX-x0,ev.clientY-y0)>8){g=ghost();document.body.appendChild(g);}
      if(g){g.style.left=ev.clientX+"px";g.style.top=ev.clientY+"px";}
    };
    const end=ev=>{
      el.onpointermove=el.onpointerup=el.onpointercancel=null;
      if(g){g.remove();if(ev.type==="pointerup")onDrop(ev.clientX,ev.clientY);}
      else if(ev.type==="pointerup"&&onTap)onTap();
    };
    el.onpointermove=move;el.onpointerup=el.onpointercancel=end;
  };
}

/* ---------- 2: koble fire ---------- */
function match(){
  const ROUNDS=3;let r=0,got=0;const missed=[],used=new Set();
  header("Koble sammen");
  (function next(){
    if(r>=ROUNDS) return finish("match","Koble sammen",got,ROUNDS*4,missed,match);
    const four=[];for(const c of shuffle(pool().filter(c=>!used.has(c)))){if(!four.some(o=>twin(o,c)))four.push(c);if(four.length===4)break;}four.forEach(c=>used.add(c));
    const names=shuffle(four),put={};let selChip=null,selSlot=null,done=false;
    app.innerHTML=`<div class="grid2">${four.map(c=>`<div class="slot" data-c="${c}">${flagImg(c)}<div class="drop"></div></div>`).join("")}</div>
      <div class="chips">${names.map(c=>`<button class="chip" data-c="${c}">${C[c].n}</button>`).join("")}</div>
      <button class="big" id="check" disabled style="opacity:.4">Sjekk svarene</button>`;
    setScore(`Runde ${r+1}/${ROUNDS} · ${got} riktige`);
    const slots=[...app.querySelectorAll(".slot")],chips=[...app.querySelectorAll(".chip")];
    function paint(){
      slots.forEach(s=>{$(".drop",s).textContent=put[s.dataset.c]?C[put[s.dataset.c]].n:"";s.classList.toggle("sel",s===selSlot);});
      chips.forEach(ch=>{ch.classList.toggle("used",Object.values(put).includes(ch.dataset.c));ch.classList.toggle("sel",ch===selChip);});
      const full=Object.keys(put).length===4,b=$("#check");
      if(!done){b.disabled=!full;b.style.opacity=full?1:.4;}
    }
    function assign(name,slot){
      for(const k in put) if(put[k]===name) delete put[k];
      put[slot.dataset.c]=name;selChip=selSlot=null;paint();
    }
    chips.forEach(ch=>draggable(ch,{
      ghost:()=>{const g=document.createElement("div");g.className="ghost";g.textContent=ch.textContent;return g;},
      onDrop:(x,y)=>{const s=document.elementFromPoint(x,y)?.closest(".slot");if(s&&!done)assign(ch.dataset.c,s);},
      onTap:()=>{if(done)return;if(selSlot)assign(ch.dataset.c,selSlot);else{selChip=selChip===ch?null:ch;paint();}}}));
    slots.forEach(s=>s.onclick=()=>{
      if(done)return;
      if(selChip)assign(selChip.dataset.c,s);
      else if(put[s.dataset.c]){delete put[s.dataset.c];paint();}
      else{selSlot=selSlot===s?null:s;paint();}
    });
    $("#check").onclick=()=>{
      if(done){r++;return next();}
      done=true;
      slots.forEach(s=>{const c=s.dataset.c,ok=put[c]===c;s.classList.add(ok?"ok":"bad");
        if(ok)got++;else{missed.push(c);$(".drop",s).textContent="Riktig: "+C[c].n;}});
      setScore(`Runde ${r+1}/${ROUNDS} · ${got} riktige`);
      $("#check").textContent=r+1<ROUNDS?"Neste runde":"Se resultat";
    };
  })();
}

/* ---------- 3: bygg flagget (tegneflate 300×200) ---------- */
const K={red:"#d21034",dred:"#8c1d40",white:"#ffffff",blue:"#00338d",lblue:"#6cace4",navy:"#002157",yellow:"#fecc00",green:"#007a3d",dgreen:"#01411c",black:"#111111",orange:"#ff8200",brown:"#8d5b2d"};
const P=(t,col,x=150,y=100,a=0,b=0)=>({t,col:K[col],x,y,a,b});
const bg=c=>P("bg",c);
const H=(c,y,h)=>P("h",c,150,y,h);
const V=(c,x,w)=>P("v",c,x,100,w);
const X=(c,w,x=110,y=100)=>P("cross",c,x,y,w);
const tri3=(a,b,c)=>[V(a,50,100),V(b,150,100),V(c,250,100)];
const hor3=(a,b,c)=>[H(a,33.3,66.7),H(b,100,66.7),H(c,166.7,66.7)];
const RECIPES={
 NO:[1,[bg("red"),X("white",50),X("blue",25)]],
 SE:[1,[bg("blue"),X("yellow",36)]],
 DK:[1,[bg("red"),X("white",30)]],
 FI:[1,[bg("white"),X("blue",50)]],
 IS:[1,[bg("blue"),X("white",44),X("red",22)]],
 JP:[1,[bg("white"),P("circle","red",150,100,58)]],
 FR:[1,tri3("blue","white","red")],
 IT:[1,tri3("green","white","red")],
 DE:[1,hor3("black","red","yellow")],
 NL:[1,hor3("red","white","blue")],
 PL:[1,[H("white",50,100),H("red",150,100)]],
 UA:[1,[H("lblue",50,100),H("yellow",150,100)]],
 CH:[1,[bg("red"),P("plus","white",150,100,62)]],
 IE:[2,tri3("green","white","orange")],
 BE:[2,tri3("black","yellow","red")],
 RU:[2,hor3("white","blue","red")],
 EE:[2,hor3("lblue","black","white")],
 LT:[2,hor3("yellow","green","red")],
 AT:[2,[bg("white"),H("red",33.3,66.7),H("red",166.7,66.7)]],
 TH:[2,[bg("white"),H("red",16.7,33.3),H("red",183.3,33.3),H("navy",100,66.7)]],
 SO:[2,[bg("lblue"),P("star","white",150,100,55)]],
 VN:[2,[bg("red"),P("star","yellow",150,100,62)]],
 MA:[2,[bg("red"),P("penta","green",150,100,48)]],
 BD:[2,[bg("dgreen"),P("circle","red",135,100,60)]],
 CL:[2,[H("white",50,100),H("red",150,100),P("rect","blue",50,50,100,100),P("star","white",50,50,30)]],
 GH:[2,[...hor3("red","yellow","green"),P("star","black",150,100,34)]],
 CM:[2,[...tri3("green","red","yellow"),P("star","yellow",150,100,30)]],
 SN:[2,[...tri3("green","yellow","red"),P("star","green",150,100,30)]],
 TR:[2,[bg("red"),P("crescent","white",112,100,50),P("star","white",176,100,26)]],
 PK:[2,[bg("dgreen"),V("white",37.5,75),P("crescent","white",182,108,50),P("star","white",216,68,20)]],
 CA:[2,[bg("white"),V("red",37.5,75),V("red",262.5,75),P("maple","red",150,100,66)]],
 IL:[2,[bg("white"),H("blue",36,28),H("blue",164,28),P("david","blue",150,100,40)]],
 CZ:[2,[H("white",50,100),H("red",150,100),P("tri","blue",75,100,150)]],
 CO:[2,[H("yellow",50,100),H("blue",125,50),H("red",175,50)]],
 AR:[2,[...hor3("lblue","white","lblue"),P("sun","yellow",150,100,28)]],
 JM:[2,[bg("green"),P("tri","black",50,100,100),P("trir","black",250,100,100),P("salt","yellow",150,100,30)]],
 PW:[3,[bg("lblue"),P("circle","yellow",135,100,56)]],
 NE:[3,[...hor3("orange","white","green"),P("circle","orange",150,100,28)]],
 LA:[3,[H("red",25,50),H("navy",100,100),H("red",175,50),P("circle","white",150,100,40)]],
 TN:[3,[bg("red"),P("circle","white",150,100,52),P("crescent","red",146,100,38),P("star","red",163,100,20)]],
 DZ:[3,[V("green",75,150),V("white",225,150),P("crescent","red",142,100,48),P("star","red",172,100,24)]],
 PA:[3,[bg("white"),P("rect","red",225,50,150,100),P("rect","blue",75,150,150,100),P("star","blue",75,50,26),P("star","red",225,150,26)]],
 CU:[3,[bg("blue"),H("white",60,40),H("white",140,40),P("tri","red",87,100,174),P("star","white",55,100,28)]],
};
const starPts=(r,n=5,ri=.382)=>Array.from({length:n*2},(_,i)=>{const a=-Math.PI/2+i*Math.PI/n,q=i%2?r*ri:r;return (q*Math.cos(a)).toFixed(1)+","+(q*Math.sin(a)).toFixed(1)}).join(" ");
const MAPLE="0,-100 18,-64 38,-74 29,-22 55,-48 62,-31 92,-37 81,-1 95,8 45,48 52,66 5,58 7,100 -7,100 -5,58 -52,66 -45,48 -95,8 -81,-1 -92,-37 -62,-31 -55,-48 -29,-22 -38,-74 -18,-64";
function shape(p){
  const {t,col:c,x,y,a,b}=p;
  const poly=pts=>`<polygon points="${pts}" fill="${c}" transform="translate(${x} ${y})"/>`;
  switch(t){
    case "bg": return `<rect width="300" height="200" fill="${c}"/>`;
    case "h": return `<rect x="0" y="${y-a/2}" width="300" height="${a}" fill="${c}"/>`;
    case "v": return `<rect x="${x-a/2}" y="0" width="${a}" height="200" fill="${c}"/>`;
    case "cross": return `<path d="M${x-a/2} 0h${a}v200h${-a}zM0 ${y-a/2}h300v${a}H0z" fill="${c}"/>`;
    case "salt": return `<path d="M${x-150} ${y-100}L${x+150} ${y+100}M${x+150} ${y-100}L${x-150} ${y+100}" stroke="${c}" stroke-width="${a}"/>`;
    case "tri": return poly(`${-a/2},-100 ${a/2},0 ${-a/2},100`);
    case "trir": return poly(`${a/2},-100 ${-a/2},0 ${a/2},100`);
    case "rect": return `<rect x="${x-a/2}" y="${y-b/2}" width="${a}" height="${b}" fill="${c}"/>`;
    case "circle": return `<circle cx="${x}" cy="${y}" r="${a}" fill="${c}"/>`;
    case "star": return poly(starPts(a));
    case "penta": {const s=starPts(a).split(" ").filter((_,i)=>i%2===0);return `<polygon points="${[0,2,4,1,3].map(i=>s[i]).join(" ")}" fill="none" stroke="${c}" stroke-width="${a*.09}" transform="translate(${x} ${y})"/>`;}
    case "david": {const tr=s=>`0,${-a*s} ${a*.866},${a*.5*s} ${-a*.866},${a*.5*s}`;return `<g fill="none" stroke="${c}" stroke-width="${a*.14}" transform="translate(${x} ${y})"><polygon points="${tr(1)}"/><polygon points="${tr(-1)}"/></g>`;}
    case "plus": {const w=a*.62/2;return `<path d="M${x-w} ${y-a}h${w*2}v${a-w}h${a-w}v${w*2}h${-(a-w)}v${a-w}h${-w*2}v${-(a-w)}h${-(a-w)}v${-w*2}h${a-w}z" fill="${c}"/>`;}
    case "crescent": return `<path d="M${x+a*.62} ${y-a*.78}A${a} ${a} 0 1 0 ${x+a*.62} ${y+a*.78}A${a*.8} ${a*.8} 0 1 1 ${x+a*.62} ${y-a*.78}z" fill="${c}"/>`;
    case "maple": return `<polygon points="${MAPLE}" fill="${c}" transform="translate(${x} ${y}) scale(${a/100})"/>`;
    case "sun": return poly(starPts(a,16,.55))+`<circle cx="${x}" cy="${y}" r="${a*.55}" fill="${c}"/>`;
  }
}
const Z={bg:0,h:1,v:1,tri:3,trir:3,rect:3,salt:2,cross:2};
const zOf=p=>Z[p.t]??4;
const layered=l=>[...l].sort((p,q)=>zOf(p)-zOf(q)||(p.t==="circle"?-1:q.t==="circle"?1:q.a-p.a));
const keyOf=p=>[p.t,p.col,p.a,p.b].join("|");
const WIDE={bg:1,h:1,v:1,cross:1,salt:1,tri:1,trir:1};
function thumb(p){
  if(WIDE[p.t]){const q={...p};if(p.t==="h")q.y=100;if(p.t==="v")q.x=150;if(p.t==="cross")q.x=p.x<140?110:150;
    if(p.t==="tri")q.x=p.a/2;if(p.t==="trir")q.x=300-p.a/2;return `<svg viewBox="0 0 300 200">${shape(q)}</svg>`;}
  const r=p.t==="rect"?Math.max(p.a*2/3,p.b)/2:p.a;
  const w=Math.max(r*2.3,90);
  return `<svg viewBox="${-w*.75} ${-w/2} ${w*1.5} ${w}">${shape({...p,x:0,y:0})}</svg>`;
}
function distractors(parts){
  const have=new Set(parts.map(keyOf)),out=[];
  const cols=[...new Set(parts.map(p=>p.col))];
  const alt=shuffle(["red","white","blue","yellow","green","black","orange"].map(n=>K[n]).filter(c=>!cols.includes(c)));
  const add=p=>{if(!have.has(keyOf(p))){have.add(keyOf(p));out.push(p);}};
  shuffle(parts).slice(0,2).forEach((p,i)=>add({...p,col:alt[i]}));
  const syms=["star","circle","crescent","maple"].filter(t=>!parts.some(p=>p.t===t));
  const col=shuffle(parts)[0].col===parts[0].col&&parts.length>1?parts[parts.length-1].col:alt[0];
  add({t:shuffle(syms)[0],col,x:150,y:100,a:36,b:0});
  return out;
}
const SNAP={x:[50,75,100,150,200,225,250],y:[16.7,25,33.3,36,50,60,66.7,100,125,133.3,140,150,164,166.7,175,183.3]};
const near=(v,list,d)=>{const best=list.reduce((m,s)=>Math.abs(s-v)<Math.abs(m-v)?s:m,list[0]);return Math.abs(best-v)<=d?best:v;};
function place(p,x,y){
  const q={...p,x,y};
  if(p.t==="bg"){q.x=150;q.y=100;}
  else if(p.t==="h"){q.x=150;q.y=near(y,SNAP.y,9);}
  else if(p.t==="v"){q.y=100;q.x=near(x,SNAP.x,12);}
  else if(p.t==="tri"){q.x=p.a/2;q.y=100;}
  else if(p.t==="trir"){q.x=300-p.a/2;q.y=100;}
  else if(p.t==="salt"){q.x=150;q.y=100;}
  else if(p.t==="rect"){q.x=near(x,[p.a/2,150,300-p.a/2],40);q.y=near(y,[p.b/2,100,200-p.b/2],40);}
  else {q.x=near(x,[150],6);q.y=near(y,[100],7);}
  return q;
}
const tolerance=p=>p.t==="h"||p.t==="v"?12:p.t==="rect"?20:p.t==="cross"?16:22;
/* Hver riktig del må finnes (riktig form, farge og sted), og ingenting annet. */
function grade(parts,placed){
  const free=[...placed];let ok=0,close=0;
  parts.forEach(p=>{
    let bi=-1,bd=1e9;
    free.forEach((q,i)=>{if(keyOf(q)!==keyOf(p))return;const d=Math.hypot(q.x-p.x,q.y-p.y);if(d<bd){bd=d;bi=i;}});
    if(bi>=0){if(bd<=tolerance(p))ok++;else close++;free.splice(bi,1);}
  });
  return {ok,close,extra:free.length,perfect:ok===parts.length&&!free.length};
}

function build(){
  const list=sample(Object.keys(RECIPES).filter(c=>RECIPES[c][0]<=level),5);let i=0,got=0;const missed=[];
  header("Bygg flagget");
  (function next(){
    if(i>=list.length) return finish("build","Bygg flagget",got,list.length,missed,build);
    const c=list[i],parts=RECIPES[c][1];
    const seen=new Set(),tray=shuffle([...parts,...distractors(parts)].filter(p=>!seen.has(keyOf(p))&&seen.add(keyOf(p))));
    let placed=[],done=false;
    app.innerHTML=`<div class="country">${C[c].n}</div><svg id="board" viewBox="0 0 300 200"></svg>
      <div class="msg">Dra delene inn på flagget</div>
      <div class="tray">${tray.map((p,j)=>`<div class="piece" data-i="${j}">${thumb(p)}</div>`).join("")}</div>
      <div class="row"><button class="big alt" id="clear">Tøm</button><button class="big" id="check">Sjekk</button></div>`;
    setScore(`${i+1}/${list.length} · ${got} riktige`);
    const board=$("#board");
    const draw=()=>board.innerHTML=layered(placed).map(shape).join("");
    const toSvg=(x,y)=>{const r=board.getBoundingClientRect();return {x:(x-r.left)/r.width*300,y:(y-r.top)/r.height*200,in:x>=r.left-6&&x<=r.right+6&&y>=r.top-6&&y<=r.bottom+6};};
    const drop=(p,x,y)=>{
      const s=toSvg(x,y);if(!s.in||done)return;
      const q=place(p,Math.max(0,Math.min(300,s.x)),Math.max(0,Math.min(200,s.y)));
      placed=placed.filter(o=>!(q.t==="bg"&&o.t==="bg"));placed.push(q);draw();
    };
    app.querySelectorAll(".piece").forEach(el=>{
      const p=tray[+el.dataset.i];
      draggable(el,{
        ghost:()=>{const g=document.createElement("div"),w=board.getBoundingClientRect().width;g.className="drag";
          if(WIDE[p.t]){g.style.width="90px";g.innerHTML=thumb(p);}
          else{const r=p.t==="rect"?Math.max(p.a,p.b)/2:p.a;g.style.width=g.style.height=(2.2*r*w/300)+"px";g.innerHTML=`<svg viewBox="${-1.1*r} ${-1.1*r} ${2.2*r} ${2.2*r}" width="100%">${shape({...p,x:0,y:0})}</svg>`;}
          return g;},
        onDrop:(x,y)=>drop(p,x,y),
        onTap:()=>{if(p.t==="bg"){const r=board.getBoundingClientRect();drop(p,r.left+r.width/2,r.top+r.height/2);}else $(".msg").textContent="Hold og dra delen inn på flagget";}});
    });
    /* flytte eller fjerne en del som allerede ligger på flagget */
    board.onpointerdown=e=>{
      if(done||!placed.length)return;e.preventDefault();
      const s=toSvg(e.clientX,e.clientY);
      const hit=layered(placed).reverse().find(q=>{
        if(q.t==="bg")return true;
        if(q.t==="h")return Math.abs(s.y-q.y)<=q.a/2;
        if(q.t==="v")return Math.abs(s.x-q.x)<=q.a/2;
        if(q.t==="cross")return Math.abs(s.x-q.x)<=q.a/2+4||Math.abs(s.y-q.y)<=q.a/2+4;
        if(q.t==="rect")return Math.abs(s.x-q.x)<=q.a/2&&Math.abs(s.y-q.y)<=q.b/2;
        if(q.t==="tri")return s.x<q.a*(1-Math.abs(s.y-100)/100);
        if(q.t==="trir")return 300-s.x<q.a*(1-Math.abs(s.y-100)/100);
        if(q.t==="salt")return Math.abs(Math.abs(s.y-100)-Math.abs(s.x-150)*2/3)<=q.a*.7;
        return Math.hypot(s.x-q.x,s.y-q.y)<=q.a;});
      if(!hit)return;
      board.setPointerCapture(e.pointerId);
      const dx=hit.x-s.x,dy=hit.y-s.y;let cur=hit,moved=false;
      board.onpointermove=ev=>{
        const t=toSvg(ev.clientX,ev.clientY);
        if(!moved&&Math.hypot(t.x-s.x,t.y-s.y)<4)return;moved=true;
        const q=place(hit,t.x+dx,t.y+dy);placed[placed.indexOf(cur)]=q;cur=q;draw();
        board.style.opacity=t.in?1:.5;
      };
      board.onpointerup=board.onpointercancel=ev=>{
        board.onpointermove=board.onpointerup=board.onpointercancel=null;board.style.opacity=1;
        if(!toSvg(ev.clientX,ev.clientY).in){placed.splice(placed.indexOf(cur),1);draw();}
      };
    };
    $("#clear").onclick=()=>{if(!done){placed=[];draw();}};
    $("#check").onclick=()=>{
      if(done){i++;return next();}
      if(!placed.length){$(".msg").textContent="Legg inn minst én del først";return;}
      done=true;const g=grade(parts,placed);
      if(g.perfect)got++;else missed.push(c);
      const why=[g.ok+" av "+parts.length+" deler riktig"];
      if(g.close)why.push(g.close+" på feil plass");
      if(g.extra)why.push(g.extra+" som ikke hører hjemme");
      $(".msg").textContent=g.perfect?"Helt riktig! 🎉":why.join(" · ");
      $(".tray").outerHTML=`<div class="facit"><span>Fasit:</span>${flagImg(c)}</div>`;
      $("#clear").style.display="none";
      $("#check").textContent=i+1<list.length?"Neste flagg":"Se resultat";
      setScore(`${i+1}/${list.length} · ${got} riktige`);
    };
  })();
}

/* ---------- 4: kart ---------- */
/* vindu: lengdegrad vest, breddegrad nord, lengdegrad øst, breddegrad sør; midtbredde */
const VIEW={eu:[-32,71,45,34,52],as:[26,56,147,-11,28],af:[-27,38,72,-50,0],na:[-135,76,-20,7,40],sa:[-83,14,-33,-57,15],oc:[110,22,235,-48,15],world:[-170,80,190,-84,0]};
function mapGame(){
  const inRegion=c=>C[c]&&(region==="world"||C[c].k===region);
  let cand=pool().filter(inRegion);
  if(cand.length<6) cand=Object.keys(C).filter(inRegion);
  const list=sample(cand,10);let i=0,got=0;const missed=[];
  const title="Kart: "+REGIONS[region];
  header(title);
  app.innerHTML=`<div class="flagbar"><img class="flagimg" id="qf" alt="" draggable="false"><div class="msg"></div><button id="hint">Hint</button></div>
    <div class="mapwrap"><svg preserveAspectRatio="xMidYMid meet"><g></g></svg><div class="zoom"><button data-z="0.6">+</button><button data-z="1.67">−</button></div></div>
    <button class="big" id="next" style="visibility:hidden">Neste</button>`;
  const svg=$(".mapwrap svg"),g=$("g",svg);
  const [w,n,e,s,lat]=VIEW[region],k=region==="world"?.85:Math.cos(lat*Math.PI/180);
  g.setAttribute("transform",`scale(${k} 1)`);
  const lon=x=>region==="oc"&&x<-100?x+360:x;
  const dots=Object.keys(MAP).filter(c=>MAP[c].s<(region==="world"?2.5:1.6));
  g.innerHTML=`<path class="land" d="${LAND}"/>`+Object.entries(MAP).filter(([,m])=>m.d).sort((a,b)=>(a[1].over||0)-(b[1].over||0)).map(([c,m])=>`<path class="${inRegion(c)?"cty":"land"}" data-c="${c}" d="${m.d}"/>`).join("")
    +dots.filter(inRegion).map(c=>`<ellipse class="dot" data-c="${c}" cx="${lon(MAP[c].c[0])}" cy="${MAP[c].c[1]}"/>`).join("");
  const home_={x:w*k,y:-n,w:(e-w)*k,h:n-s};let vb={...home_},done=false;
  if(region==="world"){const r=svg.getBoundingClientRect(),nw=Math.min(home_.w,home_.h*r.width/r.height*1.3);home_.x+=(home_.w-nw)*.5;home_.w=nw;vb={...home_};}
  const apply=()=>{
    svg.setAttribute("viewBox",`${vb.x} ${vb.y} ${vb.w} ${vb.h}`);
    const r=svg.getBoundingClientRect(),unit=Math.max(vb.w/r.width,vb.h/r.height);
    g.querySelectorAll("ellipse").forEach(d=>{const q=(region==="world"?3.2:5.5)*unit;d.setAttribute("rx",q/k);d.setAttribute("ry",q);});
  };
  const pt=(x,y,box=vb)=>{const r=svg.getBoundingClientRect(),u=Math.max(box.w/r.width,box.h/r.height);
    return {x:box.x+box.w/2+(x-r.left-r.width/2)*u,y:box.y+box.h/2+(y-r.top-r.height/2)*u,u};};
  function zoom(f,cx=vb.x+vb.w/2,cy=vb.y+vb.h/2){
    const nw=Math.max(home_.w/30,Math.min(Math.max(home_.w*1.6,360*k),vb.w*f));f=nw/vb.w;
    vb={x:cx-(cx-vb.x)*f,y:cy-(cy-vb.y)*f,w:nw,h:vb.h*f};apply();
  }
  app.querySelector(".zoom").onclick=ev=>{const f=ev.target.dataset.z;if(f)zoom(+f);};
  const touches=new Map();let moved=0,multi=false;
  svg.onpointerdown=ev=>{if(!touches.size){moved=0;multi=false;}touches.set(ev.pointerId,{x:ev.clientX,y:ev.clientY});svg.setPointerCapture(ev.pointerId);if(touches.size>1)multi=true;};
  svg.onpointermove=ev=>{
    const prev=touches.get(ev.pointerId);if(!prev)return;
    const now={x:ev.clientX,y:ev.clientY};
    if(touches.size===1){
      moved+=Math.hypot(now.x-prev.x,now.y-prev.y);
      if(moved>8){const u=pt(0,0).u;vb.x-=(now.x-prev.x)*u;vb.y-=(now.y-prev.y)*u;apply();}
    }else{
      const other=[...touches].find(([id])=>id!==ev.pointerId)[1];
      const d0=Math.hypot(prev.x-other.x,prev.y-other.y),d1=Math.hypot(now.x-other.x,now.y-other.y);
      const m=pt((now.x+other.x)/2,(now.y+other.y)/2);
      const u=pt(0,0).u;vb.x-=(now.x-prev.x)/2*u;vb.y-=(now.y-prev.y)/2*u;
      if(d0>0&&d1>0)zoom(d0/d1,m.x,m.y);else apply();
    }
    touches.set(ev.pointerId,now);
  };
  svg.onpointerup=ev=>{touches.delete(ev.pointerId);if(!multi&&moved<=8)pick(ev.clientX,ev.clientY);};
  svg.onpointercancel=ev=>touches.delete(ev.pointerId);
  svg.onwheel=ev=>{ev.preventDefault();const m=pt(ev.clientX,ev.clientY);zoom(ev.deltaY>0?1.15:.87,m.x,m.y);};
  /* velg landet under fingeren; små land får litt slingringsmonn */
  function find(x,y){
    let best=null,bd=18;
    g.querySelectorAll("ellipse").forEach(d=>{const r=d.getBoundingClientRect(),q=Math.hypot(x-r.x-r.width/2,y-r.y-r.height/2);if(q<bd){bd=q;best=d.dataset.c;}});
    const at=(a,b)=>document.elementFromPoint(a,b)?.closest?.(".cty[data-c]")?.dataset.c;
    if(at(x,y)&&!(best&&bd<9)) return at(x,y);
    if(best) return best;
    for(const [a,b] of [[0,-10],[10,0],[0,10],[-10,0]]){const c=at(x+a,y+b);if(c)return c;}
  }
  const mark=(c,cls)=>g.querySelectorAll(`[data-c="${c}"]`).forEach(el=>{el.classList.add(cls);el.parentNode.appendChild(el);});
  function pick(x,y){
    if(done)return;const chosen=find(x,y);if(!chosen)return;
    const c=list[i];done=true;
    if(chosen===c||PARENT[chosen]===c||twin(chosen,c)){got++;mark(c,"ok");$(".msg").textContent="Riktig! "+C[c].n;}
    else{
      missed.push(c);mark(chosen,"bad");mark(c,"ok");
      /* et land med regioner oppå: marker regionene også */
      for(const k in PARENT) if(PARENT[k]===c) mark(k,"ok");
      $(".msg").textContent=`Det var ${C[chosen].n}. ${C[c].n} er grønt.`;
      /* sørg for at fasiten er synlig */
      const [cx,cy]=MAP[c].c,px=lon(cx)*k;
      if(px<vb.x||px>vb.x+vb.w||cy<vb.y||cy>vb.y+vb.h){vb.x=px-vb.w/2;vb.y=cy-vb.h/2;apply();}
    }
    setScore(`${i+1}/${list.length} · ${got} riktige`);
    $("#next").style.visibility="visible";
    $("#next").textContent=i+1<list.length?"Neste":"Se resultat";
  }
  const qf=$("#qf");
  draggable(qf,{ghost:()=>{const d=document.createElement("div");d.className="ghost flag";d.style.transform="translate(-50%,-100%)";d.innerHTML=flagImg(list[i]);return d;},
    onDrop:(x,y)=>pick(x,y-6)});
  function show(){
    done=false;vb={...home_};apply();
    g.querySelectorAll(".ok,.bad").forEach(el=>el.classList.remove("ok","bad"));
    for(const k in MAP) if(MAP[k].over) g.querySelectorAll(`[data-c="${k}"]`).forEach(el=>g.appendChild(el));
    g.querySelectorAll("ellipse").forEach(el=>g.appendChild(el));
    qf.src=flagURL(list[i]);$(".msg").textContent="Trykk på landet";
    $("#next").style.visibility="hidden";$("#hint").style.display="";
    setScore(`${i+1}/${list.length} · ${got} riktige`);
  }
  $("#hint").onclick=()=>{if(!done){$(".msg").textContent=C[list[i]].n;$("#hint").style.display="none";}};
  $("#next").onclick=()=>{i++;if(i>=list.length)finish("map",title,got,list.length,missed,mapGame);else show();};
  show();
}
home();
