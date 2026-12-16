const tabs = [
  [
    "Mój kalendarz",
    "Moje deklaracje i prywatne wydarzenia",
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
];
function navigation() {
  return `<nav>${tabs.map(([title, , path], i) => `<button data-tab="${i}" aria-pressed="${S.tab === i}" aria-label="${title}" title="${title}"><svg viewBox="0 0 24 24"><path d="${path}"/></svg></button>`).join("")}<div><strong>${tabs[S.tab][0]}</strong><small>${tabs[S.tab][1]}</small></div></nav>`;
}
function changeTab(i) {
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
  const races = new Set(ids), signed = new Set(), keen = new Set();
  for (const x of S.rsvps) {
    if (!races.has(x.race_id) || !isFriend(x.user_id)) continue;
    if (x.status === "signed") signed.add(x.user_id);
    if (x.status === "keen") keen.add(x.user_id);
  }
  for (const uid of signed) keen.delete(uid);
  return {signed:signed.size, keen:keen.size};
}
function inTab(e) {
  if (S.tab === 2) return true;
  if (e.personal) return S.tab === 0;
  return S.races.some(
    (r) =>
      r.event_id === e.id &&
      S.rsvps.some(
        (x) =>
          x.race_id === r.id &&
          (S.tab === 0
            ? x.user_id === S.me.user_id
            : isFriend(x.user_id) &&
              ["signed", "keen"].includes(x.status)),
      ),
  );
}
async function extras(me) {
  const [friends, notes, personal, suggestions] = await Promise.all([
    sb.rpc("followers"),
    sb
      .from("notifications")
      .select("*")
      .order("created_at", { ascending: false }),
    sb.from("personal_events").select("*"),
    me.is_admin
      ? sb
          .from("event_suggestions")
          .select("id", { count: "exact", head: true })
          .eq("status", "pending")
      : { count: 0 },
  ]);
  [friends, notes, personal, suggestions].forEach(checkResult);
  return {
    followers: friends.data,
    notes: notes.data,
    personal: personal.data.map((e) => ({ ...e, personal: true })),
    suggestions: suggestions.count,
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
        „Mój kalendarz” zawiera Twoje deklaracje i prywatne wydarzenia. W zakładce „Znajomi” zobaczysz zawody, przy których znajomi udostępnili Ci status „Chętnie” lub „Zapisany/a”.</li>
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
function inbox(onlyNew = false) {
  const d = $("#dlg"),
    notes = S.notes.filter((n) => !onlyNew || !n.seen);
  d.innerHTML = `<h2>${onlyNew ? "Nowe powiadomienia" : "Historia powiadomień"}</h2>${notes.map((n) => `<article class="panel"><small>${n.seen ? "" : "Nowe · "}${new Date(n.created_at).toLocaleString("pl-PL")}</small><p>${esc(n.message)}</p>${n.event_id && S.events.some((e) => e.id === n.event_id) ? `<button data-jump="${n.event_id}">Zobacz wydarzenie</button>` : n.actor && S.users[n.actor] && !follows(S.users[n.actor]) ? `<button data-follow="${n.actor}">Dodaj również</button>` : ""}</article>`).join("") || "<p>Brak powiadomień.</p>"}<button onclick="this.closest('dialog').close()">Zamknij</button>`;
  if (!d.open) d.showModal();
  const ids = notes.filter((n) => !n.seen).map((n) => n.id);
  if (ids.length)
    sb.from("notifications")
      .update({ seen: true })
      .in("id", ids)
      .then(({ error }) => {
        if (error) S.error = error.message;
        else notes.forEach((n) => (n.seen = true));
        render();
      });
}
async function socialClick(t) {
  const b = t.dataset,
    d = $("#dlg");
  if (b.tab !== undefined) changeTab(+b.tab);
  else if (t.id === "inbox") inbox();
  else if (t.id === "personal") personalForm();
  else if (b.personal)
    personalForm(S.personal.find((e) => e.id === b.personal));
  else if (b.remove && confirm("Usunąć prywatne wydarzenie?")) {
    checkResult(await sb.from("personal_events").delete().eq("id", b.remove));
    await load();
  } else if (b.follow) {
    checkResult(
      await sb
        .from("user_preferences")
        .upsert({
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
  if (!d.open) d.showModal();
  const rows = checkResult(
    await sb
      .from("event_suggestions")
      .select("*")
      .order("created_at", { ascending: false }),
  ).data;
  const row = (
    x,
  ) => `<article class="panel"><label>${x.status === "pending" ? `<input type="checkbox" name="resolve" value="${x.id}">` : ""} ${esc(x.name)}</label>${esc(S.users[x.user_id]?.name || "Użytkownik")} · ${esc(new Date(x.created_at).toLocaleDateString("pl-PL"))}
 ${isUrl(x.url) ? `<a href="${esc(x.url)}" target="_blank" rel="noopener">Link</a>` : ""}<p>${esc(x.notes)}</p>${x.status === "done" ? "Zrealizowano · " + esc(S.events.find((e) => e.id === x.event_id)?.name || "wydarzenie niedostępne") : x.status === "rejected" ? "Odrzucono" : ""}</article>`;
  d.innerHTML = `<h2>Sugestie (${rows.filter((x) => x.status === "pending").length})</h2>${rows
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
      try {
        b.disabled = true;
        checkResult(
          await sb
            .from("event_suggestions")
            .update({ status, event_id })
            .eq("status", "pending")
            .in("id", ids),
        );
        await load();
        await openSuggestions();
      } catch (e) {
        b.disabled = false;
        d.querySelector(".err").textContent = e.message;
      }
    };
}
