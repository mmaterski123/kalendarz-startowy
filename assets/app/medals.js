let shelfFilter="all";
document.addEventListener("click",e=>{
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
    <div class="prizes"><figure><img src="assets/app/${esc(a.artwork)}" alt="Medal · ${esc(e.name)}"><figcaption>Medal ukończenia</figcaption></figure>${trophy(a)}</div>
    <div><small>${esc([e.location,fmt(r.race_date||e.event_date,{dateStyle:"medium"}),r.distance||r.distance_km+" km"].filter(Boolean).join(" · "))}</small>
    <h3>${esc(r.name||e.name)}</h3>
    ${x?`<strong>✓ Ukończono · Medal zdobyty</strong>
    <div class="scores">${[["Czas",resultClock(x.elapsed_seconds)],["OPEN",x.open_place,x.open_total],[x.category_label||"W kategorii",x.category_place,x.category_total]].filter(v=>v[1]).map(([k,v,t])=>`<div>${esc(k)}<b>${v}${t?" / "+t:""}</b></div>`).join("")}</div>${resultPace(x.elapsed_seconds,r)}<br>`:""}
    ${!a.ready?`<strong>Do zdobycia od ${esc(when)}</strong>`:
    a.signed?`<button class="primary" data-result="${r.id}">${x?"Edytuj wynik":"Potwierdź ukończenie"}</button>`:""}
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
    <p class="sf">XV Wartko Trail · bieg i Nordic Walking. Aby zobaczyć medal przed biegiem, wybierz „Zapisany/a”. Wyniki widzisz tylko Ty.</p></section>`;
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
