/* QR Hotel Connect live preview. Sample data only.
   The laptop (reception) holds the state. A phone that scans the QR joins it over PeerJS:
   the phone sends actions, the laptop applies them and sends the new state back. */
const HOTEL="Demo Grand Hotel", GUEST="Aarav Sharma", ROOM="204";
const MENU=[["Masala Chai",60,"chai"],["Veg Sandwich",180,"sandwich"],["Paneer Butter Masala",320,"paneer"],["Butter Naan",70,"naan"],["Gulab Jamun",120,"jamun"]];
const SERVICES=[["Housekeeping","broom"],["Laundry","shirt"],["Maintenance","wrench"],["Something else","more"]];
const NAV=[["dash","Dashboard","grid"],["stays","Guest Stays","bed"],["chat","Messages","chat"],["req","Service Requests","bell"],["food","Food Orders","food"],["hist","Call History","phone"]];
const REQ=["New","Accepted","Completed"], FOOD=["Received","Preparing","Delivered"];
const ICON={
  grid:"M4 4h7v7H4zM13 4h7v7h-7zM4 13h7v7H4zM13 13h7v7h-7z",bed:"M3 18V6M3 14h18v4M21 14v-2a3 3 0 0 0-3-3h-7v5M7 11.5h.01",
  chat:"M4 5h16v11H9l-5 4z",bell:"M6 16v-5a6 6 0 0 1 12 0v5l2 2H4zM10 21h4",food:"M7 3v8M4 3v5a3 3 0 0 0 6 0V3M7 11v10M18 3c-3 2-3 8 0 10v8",
  phone:"M5 4h4l2 5-3 2a12 12 0 0 0 5 5l2-3 5 2v4a2 2 0 0 1-2 2A16 16 0 0 1 3 6a2 2 0 0 1 2-2z",home:"M4 11l8-7 8 7v9h-5v-6H9v6H4z",
  broom:"M19 3l-7 7M8 9l7 7-3 5H4l1-7z",shirt:"M8 4l4 3 4-3 5 4-3 4-1-1v10H7V11l-1 1-3-4z",wrench:"M14 7a4 4 0 0 0 5 5l-8 8a2.8 2.8 0 0 1-4-4l8-8M14 7a4 4 0 0 1 6-4l-3 3 1 2",more:"M6 12h.01M12 12h.01M18 12h.01"};
const icon=n=>`<svg class="i" viewBox="0 0 24 24" aria-hidden="true"><path d="${ICON[n]}"/></svg>`;

const esc=s=>String(s).replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
const btn=(act,label,cls="",arg="")=>`<button type="button" class="${cls}" data-act="${act}" data-arg="${esc(arg)}">${label}</button>`;
const pill=(list,i)=>`<span class="pill ${i===list.length-1?"done":i?"info":""}">${list[i]}</span>`;

const session=new URLSearchParams(location.search).get("s");
const isPhone=!!session;
const fresh=()=>({out:false,call:null,chat:[],unreadG:0,unreadD:0,req:[],orders:[],history:[]});
let S=fresh();                       // shared: reception owns it
let ui={tab:"home",cart:{},dg:"",dd:""}; // this screen only
let page="dash", started=false, localPhone=false, guests=[], peer=null, host=null, link="connecting";
let saved=null; try{saved=JSON.parse(sessionStorage.getItem("qrc-preview"))}catch(e){}
if(!isPhone&&saved){S=saved.S;started=saved.started;}
const newId=()=>"eazenet-qrc-"+Array.from(crypto.getRandomValues(new Uint8Array(8)),b=>b.toString(16).padStart(2,"0")).join("");
let hostId=saved?.id||newId(), ended=false;

const elapsed=()=>Math.floor((Date.now()-S.call.since)/1000);
const clock=()=>Math.floor(elapsed()/60)+":"+String(elapsed()%60).padStart(2,"0");
const total=()=>Object.entries(ui.cart).reduce((t,[i,q])=>t+MENU[i][1]*q,0);

/* ---------- actions on the shared state (reception side) ---------- */
const endCall=()=>{if(!S.call)return;S.history.unshift(S.call.state==="active"?"Answered · "+clock():"Not answered");S.call=null;};
const ACT={
  call(){if(!S.call&&!S.out){S.call={from:"guest",state:"ringing"};notify("Incoming call · Room "+ROOM);}},
  deskcall(){if(!S.call&&!S.out)S.call={from:"desk",state:"ringing"};},
  answer(){if(S.call){S.call.state="active";S.call.since=Date.now();}},
  hangup:endCall,
  request(a){if(!S.out&&SERVICES.some(s=>s[0]===a)){S.req.unshift({type:a,s:0});notify("New request · "+a);}},
  order(cart){
    if(S.out||!cart)return;
    const lines=Object.entries(cart).filter(([i,q])=>MENU[i]&&Number.isInteger(q)&&q>0&&q<100);
    if(!lines.length)return;
    S.orders.unshift({s:0,total:lines.reduce((t,[i,q])=>t+MENU[i][1]*q,0),items:lines.map(([i,q])=>q+" × "+MENU[i][0]).join(", ")});
    notify("New food order · Room "+ROOM);
  },
  chat(m){const text=String(m?.text||"").trim().slice(0,200),from=m?.from==="desk"?"desk":"guest";if(!text||S.out)return;
    S.chat.push({from,text});if(from==="guest"){S.unreadD++;notify("New message · Room "+ROOM);}else S.unreadG++;},
  readG(){S.unreadG=0;},
  reqnext(a){if(S.req[a]&&S.req[a].s<2)S.req[a].s++;},
  foodnext(a){if(S.orders[a]&&S.orders[a].s<2)S.orders[a].s++;},
  checkout(){endCall();S.out=true;}
};
const GUEST_ACTS=["call","answer","hangup","request","order","chat","readG"];
function apply(act,arg){ACT[act](arg);sync();render();}
/* guest actions go to reception when this is the phone */
function send(act,arg){if(isPhone){if(host?.open)host.send({act,arg});else toast("Not connected to reception");}else apply(act,arg);}
function snapshot(){return{S,elapsed:S.call?.state==="active"?Date.now()-S.call.since:0};}
function sync(){
  if(isPhone)return;
  guests.forEach(c=>c.open&&c.send(snapshot()));
  try{sessionStorage.setItem("qrc-preview",JSON.stringify({S,started,id:hostId}))}catch(e){}
}

/* ---------- connection ---------- */
function startHost(){
  if(!window.Peer){link="failed";return;}
  const p=peer=new Peer(hostId,window.PEER_OPTS||{});
  p.on("open",()=>{if(peer===p){link="ready";render();}});
  p.on("connection",c=>{
    c.on("open",()=>{if(peer!==p)return;guests.push(c);started=true;localPhone=false;c.send(snapshot());sync();toast("Guest phone connected");render();});
    c.on("data",d=>{if(peer!==p||!guests.includes(c)||!d||!GUEST_ACTS.includes(d.act))return;
      apply(d.act,d.act==="chat"?{from:"guest",text:d.arg?.text}:d.arg);});
    c.on("close",()=>{if(peer===p){guests=guests.filter(g=>g!==c);render();}});
  });
  p.on("disconnected",()=>setTimeout(()=>peer===p&&!p.destroyed&&p.reconnect(),2000));
  p.on("error",e=>{if(peer!==p)return;if(e.type==="unavailable-id")setTimeout(()=>location.reload(),3000);else if(!guests.length&&link!=="ready"){link="failed";render();}});
}
/* end this session: disconnect phones, clear everything, show a new QR code */
function restart(){
  const old=peer;
  guests.forEach(c=>c.open&&c.send({ended:true}));
  guests=[];peer=null;link="connecting";
  setTimeout(()=>old?.destroy(),500); // give the goodbye message time to leave
  S=fresh();ui={tab:"home",cart:{},dg:"",dd:""};page="dash";started=false;localPhone=false;
  hostId=newId();startHost();sync();
}
let retry=null;
function again(){if(ended)return;link="connecting";render();clearTimeout(retry);retry=setTimeout(join,3000);}
function join(){
  if(ended)return;
  if(!window.Peer){link="failed";render();return;}
  peer?.destroy();
  const p=peer=new Peer(window.PEER_OPTS||{});
  p.on("open",()=>{
    const c=host=p.connect(session,{reliable:true});
    c.on("open",()=>{link="ready";render();});
    c.on("data",d=>{if(d.ended){ended=true;clearTimeout(retry);setTimeout(()=>p.destroy(),0);render();return;}S=d.S;if(S.call?.state==="active")S.call.since=Date.now()-d.elapsed;render();});
    c.on("close",()=>{if(peer===p)again();});
  });
  p.on("error",()=>{if(peer===p)again();});
}

/* ---------- notifications ---------- */
let toastTimer, audio;
function toast(t){const el=document.getElementById("toast");el.textContent=t;el.classList.add("show");clearTimeout(toastTimer);toastTimer=setTimeout(()=>el.classList.remove("show"),2600);}
function notify(t){
  if(isPhone)return;toast(t);
  if(!audio)return;
  const o=audio.createOscillator(),g=audio.createGain();o.frequency.value=880;g.gain.setValueAtTime(.08,audio.currentTime);g.gain.exponentialRampToValueAtTime(.001,audio.currentTime+.4);
  o.connect(g).connect(audio.destination);o.start();o.stop(audio.currentTime+.4);
}

/* ---------- guest phone ---------- */
const msgs=me=>`<div class="msgs">${S.chat.map(m=>`<div class="msg ${m.from===me?"me":""}">${esc(m.text)}</div>`).join("")||`<p class="muted">No messages yet. Say hello.</p>`}</div>`;
const sendForm=(who,key,ph)=>`<form class="send" data-who="${who}"><input data-bind="${key}" id="in-${key}" value="${esc(ui[key])}" placeholder="${ph}" aria-label="${ph}" maxlength="200" autocomplete="off"><button class="p">Send</button></form>`;
function phone(){
  const top=`<div class="ph-top"><h2>${HOTEL}</h2><small>Room ${ROOM} · ${GUEST}</small></div>`;
  const solo=(title,text)=>`<div class="phone">${top}<div class="ph-body"><div class="call"><h2>${title}</h2><p class="muted">${text}</p></div></div></div>`;
  if(ended)return solo("Session ended","Reception restarted the demo. Scan the new QR code to start again.");
  if(isPhone&&link!=="ready")return solo(link==="failed"?"Couldn't connect":"Connecting to reception…",link==="failed"?"Refresh this page to try again.":"Keep the reception screen open on the laptop. If it was restarted, scan its new QR code.");
  if(S.out)return solo("Thank you for staying with us","Your stay has ended and this phone can no longer contact reception.");
  const c=S.call;
  if(c)return `<div class="phone">${top}<div class="ph-body"><div class="call"><div class="avatar">${icon("phone")}</div>
    <h2>${c.state==="active"?"Reception connected":c.from==="desk"?"Reception is calling":"Calling reception…"}</h2>
    <p class="muted">${c.state==="active"?`<span class="timer">${clock()}</span>`:"Simulated voice call"}</p>
    ${c.state==="ringing"&&c.from==="desk"?btn("answer","Accept","ok"):""}${btn("hangup",c.state==="active"?"End call":c.from==="desk"?"Decline":"Cancel","no")}</div></div></div>`;
  let body="",foot="";
  if(ui.tab==="home")body=`<button type="button" class="hero" data-act="call">${icon("phone")}<span>Call reception<small>Voice call from your phone</small></span></button>
    <h3>Hotel services</h3><div class="tiles">${SERVICES.map(s=>btn("request",icon(s[1])+s[0],"",s[0])).join("")}</div>
    ${S.req.length?`<h3>My requests</h3><div class="stack">${S.req.map(r=>`<div class="card row">${r.type}${pill(REQ,r.s)}</div>`).join("")}</div>`:""}`;
  if(ui.tab==="chat"){body=msgs("guest");foot=sendForm("guest","dg","Message reception…");}
  if(ui.tab==="menu"){
    body=`<h3>Room service menu</h3><div class="stack">${MENU.map((m,i)=>`<div class="card dish"><img src="food/${m[2]}.svg" alt="${m[0]}" width="64" height="64"><span class="info">${m[0]}<br><b>₹${m[1]}</b></span><span class="qty">${ui.cart[i]?btn("less","−","",i)+ui.cart[i]:""}${btn("more",ui.cart[i]?"+":"Add","",i)}</span></div>`).join("")}</div>
      ${S.orders.length?`<h3>Your orders</h3><div class="stack">${S.orders.map(o=>`<div class="card"><div class="row"><b>₹${o.total}</b>${pill(FOOD,o.s)}</div><p class="muted">${o.items}</p></div>`).join("")}</div>`:""}`;
    if(total())foot=btn("order",`Place order · ₹${total()}`,"p cartbar");
  }
  if(ui.tab==="stay")body=`<div class="card stack"><div class="row">Guest<b>${GUEST}</b></div><div class="row">Room<b>${ROOM}</b></div><div class="row">Nights<b>2</b></div></div>${btn("askout","Ask reception for checkout")}`;
  const tabs=[["home","Home","home"],["chat","Chat"+(S.unreadG?` (${S.unreadG})`:""),"chat"],["menu","Menu","food"],["stay","My stay","bed"]];
  return `<div class="phone">${top}<div class="ph-body" data-tab="${ui.tab}">${body}</div>${foot}<nav class="tabs">${tabs.map(t=>`<button type="button" data-act="tab" data-arg="${t[0]}" aria-current="${ui.tab===t[0]}">${icon(t[2])}${t[1]}</button>`).join("")}</nav></div>`;
}

/* ---------- step 1 ---------- */
function start(){
  const url=location.origin+location.pathname+"?s="+hostId;
  let code=`<span class="muted">${link==="failed"?"The connection service can't be reached. Use the option below.":"Preparing your QR code…"}</span>`;
  if(link==="ready"&&window.qrcode){const q=qrcode(0,"M");q.addData(url);q.make();code=q.createSvgTag({scalable:true,margin:1});}
  const local=["localhost","127.0.0.1"].includes(location.hostname);
  return `<div class="start"><div class="box card"><div><a href="/qr-connect/">← Back to QR Hotel Connect</a><h1 style="margin-top:14px">Try it with your own phone</h1>
    <ol class="steps"><li><b class="n">1</b><span><b>Scan the QR code</b><br><span class="muted">Use your phone camera, just as a guest would in their room.</span></span></li>
    <li><b class="n">2</b><span><b>The guest page opens on your phone</b><br><span class="muted">Nothing to install.</span></span></li>
    <li><b class="n">3</b><span><b>Call, chat, order or request a service</b><br><span class="muted">Watch it arrive on the reception dashboard on this screen.</span></span></li></ol>
    <p class="muted">Sample data only. Calls are simulated, with no audio. Devices connect through the PeerJS service.</p></div>
    <div class="qr"><div class="code">${code}</div><b>Room ${ROOM} · ${HOTEL}</b>
    ${local?`<span class="muted">Phones can't open a localhost address. Publish the site to test scanning.</span>`:""}
    ${btn("local","No phone? Show it on this screen")}</div></div></div>`;
}

/* ---------- reception ---------- */
function desk(){
  const c=S.call, n={chat:S.unreadD,req:S.req.filter(r=>r.s===0).length,food:S.orders.filter(o=>o.s===0).length};
  const banner=c?`<div class="ring row"><b>${c.state==="active"?`On call with Room ${ROOM} · <span class="timer">${clock()}</span>`:c.from==="guest"?`Incoming call · Room ${ROOM} · ${GUEST}`:`Calling Room ${ROOM}…`}</b>
    <span class="row">${c.state==="ringing"&&c.from==="guest"?btn("answer","Accept","ok"):""}${btn("hangup",c.state==="active"?"End call":c.from==="guest"?"Decline":"Cancel","no")}</span></div>`:"";
  const empty=t=>`<div class="empty">${t}</div>`, head=r=>`<div class="row"><h3>Room ${ROOM} · ${GUEST}</h3>${r}</div>`;
  let v="";
  if(page==="dash")v=`<div class="stats">${[["stays","Occupied rooms",S.out?0:1],["req","Open requests",S.req.filter(r=>r.s<2).length],["food","Open food orders",S.orders.filter(o=>o.s<2).length],["chat","Unread messages",S.unreadD]].map(x=>btn("page",`<span class="muted">${x[1]}</span><b>${x[2]}</b>`,"card",x[0])).join("")}</div>${empty("Calls, requests, messages and orders from the guest phone appear here.")}`;
  if(page==="stays")v=S.out?empty("The guest has checked out. Restart to begin again."):`<div class="card stack">${head(`<span class="pill done">Checked in</span>`)}<div class="row"><span class="muted">2 nights</span><span class="row">${btn("deskcall","Call room")}${btn("checkout","Check out","no")}</span></div></div>`;
  if(page==="chat")v=S.out?empty("The guest has checked out."):`<div class="card stack">${head("")}${msgs("desk")}${sendForm("desk","dd","Reply to the guest…")}</div>`;
  if(page==="req")v=S.req.map((r,i)=>`<div class="card stack">${head(pill(REQ,r.s))}<div class="row"><span>${r.type}</span>${r.s<2?btn("reqnext",r.s?"Mark completed":"Accept","p",i):""}</div></div>`).join("")||empty("No service requests yet.");
  if(page==="food")v=S.orders.map((o,i)=>`<div class="card stack">${head(pill(FOOD,o.s))}<p>${o.items}</p><div class="row"><b>₹${o.total}</b>${o.s<2?btn("foodnext",o.s?"Mark delivered":"Start preparing","p",i):""}</div></div>`).join("")||empty("No food orders yet.");
  if(page==="hist")v=S.history.map(h=>`<div class="card row"><span>Room ${ROOM} · ${GUEST}</span><span class="muted">${h}</span></div>`).join("")||empty("No calls yet.");
  return `<div class="desk"><nav class="side"><div class="brand">${HOTEL}<small>Reception</small></div>${NAV.map(x=>`<button type="button" data-act="page" data-arg="${x[0]}" aria-current="${page===x[0]}">${icon(x[2])}<span>${x[1]}</span>${n[x[0]]?`<span class="badge">${n[x[0]]}</span>`:""}</button>`).join("")}</nav>
    <div class="main"><div class="top row"><div><h2>${NAV.find(x=>x[0]===page)[1]}</h2><span class="muted"><span class="dot ${guests.length||localPhone?"on":""}"></span>${guests.length?"Guest phone connected":localPhone?"Guest phone on this screen":"Guest phone not connected"}</span></div>
    <span class="row">${guests.length?"":btn("showqr","Show QR code")}${guests.length?"":btn("togglephone",localPhone?"Hide phone":"Show phone")}${btn("reset","Restart")}</span></div>${banner}<div class="work">${v}</div></div></div>
    ${localPhone?`<aside class="side-phone" aria-label="Guest phone">${phone()}</aside>`:""}`;
}

/* ---------- render and events ---------- */
function render(){
  if(!isPhone&&page==="chat")S.unreadD=0;
  if(ui.tab==="chat"&&!S.call&&S.unreadG&&(isPhone||localPhone)){S.unreadG=0;if(isPhone)host?.open&&host.send({act:"readG"});else sync();}
  const el=document.activeElement, focus=el?.id, caret=el?.selectionStart, body=document.querySelector(".ph-body"), y=body?.scrollTop, tab=body?.dataset.tab;
  document.getElementById("app").innerHTML=isPhone?phone():started?desk():start();
  document.body.classList.toggle("has-phone",localPhone);
  const f=focus&&document.getElementById(focus);if(f){f.focus();f.setSelectionRange(caret,caret);}
  const b=document.querySelector(".ph-body");
  if(b)b.scrollTop=b.dataset.tab==="chat"?b.scrollHeight:b.dataset.tab===tab?y:0;
}
const LOCAL={
  tab(a){ui.tab=a;},
  more(a){ui.cart[a]=Math.min((ui.cart[a]||0)+1,99);},
  less(a){if(--ui.cart[a]<1)delete ui.cart[a];},
  page(a){page=a;},
  local(){started=true;localPhone=true;sync();},
  togglephone(){localPhone=!localPhone;},
  showqr(){started=false;localPhone=false;sync();},
  reset(){restart();}
};
document.addEventListener("click",e=>{
  if(!isPhone&&!audio&&window.AudioContext)audio=new AudioContext();
  const b=e.target.closest("[data-act]");if(!b)return;
  const act=b.dataset.act,arg=b.dataset.arg;
  if(LOCAL[act]){LOCAL[act](arg);render();}
  else if(act==="order"){const cart=ui.cart;ui.cart={};send("order",cart);render();}
  else if(act==="askout"){ui.tab="chat";send("chat",{from:"guest",text:"I would like to check out, please."});render();}
  else if(["call","answer","hangup","request"].includes(act)){send(act,arg);if(act==="request")toast(isPhone?"Request sent to reception":"New request · "+arg);}
  else apply(act,arg);
});
document.addEventListener("input",e=>{const k=e.target.dataset.bind;if(k)ui[k]=e.target.value;});
document.addEventListener("submit",e=>{
  e.preventDefault();const who=e.target.dataset.who,key=who==="guest"?"dg":"dd",text=ui[key].trim();if(!text)return;
  ui[key]="";
  if(who==="guest")send("chat",{from:"guest",text});else apply("chat",{from:"desk",text});
  render();
});
document.addEventListener("visibilitychange",()=>{if(isPhone&&!document.hidden&&!host?.open)join();});
setInterval(()=>{if(S.call?.state==="active")document.querySelectorAll(".timer").forEach(t=>t.textContent=clock());},1000);
render();
if(isPhone)join();else startHost();
