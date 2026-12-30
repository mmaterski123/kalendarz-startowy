let shelfFilter="all";
// Rewersy są opcjonalne. Istniejące medale nie wymagają migracji.
const medalReverses = new Map([
 ["noworoczne-rozbieganie-2027-front.svg", "noworoczne-rozbieganie-2027-back.svg"]
]);
function medalFigure(a,eventName){
 const front=esc(a.artwork), back=medalReverses.get(a.artwork);
 const label=esc(eventName);
 if(!back)return `<figure><img src="${front}" alt="Medal · ${label}"><figcaption>Medal ukończenia</figcaption></figure>`;
 return `<figure class="medal-two-sided">
  <button type="button" class="medal-flip" data-medal-flip aria-pressed="false" aria-label="Pokaż rewers medalu · ${label}">
   <span class="medal-flip-inner">
    <img class="medal-face medal-front" src="${front}" alt="">
    <img class="medal-face medal-back" src="${esc(back)}" alt="">
   </span>
  </button>
  <figcaption>Medal ukończenia<span class="medal-flip-hint">↻ <span data-medal-side>Awers</span> · obróć</span></figcaption>
 </figure>`;
}
document.addEventListener("click",e=>{
 const flip=e.target.closest("[data-medal-flip]");
 if(flip){
  e.stopImmediatePropagation();
  const reversed=flip.getAttribute("aria-pressed")!=="true";
  flip.setAttribute("aria-pressed",String(reversed));
  flip.closest("figure").querySelector("[data-medal-side]").textContent=reversed?"Rewers":"Awers";
  return;
 }
 if(e.target.dataset.shelf){shelfFilter=e.target.dataset.shelf;render()}
});
function hasTrophy(a){return !!a.result?.trophy_place;}
function trophy(a){
 if(!hasTrophy(a))return "";
 const x=a.result;
 const n=x.trophy_place;

 const metal=["","#e6a824","#a4b6c8","#c47a48"][n];
 const leaves=Array.from({length:7},(_,i)=>'<ellipse cx="46" cy="68" rx="4" ry="10" transform="rotate('+(-62+i*17)+' 80 66) rotate(-32 46 68)"/>').join("");
 return `<figure><svg viewBox="0 0 160 188" role="img" aria-label="Trofeum za ${n}. miejsce">
 <defs><linearGradient id="metal${n}" x2="1" y2=".6"><stop stop-color="${metal}"/><stop offset=".45" stop-color="#fffbe7"/><stop offset=".72" stop-color="${metal}"/><stop offset="1" stop-color="#473328"/></linearGradient></defs>
 <path fill="url(#metal${n})" stroke="#413427" d="M80 3 143 37 136 101 94 137 102 151H58L66 137 24 101 17 37Z"/>
 <path fill="#142e31" d="M80 12 135 42 129 97 80 140 31 97 25 42Z"/>
 <g fill="${metal}">${leaves}<g transform="translate(160) scale(-1 1)">${leaves}</g></g>
 <g text-anchor="middle" fill="#fff"><text x="80" y="81" font-size="52" font-weight="700">${n}</text><text x="80" y="114" font-size="12">${esc(x.category_label)}</text>
 <path fill="#142e31" d="M31 149H129L138 181H22Z"/><text x="80" y="170" font-size="11">XV WARTKO TRAIL</text></g></svg><figcaption>${n}. miejsce · ${esc(x.category_label)}</figcaption></figure>`;
}

function awardEntries(){
  return (S.medals||[]).flatMap(m=>{
    const race=S.races.find(r=>r.id===m.race_id);
    const event=race && S.events.find(e=>e.id===race.event_id);
    const result=S.results?.find(x=>x.race_id===m.race_id && x.user_id===S.me.user_id);
    const signed=S.rsvps.some(x=>x.user_id===S.me.user_id && x.race_id===m.race_id && x.status==="signed");
    if(!event || !(signed||result)) return [];
    return [{...m,race,event,result,signed,ready:Date.now()>=Date.parse(m.available_at)}];
  }).sort((a,b)=>b.available_at.localeCompare(a.available_at));
}
function resultClock(n){
  if(!n)return "";
  return [...(n>=3600?[Math.floor(n/3600)]:[]),Math.floor(n/60)%60,n%60].map(x=>String(x).padStart(2,"0")).join(":");
}
function resultPace(n,r){
  return n && +r.distance_km>0 ? resultClock(Math.round(n/r.distance_km))+" min/km":"";
}
function awardCard(a){
  const {race:r,event:e,result:x}=a;
  const when=new Date(a.available_at).toLocaleString("pl-PL",{timeZone:"Europe/Warsaw",day:"numeric",month:"long",hour:"2-digit",minute:"2-digit"});
  return `<article class="award ${x?"won":""}">
    <div class="prizes">${medalFigure(a,e.name)}${trophy(a)}</div>
    <div><small>${esc([e.location,fmt(r.race_date||e.event_date,{dateStyle:"medium"}),r.distance||r.distance_km+" km"].filter(Boolean).join(" · "))}</small>
    <h3>${esc(r.name||e.name)}</h3>
    ${x?`<strong>✓ Ukończono · Medal zdobyty</strong>
    <div class="scores">${[["Czas",resultClock(x.elapsed_seconds)],["OPEN",x.open_place,x.open_total],[x.category_label||"W kategorii",x.category_place,x.category_total]].filter(v=>v[1]).map(([k,v,t])=>`<div>${esc(k)}<b>${v}${t?" / "+t:""}</b></div>`).join("")}</div>${resultPace(x.elapsed_seconds,r)}<br>`:""}
    ${!a.ready?`<strong>Do zdobycia od ${esc(when)}</strong>`:
    a.signed?`<button class="primary" data-result="${r.id}">${x?"Edytuj wynik":"Potwierdź ukończenie"}</button>`:""}
    ${x?.elapsed_seconds&&a.artwork==="wartko-trail-2026-v2.svg"?`<button data-poster="${r.id}">Pochwal się</button>`:""}
    ${x&&S.tab!==3?'<button data-tab="3">Zobacz w gablocie</button>':""}
    </div></article>`;
}
function awardShelf(){
  if(S.awardError)return '<p class="panel">Nie udało się pobrać osiągnięć. Odśwież stronę.</p>';
  const entries=awardEntries(), won=entries.filter(a=>a.result&&(shelfFilter!=="cups"||hasTrophy(a))),pending=entries.filter(a=>!a.result);
  return `<section class="event shelf"><h2>Moja gablota</h2>
    ${S.detailsError?"<p>Nie udało się pobrać trofeów i liczebności kategorii. Odśwież stronę.</p>":""}
    ${[["all","Wszystkie"],["medals","Medale"],["cups","Trofea"]].map(([key,title])=>`<button data-shelf="${key}" aria-pressed="${shelfFilter===key}">${title}</button>`).join(" ")}
    ${shelfFilter==="cups"&&!won.length&&!S.detailsError?"<p>Nie masz jeszcze trofeów.</p>":
    won.length?won.map(awardCard).join(""):'<p>Tu pojawi się Twój pierwszy medal. Po zawodach potwierdź ukończenie startu objętego kolekcją.</p>'}
    ${shelfFilter==="all"&&pending.length?'<h3>Do zdobycia</h3>'+pending.map(awardCard).join(""):""}
    ${!entries.length?'<button class="primary" data-tab="2">Znajdź swój kolejny start</button>':""}
    <p class="sf">Aby zobaczyć medal przed biegiem, wybierz „Zapisany/a”. Wyniki widzisz tylko Ty.</p></section>`;
}
function resultDialog(id){
  const a=awardEntries().find(m=>m.race_id===id);
  if(!a?.ready||!a.signed)return;
  const x=a.result,uid=S.me.user_id,d=$("#dlg");
  d.innerHTML=`<form id="finish-form"><h2>${esc(a.race.name)}</h2>
    <label><input type="checkbox" required ${x?"checked":""}> Potwierdzam ukończenie startu</label>
    <p class="sf">Wynik jest prywatny. Czas i miejsca możesz uzupełnić później.</p>
    <label>Czas (gg:mm:ss lub mm:ss)<input name="elapsed" maxlength="8" placeholder="np. 43:00" value="${resultClock(x?.elapsed_seconds)}" pattern="([0-9]{1,2}:)?[0-5]?[0-9]:[0-5][0-9]"></label>
    <p>Tempo <output></output></p>
    <div class="places"><label>Miejsce OPEN<input name="overall" type="number" min="1" max="${x?.open_total||999999}" value="${x?.open_place||""}"></label>
    <label>W kategorii<input name="category" type="number" min="1" max="${x?.category_total||999999}" value="${x?.category_place||""}"></label></div>
    <p class="err" role="alert"></p>
    <button class="primary">${x?"Zapisz zmiany":"Zapisz i odbierz medal"}</button>
    <button type="button">Anuluj</button></form>`;
  const f=$("#finish-form"),{elapsed,overall,category}=f.elements;
  function preview(){
    const n=elapsed.value.split(":").reduce((v,s)=>60*v+Number(s),0);
    elapsed.setCustomValidity(elapsed.value && n===0?"Czas musi być dodatni.":"");
    category.setCustomValidity(overall.value && category.valueAsNumber>overall.valueAsNumber?"Miejsce w kategorii nie może być dalsze niż OPEN.":"");
    f.querySelector("output").value=elapsed.validity.valid && resultPace(n,a.race)||"—";
    return n||null;
  }
  f.oninput=preview;
  preview();
  f.querySelector('[type=button]').onclick=()=>d.close();
  f.onsubmit=async ev=>{
    ev.preventDefault();
    if(uid!==S.me?.user_id)return;
    const save=f.querySelector("button");
    save.disabled=true;
    try{
      const data={user_id:uid,race_id:id,elapsed_seconds:preview(),open_place:overall.valueAsNumber||null,category_place:category.valueAsNumber||null};
      checkResult(await sb.from("race_results").upsert(data,{onConflict:"user_id,race_id"}).select().single());
      if(uid!==S.me?.user_id)return;
      S.results=[...S.results.filter(r=>r.race_id!==id),{...a.result,...data}];
      if(f.isConnected)d.close();
      changeTab(3);
    }catch{
      save.disabled=false;
      f.querySelector(".err").textContent="Nie udało się zapisać wyniku. Sprawdź połączenie, godzinę startu i status zapisu.";
    }
  };
  d.showModal();
}

async function drawPoster(canvas,a,name,mode){
 const ctx=canvas.getContext("2d"), x=a.result, gold="#ffb309", white="#fffaf0";
 const bg=new Image();bg.src="../assets/app/wartko-2026.png";
 await Promise.all([bg.decode(),document.fonts.load('700 48px "Barlow Condensed"',"Michał 123"),document.fonts.load('600 40px Barlow',"Golina")]);
 ctx.drawImage(bg,0,0,1080,1080);
 const medal=new Image();medal.src=a.artwork;
 await medal.decode();
 ctx.save();
 ctx.shadowColor="rgba(0,16,23,0.65)";
 ctx.shadowBlur=22;ctx.shadowOffsetY=16;ctx.shadowOffsetX=8;
 ctx.drawImage(medal,16,-4,574,656);
 ctx.restore();
 function label(value,left,y,size,width=420,color=white,italic=false,small=false){
   ctx.save();ctx.translate(left,y);if(italic)ctx.transform(1,0,-.12,1,0,0);
   ctx.font=small?'600 '+size+'px Barlow, sans-serif':'700 '+size+'px "Barlow Condensed", sans-serif';
   ctx.fillStyle=color;ctx.fillText(value,0,0,width);ctx.restore();
 }
 const L=613, cup=hasTrophy(a);
 label("XV WARTKO TRAIL",L,105,66,409,gold,true);
 label("Golina   •   27.12.2026",L,155,33,410,white,false,true);
 label(name,L,263,65,412,white,true);
 label("C Z A S   N E T T O",L,337,25,400,white,false,true);
 label(resultClock(x.elapsed_seconds),L-9,504,209,409,gold,true);
 label(a.race.id==="0dabfb6a-bf85-4ebc-8cc7-68c2e9cc5426"?"Nordic Walking":"Bieg główny",L,565,38,410,white,true);
 label([a.race.distance,resultPace(x.elapsed_seconds,a.race)].filter(Boolean).join("   •   "),L,610,35,415,white,false,true);
 ctx.fillStyle="#ffffff88";ctx.fillRect(L,640,414,2);
 function score(title,pos,total,left){
   label(title,left,697,30,190,white,false,true);
   label(pos||"–",left,779,87,98);
   if(pos&&total)label("/ "+total,left+(pos<10?51:96),776,46,99);
 }
 const rankings=[["OPEN",x.open_place,x.open_total]];
 if(mode!=="age")rankings.push([x.gender_label,x.gender_place,x.gender_total]);
 if(mode!=="gender")rankings.push([x.category_label||"Kategoria",x.category_place,x.category_total]);
 if(rankings.length===3){
   ctx.save();
   ctx.textAlign="center";
   rankings.forEach(([title,pos,total],i)=>{
     const center=L+69+138*i;
     label(title,center,cup?677:691,28,125,white,false,true);
     label(pos||"–",center,cup?746:779,cup?77:92,116);
     if(pos&&total)label("z "+total,center,cup?785:825,32,115,"#c4ddd3",false,true);
     if(i)ctx.fillRect(center-70,661,2,cup?129:172);
   });
   ctx.restore();
 }else{
   score(...rankings[0],L);
   score(...rankings[1],842);
   ctx.fillRect(818,672,2,106);
 }
 if(cup){
   const svg=trophy(mode==="gender"?{...a,result:{...x,category_label:""}}:a).match(/<svg[\s\S]*?<\/svg>/)[0].replace("<svg ",'<svg xmlns="http://www.w3.org/2000/svg" width="480" height="564" font-family="Arial" ');
   const img=new Image();img.src="data:image/svg+xml;charset=utf-8,"+encodeURIComponent(svg);
   await img.decode();ctx.drawImage(img,594,807,201,236);
   label(x.trophy_place+". miejsce",800,899,49,224,gold,true);
   label(mode==="gender"?"w kategorii":x.category_label,800,948,39,200);
 }
 const left=cup?802:658,y=cup?1019:955,k=cup?0.68:1;
 ctx.save();ctx.translate(left,y);ctx.scale(k,k);
 ctx.strokeStyle=white;ctx.lineWidth=4;ctx.lineCap="round";
 ctx.beginPath();ctx.roundRect(0,-37,43,39,7);ctx.moveTo(11,-43);ctx.lineTo(11,-31);ctx.moveTo(32,-43);ctx.lineTo(32,-31);ctx.stroke();
 ctx.strokeStyle=gold;ctx.beginPath();ctx.moveTo(11,-15);ctx.lineTo(18,-8);ctx.lineTo(32,-23);ctx.stroke();
 label("Kalendarz Startowy",56,-5,36,270,white,true);ctx.restore();
 label("Autorzy aplikacji: Michał Materski & ChatGPT",cup?780:627,y+30,cup?18:21,cup?277:387,"#e0eae4",false,true);
}
document.addEventListener("click",async ev=>{
 const id=ev.target.closest("[data-poster]")?.dataset.poster;
 if(!id)return;
 const a=awardEntries().find(m=>m.race_id===id);
 if(!a?.result?.elapsed_seconds||a.result.user_id!==S.me?.user_id)return;
 const d=document.createElement("dialog");
 d.className="poster";d.setAttribute("aria-label","Pochwal się wynikiem");
 d.innerHTML='<canvas width="1080" height="1080"></canvas><p role="status">Przygotowuję grafikę…</p><div><button hidden class="primary">Pobierz PNG</button><button hidden>Udostępnij</button><button>Zamknij</button></div>';
 const field=document.createElement("label");
 field.textContent="Klasyfikacja obok OPEN";
 const choice=document.createElement("select");
 const x=a.result;
 choice.add(new Option(x.category_label||"Kategoria wiekowa","age"));
 if(x.gender_label&&x.gender_place&&x.gender_total){
   choice.add(new Option(x.gender_label,"gender"));
   choice.add(new Option("Obie klasyfikacje","both"));
 }
 field.append(choice);
 if(choice.length>1)d.prepend(field);
 document.body.append(d);
 const [download,share,close]=d.querySelectorAll("button"),status=d.querySelector("p"),canvas=d.querySelector("canvas");
 let url;
 close.onclick=()=>d.close();
 d.onclose=()=>{if(url)URL.revokeObjectURL(url);d.remove()};
 d.showModal();
 choice.onchange=refresh;
 async function refresh(){
 choice.disabled=true;download.hidden=share.hidden=true;
 status.textContent="Przygotowuję grafikę…";
 if(url)URL.revokeObjectURL(url);
 try{
 await drawPoster(canvas,a,S.me.name,choice.value);
 const blob=await new Promise(resolve=>canvas.toBlob(resolve,"image/png"));
 if(!d.open)return;
 if(!blob)throw Error("PNG");
 url=URL.createObjectURL(blob);
 const file=new File([blob],"Wartko-2026.png",{type:"image/png"});
 download.hidden=false;
 download.onclick=()=>{const link=document.createElement("a");link.href=url;link.download=file.name;link.click()};
 status.textContent="PNG · 1080 × 1080";
 if(navigator.canShare?.({files:[file]})){
 share.hidden=false;
 share.onclick=async()=>{try{await navigator.share({files:[file]})}catch(e){if(e.name!=="AbortError")status.textContent="Pobierz PNG i udostępnij plik."}};
 }
 }catch(e){console.error(e);status.textContent="Nie udało się przygotować grafiki. Spróbuj ponownie."}
 finally{choice.disabled=false}
 }
 await refresh();
});
