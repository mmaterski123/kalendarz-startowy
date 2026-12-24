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
