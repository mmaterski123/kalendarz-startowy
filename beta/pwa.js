// Browser-only helpers for BETA. Keep this filename for cached older beta pages.
const betaScope = new URL("./", location.href);
const isBetaScope = betaScope.pathname.endsWith("/beta/");
const snapshotKey = "starty:offline:" + betaScope.pathname;
function forgetCalendar() {
  if (!isBetaScope) return;
  try { localStorage.removeItem(snapshotKey); } catch {}
}
let betaPwaCleanup;
function retireBetaPwa() {
  if (!isBetaScope) return Promise.resolve();
  forgetCalendar();
  if (betaPwaCleanup) return betaPwaCleanup;
  betaPwaCleanup = (async () => {
    // Both releases share an origin and database. Do not touch the main registration.
    try {
      if ("serviceWorker" in navigator) {
        const registrations = await navigator.serviceWorker.getRegistrations();
        for (const reg of registrations) {
          if (reg.scope !== betaScope.href) continue;
          try {
            const sub = await reg.pushManager?.getSubscription();
            if (sub) await sub.unsubscribe();
          } catch (error) { console.warn("Nie udało się wyłączyć beta Push", error); }
          try { await reg.unregister(); }
          catch (error) { console.warn("Nie udało się wyrejestrować beta PWA", error); }
        }
      }
    } catch (error) { console.warn("Nie udało się sprawdzić beta PWA", error); }
    try {
      if ("caches" in window) {
        const prefix = "starty:" + betaScope.pathname + ":";
        for (const key of await caches.keys()) if (key.startsWith(prefix)) await caches.delete(key);
      }
    } catch (error) { console.warn("Nie udało się wyczyścić beta cache", error); }
  })();
  return betaPwaCleanup;
}
void retireBetaPwa();
// Compatibility for an older calendar.js still cached by the browser.
function saveCalendar() { forgetCalendar(); }
function refreshInstall() {
  const button = document.getElementById("install-option"), guide = document.getElementById("install-guide");
  if (button) button.hidden = true;
  if (guide) guide.hidden = true;
}
async function setupPush() { document.getElementById("push-options")?.setAttribute("hidden", ""); }
async function stopPush() { await retireBetaPwa(); }

// Ordinary connection error UI, not an offline mode or cached calendar.
function offlinePreview() {
  if (!document.body || document.getElementById("offline-preview")) return;
  const dialog = document.createElement("dialog");
  dialog.id = "offline-preview";
  dialog.innerHTML = '<div><h2>Brak połączenia z kalendarzem</h2><p>BETA wymaga połączenia z internetem. Spróbuj ponownie lub użyj głównej aplikacji.</p><div class="row"><button>Spróbuj ponownie</button><a class="btn" href="../">Główna wersja</a></div></div>';
  dialog.querySelector("button").onclick = () => location.reload();
  document.body.append(dialog);
  dialog.addEventListener("cancel", e => e.preventDefault());
  dialog.showModal();
}
addEventListener("offline", offlinePreview);
addEventListener("pageshow", () => { if (!navigator.onLine) offlinePreview(); });
addEventListener("online", () => {
  const dialog = document.getElementById("offline-preview");
  if (!dialog) return;
  dialog.remove();
  if (!document.getElementById("dlg")?.open) location.reload();
});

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
