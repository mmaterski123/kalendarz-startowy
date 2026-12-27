const sb = supabase.createClient(SUPABASE_URL, SUPABASE_ANON_KEY);
const STATUSES = [
  ["signed", "Zapisany/a"],
  ["keen", "Chętnie"],
  ["unknown", "Nie wiem"],
  ["unlikely", "Raczej nie"],
  ["out", "Odpadam"],
];
const normStatus = (k) =>
  k === "likely" ? "keen" : k === "maybe" ? "unknown" : k;
const SPOTS = {
  open: "Są miejsca",
  few: "Ostatnie miejsca",
  full: "Brak miejsc",
  unknown: "Miejsca: brak info",
};
const S = {
  open: new Set(),
  openEv: new Set(),
  counts: {},
  evCounts: {},
  races: [],
  session: null,
  me: null,
  events: [],
  rsvps: [],
  users: {},
  pending: [],
  past: false,
  quick: false,
  error: "",
};
const $ = (s) => document.querySelector(s);
function localDateISO(d = calendarToday()) {
  return [
    d.getFullYear(),
    String(d.getMonth() + 1).padStart(2, "0"),
    String(d.getDate()).padStart(2, "0"),
  ].join("-");
}
function checkResult(r) {
  if (r.error) throw new Error(r.error.message);
  return r;
}
let loadVersion = 0;
const DISCIPLINES = [
  "uliczny",
  "trail",
  "sztafeta_uliczna",
  "sztafeta_trailowa",
  "nw",
];
const defaultPrefs = () => ({
  disciplines: [...DISCIPLINES],
  mixed_mode: "matching",
  hide_out: false,
});
S.prefs = defaultPrefs();
S.prefsReady = false;
S.showAll = false;
S.prefsUid = null;
function raceMatchesPrefs(r) {
  return (
    S.prefs.disciplines.includes(r.type) ||
    (!r.type && S.prefs.disciplines.length === DISCIPLINES.length)
  );
}
function mineOut(r) {
  return S.rsvps.some(
    (x) =>
      x.race_id === r.id && x.user_id === S.me.user_id && x.status === "out",
  );
}
function eligibleRaces(e) {
  return S.races.filter((r) => r.event_id === e.id && raceMatchesPrefs(r));
}
function eventVisible(e) {
  if (S.tab===0 || selectedPerson()) return true;
  if (S.showAll) return true;
  const all = S.races.filter((r) => r.event_id === e.id),
    matched = eligibleRaces(e);
  return (
    (!all.length || matched.length > 0) &&
    (!S.prefs.hide_out || !matched.length || !matched.every(mineOut))
  );
}
function visibleRaces(e) {
  const all = S.races.filter((r) => r.event_id === e.id);
  return S.tab===0 || selectedPerson() || S.showAll || S.prefs.mixed_mode === "all"
    ? all
    : all.filter(raceMatchesPrefs);
}
// BEGIN RELEASE DATA
const releases = [
  {"title":"27 grudnia 2026 · 2.1.0-beta.19","version":"2.1.0-beta.19","published":false,"changes":["Na pocztówce Wartko wybierz obok OPEN klasyfikację kobiet lub mężczyzn, kategorię wiekową albo obie. Wybór zmienia tylko grafikę."]},
  {"title":"27 grudnia 2026 · 2.1.0-beta.18","version":"2.1.0-beta.18","published":false,"changes":["W Gablocie kliknij „Pochwal się” przy wyniku XV Wartko Trail. Pobierzesz pocztówkę z medalem, czasem i miejscami. Na urządzeniach obsługujących udostępnianie plików możesz od razu ją udostępnić."]},
  {"title":"27 grudnia 2026 · 2.1.0-beta.17","version":"2.1.0-beta.17","published":false,"changes":["W Gablocie znajdziesz medale i przyznane trofea. Przy wynikach XV Wartko Trail zobaczysz też liczbę osób sklasyfikowanych w OPEN i w Twojej kategorii."]},
  {"title":"27 grudnia 2026 · 2.1.0-beta.16","version":"2.1.0-beta.16","published":false,"changes":["BETA działa teraz wyłącznie w przeglądarce. Instalacja, tryb offline i powiadomienia systemowe (Push) pozostają dostępne w głównej wersji; historia powiadomień i iCal działają również tutaj.","Medal XV Wartko Trail i zapis prywatnego wyniku są dostępne również dla uczestników Nordic Walking na dystansie 4,3 km."]},
  {"title":"27 grudnia 2026 · 2.1.0-beta.15","version":"2.1.0-beta.15","published":false,"changes":["Górny pasek wykorzystuje ikony z licznikami, a ustawienia i administrację można zamknąć krzyżykiem w nagłówku."]},
  {"title":"27 grudnia 2026 · 2.1.0-beta.14","version":"2.1.0-beta.14","published":false,"changes":["Powiadomienia dotyczące jednego wydarzenia z krótkiego okresu są grupowane. Możesz również przywrócić status nieprzeczytane."]},
  {"title":"27 grudnia 2026 · 2.1.0-beta.13","version":"2.1.0-beta.13","published":false,"changes":["Powiadomienia zachowują status nieprzeczytanych po zamknięciu okna. Możesz wrócić do historii i oznaczać wiadomości pojedynczo lub zbiorczo."]},
  {"title":"26 grudnia 2026 · 2.1.0-beta.12","version":"2.1.0-beta.12","published":false,"changes":["Administratorzy otrzymują powiadomienia o nowych sugestiach wydarzeń i kontach do zatwierdzenia."]},
  {title:"26 grudnia 2026 · 2.1.0-beta.11",version:"2.1.0-beta.11",published:false, changes:["W zakładce Moje osiągnięcia czeka pierwszy medal. Po ukończeniu biegu głównego XV Wartko Trail potwierdź swój start i dodaj prywatny wynik."]},
  {
    "title": "24 grudnia 2026 · 2.1.0-beta.10",
    "version": "2.1.0-beta.10",
    "published": false,
    "changes": [
      "✅ przy deklaracji oznacza potwierdzoną obecność na liście startowej. Numer startowy może pojawić się później.",
      "Karty wydarzeń pokazują też deklaracje „Raczej nie” i „Odpadam”."
    ]
  },
  {
    "title": "24 grudnia 2026 · 2.1.0-beta.9",
    "version": "2.1.0-beta.9",
    "published": false,
    "changes": [
      "W „Moim kalendarzu” domyślnie widać prywatne wydarzenia i starty ze statusem „Zapisany/a” lub „Chętnie”. Pozostałe deklaracje możesz włączyć na liście.",
      "Numer startowy i przycisk Kalendarza Google znajdziesz po rozwinięciu wydarzenia w sekcji „Twój start”. Przy kilku startach każdy ma własny numer."
    ]
  },
  {
    "title": "24 grudnia 2026 · 2.1.0-beta.8",
    "version": "2.1.0-beta.8",
    "published": false,
    "changes": [
      "Starty z godziną mają szacowany czas zakończenia w iCal. Obecny link nadal działa.",
      "Przy statusie „Zapisany/a” możesz dodać osobną kopię biegu do głównego Kalendarza Google. Taka kopia nie aktualizuje się automatycznie."
    ]
  },
  {
    "title": "24 grudnia 2026 · 2.1.0-beta.7",
    "version": "2.1.0-beta.7",
    "published": false,
    "changes": [
      "Przy statusie „Zapisany/a” możesz dodać numer startowy. Zobaczą go osoby, którym pokazujesz deklarację.",
      "W powiadomieniach znajdziesz zmiany dotyczące Twoich zawodów. W ustawieniach możesz dodatkowo włączyć Push o miejscach i zapisach.",
      "W ustawieniach utworzysz prywatny link iCal do swoich zapisanych startów."
    ]
  },
  {
    "title": "24 grudnia 2026 · 2.1.0-beta.6",
    "version": "2.1.0-beta.6",
    "published": false,
    "changes": [
      "W ustawieniach możesz włączyć powiadomienia na tym urządzeniu, wybrać kategorie.",
      "Do wydarzenia można dodać regulamin, a do każdej konkurencji oddzielną listę startową i wyniki."
    ]
  },
  {
    "title": "24 grudnia 2026 · 2.1.0-beta.5",
    "version": "2.1.0-beta.5",
    "published": false,
    "changes": [
      "W ustawieniach możesz odświeżyć aplikację i sprawdzić, jak zainstalować ją ponownie.",
      "Dodano ikony dopasowane do kształtu ikon na Androidzie."
    ]
  },
  {
    "title": "24 grudnia 2026 · 2.1.0-beta.4",
    "version": "2.1.0-beta.4",
    "published": false,
    "changes": [
      "Poprawiono podgląd kalendarza po utracie połączenia.",
      "Ikony okolicznościowe są teraz niezależne od wybranego motywu."
    ]
  },
  {
    "title": "24 grudnia 2026 · 2.1.0-beta.3",
    "version": "2.1.0-beta.3",
    "published": false,
    "changes": [
      "Po pierwszej wizycie na tym urządzeniu kalendarz zapamięta obecnych uczestników. Gdy dołączą kolejne osoby, w powiadomieniach możesz dodać je do znajomych lub pominąć."
    ]
  },
  {
    "title": "24 grudnia 2026 · 2.1.0-beta.2",
    "version": "2.1.0-beta.2",
    "published": false,
    "changes": [
      "Kalendarz możesz zainstalować z poziomu ustawień lub menu przeglądarki.",
      "Bez internetu otworzysz ostatnio pobraną listę nadchodzących zawodów i sprawdzisz swoje deklaracje. Po połączeniu znów możesz je zmieniać."
    ]
  },
  {
    "title": "24 grudnia 2026 · 2.1.0-beta.1",
    "version": "2.1.0-beta.1",
    "published": false,
    "changes": [
      "Po aktualizacji zobaczysz krótkie podsumowanie nowości. Historię zmian znajdziesz też w ustawieniach."
    ]
  },
  {
    "title": "22 grudnia 2026 · Beta",
    "version": null,
    "published": false,
    "changes": [
      "W jednym oknie możesz wyszukać zawody po nazwie lub miejscowości, wybrać dystans i dyscyplinę oraz zmienić sortowanie.",
      "Przy łączeniu filtrów dystans i dyscyplina muszą pasować do tej samej konkurencji."
    ]
  },
  {
    "title": "16 grudnia 2026 · Aktualizacja po wydaniu 2.0",
    "version": null,
    "published": true,
    "changes": [
      "Możesz porównać swój kalendarz z kalendarzem znajomej osoby i szybko znaleźć wspólne starty.",
      "Przy porównywaniu łatwiej rozpoznać, kto wybrał który dystans."
    ]
  },
  {
    "title": "16 grudnia 2026 · 2.0",
    "version": null,
    "published": true,
    "changes": [
      "Dodano kalendarze znajomych i wyróżnienie znajomych na liście uczestników.",
      "Możesz wybrać, komu pokazujesz swoje deklaracje.",
      "Dodano powiadomienia i motywy okolicznościowe."
    ]
  }
];
const appVersion = releases[0].version;
// END RELEASE DATA
const releaseChannel = "beta";
const releaseKey = "calendar_seen_" + releaseChannel;
let displayedFor = null;
function releaseList(entries) {
  return entries.map(item => `<section class="release"><h3>${esc(item.title)}</h3><ul>${item.changes.map(line => `<li>${esc(line)}</li>`).join("")}</ul></section>`).join("");
}
function releaseHistory() {
  return `<details class="release-history"><summary>Historia zmian · ${esc(appVersion)}</summary>${releaseList(releases)}</details>`;
}
function showNews() {
  const user = S.session?.user, dlg = $("#dlg");
  if (!user || !S.me?.approved || dlg.open || !S.prefsReady || displayedFor === user.id) return;
  const seen = user.user_metadata?.[releaseKey];
  if (seen === appVersion) return;
  displayedFor = user.id;
  const previous = releases.findIndex(r => r.version === seen);
  const changes = releases.slice(0, previous > 0 ? previous : releases.findIndex(r => r.published));
  dlg.innerHTML = `<div id="release-news"><div class="news-head"><h2>Co nowego w kalendarzu?</h2><button type="button" id="news-close" aria-label="Zamknij nowości i przypomnij później" title="Później">×</button></div>
    <div class="news-content" tabindex="0">${releaseList(changes)}${releaseHistory()}</div>
    <p class="err" role="alert"></p><div class="row"><button id="news-later">Później</button>
    <button class="primary" id="news-ok">Super, dzięki!</button></div></div>`;
  dlg.showModal();
  const ok = $("#news-ok"), later = $("#news-later"), error = $("#release-news .err");
  const dismiss = $("#news-close");
  dismiss.onclick = later.onclick = () => dlg.close();
  ok.onclick = async () => {
    ok.disabled = dismiss.disabled = later.disabled = true;
    try {
      const result = await sb.auth.updateUser({data:{[releaseKey]:appVersion}});
      if (result.error) throw result.error;
      if (ok.isConnected && S.session?.user.id === user.id) dlg.close();
    } catch {
      error.textContent = "Nie udało się zapisać na koncie. Spróbuj ponownie lub wybierz Później.";
      ok.disabled = dismiss.disabled = later.disabled = false;
    }
  };
}
function dialogHeading(title) {
  return `<div class="dialog-heading"><h2>${esc(title)}</h2><button class="dialog-close" type="button" data-dialog-close aria-label="Zamknij: ${esc(title)}" title="Zamknij">×</button></div>`;
}
function openPreferences() {
  const dlg = $("#dlg"),
    p = S.prefs;
  dlg.innerHTML = `<form id="prefs-form">${dialogHeading("Moje ustawienia")}${socialFields(p)}<p class="sf">Preferencje zapisujemy na Twoim koncie.</p><fieldset><legend>Interesujące mnie dyscypliny</legend>${DISCIPLINES.map((k) => `<label class="pref-option"><input type="checkbox" name="discipline" value="${k}" ${p.disciplines.includes(k) ? "checked" : ""}> ${esc(TYPES[k])}</label>`).join("")}</fieldset><fieldset><legend>Wyświetlanie konkurencji</legend><p class="sf">Jeśli wydarzenie obejmuje kilka dyscyplin:</p><label class="pref-option"><input type="radio" name="mixed_mode" value="matching" ${p.mixed_mode === "matching" ? "checked" : ""}> Pokazuj tylko wybrane przeze mnie dyscypliny</label><label class="pref-option"><input type="radio" name="mixed_mode" value="all" ${p.mixed_mode === "all" ? "checked" : ""}> Pokazuj również pozostałe konkurencje tego wydarzenia</label></fieldset><label class="pref-option"><input type="checkbox" name="hide_out" ${p.hide_out ? "checked" : ""}> Ukrywaj wydarzenia, z których rezygnuję</label><p class="sf">Wydarzenie ukryje się, gdy wszystkie pasujące konkurencje mają status Odpadam.</p><p id="pref-error" class="err"></p><div class="row"><button type="button" id="pref-cancel">Anuluj</button><button class="primary" type="submit">Zapisz</button></div></form>`;
  dlg.showModal();
  $("#prefs-form > .row:last-child").insertAdjacentHTML("beforebegin", `<section class="app-tools" id="beta-app-tools"><h3>Aplikacja</h3>
    <p class="sf">BETA działa w przeglądarce. Instalacja, tryb offline i powiadomienia systemowe są dostępne w głównej wersji.</p>
    <div class="row"><button id="refresh-calendar" type="button">Odśwież aplikację</button><a class="btn" href="../">Otwórz główną wersję</a></div></section>` + releaseHistory());
  if(S.me?.approved){
    $("#beta-app-tools").insertAdjacentHTML("afterend",'<fieldset id="calendar-feed"><legend>Moje starty · iCal</legend>Ładowanie…</fieldset>');
    setupFeed();
  }
  const initial = JSON.stringify([...new FormData($("#prefs-form"))]);
  $("#refresh-calendar").onclick = () => {
    if(initial !== JSON.stringify([...new FormData($("#prefs-form"))]) &&
       !confirm("Odświeżenie usunie niezapisane zmiany ustawień. Kontynuować?")) return;
    location.reload();
  };
  $("#pref-cancel").onclick = () => dlg.close();
  $("#prefs-form").onsubmit = async (ev) => {
    ev.preventDefault();
    const f = ev.currentTarget,
      fd = new FormData(f),
      disciplines = fd.getAll("discipline"),
      uid = S.me.user_id;
    if (!disciplines.length) {
      $("#pref-error").textContent = "Wybierz przynajmniej jedną dyscyplinę.";
      return;
    }
    const p = {
      ...(S.me.approved
        ? {
            friends: fd.getAll("friends"),
            excluded: [
              ...fd.getAll("excluded"),
              ...(S.prefs.excluded || []).filter((id) => S.users[id]?.is_admin),
            ],
            audience: fd.get("audience"),
            introduced: true,
          }
        : {}),
      disciplines,
      mixed_mode: fd.get("mixed_mode"),
      hide_out: fd.has("hide_out"),
    };
    dlg.dataset.busy = "1";
    f.querySelectorAll("input,button").forEach((x) => (x.disabled = true));
    try {
      checkResult(
        await sb.from("user_preferences").upsert({ user_id: uid, ...p }),
      );
      if (S.me?.user_id === uid) {
        S.prefs = p;
        S.showAll = false;
        ++loadVersion;
        dlg.close();
        await load();
      }
    } catch (e) {
      $("#pref-error").textContent = e.message;
    } finally {
      delete dlg.dataset.busy;
      f.querySelectorAll("input,button").forEach((x) => (x.disabled = false));
    }
  };
}

const esc = (t) =>
  String(t ?? "").replace(
    /[&<>"']/g,
    (c) =>
      ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[
        c
      ],
  );
const avatar = (u) =>
  u?.avatar_url
    ? `<img class="av" src="${esc(u.avatar_url)}" alt="" referrerpolicy="no-referrer">`
    : `<img class="av" alt="">`;

const emptyFilters = () => ({text:"", min:"", max:"", types:[], order:"date"});
let filters = emptyFilters();
sb.auth.onAuthStateChange((_e, session) => {
  if (S.session?.user.id !== session?.user.id) {
    if (S.session && (session || navigator.onLine)) forgetCalendar();
    displayedFor = null;
    filters = emptyFilters();
    $("#dlg").close();
    Object.assign(S, {
      me: null,
      notes: [],
      newcomers: [],
      promptedMembers: new Set(), adminSuggestions: [], promptedAdmin: new Set(), promptedNotes: new Set(),
      suggestions: 0,
      tab: 2,
      welcomed: null,
      personId: null,
      personal: [],
      error: "",
    });
  }
  if (!session && navigator.onLine) forgetCalendar();
  S.session = session;
  setTimeout(load, 0);
});

async function load() {
  const version = ++loadVersion;
  if (!S.session) {
    S.me = null;
    S.prefsUid = null;
    S.prefs = defaultPrefs();
    S.prefsReady = false;
    S.showAll = false;
    S.events = [];
    S.races = [];
    S.rsvps = [];
    S.users = {};
    S.pending = [];
    S.emails = {};
    return render();
  }
  try {
    const uid = S.session.user.id;
    const { data: me } = checkResult(
      await sb
        .from("allowed_users")
        .select("*")
        .eq("user_id", uid)
        .maybeSingle(),
    );
    if (version !== loadVersion) return;
    S.me = me;
    if (!me?.approved || me.blocked) forgetCalendar();
    if (S.prefsUid !== uid) {
      S.prefsUid = uid;
      S.prefs = defaultPrefs();
      S.prefsReady = false;
      S.showAll = false;
    }
    if (me?.blocked) {
      S.events = [];
      S.races = [];
      S.rsvps = [];
      S.users = {};
      S.pending = [];
      S.emails = {};
      return render();
    }
    if (me) {
      void sb.rpc("touch_activity").then((r) => {
        if (r.error) console.warn(r.error.message);
      });
      const [ev, rs, rc, us, ic, pref, extra, medals, results, details] = await Promise.all([
        sb.from("events").select("*").order("event_date"),
        sb.from("rsvps").select("*"),
        sb.from("event_races").select("*"),
        sb.from("allowed_users").select("*"),
        sb.rpc("interest_count_pairs"),
        sb
          .from("user_preferences")
          .select("*")
          .eq("user_id", uid)
          .maybeSingle(),
        extras(me),
        sb.from("medals").select("*"),
        sb.from("race_results").select("*").eq("user_id",uid),
        sb.from("race_result_details").select("race_id,category_label,category_total,open_total,trophy_place,gender_label,gender_place,gender_total").eq("user_id",uid),
      ]);
      if (version !== loadVersion) return;
      [ev, rs, rc, us, ic].forEach(checkResult);
      Object.assign(S, extra);
      S.awardError=!!(medals.error || results.error);
      S.medals=medals.data||[];
      S.detailsError=!!details.error;
      S.results=(results.data||[]).map(row=>({...row,...details.data?.find(d=>d.race_id===row.race_id)}));
      S.tab =
        (me.approved?[0, 1, 2, 3]:[0, 1, 2]).find(
          (i) => String(i) === localStorage.getItem("tab:" + uid),
        ) ?? 2;
      S.prefsReady = !pref.error;
      if (!pref.error) S.prefs = pref.data || defaultPrefs();
      else {
        S.prefs = defaultPrefs();
        console.warn("Preferencje:", pref.error.message);
      }
      S.events = ev.data || [];
      S.rsvps = (rs.data || []).map((x) => ({
        ...x,
        status: normStatus(x.status),
      }));
      S.races = rc.data || [];
      S.users = Object.fromEntries(
        (us.data || []).filter((u) => u.approved).map((u) => [u.user_id, u]),
      );
      S.pending = me.is_admin
        ? (us.data || []).filter((u) => !u.approved && !u.blocked)
        : [];
      S.counts = {};
      S.evCounts = {};
      (ic.data || []).forEach((x) => {
        if (x.rc) S.counts[x.rc] = x;
        else S.evCounts[x.ev] = x;
      });
      S.emails = {};
      findNewcomers();

      if (S.error.startsWith("Błąd odczytu:")) S.error = "";
    }
    render();
    maybeWelcome();
  } catch (err) {
    if (version !== loadVersion) return;
    if (!navigator.onLine || /failed to fetch|networkerror|load failed|network request failed|fetch failed|timeout/i.test(err.message)) {
      offlinePreview();
      return;
    }
    S.error = "Błąd odczytu: " + err.message;
    render();
  }
}


const normalizeSearch = value => String(value || "").toLowerCase().normalize("NFD").replace(/\p{M}/gu,"").replaceAll("ł","l");

function filterCalendar(events) {
  const {text,min,max,types,order} = filters;
  const byRace = min !== "" || max !== "" || types.length;
  const query = normalizeSearch(text);
  const distances = new Map();
  const result = events.filter(e => {
    if (query && !normalizeSearch([e.name,e.location].join(" ")).includes(query)) return false;
    if (!byRace && order !== "distance") return true;
    const races = e.personal ? [] : visibleRaces(e);
    const matching = races.filter(r => (!types.length || types.includes(r.type)) &&
      (min === "" || (r.distance_km != null && +r.distance_km >= +min)) &&
      (max === "" || (r.distance_km != null && +r.distance_km <= +max)));
    distances.set(e, Math.min(...matching.map(r => Number(r.distance_km ?? Infinity))));
    return !byRace || matching.length > 0;
  });
  if (order === "distance") result.sort((a,b) => distances.get(a)-distances.get(b));
  if (order === "name") result.sort((a,b) => a.name.localeCompare(b.name,"pl",{numeric:true}));
  return result;
}

function filterControls() {
  const active = filters.text || filters.min || filters.max || filters.types.length || filters.order !== "date";
  return `<span class="filter-tools"><button id="filters" aria-haspopup="dialog" class="${active ? "primary" : ""}">Filtry${active ? " •" : ""}</button>${active ? ' <button id="clear-filters">Wyczyść</button>' : ""}</span>`;
}

function setFilters(next) {
  filters = next;
  render();
  $("#filters").focus({preventScroll:true});
}

function openFilters() {
  const dlg = $("#dlg");
  dlg.innerHTML = `<form id="filter-form">
    <h2>Filtry i sortowanie</h2>
    <label>Nazwa lub miejscowość<input name="query" type="search" placeholder="np. Poznań" autofocus></label>
    <div style="display:grid;grid-template-columns:1fr 1fr;gap:12px">
      <label>Od (km)<input name="low" type="number" step="any" min="0" inputmode="decimal"></label>
      <label>Do (km)<input name="high" type="number" step="any" min="0" inputmode="decimal"></label>
    </div>
    <fieldset style="border:1px solid var(--line);border-radius:8px;margin:14px 0;padding:10px">
      <legend>Dyscypliny</legend>
      <small class="sf">Bez zaznaczenia uwzględniamy wszystkie widoczne dyscypliny.</small>
      ${DISCIPLINES.map(k => `<label class="pref-option"><input name="sport" type="checkbox" value="${k}" ${filters.types.includes(k) ? "checked" : ""}>${esc(TYPES[k])}</label>`).join("")}
    </fieldset>
    <label>Sortuj według<select name="ordering">
      <option value="date">Daty – od najbliższych</option>
      <option value="name">Nazwy – A–Z</option>
      <option value="distance">Dystansu – od najkrótszego</option>
    </select></label>
    <p role="alert" class="err"></p>
    <div class="row" style="flex-wrap:wrap"><button type="button" id="reset-filter">Wyczyść</button><button type="button" id="cancel-filter">Anuluj</button><button class="primary" type="submit">Zastosuj</button></div>
  </form>`;
  const form = $("#filter-form"), fields = form.elements;
  fields.query.value = filters.text;
  fields.low.value = filters.min;
  fields.high.value = filters.max;
  fields.ordering.value = filters.order;
  $("#cancel-filter").onclick = () => dlg.close();
  $("#reset-filter").onclick = () => {dlg.close(); setFilters(emptyFilters());};
  form.onsubmit = ev => {
    ev.preventDefault();
    const min = fields.low.value, max = fields.high.value;
    if (min && max && +min > +max) {
      form.querySelector(".err").textContent = "Górna granica dystansu musi być co najmniej równa dolnej.";
      fields.high.focus();
      return;
    }
    dlg.close();
    setFilters({text:fields.query.value.trim(),min,max,types:new FormData(form).getAll("sport"),order:fields.ordering.value});
  };
  dlg.showModal();
}

function headerAction(id, label, icon, count = 0, disabled = false) {
  const icons = {
    shield: '<path d="M12 22s8-3.5 8-11V5l-8-3-8 3v6c0 7.5 8 11 8 11Z"/><path d="m9 12 2 2 4-4"/>',
    bell: '<path d="M18 8a6 6 0 0 0-12 0c0 7-3 7-3 9h18c0-2-3-2-3-9M10 21h4"/>',
    settings: '<path d="M12 2h2l.7 2.3 2 .9 2.1-1.1 1.4 1.4-1.1 2.1.9 2L22 10v4l-2 .4-.9 2 1.1 2.1-1.4 1.4-2.1-1.1-2 .9L14 22h-4l-.7-2.3-2-.9-2.1 1.1-1.4-1.4 1.1-2.1-.9-2L2 14v-4l2-.4.9-2-1.1-2.1 1.4-1.4 2.1 1.1 2-.9L10 2h2Z"/><circle cx="12" cy="12" r="3"/>',
    logout: '<path d="M10 17v3H4V4h6v3m5 1 4 4-4 4m-7-4h11"/>'
  };
  const title = count ? `${label} (${count})` : label;
  return `<button type="button" class="header-action" id="${esc(id)}" title="${esc(title)}" aria-label="${esc(title)}"${disabled ? " disabled" : ""}><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false">${icons[icon]}</svg>${count ? `<span class="header-badge${id === "pend" ? " admin-badge" : ""}" aria-hidden="true">${count > 99 ? "99+" : count}</span>` : ""}</button>`;
}
function render() {
  syncTheme(S.session && S.me?.approved && !S.me.blocked ? S.me : null);
  const app = $("#app");
  if (!S.session) {
    app.innerHTML = `<div class="center"><h1>Kalendarz startowy β</h1><p>Razem na start.</p>
      ${S.error ? `<p class="err">${esc(S.error)}</p>` : ""}<button class="primary" id="login">Zaloguj przez Google</button></div>`;
    return;
  }
  if (!S.me) {
    app.innerHTML = `<div class="center"><h1>Chwileczkę…</h1>${S.error ? `<p class="err">${esc(S.error)}</p>` : ""}${S.error ? '<button onclick="location.reload()">Spróbuj ponownie</button>' : "<p>Twoje konto jest jeszcze zakładane. Odśwież stronę za moment.</p>"}<button id="logout">Wyloguj</button></div>`;
    return;
  }
  if (S.me.blocked) {
    app.innerHTML = `<div class="center"><h1>Konto zablokowane</h1><p>Skontaktuj się z administratorem.</p><button id="logout">Wyloguj</button></div>`;
    return;
  }
  const ok = S.me.approved;
  if (!ok || !S.users[S.personId]) S.personId = null;
  const today = localDateISO();
  document.title =
    (S.pending.length + (S.suggestions || 0)
      ? `(${S.pending.length + (S.suggestions || 0)}) `
      : "") + "Kalendarz startowy β";
  const dated = [...S.events, ...(S.personal || [])]
    .sort((a, b) => a.event_date.localeCompare(b.event_date))
    .filter((e) => S.past || (e.end_date || e.event_date) >= today);
  const list = filterCalendar(dated.filter((e) => inTab(e) && (e.personal || eventVisible(e))));
  app.classList.toggle("quick-mode", S.quick);
  app.innerHTML = `
    <header class="calendar-header"><h1>Kalendarz startowy β</h1>
      <div class="me"><div class="header-identity">${avatar(S.me)}<span title="${esc(S.me.name)}">${esc(S.me.name)}</span></div><div class="header-actions">
      ${ok && S.me.is_admin ? headerAction("pend", "Administracja", "shield", S.pending.length + (S.suggestions || 0)) : ""}
      ${ok ? headerAction("inbox", "Powiadomienia", "bell", adminQueue().length + inboxUnreadCount() + (S.newcomers?.length || 0)) : ""}
      ${headerAction("prefs", "Moje ustawienia", "settings", 0, !S.prefsReady)}${headerAction("logout", "Wyloguj", "logout")}</div></div></header>
${ok ? navigation() : ""}${ok && S.tab === 1 ? personFilter() : ""}    ${ok ? "" : `<div class="panel"><b>Czekasz na zatwierdzenie.</b> Możesz przeglądać wydarzenia i zaznaczać swoje statusy, ale inni zobaczą je dopiero po zatwierdzeniu Twojego konta przez admina.</div>`}
    ${ok && S.tab===3 ? awardShelf() : `<div class="bar"><span>${ok ? `<button class="primary" id="suggest">Zasugeruj wydarzenie</button> <button id="personal">+ Prywatne</button> ` : ""}${S.me.is_admin ? `<button id="add">Dodaj wydarzenie</button> ` : ""}${S.me.is_admin ? `<button id="imp">Import JSON</button> <button id="merge">Scal wydarzenia</button>` : ""}</span>
      <label><input type="checkbox" id="past" ${S.past ? "checked" : ""}> Pokaż minione</label></div>
    <div class="pref-bar">${filterControls()}${S.tab===0?myPlansControl():""}<label ${S.tab===0||selectedPerson() ? "hidden" : ""}><input type="checkbox" id="show-all" ${S.showAll ? "checked" : ""}> Pokaż wszystkie dyscypliny i statusy</label><span class="sf">${list.length} / ${dated.length} wydarzeń</span></div>
    ${!S.prefsReady ? '<p class="sf">Ustawienia niedostępne – wyświetlamy wszystkie wydarzenia.</p>' : ""}
    ${S.error ? `<p class="err">${esc(S.error)}</p>` : ""}
    ${list.length ? list.map((e) => (e.personal ? personalCard(e) : card(e))).join("") : `<div class="panel center">Brak wydarzeń pasujących do filtrów.</div>`}`}`;
  if(ok && S.tab===3)return;
  $("#filters").onclick = openFilters;
  if ($("#clear-filters")) $("#clear-filters").onclick = () => setFilters(emptyFilters());
}

const fmt = (d, o) => new Date(d + "T00:00").toLocaleDateString("pl-PL", o);
const isUrl = (u) => /^https?:\/\//.test(u || "");

function usersIcon() {
  return '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M22 21v-2a4 4 0 0 0-3-3.87M16 3.13a4 4 0 0 1 0 7.75"/></svg>';
}
const COLLISION_STATUSES = new Set(["signed", "keen", "likely"]);
function eventOverlap(a, b) {
  return (
    a.event_date <= (b.end_date || b.event_date) &&
    b.event_date <= (a.end_date || a.event_date)
  );
}
function raceWindow(r, e) {
  return [
    r.race_date || e.event_date,
    r.race_date || e.end_date || e.event_date,
  ];
}
function personalCollisions(r) {
  const e = S.events.find((x) => x.id === r.event_id);
  if (!e) return [];
  const [a, b] = raceWindow(r, e);
  return S.rsvps
    .filter(
      (x) =>
        x.user_id === S.me.user_id &&
        x.race_id !== r.id &&
        COLLISION_STATUSES.has(x.status),
    )
    .flatMap((x) => {
      const other = S.races.find((y) => y.id === x.race_id),
        ev = other && S.events.find((y) => y.id === other.event_id);
      if (!ev) return [];
      const [c, d] = raceWindow(other, ev);
      return a <= d && c <= b
        ? [
            {
              event: ev,
              race: other,
              status: x.status,
              tentative:
                e.date_confirmed === false || ev.date_confirmed === false,
            },
          ]
        : [];
    });
}
function collisionLabel(x) {
  return (
    x.event.name +
    " – " +
    (x.race.name || x.race.distance || "Bieg") +
    " (" +
    STATUSES.find(([k]) => k === x.status)?.[1] +
    ")" +
    (x.tentative ? " [termin szacunkowy]" : "")
  );
}
function countPair(ids, id, kind) {
  const p =
    S.tab === 1
      ? friendCounts(ids)
      : (kind === "race" ? S.counts : S.evCounts)[id] || {};
  const signed = Number(p.signed || 0),
    keen = Number(p.keen || 0);
  return `<button type="button" class="participant-count" data-people="${id}" data-kind="${kind}" aria-label="${S.tab === 1 ? "Znajomi" : "Deklaracje"}: ${signed} zapisanych, ${keen} chętnych. Pokaż szczegóły" title="Pokaż deklaracje"><span class="signed-count" title="Zapisani"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="12" r="9"/><path d="m8 12 3 3 5-6"/></svg>${signed}</span><span title="Chętni, bez zapisanych">${usersIcon()}${keen}</span></button>`;
}
function openPeople(id, kind, tab = "people") {
  const d = $("#dlg"),
    race = kind === "race" ? S.races.find((r) => r.id === id) : null,
    e = S.events.find((x) => x.id === (race ? race.event_id : id));
  if (!e) return;
  const races = race ? [race] : S.races.filter((r) => r.event_id === e.id),
    ids = new Set(races.map((r) => r.id)),
    rows = S.rsvps.filter((x) => ids.has(x.race_id));
  const groups = STATUSES.map(([k, label]) => {
    const people = new Map();
    for (const x of rows.filter((x) => x.status === k)) {
      const r = races.find((r) => r.id === x.race_id);
      if (!people.has(x.user_id)) people.set(x.user_id, []);
      people.get(x.user_id).push(esc((r.name || r.distance || "Bieg") + (x.bib_number && k==="signed" ? " · nr " + x.bib_number : ""))+listMark(x));
    }
    return (
      '<section class="people-group"><h3 style="color:var(--' +
      k +
      ')">' +
      esc(label) +
      " (" +
      people.size +
      ")</h3>" +
      ([...people]
        .sort(([a], [b]) => Number(isFriend(b)) - Number(isFriend(a)))
        .map(([uid, names]) => {
          const u = S.users[uid] || (uid === S.me.user_id ? S.me : null);
          const own = uid === S.me.user_id;
          return (
            '<div class="people-row' +
            (own ? " people-self" : "") +
            '">' +
            (u && !own
              ? `<button class="profile-link" data-profile="${uid}">${avatar(u)}${esc(u.name || "Użytkownik")}</button>`
              : u
                ? avatar(u)
                : "") +
            "<div>" +
            (own || !u ? esc(u?.name || "Użytkownik") : "") +
            (isFriend(uid)
              ? ' <span class="friend-mark" role="img" aria-label="Znajomy" title="Znajomy">' +
                usersIcon() +
                "</span>"
              : "") +
            (own ? ' <span class="people-you">Ty</span>' : "") +
            (race && !names[0]?.includes(" · nr ") && !names[0]?.includes("✅")
              ? ""
              : '<span class="sf">' + names.join(" · ") + "</span>") +
            "</div></div>"
          );
        })
        .join("") || '<p class="sf">Brak deklaracji</p>') +
      "</section>"
    );
  }).join("");
  d.innerHTML =
    '<div class="people-close-top"><button type="button" id="people-x" aria-label="Zamknij okno">×</button></div><h2>' +
    esc(e.name) +
    "</h2>" +
    (race ? "<p>" + esc(race.name || race.distance || "Bieg") + "</p>" : "") +
    '<div class="people-tabs"><button id="people-tab" aria-pressed="' +
    (tab === "people") +
    '">Uczestnicy</button><button id="mine-tab" aria-pressed="' +
    (tab === "mine") +
    '">Moje deklaracje</button></div>' +
    (tab === "mine"
      ? races
          .map((r) => {
            const mine = S.rsvps.find(
              (x) => x.race_id === r.id && x.user_id === S.me.user_id,
            )?.status;
            return (
              '<section class="people-mine"><h3>' +
              esc(r.name || r.distance || "Bieg") +
              '</h3><div class="rsvp">' +
              STATUSES.map(
                ([k, l]) =>
                  '<button data-rsvp="' +
                  r.id +
                  '" data-status="' +
                  k +
                  '" aria-pressed="' +
                  (mine === k) +
                  '" style="' +
                  (mine === k
                    ? "background:var(--" +
                      k +
                      ");border-color:var(--" +
                      k +
                      ")"
                    : "") +
                  '">' +
                  esc(l) +
                  "</button>",
              ).join("") +
              "</div></section>"
            );
          })
          .join("") +
        '<p class="sf">Ponowne kliknięcie aktywnego statusu usuwa deklarację.</p><p class="err">' +
        esc(S.error || "") +
        "</p>"
      : S.me.approved
        ? (S.tab === 1
            ? '<p class="sf">Tu widzisz wszystkie udostępnione Ci deklaracje. W każdej grupie znajomi są na początku.</p>'
            : "") + groups
        : "<p>Listę uczestników zobaczysz po zatwierdzeniu konta.</p>") +
    '<button id="people-close">Zamknij</button>';
  if (!d.open) d.showModal();
  $("#people-close").onclick = () => d.close();
  $("#people-x").onclick = () => d.close();
  $("#people-tab").onclick = () => openPeople(id, kind, "people");
  $("#mine-tab").onclick = () => openPeople(id, kind, "mine");
  d.dataset.peopleId = id;
  d.dataset.peopleKind = kind;
}
function openSuggestion() {
  const d = $("#dlg");
  d.innerHTML =
    '<form id="suggest-form"><h2>Zasugeruj wydarzenie</h2><label>Nazwa<input name="name" required maxlength="250"></label><label>Link (opcjonalnie)<input name="url" type="url" maxlength="2000"></label><label>Uwagi<textarea name="notes" maxlength="4000"></textarea></label><p class="err" id="suggest-error"></p><button type="button" id="suggest-cancel">Anuluj</button> <button class="primary">Wyślij sugestię</button></form>';
  d.showModal();
  $("#suggest-cancel").onclick = () => d.close();
  $("#suggest-form").onsubmit = async (ev) => {
    ev.preventDefault();
    const f = ev.currentTarget,
      b = f.querySelector("button.primary");
    b.disabled = true;
    try {
      const x = Object.fromEntries(new FormData(f));
      checkResult(
        await sb.from("event_suggestions").insert({
          name: x.name.trim(),
          url: x.url || null,
          notes: x.notes || null,
        }),
      );
      d.close();
      alert("Sugestia wysłana.");
    } catch (e) {
      $("#suggest-error").textContent = e.message;
    } finally {
      b.disabled = false;
    }
  };
}

function resourceLink(url,label){
  return isUrl(url)?`<a href="${esc(url)}" target="_blank" rel="noopener noreferrer">${label}</a>`:"";
}
function googleRaceLink(r) {
  const event=S.events.find(e=>e.id===r.event_id);
  if(!event)return "";
  const day=r.race_date||event.event_date;
  const zone="Europe/Warsaw";
  const minutes=Math.max(60,30*Math.ceil((Number(r.distance_km)||0)/5));
  const compact=d=>d.toISOString().replace(/[-:]/g,"").slice(0,15)+"Z";
  let dates, hint;
  if(r.start_time){
    const target=Date.parse(day+"T"+r.start_time+"Z");
    const fmt=new Intl.DateTimeFormat("en-GB",{timeZone:zone,timeZoneName:"longOffset"});
    const offsetAt=ms=>fmt.formatToParts(new Date(ms)).find(x=>x.type==="timeZoneName").value.slice(3);
    const winter=target-3600000;
    const start=Date.parse(day+"T"+r.start_time+offsetAt(winter));
    dates=compact(new Date(start))+"/"+compact(new Date(start+minutes*60000));
    hint="Szacowany czas: "+Math.floor(minutes/60)+" godz."+(minutes%60?" 30 min":"");
  }else{
    dates=day.replaceAll("-","")+"/"+compact(new Date(Date.parse(day+"T00:00:00Z")+86400000)).slice(0,8);
    hint="Bez godziny startu · cały dzień";
  }
  const query=new URLSearchParams({action:"TEMPLATE",text:[event.name,r.name||r.distance].filter(Boolean).join(" · "),
    dates,stz:zone,etz:zone,location:event.location||"",details:[event.date_confirmed===false?"Termin wstępny":"",r.distance,isUrl(event.url)?event.url:""].filter(Boolean).join("\n")});
  return `<div class="google-start"><a target="_blank" rel="noopener noreferrer" href="https://calendar.google.com/calendar/render?${esc(query.toString())}">Dodaj do Kalendarza Google ↗</a>
    <small class="sf">${hint}. Osobna kopia bez aktualizacji. Jeśli korzystasz z „Moich startów”, możesz zobaczyć ten bieg dwa razy.</small></div>`;
}

function raceHtml(r) {
  const declaration = S.rsvps.find(
    (x) => x.race_id === r.id && x.user_id === S.me.user_id,
  );
  const mine = declaration?.status;
  const when = [
    r.race_date
      ? fmt(r.race_date, { weekday: "short", day: "numeric", month: "short" })
      : "",
    (r.start_time || "").slice(0, 5),
  ]
    .filter(Boolean)
    .join(" ");
  const fee = currentFee(r.fees);
  const facts =
    [
      r.name && r.distance
        ? `<span class="race-distance">${esc(r.distance)}${typeIcon(r.type)}</span>`
        : "",
      TRAILY.includes(r.type) && r.elevation_m
        ? esc("↑ " + r.elevation_m + " m")
        : "",
      esc(when),
    ]
      .filter(Boolean)
      .join(" · ") +
    (fee ? ` · wpisowe <strong>${esc(fee)}</strong>${feeWarning(r.fees)}` : "");
  const myLabel = STATUSES.find(([k]) => k === mine)?.[1];
  const conflicts = COLLISION_STATUSES.has(mine) ? personalCollisions(r) : [];
  return `<details class="race" data-id="${r.id}" ${S.quick || S.open.has(r.id) ? "open" : ""}>
    <summary><div class="race-main"><h3>${esc(r.name || r.distance || "Bieg")}${!r.name || !r.distance ? typeIcon(r.type) : ""}</h3><span class="sf">${facts}</span></div><div class="race-meta">
      <span class="badge s-${r.spots}">${SPOTS[r.spots]}</span>${countPair([r.id], r.id, "race")}
      ${mine ? `<span class="chip" style="background:var(--${mine})">${esc(myLabel)}${mine==="signed" && declaration.bib_number?" · nr "+esc(declaration.bib_number):""}</span>` : ""}</div></summary>
    <div class="race-body">
      ${conflicts.length ? `<p class="collision-note">⚠ Możliwa kolizja terminów: ${esc(conflicts.map(collisionLabel).join("; "))}</p>` : ""}
      ${r.notes ? `<p class="desc">${esc(r.notes)}</p>` : ""}
      ${[resourceLink(r.url,"Zapisy"),resourceLink(r.start_list_url,"Lista startowa"),resourceLink(r.results_url,"Wyniki")].filter(Boolean).join(" · ")}
      <div class="rsvp" role="group" aria-label="Twój status: ${esc(r.name || r.distance)}">${STATUSES.map(
        ([k, l]) =>
          `<button data-rsvp="${r.id}" data-status="${k}" aria-pressed="${mine === k}" style="${mine === k ? `background:var(--${k});border-color:var(--${k})` : ""}">${l}</button>`,
      ).join("")}</div>
      </div></details>`;
}

function listMark(x){
  if(x?.status!=="signed" || !x.listed_at)return "";
  const label="Potwierdzono na liście startowej · "+new Date(x.listed_at).toLocaleDateString("pl-PL");
  return ' <span role="img" aria-label="'+label+'" title="'+label+'">✅</span>';
}
function signedStarts(e){
  const starts=S.races.filter(r=>r.event_id===e.id).map(r=>[r,S.rsvps.find(x=>x.race_id===r.id&&x.user_id===S.me.user_id&&x.status==="signed")]).filter(([,x])=>x);
  if(!starts.length)return "";
  return '<section class="event-starts"><h3>'+ (starts.length===1?"Twój start":"Twoje starty")+'</h3>'+starts.map(([r,x])=>`<div class="start-entry">
     <strong>${esc([r.name,r.distance,r.race_date&&fmt(r.race_date,{day:"numeric",month:"short"}),r.start_time?.slice(0,5)].filter(Boolean).join(" · "))}</strong>
     ${S.me.approved && !S.awardError && S.medals?.some(m=>m.race_id===r.id) ? awardEntries().filter(a=>a.race_id===r.id).map(awardCard).join("") : ""}
     ${x.listed_at?listMark(x)+" Na liście startowej":""}
     <div class="bib-edit"><label>Nr startowy <input type="text" maxlength="32" autocomplete="off" placeholder="np. 007A" value="${esc(x.bib_number||"")}"></label>
     <button type="button" data-bib="${r.id}">Zapisz numer</button>
     <small class="sf" role="status">Widoczny razem z deklaracją. Puste pole usuwa numer.</small></div>
     ${googleRaceLink(r)}</div>`).join("")+"</section>";
}
function card(e) {
  const races = visibleRaces(e).sort(
    (a, b) =>
      (a.race_date || e.event_date).localeCompare(
        b.race_date || e.event_date,
      ) || (a.start_time || "").localeCompare(b.start_time || ""),
  );
  const overlaps = [
    ...new Map(
      S.races
        .filter(
          (r) =>
            r.event_id === e.id &&
            S.rsvps.some(
              (x) =>
                x.race_id === r.id &&
                x.user_id === S.me.user_id &&
                COLLISION_STATUSES.has(x.status),
            ),
        )
        .flatMap(personalCollisions)
        .map((x) => [x.race.id, x]),
    ).values(),
  ];
  const multi = e.end_date && e.end_date !== e.event_date;
  const d1 = new Date(e.event_date + "T00:00"),
    d2 = multi ? new Date(e.end_date + "T00:00") : d1;
  const mon =
    fmt(e.event_date, { month: "short" }) +
    (d2.getMonth() !== d1.getMonth()
      ? "–" + fmt(e.end_date, { month: "short" })
      : "") +
    " " +
    d2.getFullYear();
  const canEdit = e.created_by === S.me.user_id || S.me.is_admin;
  const ids = races.map((r) => r.id);
  const best = STATUSES.map(([k]) => k).find((k) =>
    S.rsvps.some(
      (x) =>
        ids.includes(x.race_id) && x.user_id === S.me.user_id && x.status === k,
    ),
  );
  const chip =
    !selectedPerson() && best
      ? `<span class="chip" style="background:var(--${best})">${esc(STATUSES.find(([k]) => k === best)[1])}</span>${listMark(S.rsvps.find(x=>ids.includes(x.race_id)&&x.user_id===S.me.user_id&&x.listed_at))}`
      : "";
  return `<details class="event" data-id="${e.id}" ${S.quick || S.openEv.has(e.id) ? "open" : ""}>
    <summary>
      <div class="date" data-month="${d1.getMonth() + 1}"><div class="day${multi ? " multi" : ""}">${e.date_confirmed === false ? "~" : ""}${d1.getDate()}${multi ? "–" + d2.getDate() : ""}</div><div class="mon">${mon}</div></div>
      <div class="eh"><div class="event-float"><div class="event-types">${[...new Set(races.map((r) => r.type))].map(typeIcon).join("")}</div>${countPair(
        S.races.filter((r) => r.event_id === e.id).map((r) => r.id),
        e.id,
        "event",
      )}</div><h2>${esc(e.name)}</h2><div class="sf event-location">${e.location ? `<span>${esc(e.location)}</span>` : ""}${e.date_confirmed === false ? '<span class="date-estimate">Termin szacunkowy</span>' : ""}${chip}${overlaps.length ? `<span class="personal-warning" title="${esc(overlaps.map(collisionLabel).join("; "))}" aria-label="Możliwa kolizja deklaracji">⚠</span>` : ""}</div>${comparison(e)}</div>
    </summary>
    <div class="body">
      <div class="event-tools">${resourceLink(e.rules_url,"Regulamin")}${e.description ? `<details class="more"><summary>Opis</summary><p class="desc">${esc(e.description)}</p></details>` : ""}${isUrl(e.url) ? `<a href="${esc(e.url)}" target="_blank" rel="noopener">Strona wydarzenia <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><path d="M13 5h6v6M19 5l-9 9M19 13v6H5V5h6"/></svg></a>` : ""}</div>
      ${overlaps.length ? `<p class="collision-note">Możliwa kolizja Twoich deklaracji: ${esc(overlaps.map(collisionLabel).join("; "))}</p>` : ""}
      ${signedStarts(e)}
      ${races.map(raceHtml).join("")}${S.races.filter((r) => r.event_id === e.id).length > races.length ? `<p class="sf">Ukryte konkurencje: ${S.races.filter((r) => r.event_id === e.id).length - races.length}</p>` : ""}
      ${canEdit ? `<div class="owner"><button data-edit="${e.id}">Edytuj</button><button data-del="${e.id}">Do kosza</button></div>` : ""}
    </div></details>`;
}

const TYPES = {
  trail: "Trail",
  uliczny: "Uliczny",
  nw: "Nordic walking",
  sztafeta_uliczna: "Sztafeta uliczna",
  sztafeta_trailowa: "Sztafeta trailowa",
};
const TRAILY = ["trail", "sztafeta_trailowa"];

const TYPE_COLORS = {
  uliczny: "#2563eb",
  trail: "#16803d",
  sztafeta_uliczna: "#9333ea",
  sztafeta_trailowa: "#0d9488",
  nw: "#a16207",
};
const SHOE =
  "M2.5 8 Q3 6 5 7 Q7 9 9 8 L11 6.5 Q12 6 13 8 L16 11 Q17 12 20 11.5 Q22 11 22 13 Q22.5 15 20 16.5 Q16 19 10 17.5 L3.5 16.5 Q1.5 16 1.5 14 L2 10 Q2 9 2.5 8 Z";
const SOLE = "M1.8 13 Q5 14 8 14 Q11 14 14 15 Q18 16 22 13";
let iconSeq = 0;
function typeIcon(type) {
  if (!Object.hasOwn(TYPES, type)) return "";
  const trail = TRAILY.includes(type),
    relay = type.startsWith("sztafeta"),
    id = "shoe-mask-" + ++iconSeq;
  let body = "";
  if (type === "nw")
    body =
      '<path d="M7.5 2 L3 22 M18.5 2 L14 22 M5.5 3 L9 4 M16.5 3 L20 4 M6 6 Q1 4 4 9 L5.5 10 M17 6 Q12 4 15 9 L16.5 10 M2 18 L5 19 M13 18 L16 19"/>';
  else {
    const front = trail
      ? relay
        ? "translate(.5 7) scale(.84)"
        : "translate(0 4)"
      : relay
        ? "translate(1 3) rotate(29 12 12) scale(.84)"
        : "rotate(32 12 12)";
    const back = trail
      ? "translate(3.5 2.5) scale(.84)"
      : "translate(4 -1.5) rotate(29 12 12) scale(.84)";
    if (trail) body += '<path d="M14 6 L17 1.5 L20 5 L21.5 3.5 L23 6.5"/>';
    if (relay)
      body +=
        '<defs><mask id="' +
        id +
        '"><rect width="24" height="24" fill="white" stroke="none"/><g transform="' +
        front +
        '"><path d="' +
        SHOE +
        '" fill="black" stroke="black" stroke-width="3.6"/></g></mask></defs><g mask="url(#' +
        id +
        ')"><g transform="' +
        back +
        '"><path d="' +
        SHOE +
        '"/><path d="' +
        SOLE +
        '"/></g></g>';
    body +=
      '<g transform="' +
      front +
      '"><path d="' +
      SHOE +
      '"/><path d="' +
      SOLE +
      '"/>' +
      (trail
        ? '<path d="M4 17 V18.5 H6.5 V17.5 M11 17.7 V19 H13.5 V17.7 M17.5 17.5 V18.5 L20 18 V16.8"/>'
        : '<path d="M12 8.5 L10 10 M14 10.5 L12 12"/>') +
      "</g>";
  }
  return (
    '<span class="race-type" tabindex="0" role="img" aria-label="' +
    esc(TYPES[type]) +
    '" title="' +
    esc(TYPES[type]) +
    '" style="color:' +
    TYPE_COLORS[type] +
    '"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.45" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' +
    body +
    "</svg></span>"
  );
}
function feeWarning(fees) {
  const today = localDateISO(),
    end = calendarToday();
  end.setDate(end.getDate() + 7);
  const tiers = (fees || [])
    .filter((x) => x.fee)
    .sort((a, b) => (a.until || "9999").localeCompare(b.until || "9999"));
  const i = tiers.findIndex((x) => !x.until || x.until >= today),
    x = tiers[i],
    next = tiers[i + 1];
  if (!x?.until || !next || x.until > localDateISO(end)) return "";
  const amount = (v) =>
    /^\s*\d+(?:[.,]\d+)?\s*(?:zł|PLN)?\s*$/i.test(v)
      ? parseFloat(v.replace(",", "."))
      : NaN;
  if (!(amount(next.fee) > amount(x.fee))) return "";
  return ' <span class="fee-warning" title="Podwyżka wpisowego w ciągu 7 dni" aria-label="Podwyżka wpisowego w ciągu 7 dni">◷</span>';
}

function currentFee(fees) {
  const t = (fees || [])
    .filter((x) => x.fee)
    .sort((a, b) => (a.until || "9999").localeCompare(b.until || "9999"));
  if (!t.length) return "";
  const today = localDateISO();
  const x = t.find((x) => !x.until || x.until >= today);
  return x
    ? x.fee +
        (x.until
          ? " (do " + fmt(x.until, { day: "numeric", month: "numeric" }) + ")"
          : "")
    : t[t.length - 1].fee + " (po terminie)";
}

function tierRow(t = {}) {
  return `<div class="tier"><input data-f="fee" placeholder="np. 150 zł" value="${esc(t.fee)}" aria-label="Wpisowe"><input data-f="until" type="date" value="${esc(t.until)}" aria-label="Obowiązuje do"><button type="button" data-rmtier="1" aria-label="Usuń próg">×</button></div>`;
}

function raceRow(r = {}) {
  const i = (k, label, type = "text", ph = "") =>
    `<div><label>${label}</label><input data-k="${k}" type="${type}"${type === "number" ? ' step="any"' : ""} placeholder="${ph}" value="${esc(r[k])}"></div>`;
  return `<fieldset class="rf" data-id="${esc(r.id)}"><div class="g">
    ${i("name", "Nazwa biegu", "text", "np. Złoty Maraton")}${i("distance", "Dystans (opis)", "text", "np. 45 km")}
    ${i("distance_km", "Dystans w km", "number", "np. 45")}
    <div><label>Typ</label><select data-k="type"><option value="">—</option>${Object.entries(
      TYPES,
    )
      .map(
        ([k, v]) =>
          `<option value="${k}" ${r.type === k ? "selected" : ""}>${v}</option>`,
      )
      .join("")}</select></div>
    <div class="rd"><label>Dzień</label><select data-k="race_date" data-v="${esc(r.race_date)}"></select></div>${i("start_time", "Godzina startu", "time")}
    <div class="elev"${TRAILY.includes(r.type) ? "" : " hidden"}>${i("elevation_m", "Przewyższenie (m)", "number", "np. 2500")}</div>
    <div><label>Miejsca</label><select data-k="spots">${Object.entries(SPOTS)
      .map(
        ([k, v]) =>
          `<option value="${k}" ${(r.spots || "unknown") === k ? "selected" : ""}>${v}</option>`,
      )
      .join("")}</select></div></div>
    <label>Wpisowe: progi cenowe (od najwcześniejszego, pole daty = obowiązuje do)</label>
    <div class="tiers">${(r.fees?.length ? r.fees : [{}]).map(tierRow).join("")}</div>
    <button type="button" data-addtier="1">Dodaj próg</button>
    ${i("url", "Link do zapisów", "url", "https://")}${i("start_list_url","Lista startowa","url","https://")}${i("results_url","Wyniki","url","https://")}
    <label>Uwagi</label><textarea data-k="notes" rows="2">${esc(r.notes)}</textarea>
    <button type="button" data-rm="1" style="margin-top:8px">Usuń ten dystans</button></fieldset>`;
}

const ISO = /^\d{4}-\d{2}-\d{2}$/,
  HM = /^\d{2}:\d{2}$/;
const num = (v) =>
  v === null || v === undefined || v === "" || !Number.isFinite(+v) ? null : +v;

function normalize(raw) {
  const evs = Array.isArray(raw) ? raw : raw.events;
  if (!Array.isArray(evs)) throw new Error('Brak tablicy "events".');
  return evs.map((e, i) => {
    const errors = [];
    function link(value){
      if(!value)return null;
      if(typeof value==="string" && isUrl(value) && value.length<=2048 && !/\s/.test(value))return value;
      errors.push("niepoprawny adres linku");
      return null;
    }
    if (!e.name) errors.push("brak nazwy");
    if (
      Object.hasOwn(e, "date_confirmed") &&
      typeof e.date_confirmed !== "boolean"
    )
      errors.push("date_confirmed musi być true lub false");
    if (!ISO.test(e.event_date || ""))
      errors.push("zła data początku (RRRR-MM-DD)");
    const races = (e.races || [])
      .map((r) => ({
        name: r.name || null,
        type: TYPES[r.type] ? r.type : null,
        distance: r.distance || null,
        distance_km: num(r.distance_km),
        elevation_m:
          num(r.elevation_m) === null ? null : Math.round(num(r.elevation_m)),
        race_date: ISO.test(r.race_date || "")
          ? r.race_date
          : e.date_confirmed !== false &&
              (!e.end_date || e.end_date === e.event_date)
            ? e.event_date
            : null,
        start_time: HM.test(r.start_time || "") ? r.start_time : null,
        spots: SPOTS[r.spots] ? r.spots : "unknown",
        start_list_url: link(r.start_list_url),
        results_url: link(r.results_url),
        url: isUrl(r.url) ? r.url : null,
        notes: r.notes || null,
        fees: (Array.isArray(r.fees) ? r.fees : [])
          .filter((x) => x && x.fee)
          .map((x) => ({
            fee: String(x.fee),
            until: ISO.test(x.until || "") ? x.until : null,
          })),
      }))
      .filter((r) => r.name || r.distance);
    if (!races.length) errors.push("brak dystansów");
    return {
      errors,
      races,
      ev: {
        name: e.name,
        event_date: e.event_date,
        date_confirmed: e.date_confirmed !== false,
        end_date: ISO.test(e.end_date || "") ? e.end_date : null,
        location: e.location || null,
        rules_url: link(e.rules_url),
        url: isUrl(e.url) ? e.url : null,
        description: e.description || null,
      },
    };
  });
}

const normName = (v) =>
  String(v || "")
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/ł/g, "l")
    .replace(/\b\d{4}\b/g, "")
    .replace(/[^a-z0-9]+/g, " ")
    .trim();
const eventLabel = (e) =>
  (e.date_confirmed === false ? "~" : "") +
  e.event_date +
  " · " +
  e.name +
  " · " +
  (e.location || "");
const raceLabel = (r) =>
  (r.name || "") +
  " " +
  (r.distance || "") +
  " " +
  (r.race_date || "") +
  " " +
  (r.type || "");
function distanceKey(v) {
  return String(v ?? "")
    .toLowerCase()
    .replace(/km\b/g, "")
    .replace(/[×✕]/g, "x")
    .replace(/,/g, ".")
    .replace(/\s+/g, "");
}
function raceMatches(a, b) {
  if (a.type && b.type && a.type !== b.type) return false;
  const an = normName(a.name),
    bn = normName(b.name),
    ad = distanceKey(a.distance),
    bd = distanceKey(b.distance);
  const sameDistance =
    (!!ad && ad === bd) ||
    (a.distance_km != null &&
      b.distance_km != null &&
      Number(a.distance_km) === Number(b.distance_km));
  const sameName = !!an && an === bn;
  const similarName =
    !!an && !!bn && (an.startsWith(bn + " ") || bn.startsWith(an + " "));
  return (
    sameName ||
    (sameDistance && (!an || !bn || similarName || a.race_date === b.race_date))
  );
}
function importEqual(k, a, b) {
  if (k === "start_time")
    return (
      String(a ?? "").replace(/:00$/, (m, offset, str) =>
        str.length === 8 ? "" : m,
      ) ===
      String(b ?? "").replace(/:00$/, (m, offset, str) =>
        str.length === 8 ? "" : m,
      )
    );
  if (["distance_km", "elevation_m"].includes(k) && a != null && b != null)
    return Number(a) === Number(b);
  return JSON.stringify(a ?? null) === JSON.stringify(b ?? null);
}
function openImport() {
  const dlg = $("#dlg");
  dlg.innerHTML =
    '<h2>Import JSON</h2><textarea id="jtxt" rows="9" placeholder=\'{"events":[...]}\'></textarea><div id="jout"></div><p class="err" id="je"></p><div class="row"><button id="jcancel">Zamknij</button><button id="jcheck">Sprawdź</button><button class="primary" id="jgo" disabled>Importuj</button></div>';
  dlg.showModal();
  let items = [];
  $("#jcancel").onclick = () => dlg.close();
  $("#jtxt").oninput = () => {
    items = [];
    $("#jout").innerHTML = "";
    $("#jgo").disabled = true;
  };
  const options = (arr, label) =>
    arr
      .map((e) => '<option value="' + e.id + '">' + esc(label(e)) + "</option>")
      .join("");
  function patch(raw, normalized) {
    return Object.fromEntries(
      Object.entries(normalized).filter(
        ([k, v]) =>
          Object.hasOwn(raw, k) &&
          v !== null &&
          v !== "" &&
          !(k === "spots" && v === "unknown") &&
          !(k === "fees" && !v.length),
      ),
    );
  }
  function refresh(i) {
    const x = items[i],
      el = $("#ji" + i),
      id = el.querySelector(".event-choice").value,
      target = S.events.find((e) => e.id === id),
      races = target ? S.races.filter((r) => r.event_id === id) : [];
    el.querySelector(".race-choices").innerHTML =
      id === "skip"
        ? ""
        : x.races
            .map(
              (r, j) =>
                "<label>" +
                esc(raceLabel(r)) +
                '</label><select data-race="' +
                j +
                '"><option value="skip">Pomiń dystans</option><option value="">Dodaj dystans</option>' +
                options(races, raceLabel) +
                "</select>",
            )
            .join("");
    if (!target && id !== "skip")
      el.querySelectorAll("[data-race]").forEach((t) => (t.value = ""));
    if (target)
      x.races.forEach((r, j) => {
        const m = races.filter((q) => raceMatches(r, q));
        if (m.length === 1)
          el.querySelector('[data-race="' + j + '"]').value = m[0].id;
      });
    preview(i);
  }
  function payload(i, selected = false) {
    const x = items[i],
      el = $("#ji" + i),
      id = el.querySelector(".event-choice").value;
    if (id === "skip") return null;
    const target = S.events.find((e) => e.id === id);
    function pick(obj, old, scope) {
      if (!selected) return obj;
      return Object.fromEntries(
        Object.entries(obj).filter(
          ([k, v]) =>
            k === "id" ||
            (!importEqual(k, v, old?.[k]) &&
              el.querySelector('input[data-field="' + scope + ":" + k + '"]')
                ?.checked),
        ),
      );
    }
    const ev = target ? pick(patch(x.raw, x.ev), target, "event") : x.ev;
    const races = x.races.flatMap((r, j) => {
      const rid = el.querySelector('[data-race="' + j + '"]').value;
      if (rid === "skip") return [];
      if (!rid) return [r];
      const obj = pick(
        patch(x.rawRaces[j], r),
        S.races.find((q) => q.id === rid),
        "race" + j,
      );
      return [{ ...obj, id: rid }];
    });
    return { p_event: ev, p_races: races, p_event_id: target?.id || null };
  }
  const labels = {
    name: "Nazwa",
    event_date: "Data wydarzenia",
    date_confirmed: "Termin potwierdzony",
    end_date: "Data końca",
    location: "Miejscowość",
    url: "Link",
    rules_url:"Regulamin",start_list_url:"Lista startowa",results_url:"Wyniki",
    description: "Opis",
    distance: "Dystans",
    distance_km: "Dystans (km)",
    race_date: "Data startu",
    start_time: "Godzina startu",
    spots: "Miejsca",
    type: "Typ",
    elevation_m: "Przewyższenie",
    notes: "Uwagi",
    fees: "Wpisowe",
  };
  const critical = new Set([
    "date_confirmed",
    "event_date",
    "end_date",
    "race_date",
    "start_time",
    "distance",
    "distance_km",
    "type",
  ]);
  function display(k, v) {
    if (k === "date_confirmed")
      return v === false ? "Szacunkowy" : "Potwierdzony";
    if (v == null || v === "") return "—";
    if (k === "fees")
      return (
        v
          .map((t) => t.fee + (t.until ? " (do " + t.until + ")" : ""))
          .join("\n") || "—"
      );
    if (k === "spots") return SPOTS[v] || v;
    if (k === "type") return TYPES[v] || v;
    return String(v);
  }
  function preview(i) {
    const el = $("#ji" + i),
      p = payload(i),
      out = el.querySelector(".import-preview");
    if (!p) {
      out.textContent = "Pominięte";
      return;
    }
    const table = (obj, old, scope) => {
      const rows = Object.entries(obj).filter(
        ([k, v]) => k !== "id" && !importEqual(k, v, old?.[k]),
      );
      return rows.length
        ? '<table class="import-diff"><thead><tr><th></th><th>Pole</th><th>Obecnie</th><th>Po imporcie</th></tr></thead><tbody>' +
            rows
              .map(
                ([k, v]) =>
                  '<tr class="' +
                  (critical.has(k) ? "critical" : "") +
                  '"><td><input type="checkbox" aria-label="' +
                  esc(labels[k] || k) +
                  '" data-field="' +
                  scope +
                  ":" +
                  k +
                  '" ' +
                  (critical.has(k) ||
                  ["name", "description", "spots"].includes(k)
                    ? ""
                    : "checked") +
                  "></td><td>" +
                  esc(labels[k] || k) +
                  (critical.has(k) ? " ⚠" : "") +
                  "</td><td>" +
                  esc(display(k, old?.[k])) +
                  "</td><td>" +
                  esc(display(k, v)) +
                  "</td></tr>",
              )
              .join("") +
            "</tbody></table>"
        : "<p>Bez zmian</p>";
    };
    let html = p.p_event_id
      ? "<h3>Wydarzenie</h3>" +
        table(
          p.p_event,
          S.events.find((e) => e.id === p.p_event_id),
          "event",
        )
      : "<p>Nowe wydarzenie</p>";
    items[i].races.forEach((r, j) => {
      const rid = el.querySelector('[data-race="' + j + '"]').value;
      if (rid === "skip") {
        html += "<p>Pominięty dystans: " + esc(raceLabel(r)) + "</p>";
        return;
      }
      if (!rid) {
        html += "<p>Nowy dystans: " + esc(raceLabel(r)) + "</p>";
        return;
      }
      const old = S.races.find((q) => q.id === rid);
      html +=
        "<h3>" +
        esc(raceLabel(old)) +
        "</h3>" +
        table(patch(items[i].rawRaces[j], r), old, "race" + j);
    });
    out.innerHTML = html;
  }
  $("#jcheck").onclick = () => {
    try {
      const raw = JSON.parse($("#jtxt").value),
        arr = Array.isArray(raw) ? raw : raw.events;
      items = normalize(raw).map((x, i) => ({
        ...x,
        raw: arr[i],
        rawRaces: (arr[i].races || []).filter((r) => r.name || r.distance),
      }));
      $("#jout").innerHTML = items
        .map((x, i) => {
          if (x.errors.length)
            return '<p class="err">' + esc(x.errors.join(", ")) + "</p>";
          const candidates = S.events.filter(
            (e) =>
              e.event_date === x.ev.event_date ||
              normName(e.name) === normName(x.ev.name) ||
              (e.url && e.url === x.ev.url),
          );
          return (
            '<div class="import-item" id="ji' +
            i +
            '"><b>' +
            esc(eventLabel(x.ev)) +
            '</b><label>Wydarzenie docelowe</label><select class="event-choice"><option value="skip">Pomiń</option><option value="">Dodaj nowe</option><optgroup label="Potencjalne dopasowania">' +
            options(candidates, eventLabel) +
            '</optgroup><optgroup label="Pozostałe">' +
            options(
              S.events.filter((e) => !candidates.includes(e)),
              eventLabel,
            ) +
            '</optgroup></select><div class="race-choices"></div><div class="import-preview"></div></div>'
          );
        })
        .join("");
      items.forEach((x, i) => {
        if (x.errors.length) return;
        const el = $("#ji" + i),
          exact = S.events.filter(
            (e) =>
              e.event_date === x.ev.event_date &&
              normName(e.name) === normName(x.ev.name),
          ),
          possible = S.events.some(
            (e) =>
              e.event_date === x.ev.event_date ||
              normName(e.name) === normName(x.ev.name) ||
              (e.url && e.url === x.ev.url),
          );
        el.querySelector(".event-choice").value =
          exact.length === 1 ? exact[0].id : possible ? "skip" : "";
        refresh(i);
        el.onchange = (e) => {
          if (e.target.classList.contains("event-choice")) refresh(i);
          else if (e.target.matches("[data-race]")) preview(i);
        };
      });
      $("#jgo").disabled = false;
      $("#je").textContent = "";
    } catch (e) {
      $("#je").textContent = e.message;
      $("#jgo").disabled = true;
    }
  };
  $("#jgo").onclick = async () => {
    let n = 0;
    try {
      const ps = items
        .map((x, i) => (x.errors.length ? null : payload(i, true)))
        .filter(Boolean)
        .map((p) => ({
          ...p,
          p_races: p.p_races.filter((r) => !r.id || Object.keys(r).length > 1),
        }))
        .filter(
          (p) =>
            !p.p_event_id || Object.keys(p.p_event).length || p.p_races.length,
        );
      const ids = ps.map((p) => p.p_event_id).filter(Boolean);
      if (new Set(ids).size !== ids.length)
        throw Error("Powtórzone wydarzenie docelowe");
      const keys = ps
        .filter((p) => !p.p_event_id)
        .map((p) => normName(p.p_event.name) + "|" + p.p_event.event_date);
      if (new Set(keys).size !== keys.length)
        throw Error("Powtórzone nowe wydarzenie");
      if (!ps.length) {
        $("#je").textContent = "Brak wybranych zmian.";
        return;
      }
      if (ps.some((p) => !p.p_event_id && !p.p_races.length))
        throw Error("Nowe wydarzenie wymaga dystansu");
      for (const p of ps) {
        const ids = p.p_races.map((r) => r.id).filter(Boolean);
        if (new Set(ids).size !== ids.length)
          throw Error("Powtórzony dystans docelowy");
      }
      if (
        $("#jout").querySelector(".critical input:checked") &&
        !confirm(
          "Wybrano zmianę terminu, potwierdzenia terminu, godziny, dystansu lub typu. Potwierdzasz?",
        )
      )
        return;
      if (!confirm("Importować " + ps.length + " wydarzeń?")) return;
      dlg.dataset.busy = "1";
      dlg
        .querySelectorAll("button,select,textarea,input")
        .forEach((e) => (e.disabled = true));
      for (const p of ps) {
        checkResult(await sb.rpc("admin_import_event", p));
        n++;
      }
      dlg.close();
      await load();
    } catch (e) {
      $("#je").textContent = "Zapisano " + n + ": " + e.message;
      await load();
      dlg
        .querySelectorAll("button,select,textarea,input")
        .forEach((e) => (e.disabled = false));
      $("#jgo").disabled = true;
    } finally {
      delete dlg.dataset.busy;
    }
  };
}
function openMerge() {
  const dlg = $("#dlg"),
    opts = S.events
      .map(
        (e) =>
          '<option value="' + e.id + '">' + esc(eventLabel(e)) + "</option>",
      )
      .join("");
  dlg.innerHTML =
    '<h2>Scal wydarzenia</h2><label>Źródłowe (zostanie usunięte)</label><select id="ms"><option value="">Wybierz</option>' +
    opts +
    '</select><label>Docelowe (pozostanie)</label><select id="mt"><option value="">Wybierz</option>' +
    opts +
    '</select><div id="mm"></div><label>Konflikty deklaracji</label><select id="mc"><option value="target">Zachowaj docelowe</option><option value="source">Zachowaj źródłowe</option></select><p class="err" id="me"></p><div class="row"><button id="mx">Anuluj</button><button class="primary" id="mg" disabled>Scal</button></div>';
  dlg.showModal();
  function draw() {
    const a = $("#ms").value,
      b = $("#mt").value,
      valid = a && b && a !== b;
    $("#mg").disabled = !valid;
    const src = S.races.filter((r) => r.event_id === a),
      dst = S.races.filter((r) => r.event_id === b);
    $("#mm").innerHTML = valid
      ? src
          .map(
            (r) =>
              "<label>" +
              esc(raceLabel(r)) +
              '</label><select data-source="' +
              r.id +
              '"><option value="">Przenieś bez scalania</option>' +
              dst
                .map(
                  (t) =>
                    '<option value="' +
                    t.id +
                    '">' +
                    esc(raceLabel(t)) +
                    "</option>",
                )
                .join("") +
              "</select>",
          )
          .join("")
      : "";
    if (valid)
      src.forEach((r) => {
        const m = dst.filter((t) => raceMatches(r, t));
        if (m.length === 1)
          $("#mm").querySelector('[data-source="' + r.id + '"]').value =
            m[0].id;
      });
  }
  $("#ms").onchange = $("#mt").onchange = draw;
  $("#mx").onclick = () => dlg.close();
  $("#mg").onclick = async () => {
    const map = Object.fromEntries(
      [...$("#mm").querySelectorAll("select")]
        .filter((t) => t.value)
        .map((t) => [t.dataset.source, t.value]),
    );
    if (new Set(Object.values(map)).size !== Object.keys(map).length) {
      $("#me").textContent = "Powtórzony dystans docelowy";
      return;
    }
    if (
      !confirm(
        "Scalić wydarzenia? Źródłowe zostanie usunięte. Metadane docelowe pozostaną.",
      )
    )
      return;
    dlg.dataset.busy = "1";
    dlg.querySelectorAll("button,select").forEach((e) => (e.disabled = true));
    try {
      const q = checkResult(
        await sb.rpc("admin_merge_events", {
          p_source_id: $("#ms").value,
          p_target_id: $("#mt").value,
          p_race_map: map,
          p_conflict: $("#mc").value,
        }),
      );
      dlg.close();
      await load();
      alert("Scalono. Konflikty: " + q.data.conflicts);
    } catch (e) {
      $("#me").textContent = e.message;
      dlg
        .querySelectorAll("button,select")
        .forEach((e) => (e.disabled = false));
    } finally {
      delete dlg.dataset.busy;
    }
  };
}
function openForm(e = {}) {
  const dlg = $("#dlg");
  const races = e.id
    ? S.races
        .filter((r) => r.event_id === e.id)
        .map((r) => ({ ...r, start_time: (r.start_time || "").slice(0, 5) }))
    : [{}];
  const f = (n, label, type = "text", ph = "", req = "") =>
    `<label>${label}</label><input name="${n}" type="${type}" placeholder="${ph}" ${req} value="${esc(e[n])}">`;
  dlg.innerHTML = `<form method="dialog" id="f"><h2>${e.id ? "Edytuj wydarzenie" : "Dodaj wydarzenie"}</h2>
    ${f("name", "Nazwa", "text", "", "required")}${f("event_date", "Pierwszy dzień", "date", "", "required")}${f("end_date", "Ostatni dzień (jeśli kilka dni)", "date")}<label class="date-confirm-field"><input type="checkbox" name="date_confirmed" ${e.date_confirmed !== false ? "checked" : ""}> Termin potwierdzony</label>
    ${f("location", "Miejscowość", "text", "np. Lądek-Zdrój")}${f("url", "Strona wydarzenia", "url", "https://")}${f("rules_url","Regulamin","url","https://")}
    <label>Opis</label><textarea name="description" rows="3">${esc(e.description)}</textarea>
    <h2 style="font-size:1.4rem;margin:18px 0 0">Dystanse</h2>
    <div id="races">${races.map(raceRow).join("")}</div>
    <button type="button" id="addRace">Dodaj dystans</button><p class="err" id="ferr"></p>
    <div class="row"><button type="button" id="cancel">Anuluj</button><button class="primary" type="submit">Zapisz</button></div></form>`;
  dlg.showModal();
  syncDays($("#f"));
  $("#f").addEventListener("change", (ev) => {
    if (["event_date", "end_date"].includes(ev.target.name))
      syncDays(ev.currentTarget);
  });
  $("#cancel").onclick = () => dlg.close();
  $("#f").onsubmit = async (ev) => {
    ev.preventDefault();
    const invalid=[...ev.target.querySelectorAll('input[type="url"]')].find(el=>el.value&&(!isUrl(el.value)||el.value.length>2048||/\s/.test(el.value)));
    if(invalid){$("#ferr").textContent="Podaj adres http:// lub https:// bez spacji (do 2048 znaków).";invalid.focus();return;}
    const fd = Object.fromEntries(new FormData(ev.target));
    fd.date_confirmed = ev.target.elements.date_confirmed.checked;
    Object.keys(fd).forEach((k) => {
      if (fd[k] === "") fd[k] = null;
    });
    const rows = [...ev.target.querySelectorAll(".rf")]
      .map((el) => {
        const data = {};
        el.querySelectorAll("[data-k]").forEach(
          (i) => (data[i.dataset.k] = i.value || null),
        );
        data.fees = [...el.querySelectorAll(".tier")]
          .map((t) => ({
            fee: t.querySelector("[data-f=fee]").value.trim(),
            until: t.querySelector("[data-f=until]").value || null,
          }))
          .filter((x) => x.fee);
        return { id: el.dataset.id, data };
      })
      .filter((r) => r.data.name || r.data.distance);
    if (!rows.length) {
      $("#ferr").textContent =
        "Dodaj przynajmniej jeden dystans (nazwa albo dystans).";
      return;
    }
    if (dlg.dataset.busy) return;
    dlg.dataset.busy = "1";
    ev.target
      .querySelectorAll("button,input,select,textarea")
      .forEach((el) => (el.disabled = true));
    let id = e.id,
      error;
    if (id) ({ error } = await sb.from("events").update(fd).eq("id", id));
    else {
      const r = await sb.from("events").insert(fd).select("id").single();
      error = r.error;
      id = r.data?.id;
    }
    if (!error) {
      const keep = rows.map((r) => r.id).filter(Boolean);
      const del = S.races
        .filter((r) => r.event_id === id && !keep.includes(r.id))
        .map((r) => r.id);
      if (del.length)
        ({ error } = await sb.from("event_races").delete().in("id", del));
      for (const r of rows) {
        if (error) break;
        ({ error } = r.id
          ? await sb.from("event_races").update(r.data).eq("id", r.id)
          : await sb.from("event_races").insert({ ...r.data, event_id: id }));
      }
    }
    delete dlg.dataset.busy;
    dlg.close();
    S.error = error ? "Nie udało się zapisać: " + error.message : "";
    load();
  };
}

$("#dlg").addEventListener("cancel", (ev) => {
  if (ev.currentTarget.dataset.busy) ev.preventDefault();
});
document.addEventListener("click", async (ev) => {
  const icon = ev.target.closest(".race-type");
  if (icon) {
    ev.preventDefault();
    ev.stopPropagation();
    const was = icon.hasAttribute("data-show");
    document
      .querySelectorAll(".race-type[data-show]")
      .forEach((x) => x.removeAttribute("data-show"));
    if (!was) icon.setAttribute("data-show", "");
    return;
  }
  document
    .querySelectorAll(".race-type[data-show]")
    .forEach((x) => x.removeAttribute("data-show"));
  const t = ev.target.closest("button");
  if (!t || t.disabled) return;
  if (t.dataset.dialogClose !== undefined) {
    const dlg = t.closest("dialog");
    if (dlg?.open && !dlg.dataset.busy) dlg.close();
    return;
  }
  try {
    if (t.dataset.people) {
      ev.preventDefault();
      ev.stopPropagation();
      openPeople(
        t.dataset.people,
        t.dataset.kind,
        t.dataset.mine ? "mine" : "people",
      );
      return;
    }
    if(t.dataset.bib){
      const box=t.closest(".bib-edit"), input=box.querySelector("input"),note=box.querySelector("small");
      const number=input.value.trim()||null;
      t.disabled=true;
      try{
        const result=await sb.from("rsvps").update({bib_number:number}).eq("user_id",S.me.user_id).eq("race_id",t.dataset.bib).eq("status","signed").select("race_id").single();
        checkResult(result);
        await load();
        const msg=document.querySelector('[data-bib="'+t.dataset.bib+'"]')?.closest(".bib-edit")?.querySelector("small");
        if(msg)msg.textContent=number?"Zapisano numer. Widoczny razem z deklaracją.":"Usunięto numer.";
      }catch{note.textContent="Nie udało się zapisać numeru. Odśwież kalendarz i sprawdź status."}
      finally{t.disabled=false}
      return;
    }
    await socialClick(t);
    if (t.id === "login") {
      const { error } = await sb.auth.signInWithOAuth({
        provider: "google",
        options: {
          redirectTo: location.origin + location.pathname,
          queryParams: { access_type: "online", prompt: "select_account" },
        },
      });
      if (error) {
        S.error = "Błąd logowania: " + error.message;
        render();
      }
    } else if (t.id === "logout") {
      t.disabled = true;
      forgetCalendar();
      checkResult(await sb.auth.signOut());
      S.me = null;
    } else if (t.id === "prefs") openPreferences();
    else if (t.id === "suggest") openSuggestion();
    else if (t.id === "suggestions") await openSuggestions();
    else if (t.id === "add") openForm();
    else if (t.id === "review-accounts" && S.me.is_admin) await openPending(true);
    else if (t.id === "pend") await openPending();
    else if (t.id === "trash") await openTrash();
    else if (t.id === "merge") openMerge();
    else if (t.id === "addRace") {
      $("#races").insertAdjacentHTML("beforeend", raceRow());
      syncDays($("#f"));
    } else if (t.dataset.rm) t.closest(".rf").remove();
    else if (t.dataset.addtier)
      t.closest(".rf")
        .querySelector(".tiers")
        .insertAdjacentHTML("beforeend", tierRow());
    else if (t.dataset.rmtier) t.closest(".tier").remove();
    else if (t.id === "imp") openImport();
    else if (t.dataset.edit)
      openForm(S.events.find((e) => e.id === t.dataset.edit));
    else if (t.dataset.del) {
      const e = S.events.find((x) => x.id === t.dataset.del);
      if (!e) return;
      if (
        confirm(
          "Przenieść do kosza: " +
            e.name +
            "? Dystanse i deklaracje zostaną zachowane.",
        )
      ) {
        t.disabled = true;
        checkResult(await sb.rpc("soft_delete_event", { p_event_id: e.id }));
        await load();
      }
    } else if (t.dataset.approve) {
      t.disabled = true;
      checkResult(
        await sb
          .from("allowed_users")
          .update({ approved: true })
          .eq("user_id", t.dataset.approve),
      );
      $("#dlg").close();
      await load();
      if (S.pending.length) openPending();
    } else if (t.dataset.rsvp) {
      const cur = S.rsvps.find(
        (r) => r.race_id === t.dataset.rsvp && r.user_id === S.me.user_id,
      );
      if(cur?.bib_number && !confirm("Zmiana deklaracji usunie Twój numer startowy. Kontynuować?"))return;
      const race = S.races.find((r) => r.id === t.dataset.rsvp);
      if (
        race &&
        cur?.status !== t.dataset.status &&
        COLLISION_STATUSES.has(t.dataset.status)
      ) {
        const conflicts = personalCollisions(race);
        if (
          conflicts.length &&
          !confirm(
            "Możliwa kolizja terminów:\n" +
              conflicts.map(collisionLabel).join("\n") +
              "\n\nZapisać mimo to?",
          )
        )
          return;
      }
      t.closest(".rsvp")
        .querySelectorAll("button")
        .forEach((b) => (b.disabled = true));
      const { error } =
        cur?.status === t.dataset.status
          ? await sb
              .from("rsvps")
              .delete()
              .eq("race_id", t.dataset.rsvp)
              .eq("user_id", S.me.user_id)
          : await sb.from("rsvps").upsert({
              race_id: t.dataset.rsvp,
              user_id: S.me.user_id,
              status: t.dataset.status,
            });
      const modalMine = !!t.closest(".people-mine"),
        d = $("#dlg"),
        pid = d.dataset.peopleId,
        pk = d.dataset.peopleKind;
      S.error = error ? "Nie udało się zapisać statusu: " + error.message : "";
      await load();
      if (modalMine && d.open) openPeople(pid, pk, "mine");
    }
  } catch (err) {
    S.error = err.message;
    if ($("#dlg").open) {
      const p = document.createElement("p");
      p.className = "err";
      p.textContent = err.message;
      $("#dlg").append(p);
    } else render();
  } finally {
    t.disabled = false;
  }
});
document.addEventListener("change", (ev) => {
  if (ev.target.id === "past") {
    S.past = ev.target.checked;
    render();
  } else if (ev.target.id === "quick") {
    S.quick = ev.target.checked;
    render();
  } else if (ev.target.id === "my-plans") {
    localStorage.setItem("my-plans:"+S.me.user_id,ev.target.value);
    render();
  } else if (ev.target.id === "show-all") {
    S.showAll = ev.target.checked;
    render();
  } else if (ev.target.dataset.k === "type")
    ev.target.closest(".rf").querySelector(".elev").hidden = !TRAILY.includes(
      ev.target.value,
    );
});
async function openTrash() {
  const dlg = $("#dlg");
  dlg.innerHTML = dialogHeading("Kosz") + "<p>Ładowanie…</p>";
  if (!dlg.open) dlg.showModal();
  const marker = dlg.querySelector("[data-dialog-close]");
  const result = await sb.rpc("admin_trash");
  if (!dlg.open || !marker.isConnected) return;
  checkResult(result);
  const rows = result.data || [];
  dlg.innerHTML =
    dialogHeading(`Kosz (${rows.length})`) + "<p>Wydarzenia w koszu nie są widoczne w kalendarzu.</p>" +
    (rows.length
      ? rows
          .map(
            (e) =>
              '<div class="trash-row"><b>' +
              esc(e.name) +
              '</b><div class="sf">' +
              esc(eventLabel(e)) +
              " · Dystanse: " +
              e.race_count +
              " · Deklaracje: " +
              e.rsvp_count +
              '</div><div class="sf">Usunięto: ' +
              esc(new Date(e.deleted_at).toLocaleString("pl-PL")) +
              " · " +
              esc(S.users[e.deleted_by]?.name || e.deleted_by || "—") +
              '</div><div class="trash-actions"><button data-restore="' +
              e.id +
              '">Przywróć</button><button class="trash-purge" data-purge="' +
              e.id +
              '">Usuń trwale</button></div></div>',
          )
          .join("")
      : "<p>Kosz jest pusty.</p>") +
    '<p class="err" id="trash-error"></p><button id="trash-back">Administracja</button> <button id="trash-close">Zamknij</button>';
  $("#trash-back").onclick = () =>
    openPending().catch((e) => {
      $("#dlg").textContent = e.message;
    });
  $("#trash-close").onclick = () => dlg.close();
  dlg.querySelectorAll("[data-restore],[data-purge]").forEach(
    (t) =>
      (t.onclick = async () => {
        const purge = !!t.dataset.purge,
          id = t.dataset.purge || t.dataset.restore,
          e = rows.find((x) => x.id === id);
        if (
          !confirm(
            (purge
              ? "TRWALE usunąć wydarzenie wraz z dystansami i deklaracjami: "
              : "Przywrócić wydarzenie: ") +
              e.name +
              "?",
          )
        )
          return;
        dlg.dataset.busy = "1";
        dlg.querySelectorAll("button").forEach((b) => (b.disabled = true));
        try {
          checkResult(
            await sb.rpc(purge ? "admin_purge_event" : "admin_restore_event", {
              p_event_id: id,
            }),
          );
          await load();
          await openTrash();
        } catch (err) {
          const p = $("#trash-error");
          if (p) p.textContent = err.message;
          else dlg.append(document.createTextNode(err.message));
        } finally {
          delete dlg.dataset.busy;
          dlg.querySelectorAll("button").forEach((b) => (b.disabled = false));
        }
      }),
  );
}
async function openPending(pendingOnly=false) {
  const dlg = $("#dlg");
  dlg.innerHTML =
    dialogHeading("Administracja") + '<p>Ładowanie…</p><button id="pclose">Zamknij</button>';
  if (!dlg.open) dlg.showModal();
  const marker = dlg.querySelector("[data-dialog-close]");
  $("#pclose").onclick = () => dlg.close();
  const [u, q, tr] = await Promise.all([
    sb.rpc("admin_users"),
    sb.rpc("admin_stats"),
    sb.rpc("admin_trash"),
  ]);
  if (!dlg.open || !marker.isConnected) return;
  checkResult(u);
  checkResult(q);
  checkResult(tr);
  const stats = q.data,
    users = (u.data || []).map((x) => ({
      ...x,
      technical: S.users[x.user_id]?.technical === true,
    })),
    dt = (v) => (v ? new Date(v).toLocaleString("pl-PL") : "—");
  dlg.innerHTML =
    dialogHeading("Administracja") + '<p><button id="suggestions">Sugestie (' +
    S.suggestions +
    ')</button> <button id="trash">Kosz (' +
    (tr.data || []).length +
    ')</button></p><div class="admin-grid">' +
    [
      ["Użytkownicy", stats.users],
      ["Zatwierdzeni", stats.approved],
      ["Oczekujący", stats.pending],
      ["Zablokowani", stats.blocked],
      ["Aktywni 24 h", stats.active_24h],
      ["Aktywni 7 dni", stats.active_7d],
      ["Aktywni 30 dni", stats.active_30d],
      ["Wydarzenia / dystanse", stats.events + " / " + stats.races],
    ]
      .map(([k, v]) => "<div>" + esc(k) + "<br><b>" + esc(v) + "</b></div>")
      .join("") +
    "</div><p>" +
    STATUSES.map(
      ([k, l]) =>
        esc(l) +
        ": " +
        ((stats.statuses[k] || 0) +
          (k === "keen"
            ? stats.statuses.likely || 0
            : k === "unknown"
              ? stats.statuses.maybe || 0
              : 0)),
    ).join(" · ") +
    '</p><label>Filtr</label><select id="uf"><option value="">Wszyscy</option><option value="approved">Zatwierdzeni</option><option value="technical">Techniczni</option><option value="pending">Oczekujący</option><option value="blocked">Zablokowani</option></select><div id="ul"></div><p id="ue" class="err"></p><button id="pclose">Zamknij</button>';
  function draw() {
    $("#ul").innerHTML = users
      .filter(
        (x) =>
          !$("#uf").value ||
          $("#uf").value ===
            (x.blocked
              ? "blocked"
              : x.technical
                ? "technical"
                : x.approved
                  ? "approved"
                  : "pending"),
      )
      .map((x) => {
        const state = x.blocked
          ? "blocked"
          : x.technical
            ? "technical"
            : x.approved
              ? "approved"
              : "pending";
        return (
          '<div class="admin-user">' +
          avatar(x) +
          " <b>" +
          esc(x.name || "Bez nazwy") +
          "</b><small>" +
          esc(x.email) +
          "</small><small>Rejestracja: " +
          dt(x.created_at) +
          " · Logowanie: " +
          dt(x.last_sign_in_at) +
          "</small><small>Aktywność: " +
          dt(x.last_seen_at) +
          " · Deklaracja: " +
          dt(x.last_rsvp_at) +
          "</small><small>Deklaracje: " +
          x.rsvp_count +
          " · Zapisani: " +
          x.signed_count +
          " · Wydarzenia: " +
          x.event_count +
          "</small>" +
          (x.is_admin
            ? "Administrator"
            : '<select data-user="' +
              x.user_id +
              '">' +
              [
                ["pending", "Oczekujący"],
                ["approved", "Zatwierdzony"],
                ["technical", "Techniczny"],
                ["blocked", "Zablokowany"],
              ]
                .map(
                  ([k, l]) =>
                    '<option value="' +
                    k +
                    '" ' +
                    (state === k ? "selected" : "") +
                    ">" +
                    l +
                    "</option>",
                )
                .join("") +
              "</select>") +
          "</div>"
        );
      })
      .join("");
  }
  if(pendingOnly===true) $("#uf").value="pending";
  $("#uf").onchange = draw;
  draw();
  $("#pclose").onclick = () => dlg.close();
  $("#ul").onchange = async (e) => {
    const t = e.target;
    if (!t.dataset.user) return;
    if (!confirm("Zmienić status użytkownika?")) {
      draw();
      return;
    }
    dlg.dataset.busy = "1";
    dlg.querySelectorAll("button,select").forEach(control => control.disabled = true);
    try {
      checkResult(
        await sb.rpc("admin_set_user_status", {
          p_user_id: t.dataset.user,
          p_status: t.value,
        }),
      );
      await load();
      if (dlg.open && S.me?.is_admin) await openPending(pendingOnly===true);
    } catch (err) {
      if ($("#ue")) $("#ue").textContent = err.message;
      if ($("#ul")) draw();
    } finally {
      delete dlg.dataset.busy;
      dlg.querySelectorAll("button,select").forEach(control => control.disabled = false);
    }
  };
}
function maybeWelcome() {
  if (S.me?.approved && !$("#dlg").open) {
    if (!S.prefs.introduced && S.prefsReady && S.welcomed !== S.me.user_id) {
      S.welcomed = S.me.user_id;
      openPreferences();
      $("#prefs-form h2").textContent = "Konto zatwierdzone · Ustaw kalendarz";
      $("#pref-cancel").textContent = "Pomiń";
      $("#pref-cancel").onclick = async () => {
        const r = await sb
          .from("user_preferences")
          .upsert({ user_id: S.me.user_id, introduced: true });
        if (r.error) {
          $("#pref-error").textContent = r.error.message;
          return;
        }
        $("#dlg").close();
        await load();
      };
      return;
    }
    if (adminQueue().some(id=>!S.promptedAdmin.has(id)) || S.notes.some(n => !n.seen && !S.promptedNotes?.has(noteKey(n))) || S.newcomers?.some(u => !S.promptedMembers.has(u.user_id))) {
      S.newcomers?.forEach(u => S.promptedMembers.add(u.user_id));
      inbox(true);
      const uid = S.me.user_id;
      $("#dlg").addEventListener("close", () => {
        if (S.me?.user_id === uid) showNews();
      }, {once:true});
    } else showNews();
    return;
  }
  if (!S.me || $("#dlg").open) return;
  const want = S.me.approved ? "approved" : "pending",
    key = "welcome:" + S.me.user_id;
  if (S.welcomed === want) return;
  S.welcomed = want;
  let st = null;
  try {
    st = localStorage.getItem(key);
  } catch {}
  if (st === want) return;
  try {
    localStorage.setItem(key, want);
  } catch {}
  if (want === "approved" && st !== "pending") return;
  const first = esc((S.me.name || "").split(" ")[0]);
  const dlg = $("#dlg");
  dlg.innerHTML =
    want === "pending"
      ? `<h2>Witaj, ${first}!</h2>
       <p>Masz już dostęp do kalendarza: możesz przeglądać wydarzenia i zaznaczać swoje statusy.</p>
       <p>Twoje konto czeka jeszcze na zatwierdzenie przez admina. Do tego czasu widzisz tylko, ile osób jest zainteresowanych danym biegiem, bez nazwisk, a inni nie widzą Twoich statusów.</p>
       <p>Po zatwierdzeniu zobaczysz, kto się wybiera, a Twoje statusy staną się widoczne dla znajomych. Zajrzyj tu później.</p>
       <div class="row"><button class="primary" id="wok">Rozumiem</button></div>`
      : `<h2>Konto zatwierdzone, ${first}!</h2>
       <p>Teraz widzisz, kto z grupy wybiera się na poszczególne biegi, a znajomi widzą Twoje statusy.</p>
       <div class="row"><button class="primary" id="wok">Super</button></div>`;
  dlg.showModal();
  $("#wok").onclick = () => dlg.close();
}
async function pollPending() {
  if (!S.me || document.hidden) return;
  const { data, error } = await sb
    .from("allowed_users")
    .select("approved,blocked,is_admin")
    .eq("user_id", S.me.user_id)
    .maybeSingle();
  if (error || !data) return;
  if (
    data.approved !== S.me.approved ||
    data.blocked !== S.me.blocked ||
    data.is_admin !== S.me.is_admin
  ) {
    await load();
    return;
  }
  if (!data.blocked) await sb.rpc("touch_activity");
  if (data.approved && !$("#dlg").open) await load();
}
setInterval(pollPending, 60000);
document.addEventListener("visibilitychange", pollPending);
function dayOptions(from, to, sel) {
  if (!from) return `<option value="">Najpierw podaj datę wydarzenia</option>`;
  const end = to && to > from ? to : from,
    opts = [];
  for (
    let d = new Date(from + "T00:00");
    d <= new Date(end + "T00:00");
    d.setDate(d.getDate() + 1)
  ) {
    const v = localDateISO(d);
    opts.push(
      `<option value="${v}" ${v === sel ? "selected" : ""}>${fmt(v, { weekday: "short", day: "numeric", month: "short" })}</option>`,
    );
  }
  return (
    (end > from ? `<option value="">— wybierz dzień —</option>` : "") +
    opts.join("")
  );
}
function syncDays(form) {
  const from = form.elements.event_date.value,
    to = form.elements.end_date.value || from;
  form.querySelectorAll(".rf").forEach((el) => {
    const sel = el.querySelector('[data-k="race_date"]');
    sel.innerHTML = dayOptions(from, to, sel.value || sel.dataset.v);
    el.querySelector(".rd").hidden = !from || to <= from;
  });
}
document.addEventListener(
  "toggle",
  (ev) => {
    const d = ev.target,
      set = d.classList?.contains("race")
        ? S.open
        : d.classList?.contains("event")
          ? S.openEv
          : null;
    if (!set || S.quick || !d.isConnected) return;
    d.open ? set.add(d.dataset.id) : set.delete(d.dataset.id);
  },
  true,
);

