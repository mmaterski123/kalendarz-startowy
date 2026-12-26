let installPrompt;
const snapshotKey = "starty:offline:" + new URL("./", location.href).pathname;
function forgetCalendar(){
  try { localStorage.removeItem(snapshotKey); } catch {}
}
function saveCalendar(state, statuses, endpoint){
  if(!state.me?.approved || state.me.blocked) return forgetCalendar();
  try {
    const uid=state.me.user_id;
    const mine=new Map(state.rsvps.filter(x=>x.user_id===uid).map(x=>[x.race_id,x.status]));
    const labels=new Map(statuses);
    const events=state.events.map(e=>({
      name:e.name, date:e.event_date, end:e.end_date, place:e.location,
      races:state.races.filter(r=>r.event_id===e.id).map(r=>({
        name:r.name, date:r.race_date, time:r.start_time?.slice(0,5), status:labels.get(mine.get(r.id))
      }))
    })).sort((a,b)=>a.date.localeCompare(b.date));
    const sessionKey="sb-"+new URL(endpoint).hostname.split(".")[0]+"-auth-token";
    localStorage.setItem(snapshotKey,JSON.stringify({uid,sessionKey,events,at:Date.now()}));
  } catch { forgetCalendar(); }
}
const standaloneMode=matchMedia("(display-mode: standalone)");
function refreshInstall(){
  const button=document.getElementById("install-option"), guide=document.getElementById("install-guide");
  if(!button || !guide) return;
  button.hidden=standaloneMode.matches || navigator.standalone===true;
  button.textContent=installPrompt?"Zainstaluj kalendarz":"Jak zainstalować?";
  guide.hidden=true;
  const help=()=>{
    guide.textContent="Android: otwórz stronę w Chrome i wybierz ⋮ → Dodaj do ekranu głównego → Zainstaluj. Na iPhonie w Safari wybierz Udostępnij → Do ekranu początkowego. Na komputerze sprawdź ikonę instalacji w pasku adresu. Po odinstalowaniu odśwież aplikację i sprawdź menu ponownie.";
    guide.hidden=false;
  };
  button.onclick=async()=>{
    const prompt=installPrompt;
    if(!prompt){guide.hidden?help():guide.hidden=true;return}
    installPrompt=null;
    refreshInstall();
    try { await prompt.prompt(); } catch { help(); }
  };
}
window.addEventListener("beforeinstallprompt",event=>{
  event.preventDefault();
  installPrompt=event;
  refreshInstall();
});
window.addEventListener("appinstalled",()=>{
  installPrompt=null;
  refreshInstall();
});
standaloneMode.addEventListener("change",refreshInstall);
window.addEventListener("pageshow",refreshInstall);
if("serviceWorker" in navigator)
  navigator.serviceWorker.register("./sw.js",{scope:"./",updateViaCache:"none"})
    .catch(error=>console.warn("Tryb offline niedostępny",error));

// Keep the live form intact while showing the last successful read.
async function offlinePreview() {
  if (!document.body || document.getElementById("offline-preview")) return;
  const dialog = document.createElement("dialog");
  dialog.id = "offline-preview";
  dialog.style.cssText="width:100%;height:100%;max-width:none;max-height:none;padding:0;border:0;margin:0;background:#e9eef1";
  dialog.innerHTML = '<div style="padding:24px"><h2>Brak połączenia z kalendarzem</h2><p>Nie udało się pobrać danych. Sprawdź połączenie z internetem.</p><button>Spróbuj ponownie</button></div>';
  dialog.querySelector("button").onclick = () => location.reload();
  document.body.append(dialog);
  dialog.addEventListener("cancel", e=>e.preventDefault());
  dialog.showModal();
  try {
    const address = new URL("offline.html", location.href);
    const copy = await caches.match(address.href) || await fetch(address);
    if(!copy.ok || !dialog.isConnected) return;
    const frame = document.createElement("iframe");
    frame.title = "Kalendarz bez połączenia";
    frame.style.cssText="display:block;width:100%;height:100%;border:0";
    frame.srcdoc = await copy.text();
    dialog.replaceChildren(frame);
  } catch { /* Retry remains available without a cached page. */ }
}
addEventListener("offline",offlinePreview);
addEventListener("pageshow",()=>{if(!navigator.onLine) offlinePreview()});
addEventListener("online",()=>{
  const dialog=document.getElementById("offline-preview");
  if (!dialog) return;
  dialog.remove();
  if (!document.getElementById("dlg")?.open) location.reload();
});

const standardTopics={friends:"Dodanie do znajomych",members:"Nowi użytkownicy",events:"Zmiany w zawodach i odpowiedzi na sugestie",registration:"Zmiany zapisów i opłat",places:"Dostępność miejsc"};
async function pushCall(action,subscription,options={}){
  const res=await sb.functions.invoke("calendar-push",{body:{action,subscription:subscription?.toJSON(),...options}});
  if(res.error){
    const status=res.error.context?.status;
    throw Error(status===429?"Odczekaj 10 sekund przed kolejnym testem.":status===409?"Wyłącz powiadomienia i włącz je dla bieżącego konta.":"Nie udało się połączyć z usługą powiadomień. Spróbuj ponownie.");
  }
  return res.data;
}
async function stopPush(){
  if(!("serviceWorker" in navigator && "PushManager" in window))return;
  const reg=await navigator.serviceWorker.getRegistration(new URL("./",location.href));
  if(!reg||reg.scope!==new URL("./",location.href).href)return;
  const sub=await reg.pushManager.getSubscription();
  if(sub){
    try{await pushCall("off",sub)}finally{await sub.unsubscribe()}
  }
}
async function setupPush(){
  const pushTopics=S.me?.is_admin?{...standardTopics,members:"Nowi użytkownicy i konta do zatwierdzenia",events:"Zmiany w zawodach, odpowiedzi i nowe sugestie wydarzeń"}:standardTopics;
  const box=document.querySelector("#push-options");
  if(!box)return;
  const note=box.querySelector("[role=status]"), controls=box.querySelector(".push-controls");
  if(!isSecureContext || !("Notification" in window && "PushManager" in window && "serviceWorker" in navigator)){
    note.textContent="Ta przeglądarka nie udostępnia Web Push. Na iPhonie otwórz aplikację z ekranu początkowego.";return;
  }
  if(Notification.permission==="denied"){
    note.textContent="Powiadomienia są zablokowane. Zezwól na nie w ustawieniach witryny i odśwież kalendarz.";return;
  }
  const uid=S.me.user_id;
  let sub,reg,topics=null;
  const selected=()=>Array.from(box.querySelectorAll("input:checked"),i=>i.value);
  const draw=()=>{
    controls.innerHTML=topics===null?'<button type="button" data-push="enable">Włącz powiadomienia</button>':
      Object.entries(pushTopics).map(([v,label])=>`<label class="pref-option"><input type="checkbox" value="${v}" ${topics.includes(v)?"checked":""}> ${label}</label>`).join("")+
      '<div class="row"><button type="button" data-push="save">Zapisz kategorie</button><button type="button" data-push="off">Wyłącz</button></div><!--TEST-START--><div class="row"><button type="button" class="primary" data-push="test">Wyślij test teraz</button><button type="button" data-push="later">Test za 15 sekund</button></div><!--TEST-END-->';
  };
  async function run(action){
    if(!box.isConnected||S.me?.user_id!==uid)return;
    note.textContent="Chwileczkę…";
    controls.querySelectorAll("button,input").forEach(el=>el.disabled=true);
    try{
      if(action==="status"){
        reg=await navigator.serviceWorker.getRegistration(new URL("./",location.href));
        if(!reg?.active || reg.scope!==new URL("./",location.href).href)throw Error("Odśwież aplikację po zakończeniu instalacji.");
        sub=await reg.pushManager.getSubscription();
        if(sub)topics=(await pushCall("status",sub)).device?.topics??null;
        note.textContent=topics?"Włączone na tym urządzeniu.":"Wyłączone na tym urządzeniu.";
      }else if(action==="enable"){
        if(await Notification.requestPermission()!=="granted")throw Error("Brak zgody na powiadomienia. Sprawdź uprawnienia witryny.");
        const {key}=await pushCall("key");
        if(!box.isConnected||S.me?.user_id!==uid)return;
        if(sub)await sub.unsubscribe();
        const bytes=Uint8Array.from(atob(key.replace(/-/g,"+").replace(/_/g,"/")+"="),c=>c.charCodeAt(0));
        sub=await reg.pushManager.subscribe({userVisibleOnly:true,applicationServerKey:bytes});
        if(S.me?.user_id!==uid){await sub.unsubscribe();return}
        const defaults=Object.keys(pushTopics);
        await pushCall("save",sub,{topics:defaults});
        topics=defaults;note.textContent="Włączono. Teraz możesz wysłać test.";
      }else if(action==="off"){
        await stopPush();topics=null;sub=null;note.textContent="Wyłączono na tym urządzeniu.";
      }else if(action==="save"){
        const values=selected();
        await pushCall("save",sub,{topics:values});topics=values;note.textContent="Zapisano kategorie na tym urządzeniu.";
      }/*TEST-START*/else{
        const data=await pushCall("test",sub,{delay:action==="later"});
        if(data.scheduled)note.textContent="Zamknij teraz aplikację. Test zostanie wysłany za 15 sekund.";
        else if(data.status>=200&&data.status<300)note.textContent="Usługa przyjęła test. Sprawdź powiadomienia systemowe.";
        else {if([404,410].includes(data.status)){topics=null;sub=null}throw Error("Test nie został przyjęty. Włącz powiadomienia ponownie.");}
      }/*TEST-END*/
    }catch(error){note.textContent=error.message||"Nie udało się włączyć powiadomień."}
    finally{if(reg?.active)draw();else controls.innerHTML='<button type="button" data-push="status">Ponów</button>'}
  }
  controls.onclick=e=>{if(e.target.dataset.push)run(e.target.dataset.push)};
  await run("status");
}

function setupFeed(){
  const target=document.getElementById("calendar-feed");
  if(!target)return;
  const uid=S.me.user_id;
  async function change(action){
    if(uid!==S.me?.user_id||!target.isConnected)return;
    target.querySelectorAll("button").forEach(b=>b.disabled=true);
    try{
      const data=checkResult(await sb.rpc("calendar_subscription",{action})).data;
      if(uid!==S.me?.user_id||!target.isConnected)return;
      const active=action==="create"||data==="active";
      target.innerHTML=`<legend>Moje starty · iCal</legend>
        <p class="sf">Tylko „Zapisany/a”. Każdy, kto ma link, może odczytać Twoje starty. Nie udostępniaj go innym.</p>
        <p>${active?"Subskrypcja aktywna":"Subskrypcja wyłączona"}</p>
        <div class="row"><button type="button" class="primary" data-feed="create">${active?"Wygeneruj nowy link":"Utwórz prywatny link"}</button>
        ${active?'<button type="button" data-feed="revoke">Unieważnij link</button>':""}</div>
        <div class="feed-link"></div>
        <details><summary>Jak podłączyć kalendarz?</summary>
        <p>Wybierz subskrypcję z adresu URL, aby pobierać zmiany. W Google Calendar na komputerze wybierz „Inne kalendarze” → „+” → „Z adresu URL”. W Outlooku w przeglądarce wybierz „Dodaj kalendarz” → „Subskrybuj z Internetu”. W Kalendarzu Apple dodaj subskrybowany kalendarz.</p>
        <p>Odświeżanie zależy od aplikacji kalendarza. Godziny startów podajemy według czasu polskiego. Czas startu szacujemy na 30 minut za każde rozpoczęte 5 km, minimum godzinę. Bez godziny start będzie całodniowy.</p></details>`;
      target.querySelectorAll("[data-feed]").forEach(b=>b.onclick=()=>{
        if(!active||confirm("Obecny link przestanie działać we wszystkich kalendarzach. Kontynuować?"))change(b.dataset.feed);
      });
      if(action==="create"){
        if(!/^[a-f0-9]{64}$/.test(data))throw Error();
        const section=target.querySelector(".feed-link");
        section.innerHTML='<p>Skopiuj teraz. Po zamknięciu ustawień adresu nie można ponownie wyświetlić.</p><input aria-label="Prywatny adres iCal" readonly><button type="button">Kopiuj adres</button>';
        const input=section.querySelector("input"),copy=section.querySelector("button");
        input.value=SUPABASE_URL+"/functions/v1/calendar-feed/"+data+"/starty.ics";
        copy.onclick=async()=>{input.select();try{await navigator.clipboard.writeText(input.value);copy.textContent="Skopiowano"}catch{copy.textContent="Skopiuj zaznaczony adres ręcznie"}};
        target.closest("dialog").addEventListener("close",()=>{input.value=""},{once:true});
      }
    }catch{
      target.innerHTML='<legend>Moje starty · iCal</legend><p class="err">Nie udało się sprawdzić subskrypcji.</p><button type="button">Ponów</button>';
      target.querySelector("button").onclick=()=>change("status");
    }
  }
  change("status");
}
