"use strict";
const el=id=>document.getElementById(id);
const state={mode:"house",r:4,s:6};
const initial=new URLSearchParams(location.hash.slice(1));
const requested=(initial.get("seat")||"").match(/^([A-I])(0[1-9]|1[0-2])$/i);
if(requested){state.r=requested[1].toUpperCase().charCodeAt(0)-65;state.s=Number(requested[2])-1;state.mode="seat"}
const theatre=new Theatre(el("room"),el("basic"),(r,s)=>choose("seat",r,s,true));
const modeTitles={house:"House view",map:"Auditorium cutaway",seat:"Eye level"};
const choices=[];
function makeControls(){
  for(let s=0;s<Hall.seats;s++)el("number").add(new Option(String(s+1).padStart(2,"0"),String(s)));
  for(let r=0;r<Hall.rows;r++){
    const code=String.fromCharCode(65+r),tier=Hall.tiers[Math.floor(r/3)];
    el("row").add(new Option(code+" · "+tier.name,String(r)));
    const line=document.createElement("div");line.className="maprow";line.style.setProperty("--seat",tier.color);
    const lead=document.createElement("span");lead.textContent=code;line.append(lead);
    for(let s=0;s<Hall.seats;s++){
      const b=document.createElement("button"),seat=Hall.label(r,s);
      b.type="button";b.dataset.r=r;b.dataset.s=s;b.title=seat+" · "+tier.name;b.setAttribute("aria-label","View from seat "+seat);
      b.setAttribute("aria-pressed","false");b.tabIndex=-1;line.append(b);choices.push(b);
    }el("mapRows").append(line);
  }
}
function choose(mode,r=state.r,s=state.s,animate=true){
  if(!Object.hasOwn(modeTitles,mode)||!Number.isInteger(r)||!Number.isInteger(s)||r<0||r>=Hall.rows||s<0||s>=Hall.seats)return;
  const old=choices[Hall.id(state.r,state.s)-1];old.setAttribute("aria-pressed","false");old.tabIndex=-1;
  Object.assign(state,{mode,r,s});const b=choices[Hall.id(r,s)-1];b.tabIndex=0;b.setAttribute("aria-pressed","true");
  const name=Hall.label(r,s),tier=Hall.tiers[Math.floor(r/3)],m=Hall.measurements(r,s);
  el("row").value=String(r);el("number").value=String(s);
  el("seatName").textContent=name;el("tierName").textContent=tier.name;el("price").textContent="₹"+tier.price+" · demo";
  el("viewLabel").textContent=mode==="seat"?name+" · Eye level":modeTitles[mode];
  el("enter").textContent=mode==="seat"?"Return to house view":"View from "+name;
  el("measureSeat").textContent="Seat "+name;el("distance").textContent=m.distance.toFixed(1)+" m";
  el("coverage").textContent=m.width.toFixed(1)+"°";el("angle").textContent=Math.abs(m.side).toFixed(1)+"° "+(m.side<0?"left":"right");
  document.querySelectorAll("[data-mode]").forEach(btn=>btn.setAttribute("aria-pressed",String(btn.dataset.mode===mode)));
  el("status").textContent=(mode==="seat"?"Viewing from seat ":"Selected seat ")+name+", "+tier.name;
  theatre.select(mode,r,s,animate);
}
makeControls();choose(state.mode,state.r,state.s,false);theatre.load(document.body.dataset.art);
el("row").addEventListener("change",e=>choose("seat",Number(e.target.value),state.s));
el("number").addEventListener("change",e=>choose("seat",state.r,Number(e.target.value)));
function revealViewer(){
  if(matchMedia("(max-width:680px)").matches&&el("viewer").getBoundingClientRect().top<0)
    el("viewer").scrollIntoView({block:"start",behavior:theatre.reduced.matches?"instant":"smooth"});
}
el("mapRows").addEventListener("click",e=>{const b=e.target.closest("button");if(b){choose("seat",Number(b.dataset.r),Number(b.dataset.s));revealViewer()}});
el("mapRows").addEventListener("keydown",e=>{
  if(!e.target.closest("button")||!["ArrowLeft","ArrowRight","ArrowUp","ArrowDown","Home","End"].includes(e.key))return;
  e.preventDefault();let {r,s}=state;
  if(e.key==="ArrowLeft")s--;if(e.key==="ArrowRight")s++;if(e.key==="ArrowUp")r--;if(e.key==="ArrowDown")r++;
  if(e.key==="Home")s=0;if(e.key==="End")s=11;r=clamp(r,0,8);s=clamp(s,0,11);
  choose("seat",r,s);choices[Hall.id(r,s)-1].focus({preventScroll:true});
});
document.querySelectorAll("[data-mode]").forEach(b=>b.addEventListener("click",()=>choose(b.dataset.mode)));
el("enter").addEventListener("click",()=>{choose(state.mode==="seat"?"house":"seat");revealViewer()});
el("recenter").addEventListener("click",()=>theatre.center());
function fullscreenLabel(){const active=document.fullscreenElement===el("viewer")||el("viewer").classList.contains("full");el("expand").setAttribute("aria-label",active?"Exit expanded view":"Expand auditorium");el("expand").title=active?"Exit expanded view":"Expand auditorium"}
el("expand").addEventListener("click",async()=>{
  const v=el("viewer");
  if(document.fullscreenElement===v)await document.exitFullscreen();
  else if(v.classList.contains("full"))v.classList.remove("full");
  else{try{await v.requestFullscreen()}catch{v.classList.add("full")}}
  fullscreenLabel();
});
document.addEventListener("fullscreenchange",fullscreenLabel);
document.addEventListener("keydown",e=>{if(e.key==="Escape"){el("viewer").classList.remove("full");fullscreenLabel()}});
