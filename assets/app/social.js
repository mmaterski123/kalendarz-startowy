const tabs = [
  [
    "Mój kalendarz",
    "Moje starty i prywatne wydarzenia",
    "M4 5h16v16H4z M8 3v5m8-5v5M4 10h16m-12 5 3 3 5-5",
  ],
  [
    "Znajomi",
    "Liczniki pokazują tylko zapisanych i chętnych wśród znajomych.",
    "M13 8a4 4 0 1 1-8 0 4 4 0 1 1 8 0M2 21a7 7 0 0 1 14 0M16 5a4 4 0 0 1 0 7m2 3q4 1 4 6",
  ],
  [
    "Wszystkie wydarzenia",
    "Znajdź swój kolejny start",
    "M17 10a7 7 0 1 1-14 0 7 7 0 1 1 14 0m-2 5 6 6",
  ],
  ["Moje osiągnięcia", "Medale i wyniki moich startów",
    "M8 11 3 2h6l3 6 3-6h6l-5 9 M18 15a6 6 0 1 1-12 0 6 6 0 1 1 12 0 M12 13v4"],
];
function navigation() {
  const person = selectedPerson();
  if (person)
    return navigationBar(
      "Porównanie planów",
      "Wszystkie dyscypliny · liczniki dotyczą znajomych",
    );
  return navigationBar(tabs[S.tab][0], tabs[S.tab][1]);
}
function navigationBar(heading, description) {
  return `<nav>${tabs.map(([title, , path], i) => `<button data-tab="${i}" aria-pressed="${S.tab === i}" aria-label="${title}" title="${title}"><svg viewBox="0 0 24 24"><path d="${path}"/></svg></button>`).join("")}<div><strong>${heading}</strong><small>${description}</small></div></nav>`;
}
function changeTab(i) {
  if (i !== 1) S.personId = null;
  S.tab = i;
  localStorage.setItem("tab:" + S.me.user_id, i);
  render();
}
function follows(u) {
  return u?.founder || S.prefs.friends?.includes(u?.user_id);
}
function isFriend(uid) {
  return uid !== S.me.user_id && !!S.users[uid] && !!follows(S.users[uid]);
}
function friendCounts(ids) {
  const races = new Set(ids),
    signed = new Set(),
    keen = new Set();
  for (const x of S.rsvps) {
    if (!races.has(x.race_id) || !isFriend(x.user_id)) continue;
    if (x.status === "signed") signed.add(x.user_id);
    if (x.status === "keen") keen.add(x.user_id);
  }
  for (const uid of signed) keen.delete(uid);
  return { signed: signed.size, keen: keen.size };
}
function myPlansMode(){
  return localStorage.getItem("my-plans:"+S.me.user_id)||"plans";
}
function myPlansControl(){
  return '<label class="my-plans">Pokaż <select id="my-plans">'+[["plans","Zapisany/a i Chętnie"],["signed","Tylko Zapisany/a"],["maybe","Także Nie wiem"],["all","Wszystkie deklaracje"]].map(([value,label])=>'<option value="'+value+'" '+(myPlansMode()===value?'selected':'')+'>'+label+'</option>').join("")+'</select></label>';
}
function inTab(e) {
  if (S.tab === 2) return true;
  if (e.personal) return S.tab === 0;
  if (selectedPerson()) return comparePlans(e).visible;
  const mode=S.tab===0?myPlansMode():"plans";
  const allowed=mode==="signed"?["signed"]:mode==="maybe"?["signed","keen","unknown"]:["signed","keen"];
  return S.races.some(
    (r) =>
      r.event_id === e.id &&
      S.rsvps.some(
        (x) =>
          x.race_id === r.id &&
          (S.tab === 0
            ? x.user_id === S.me.user_id && (mode==="all"||allowed.includes(x.status))
            : isFriend(x.user_id) && ["signed", "keen"].includes(x.status)),
      ),
  );
}
async function extras(me) {
  const [friends, notes, personal, suggestions, alerts] = await Promise.all([
    sb.rpc("followers"),
    sb
      .from("notifications")
      .select("*")
      .eq("recipient", me.user_id)
      .order("created_at", { ascending: false }),
    sb.from("personal_events").select("*"),
    me.is_admin
      ? sb
          .from("event_suggestions")
          .select("id", { count: "exact" })
          .eq("status", "pending")
      : { count: 0 },
    me.approved ? sb.from("race_alerts").select("*").eq("recipient",me.user_id).order("created_at",{ascending:false}) : {data:[]},
  ]);
  [friends, notes, personal, suggestions].forEach(checkResult);
  return {
    followers: friends.data,
    notes: [...notes.data,...(alerts.data||[]).map(n=>({...n,raceAlert:true}))].sort((a,b)=>Date.parse(b.created_at)-Date.parse(a.created_at)),
    personal: personal.data.map((e) => ({ ...e, personal: true })),
    suggestions: suggestions.count,
    adminSuggestions: suggestions.data || [],
  };
}
function socialFields(p) {
  const people = Object.values(S.users).filter(
    (u) => u.user_id !== S.me.user_id,
  );
  function picker(k, title) {
    return `<details><summary>${title} · Edytuj</summary><input type="search" placeholder="Szukaj osoby" aria-label="Szukaj osoby" oninput="filterPeople(this)">${
      people
        .filter((u) => k !== "excluded" || !u.is_admin)
        .map((u) => {
          const fixed = k === "friends" && u.founder,
            reverse = S.followers.includes(u.user_id);
          return `<label class="pref-option"><input name="${k}" type="checkbox" value="${u.user_id}" ${fixed ? "checked disabled" : p[k]?.includes(u.user_id) ? "checked" : ""}>${avatar(u)} ${esc(u.name || "Użytkownik")} ${fixed ? " · założyciel" : ""} ${reverse ? (follows(u) ? " · wzajemnie" : " · obserwuje Cię") : ""}</label>`;
        })
        .join("") || "<p>Brak osób do wyboru.</p>"
    }</details>`;
  }
  return `<details class="tutorial"><summary>Krótki samouczek</summary>
    <ol>
      <li><strong>Wybierz dyscypliny</strong>
        Zaznacz poniżej, co Cię interesuje. Aby na chwilę wyłączyć filtry, zaznacz w kalendarzu „Pokaż wszystkie dyscypliny i statusy”.</li>
      <li><strong>Dodaj start do kalendarza</strong>
        W zakładce „Wszystkie wydarzenia” rozwiń wydarzenie, a potem wybraną konkurencję. Wybierz status, np. „Chętnie”.</li>
      <li><strong>Zmień lub usuń deklarację</strong>
        Po zapisaniu się na zawody zmień „Chętnie” na „Zapisany/a”. Aby usunąć deklarację, wybierz ponownie aktywny status.</li>
      <li><strong>Porównaj plany ze znajomymi</strong>
        „Mój kalendarz” domyślnie pokazuje „Zapisany/a”, „Chętnie” i prywatne wydarzenia. Pozostałe statusy znajdziesz w polu „Pokaż”. W zakładce „Znajomi” zobaczysz zawody, przy których znajomi udostępnili Ci status „Chętnie” lub „Zapisany/a”.</li>
    </ol>
  </details>
 ${
   S.me.approved
     ? `${picker("friends", "Znajomi")}<label>Kto widzi moje deklaracje?<select name="audience" onchange="this.closest('label').nextElementSibling.hidden=this.value!=='except'">${Object.entries(
         {
           all: "Wszyscy zatwierdzeni",
           friends: "Moi znajomi",
           except: "Wszyscy z wyjątkiem…",
           self: "Tylko ja",
         },
       )
         .map(
           ([v, n]) =>
             `<option value="${v}" ${p.audience === v ? "selected" : ""}>${n}</option>`,
         )
         .join(
           "",
         )}</select></label><div ${p.audience === "except" ? "" : "hidden"}>${picker("excluded", "Wykluczone osoby")}</div><p class="sf">Tylko tryb „Tylko ja” wyłącza też udział w anonimowych licznikach.</p>`
     : ""
 }`;
}
function filterPeople(input) {
  for (const l of input.parentElement.querySelectorAll("label"))
    l.hidden = !l.textContent.toLowerCase().includes(input.value.toLowerCase());
}
function personalCard(e) {
  return `<article class="panel"><small>Prywatne · ${fmt(e.event_date, { dateStyle: "long" })}</small><h3>${esc(e.name)}</h3>${esc(e.location)}<p>${esc(e.notes)}</p><button data-personal="${e.id}">Edytuj</button> <button data-remove="${e.id}">Usuń</button></article>`;
}
function personalForm(e = {}) {
  const d = $("#dlg");
  d.innerHTML = `<form><h2>Prywatne wydarzenie</h2><p>Widoczne wyłącznie dla Ciebie.</p>${[
    ["name", "Nazwa"],
    ["event_date", "Data"],
    ["location", "Miejsce"],
    ["notes", "Uwagi"],
  ]
    .map(
      ([k, n], i) =>
        `<label>${n}<input name="${k}" value="${esc(e[k])}" type="${i === 1 ? "date" : "text"}" ${i < 2 ? "required" : ""}></label>`,
    )
    .join(
      "",
    )}<button class="primary">Zapisz</button> <button type="button" onclick="this.closest('dialog').close()">Anuluj</button><p class="err"></p></form>`;
  d.showModal();
  d.querySelector("form").onsubmit = async (ev) => {
    ev.preventDefault();
    const data = Object.fromEntries(new FormData(ev.target)),
      table = sb.from("personal_events");
    ev.submitter.disabled = true;
    const { error } = await (e.id
      ? table.update(data).eq("id", e.id)
      : table.insert(data));
    if (error) {
      d.querySelector(".err").textContent = error.message;
      ev.submitter.disabled = false;
      return;
    }
    d.close();
    S.past ||= data.event_date < localDateISO();
    changeTab(0);
    await load();
  };
}
function newcomerKey() {
  return "starty:members:" + releaseChannel + ":" + S.me.user_id;
}
function findNewcomers() {
  S.newcomers = [];
  if (!S.me?.approved || !S.prefsReady) return;
  const members = Object.values(S.users).filter(u =>
    u.approved && !u.blocked && !u.technical && u.account_type !== "technical" &&
    !u.founder && u.user_id !== S.me.user_id);
  try {
    const key = newcomerKey();
    const saved = JSON.parse(localStorage.getItem(key));
    const known = new Set(Array.isArray(saved) ? saved : members.map(u => u.user_id));
    for (const u of members) {
      if (follows(u)) known.add(u.user_id);
      else if (!known.has(u.user_id)) S.newcomers.push(u);
    }
    localStorage.setItem(key, JSON.stringify([...known]));
  } catch { S.newcomers = []; }
}
function newcomerCards() {
  if (!S.newcomers?.length) return "";
  return `<section class="newcomers"><h3>Nowe osoby w kalendarzu</h3>
    <p class="sf">Po dodaniu zobaczysz deklaracje, które ta osoba Ci udostępnia. Jeśli udostępniasz swoje starty znajomym, ona też je zobaczy.</p>
    ${S.newcomers.map(u => `<article class="panel">
      <div class="row">${avatar(u)}<strong>${esc(u.name || "Użytkownik")}</strong></div>
      <div class="row"><button class="primary" data-new-member="${esc(u.user_id)}">Dodaj do znajomych</button>
      <button data-skip-member="${esc(u.user_id)}">Pomiń</button></div>
      <p class="err" role="alert"></p></article>`).join("")}</section>`;
}
async function resolveNewcomer(button) {
  const id = button.dataset.newMember || button.dataset.skipMember;
  if (!S.newcomers?.some(u => u.user_id === id)) return;
  const uid = S.me.user_id, key = newcomerKey(), d = $("#dlg");
  const buttons = d.querySelectorAll("button");
  const card = button.closest("article");
  buttons.forEach(b => b.disabled = true);
  try {
    if (button.dataset.newMember) {
      const current = checkResult(await sb.from("user_preferences").select("friends")
        .eq("user_id", uid).maybeSingle()).data;
      if (S.me?.user_id !== uid) return;
      const friends = [...new Set([...(current?.friends || []), id])];
      checkResult(await sb.from("user_preferences").upsert({user_id:uid, friends}));
      if (S.me?.user_id !== uid) return;
      S.prefs.friends = friends;
    }
    const known = new Set(JSON.parse(localStorage.getItem(key) || "[]"));
    known.add(id);
    localStorage.setItem(key, JSON.stringify([...known]));
    S.newcomers = S.newcomers.filter(u => u.user_id !== id);
    card.remove();
    render();
    if (!S.newcomers.length) {
      d.querySelector(".newcomers")?.remove();
      if (!d.querySelector("article")) d.close();
    }
  } catch {
    card.querySelector(".err").textContent = "Nie udało się zapisać decyzji. Spróbuj ponownie.";
  } finally { buttons.forEach(b => b.disabled = false); }
}

function adminQueue(){
  if(!S.me?.approved || !S.me.is_admin || S.me.blocked)return [];
  return [
    ...S.pending.map(u=>"account:"+u.user_id),
    ...(S.adminSuggestions||[]).map(s=>"suggestion:"+s.id)
  ];
}
function adminNotice(){
  if(!adminQueue().length)return "";
  return '<article class="panel"><h3>Administracja · Do sprawdzenia</h3>'+
    (S.pending.length?'<p><button id="review-accounts">Konta do zatwierdzenia ('+S.pending.length+')</button></p>':'')+
    (S.suggestions?'<p><button id="suggestions">Sugestie wydarzeń ('+S.suggestions+')</button></p>':'')+
    '</article>';
}
const INBOX_PAGE = 10;
const INBOX_HISTORY_DAYS = 90;
const INBOX_GROUP_MS = 30 * 60 * 1000;
function noteKey(n) {
  return `${n.raceAlert ? "race_alerts" : "notifications"}:${n.id}`;
}
function inboxGroups(onlyNew = false) {
  const cutoff = Date.now() - INBOX_HISTORY_DAYS * 86400000;
  const notes = S.notes.filter(n => !n.seen || Date.parse(n.created_at) >= cutoff)
    .sort((a,b) => Date.parse(b.created_at) - Date.parse(a.created_at));
  const groups = [], recent = new Map(), eventIds = new Set(S.events.map(e => e.id));
  for (const n of notes) {
    const time = Date.parse(n.created_at), eventId = eventIds.has(n.event_id) ? n.event_id : null;
    const previous = eventId ? recent.get(eventId) : null;
    // Anchor each batch to its newest message so unrelated updates hours apart remain separate.
    if (previous && Number.isFinite(time) && previous.time - time <= INBOX_GROUP_MS) {
      previous.notes.push(n);
    } else {
      const group = { key: noteKey(n), time, notes: [n] };
      groups.push(group);
      if (eventId) recent.set(eventId, group);
    }
  }
  return onlyNew ? groups.filter(g => g.notes.some(n => !n.seen)) : groups;
}
function inboxUnreadCount() { return inboxGroups(true).length; }
function inboxDetail(n, eventName) {
  const message = String(n.message ?? "");
  for (const separator of [" · ", " — "]) {
    const prefix = eventName + separator;
    if (eventName && message.startsWith(prefix)) return message.slice(prefix.length);
  }
  return message;
}
function noteCard(group) {
  const [n] = group.notes, key = esc(group.key), count = group.notes.length;
  const unread = group.notes.filter(note => !note.seen).length;
  const event = n.event_id && S.events.find(e => e.id === n.event_id);
  const action = event
    ? `<button data-note-open="${key}" data-jump="${esc(n.event_id)}">Zobacz wydarzenie</button>`
    : count === 1 && n.actor && S.users[n.actor] && !follows(S.users[n.actor])
      ? `<button data-note-open="${key}" data-follow="${esc(n.actor)}">Dodaj również</button>` : "";
  return `<article class="panel inbox-note${unread ? " is-unread" : ""}">
    <div class="inbox-meta">${unread ? `<strong>${count === 1 ? "Nowe" : `${unread} nowe`}</strong>` : ""}<small>${esc(new Date(n.created_at).toLocaleString("pl-PL"))}</small>${count > 1 ? `<small>· ${count} ${count % 10 >= 2 && count % 10 <= 4 && (count % 100 < 12 || count % 100 > 14) ? "zmiany" : "zmian"}</small>` : ""}</div>
    ${count > 1 ? `${event ? `<h3>${esc(event.name)}</h3>` : ""}<ul class="inbox-details">${group.notes.map(note => `<li${!note.seen && unread !== count ? ' class="inbox-detail-unread"' : ""}>${esc(inboxDetail(note, event?.name))}</li>`).join("")}</ul>` : `<p>${esc(n.message)}</p>`}
    <div class="inbox-actions">${action}${unread ? `<button data-note-read="${key}">Oznacz jako przeczytane</button>` : `<button data-note-unread="${key}">Oznacz jako nieprzeczytane</button>`}</div>
  </article>`;
}
function inbox(onlyNew = false, limit = INBOX_PAGE, message = "") {
  S.promptedAdmin=new Set(adminQueue());
  S.promptedNotes ||= new Set();
  S.notes.filter(n => !n.seen).forEach(n => S.promptedNotes.add(noteKey(n)));
  const d = $("#dlg"),
    groups = inboxGroups(onlyNew),
    unread = inboxUnreadCount(),
    scroll = d.open && d.querySelector("#inbox-view") ? d.scrollTop : 0;
  d.innerHTML = `<div id="inbox-view" data-only-new="${onlyNew}" data-limit="${limit}">
    <div class="inbox-head"><h2>Powiadomienia</h2><button data-inbox-close type="button" aria-label="Zamknij powiadomienia" title="Zamknij">×</button></div>
    ${adminNotice()}${newcomerCards()}
    <div class="inbox-toolbar"><div class="inbox-actions"><button data-inbox-filter="new" aria-pressed="${onlyNew}"${onlyNew ? ' class="primary"' : ""}>Nieprzeczytane (${unread})</button><button data-inbox-filter="all" aria-pressed="${!onlyNew}"${!onlyNew ? ' class="primary"' : ""}>Historia</button></div>
    ${unread ? `<button data-inbox-read-all>Oznacz wszystkie jako przeczytane</button>` : ""}</div>
    <p class="err" role="alert">${esc(message)}</p>
    ${groups.slice(0, limit).map(noteCard).join("") || `<p class="sf">${onlyNew ? "Brak nieprzeczytanych powiadomień." : "Brak powiadomień w historii."}</p>`}
    ${!onlyNew ? `<p class="sf">Ostatnie ${INBOX_HISTORY_DAYS} dni oraz wszystkie nieprzeczytane.</p>` : ""}
    <div class="inbox-footer">${groups.length > limit ? `<button data-inbox-more>Załaduj starsze (${groups.length - limit})</button>` : ""}<button data-inbox-close>Zamknij</button></div>
  </div>`;
  if (!d.open) d.showModal();
  d.scrollTop = scroll;
}
async function setInboxSeen(notes, seen) {
  const uid = S.me?.user_id;
  if (!uid) return false;
  let failed = false;
  for (const raceAlert of [false, true]) {
    const batch = notes.filter(n => !!n.raceAlert === raceAlert && !!n.seen !== seen);
    if (!batch.length) continue;
    if (S.me?.user_id !== uid) return false;
    try {
      const { data } = checkResult(await sb.from(raceAlert ? "race_alerts" : "notifications")
        .update({ seen }).eq("recipient", uid).in("id", batch.map(n => n.id)).select("id"));
      if (S.me?.user_id !== uid) return false;
      const updated = new Set((data || []).map(n => n.id));
      S.promptedNotes ||= new Set();
      S.notes.forEach(n => {
        if (!!n.raceAlert === raceAlert && updated.has(n.id)) {
          n.seen = seen;
          if (!seen) S.promptedNotes.add(noteKey(n)); // Explicitly restored, do not immediately pop it up again.
        }
      });
      if (batch.some(n => !updated.has(n.id))) failed = true;
    } catch { failed = true; }
  }
  if (S.me?.user_id !== uid) return false;
  render();
  if (failed) throw new Error("Nie udało się oznaczyć wszystkich wybranych powiadomień. Spróbuj ponownie.");
  return true;
}
async function handleInboxAction(t) {
  const view = t.closest("#inbox-view"), b = t.dataset, d = $("#dlg");
  if (!view) return false;
  if (b.inboxClose !== undefined) { d.close(); return true; }
  const onlyNew = view.dataset.onlyNew === "true", limit = Number(view.dataset.limit) || INBOX_PAGE;
  if (b.inboxFilter) { inbox(b.inboxFilter === "new", INBOX_PAGE); return true; }
  if (b.inboxMore !== undefined) { inbox(onlyNew, limit + INBOX_PAGE); return true; }
  const key = b.noteRead || b.noteOpen || b.noteUnread;
  const all = b.inboxReadAll !== undefined;
  if (!key && !all) return false;
  if (view.dataset.saving) return true;
  const selected = all ? S.notes.filter(n => !n.seen) : inboxGroups().find(g => g.key === key)?.notes || [];
  if (!selected.length) return true;
  const uid = S.me?.user_id;
  view.dataset.saving = "1";
  view.querySelectorAll("button:not([data-inbox-close])").forEach(button => button.disabled = true);
  try {
    const current = await setInboxSeen(selected, !b.noteUnread);
    if (!current || S.me?.user_id !== uid || !view.isConnected || !d.open) return true;
    if (b.noteOpen) return false; // Continue to the existing event/profile action.
    inbox(onlyNew, limit);
  } catch (error) {
    if (S.me?.user_id === uid && view.isConnected && d.open) inbox(onlyNew, limit, error.message);
  } finally {
    delete view.dataset.saving;
    view.querySelectorAll("button:not([data-inbox-close])").forEach(button => button.disabled = false);
  }
  return true;
}
async function socialClick(t) {
  const b = t.dataset,
    d = $("#dlg");
  if (await handleInboxAction(t)) return;
  if (b.result) return resultDialog(b.result);
  if (b.newMember || b.skipMember) return resolveNewcomer(t);
  if (t.id === "person-picker") pickPerson();
  else if (t.id === "all-friends" || b.calendarUser !== undefined) {
    d.close();
    S.personId = b.calendarUser || null;
    S.sharedOnly = false;
    changeTab(1);
    $("#person-picker")?.scrollIntoView({ block: "nearest" });
  } else if (b.profile) profileMenu(S.users[b.profile]);
  else if (b.unfollow) {
    checkResult(
      await sb.from("user_preferences").upsert({
        user_id: S.me.user_id,
        friends: (S.prefs.friends || []).filter((id) => id !== b.unfollow),
      }),
    );
    d.close();
    await load();
  } else if (b.tab !== undefined) changeTab(+b.tab);
  else if (t.id === "inbox") inbox();
  else if (t.id === "personal") personalForm();
  else if (b.personal)
    personalForm(S.personal.find((e) => e.id === b.personal));
  else if (b.remove && confirm("Usunąć prywatne wydarzenie?")) {
    checkResult(await sb.from("personal_events").delete().eq("id", b.remove));
    await load();
  } else if (b.follow) {
    checkResult(
      await sb.from("user_preferences").upsert({
        user_id: S.me.user_id,
        friends: [...new Set([...(S.prefs.friends || []), b.follow])],
      }),
    );
    d.close();
    await load();
  } else if (b.jump) {
    d.close();
    S.showAll = true;
    S.past = true;
    S.openEv.add(b.jump);
    changeTab(2);
    document.querySelector(`[data-id="${b.jump}"]`)?.scrollIntoView();
  }
}
async function openSuggestions() {
  const d = $("#dlg");
  d.innerHTML = dialogHeading("Sugestie") + "<p>Ładowanie…</p>";
  if (!d.open) d.showModal();
  const marker = d.querySelector("[data-dialog-close]");
  const result = await sb
      .from("event_suggestions")
      .select("*")
      .order("created_at", { ascending: false });
  if (!d.open || !marker.isConnected) return;
  const rows = checkResult(result).data;
  const row = (
    x,
  ) => `<article class="panel"><label>${x.status === "pending" ? `<input type="checkbox" name="resolve" value="${x.id}">` : ""} ${esc(x.name)}</label>${esc(S.users[x.user_id]?.name || "Użytkownik")} · ${esc(new Date(x.created_at).toLocaleDateString("pl-PL"))}
 ${isUrl(x.url) ? `<a href="${esc(x.url)}" target="_blank" rel="noopener">Link</a>` : ""}<p>${esc(x.notes)}</p>${x.status === "done" ? "Zrealizowano · " + esc(S.events.find((e) => e.id === x.event_id)?.name || "wydarzenie niedostępne") : x.status === "rejected" ? "Odrzucono" : ""}</article>`;
  d.innerHTML = `${dialogHeading(`Sugestie (${rows.filter((x) => x.status === "pending").length})`)}${rows
    .filter((x) => x.status === "pending")
    .map(row)
    .join(
      "",
    )}<label>Przypisz zaznaczone sugestie do wydarzenia<select id="targetEvent"><option value="">Wybierz po dodaniu do kalendarza</option>${S.events.map((e) => `<option value="${e.id}">${esc(e.name)} · ${e.event_date}</option>`).join("")}</select></label><button data-next="done">Powiąż i powiadom</button> <button data-next="rejected">Odrzuć zaznaczone</button><p class="err"></p><details><summary>Historia</summary>${rows
    .filter((x) => x.status !== "pending")
    .map(row)
    .join("")}</details><button id="suggest-back">Wróć</button>`;
  $("#suggest-back").onclick = openPending;
  for (const b of d.querySelectorAll("[data-next]"))
    b.onclick = async () => {
      const ids = Array.from(
          d.querySelectorAll("[name=resolve]:checked"),
          (i) => i.value,
        ),
        status = b.dataset.next,
        event_id = status === "done" ? $("#targetEvent").value : null;
      if (!ids.length || event_id === "") {
        d.querySelector(".err").textContent =
          "Zaznacz sugestie i wybierz wydarzenie do realizacji.";
        return;
      }
      d.dataset.busy = "1";
      d.querySelectorAll("button,select,input").forEach(control => control.disabled = true);
      try {
        checkResult(
          await sb
            .from("event_suggestions")
            .update({ status, event_id })
            .eq("status", "pending")
            .in("id", ids),
        );
        await load();
        if (d.open && S.me?.is_admin) await openSuggestions();
      } catch (e) {
        const error = d.querySelector(".err");
        if (error) error.textContent = e.message;
      } finally {
        delete d.dataset.busy;
        d.querySelectorAll("button,select,input").forEach(control => control.disabled = false);
      }
    };
}
function selectedPerson() {
  return S.tab === 1 && S.me?.approved && S.personId && S.users[S.personId];
}
function comparePlans(e) {
  const ids = new Set(
    S.races.filter((r) => r.event_id === e.id).map((r) => r.id),
  );
  const rows = S.rsvps.filter((x) => ids.has(x.race_id));
  const mine = rows.filter((x) => x.user_id === S.me.user_id);
  const considering = mine.some((x) =>
    ["signed", "keen", "unknown"].includes(x.status),
  );
  const theirs = rows.filter(
    (x) => x.user_id === S.personId && (x.status !== "out" || considering),
  );
  return {
    mine,
    theirs,
    visible:
      theirs.length > 0 &&
      (!S.sharedOnly || mine.some((x) => x.status !== "out")),
  };
}
function planIcon(path) {
  return `<svg class="plan-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="${path}"/></svg>`;
}
function personBadge(u) {
  if (!u) return usersIcon();
  if (u.avatar_url) return avatar(u);
  const initials = (u.name || "?")
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((s) => s[0])
    .join("")
    .toUpperCase();
  return `<span aria-hidden="true" class="person-initials">${esc(initials)}</span>`;
}
function personFilter() {
  const person = selectedPerson();
  return `<div class="person-filter"><div class="picker-field"><button id="person-picker" aria-haspopup="dialog">${personBadge(person)}<b>${person ? esc(person.name || "Użytkownik") : "Wszyscy znajomi"}</b>${planIcon("M6 9l6 6 6-6")}</button>
  ${person ? `<button id="all-friends" title="Wszyscy znajomi" aria-label="Wszyscy znajomi">${planIcon("M6 6l12 12M18 6 6 18")}</button>` : ""}</div>
  ${person ? `<label><input id="shared-only" type="checkbox" ${S.sharedOnly ? "checked" : ""}> Tylko wspólne starty</label>` : ""}</div>`;
}
function pickPerson() {
  const d = $("#dlg");
  const friends = Object.values(S.users)
    .filter((u) => isFriend(u.user_id))
    .sort((a, b) => (a.name || "").localeCompare(b.name || "", "pl"));
  d.innerHTML = `<div class="picker-title"><h2>Wybierz kalendarz</h2><button id="picker-close" aria-label="Zamknij">${planIcon("M6 6l12 12M18 6 6 18")}</button></div>
  <div class="picker-search">${planIcon(tabs[2][2])}<input id="person-search" type="search" aria-label="Szukaj znajomego" placeholder="Szukaj znajomego"></div>
  <div class="person-list choices">${[null, ...friends]
    .map((u) => {
      const active = u ? u.user_id === S.personId : !selectedPerson();
      return `<button data-calendar-user="${u?.user_id || ""}" aria-pressed="${active}">${personBadge(u)}${u ? esc(u.name || "Użytkownik") : "Wszyscy znajomi"}${active ? planIcon("M5 12l4 4L19 6") : ""}</button>`;
    })
    .join("")}</div><p id="no-match" hidden>Brak pasujących osób.</p>`;
  $("#picker-close").onclick = () => d.close();
  const search = $("#person-search");
  search.oninput = () => {
    let n = 0;
    for (const btn of d.querySelectorAll("[data-calendar-user]")) {
      if (!btn.dataset.calendarUser) continue;
      btn.hidden = !btn.textContent
        .toLocaleLowerCase("pl")
        .includes(search.value.trim().toLocaleLowerCase("pl"));
      if (!btn.hidden) n++;
    }
    $("#no-match").hidden = n > 0;
  };
  search.oninput();
  d.showModal();
}
function profileMenu(u) {
  if (!u) return;
  const d = $("#dlg"),
    id = u.user_id;
  d.innerHTML = `<h2>${esc(u.name || "Użytkownik")}</h2><div class="person-list"><button data-calendar-user="${id}">Pokaż kalendarz</button>
 ${u.founder ? "" : isFriend(id) ? `<button data-unfollow="${id}">Usuń ze znajomych</button>` : `<button data-follow="${id}">Dodaj do znajomych</button>`}
 <button id="profile-close">Zamknij</button></div>`;
  $("#profile-close").onclick = () => d.close();
}
function comparison(e) {
  const person = selectedPerson();
  if (!person) return "";
  const { mine, theirs } = comparePlans(e);
  function line(name, rows) {
    return `<div><b>${esc(name)}</b><div class="plan-distances">${
      rows
        .map((x) => {
          const race = S.races.find((r) => r.id === x.race_id);
          return `<span><span>${esc(race.name || race.distance || "Konkurencja")}</span><strong class="chip" style="background:var(--${x.status})">${esc(STATUSES.find(([k]) => k === x.status)?.[1])}</strong></span>`;
        })
        .join(" ") ||
      `<button data-people="${e.id}" data-kind="event" data-mine="1">+ Dodaj deklarację</button>`
    }</div></div>`;
  }
  return `<div class="compare-plans">${line(person.name || "Użytkownik", theirs)}${line("Ty", mine)}</div>`;
}
document.addEventListener("change", (e) => {
  if (e.target.id === "shared-only") {
    S.sharedOnly = e.target.checked;
    render();
  }
});
