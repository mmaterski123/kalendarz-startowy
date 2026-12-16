const testDateKey = "calendar:date:" + location.pathname;
function calendarToday() {
  const iso = sessionStorage.getItem(testDateKey);
  return iso ? new Date(iso + "T12:00:00") : new Date();
}
function dataTestowa(iso = null) {
  if (iso === null) sessionStorage.removeItem(testDateKey);
  else {
    const date = new Date(iso + "T12:00:00");
    if (
      !/^\d{4}-\d{2}-\d{2}$/.test(iso) ||
      !Number.isFinite(date.getTime()) ||
      localDateISO(date) !== iso
    )
      throw new Error("Podaj poprawną datę w formacie RRRR-MM-DD.");
    sessionStorage.setItem(testDateKey, iso);
  }
  showTestDate();
  render();
  return localDateISO();
}
function showTestDate() {
  document.querySelector("#test-day")?.remove();
  const iso = sessionStorage.getItem(testDateKey);
  if (!iso) return;
  const button = document.createElement("button");
  button.id = "test-day";
  button.textContent = "Data testowa: " + iso + " · Przywróć dzisiaj";
  button.onclick = () => dataTestowa();
  document.querySelector("#app").before(button);
}
document.addEventListener("DOMContentLoaded", showTestDate);
const themePreview = false;
const themeNames = { auto: "Automatyczny", standard: "Klasyczny" };
Object.assign(themeNames, { christmas: "Święta", "new-year": "Nowy Rok" });
let themeUser = null,
  season = seasonalTheme(calendarToday());
function themeKey() {
  return "theme:" + themeUser.user_id;
}
const reduced = matchMedia("(prefers-reduced-motion: reduce)");
let stopEffects = () => {};
function selectedTheme() {
  if (!themeUser) return "standard";
  const key = (
    localStorage.getItem(themeKey()) ||
    (themeUser.is_admin && localStorage.theme) ||
    "auto"
  ).replace(/(-dark)?(-still)?$/, "");
  return key === "standard" ||
    (themeUser.is_admin && Object.hasOwn(themeNames, key))
    ? key
    : "auto";
}
function themeOptions() {
  return Object.entries(themeNames)
    .map(
      ([v, n]) =>
        `<option value="${v}" ${selectedTheme() === v ? "selected" : ""}>${n}</option>`,
    )
    .join("");
}
function seasonalTheme(now) {
  if (now.getMonth() === 11 && now.getDate() >= 24) return "christmas";
  if (now.getMonth() === 0 && now.getDate() === 1) return "new-year";
  return "standard";
}
function applyTheme() {
  const option = selectedTheme(),
    mode = option === "auto" ? season : option;
  const snow = mode.startsWith("christmas"),
    theme = snow
      ? "christmas"
      : mode.startsWith("new-year")
        ? "new-year"
        : "standard";
  const root = document.documentElement;
  root.dataset.theme = theme;
  root.dataset.tone = theme === "standard" ? "light" : "dark";
  for (const link of document.querySelectorAll("[data-seasonal-icon]"))
    link.href = "../assets/icons/" + theme + "/" + link.dataset.seasonalIcon;
  if (!document.body) return;
  const pick = document.querySelector("#dev-theme");
  if (pick) pick.value = option;
  const toggle = document.querySelector("#season-toggle");
  if (toggle) toggle.setAttribute("aria-checked", String(theme !== "standard"));
  stopEffects();
  document.querySelector("#fx-tools")?.remove();
  document.querySelector("#season")?.remove();
  if (theme === "standard") return;
  const layer = document.createElement("div");
  layer.id = "season";
  layer.setAttribute("aria-hidden", "true");
  // A repeating silhouette keeps the edges decorated on wide screens.
  const forest = Array.from({ length: 18 }, (_, i) => {
    const h = 32 + ((i * 43) % 78);
    return `<path transform="translate(${i * 40 + 16} 138) scale(${h / 100})" d="M-4 0v-12h-30l18-26h-11l16-25h-8L0-100l19 37h-8l16 25H16l18 26H4V0Z"/>`;
  }).join("");
  const city = Array.from({ length: 24 }, (_, i) => {
    const h = 24 + ((i * 29) % 80);
    return `<g transform="translate(${i * 30} ${140 - h})"><rect width="29" height="${h}"/>${i % 4 === 0 ? '<path d="M7 0v-8h7v-14h2v14h6v8Z"/>' : ""}<path stroke="var(--glint)" stroke-width="4" stroke-dasharray="3 7" d="M7 8v${h - 12}m14 -${h - 14}v${h - 12}"/></g>`;
  }).join("");
  layer.innerHTML = `<svg width="100%" height="144"><defs><pattern id="winterEdge" patternUnits="userSpaceOnUse" width="720" height="144"><g fill="currentColor">${snow ? forest : city}<rect y="136" width="720" height="8"/></g></pattern></defs><rect width="100%" height="144" fill="url(#winterEdge)"/></svg>`;

  document.body.prepend(layer);
  const control = document.createElement("button");
  control.id = "fx-tools";
  control.type = "button";
  control.innerHTML =
    'FX <span aria-hidden="true"><i></i><i></i><i></i></span>';
  const bar = document.querySelector("#theme-tools");
  if (bar) bar.append(control);
  else layer.after(control);
  const key = "fx:" + theme;
  const saved = localStorage.getItem(key);
  const presets = snow ? [0, 1, 4, 10] : [0, 1, 2, 3];
  const startOff = reduced.matches && option === "auto";
  const initial =
    saved === null ? (startOff ? 0 : snow ? 4 : 1) : Number(saved);
  const engine = createEffects(layer, snow);
  const names = ["wyłączone", "niskie", "średnie", "wysokie"];
  let current;
  function refresh(index) {
    current = index;
    control.dataset.level = index;
    control.title =
      "Efekty: " + names[index] + ". Przełącz na " + names[(index + 1) % 4];
    control.setAttribute("aria-label", control.title);
    control
      .querySelectorAll("i")
      .forEach((bar, i) => bar.classList.toggle("lit", i < index));
    engine.set(presets[index]);
  }
  control.onclick = () => {
    refresh((current + 1) % 4);
    localStorage.setItem(key, presets[current]);
    if (!reduced.matches) {
      const target = current
        ? control.querySelectorAll("i")[current - 1]
        : control.querySelector("span");
      target.animate(
        [
          { transform: "scaleY(.65)" },
          {
            transform: "scaleY(1.16)",
            filter: "brightness(1.6) drop-shadow(0 0 3px var(--glint))",
          },
          { transform: "scaleY(1)" },
        ],
        { duration: 230, easing: "ease-out" },
      );
    }
  };
  stopEffects = engine.destroy;
  refresh(
    presets.reduce(
      (best, n, i) =>
        Math.abs(n - initial) <= Math.abs(presets[best] - initial) ? i : best,
      0,
    ),
  );
}
reduced.addEventListener("change", () => {
  if (selectedTheme() === "auto") applyTheme();
});

function syncTheme(user, now = calendarToday()) {
  const next = seasonalTheme(now);
  if (
    user?.user_id === themeUser?.user_id &&
    user?.is_admin === themeUser?.is_admin &&
    next === season
  )
    return;
  themeUser = user ? { user_id: user.user_id, is_admin: user.is_admin } : null;
  season = next;
  document.querySelector("#theme-tools")?.remove();
  if (user && (user.is_admin || season !== "standard")) {
    const bar = document.createElement("div");
    bar.id = "theme-tools";
    if (user.is_admin) {
      bar.innerHTML = `<label>${themePreview ? "DEV · " : ""}Motyw<select id="dev-theme">${themeOptions()}</select></label>`;
      bar.querySelector("select").onchange = (e) => {
        localStorage.setItem(themeKey(), e.target.value);
        applyTheme();
      };
    } else {
      const toggle = document.createElement("button");
      toggle.type = "button";
      toggle.id = "season-toggle";
      toggle.setAttribute("role", "switch");
      toggle.innerHTML = `<span aria-hidden="true">${season === "christmas" ? "❄" : "✦"}</span> ${themeNames[season]} <i aria-hidden="true"></i>`;
      toggle.onclick = () => {
        localStorage.setItem(
          themeKey(),
          selectedTheme() === "standard" ? "auto" : "standard",
        );
        applyTheme();
      };
      bar.append(toggle);
    }
    document.body.prepend(bar);
  }
  applyTheme();
}
applyTheme();
setInterval(() => syncTheme(themeUser), 60000);
document.addEventListener("visibilitychange", () => {
  if (!document.hidden) syncTheme(themeUser);
});
function createEffects(layer, snow) {
  const make = (parent) => {
    const canvas = document.createElement("canvas");
    canvas.setAttribute("aria-hidden", "true");
    canvas.className = "season-fx";
    parent.append(canvas);
    return canvas.getContext("2d");
  };
  const back = make(layer),
    front = make(document.body);
  let width,
    height,
    level = 0,
    frame,
    last = 0,
    wait = 0,
    serial = 0;
  const flakes = [],
    shows = [];
  const random = (a, b) => a + Math.random() * (b - a);
  function resize() {
    width = innerWidth;
    height = innerHeight;
    const ratio = Math.min(devicePixelRatio, 1.5);
    for (const ctx of [back, front]) {
      ctx.canvas.width = Math.round(width * ratio);
      ctx.canvas.height = Math.round(height * ratio);
      ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
    }
    flakes.length = shows.length = 0;
    populate();
  }
  function populate() {
    if (!snow) return;
    // Level 4 matches the earlier density. Increase more quickly above 5.
    const density = [0, 0.38, 0.56, 0.76, 1, 1.25, 1.55, 1.9, 2.3, 2.8, 3.4][
      level
    ];
    const count = Math.min(1200, Math.ceil((width * height * density) / 15500));
    flakes.length = Math.min(count, flakes.length);
    while (flakes.length < count) {
      const i = flakes.length;
      const near = i % 17 === 4;
      flakes.push({
        x: random(0, width),
        y: random(-15, height),
        near,
        shape: Math.random(),
        depth: Math.random(),
        angle: random(0, 7),
        spin: random(0.32, 1.1) * (Math.random() < 0.5 ? -1 : 1),
        pace: random(0.85, 1.15),
        phase: random(0, 7),
        alpha: near ? random(0.54, 0.75) : random(0.76, 1),
      });
    }
    // Keep positions stable while tuning the slider in either direction.
    const strength = (level - 1) / 9;
    for (const f of flakes) {
      f.glyph = f.shape < (f.near ? 0.42 : 0.12) * (1 - 0.62 * strength);
      f.size = f.glyph
        ? 8 + 5 * f.depth + 3 * strength + (f.near ? 2 : 0)
        : (0.72 + 1.1 * f.depth ** 2 + 0.2 * strength) * (f.near ? 1.2 : 1);
      f.speed =
        (36 + 54 * f.depth) *
        f.pace *
        (0.5 + 0.68 * strength) *
        (f.near ? 1.2 : 1);
    }
  }
  function drift(dt) {
    for (const f of flakes) {
      f.y += dt * f.speed;
      if (f.y > height + 14) {
        f.y = -12;
        f.x = random(0, width);
      }
      f.phase += 0.85 * dt;
      f.angle += dt * f.spin;
      const ctx = f.near ? front : back;
      ctx.save();
      ctx.translate(f.x + 16 * Math.sin(f.phase), f.y);
      ctx.globalAlpha = f.alpha;
      ctx.fillStyle = "#fff";
      if (f.glyph) {
        ctx.rotate(f.angle);
        ctx.font = f.size + "px sans-serif";
        ctx.textAlign = "center";
        ctx.textBaseline = "middle";
        ctx.fillText("❄", 0, 0);
      } else {
        ctx.beginPath();
        ctx.arc(0, 0, f.size, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    }
  }
  function launch() {
    const near = ++serial % 7 === 4;
    const x = near
      ? width / 2 + random(-0.2, 0.2) * Math.min(width, 730)
      : random(0.05, 0.95) * width;
    const y = height * random(0.1, 0.62);
    const tilt = random(-0.42, 0.42),
      angle = random(0, Math.PI);
    const radius = random(46, Math.min(width * 0.35 + 40, 164));
    const color = ["#ffd387", "#ff91b6", "#93dcff", "#c8adff", "#7af1d9"][
      Math.floor(random(0, 5))
    ];
    const sparks = Array.from(
      { length: Math.floor(random(25, 49)) },
      (_, i) => {
        const a = i * 2.4 + random(-0.12, 0.12),
          r = radius * random(0.46, 1.1);
        const dx = Math.cos(a) * r,
          dy = Math.sin(a) * r * 0.69;
        return {
          x: dx * Math.cos(angle) - dy * Math.sin(angle),
          y: dy * Math.cos(angle) + dx * Math.sin(angle),
          life: random(0.82, 1.54),
        };
      },
    );
    shows.push({
      x,
      y,
      near,
      tilt,
      color,
      sparks,
      time: 0,
      rise: random(0.72, 1.23),
    });
  }
  function fireworks(dt) {
    wait -= dt;
    if (wait <= 0) {
      launch();
      wait = (random(0.73, 1.3) * 2.65) / (level + 0.35);
    }
    for (let i = shows.length - 1; i >= 0; i--) {
      const s = shows[i],
        ctx = s.near ? front : back;
      s.time += dt;
      const age = s.time - s.rise;
      if (age > 1.55) {
        shows.splice(i, 1);
        continue;
      }
      ctx.save();
      ctx.translate(s.x, s.y);
      ctx.globalAlpha = s.near ? 0.46 : 0.93;
      ctx.lineCap = "round";
      if (age < 0) {
        const remaining = -age / s.rise;
        const h = (height - s.y) * (remaining * 0.45 + remaining ** 2 * 0.55);
        ctx.translate(-s.tilt * h, h);
        ctx.rotate(Math.atan(s.tilt));
        const length = 50 + remaining * 96;
        const tail = ctx.createLinearGradient(0, 0, 0, length);
        tail.addColorStop(0, "#fff4c2");
        tail.addColorStop(0.25, s.color);
        tail.addColorStop(1, s.color + "00");
        ctx.fillStyle = tail;
        ctx.beginPath();
        ctx.moveTo(-1.6, 0);
        ctx.lineTo(0, length);
        ctx.lineTo(1.6, 0);
        ctx.fill();
        ctx.fillStyle = "#fff";
        ctx.beginPath();
        ctx.arc(0, 0, 2.1, 0, Math.PI * 2);
        ctx.fill();
      } else {
        const opacity = ctx.globalAlpha;
        const spread = (t) => 1 - Math.exp(-3.2 * t);
        const start = Math.max(0, age - 0.105),
          a = spread(start),
          b = spread(age);
        ctx.strokeStyle = s.color;
        for (const p of s.sparks) {
          if (age >= p.life) continue;
          ctx.globalAlpha = opacity * (1 - (age / p.life) ** 2);
          ctx.lineWidth = 2 - age;
          ctx.beginPath();
          ctx.moveTo(p.x * a + s.tilt * start * 54, p.y * a + 38 * start ** 2);
          ctx.lineTo(p.x * b + s.tilt * age * 54, p.y * b + 38 * age ** 2);
          ctx.stroke();
        }
      }
      ctx.restore();
    }
  }
  function draw(now) {
    const dt = Math.min(0.06, (now - last) / 1000);
    last = now;
    for (const ctx of [back, front]) ctx.clearRect(0, 0, width, height);
    if (snow) drift(dt);
    else fireworks(dt);
    frame = requestAnimationFrame(draw);
  }
  function set(value) {
    cancelAnimationFrame(frame);
    level = value;
    if (!level) {
      flakes.length = shows.length = 0;
      wait = 0;
      for (const ctx of [front, back]) ctx.clearRect(0, 0, width, height);
      return;
    }
    populate();
    wait = 0;
    last = performance.now();
    frame = requestAnimationFrame(draw);
  }
  resize();
  window.addEventListener("resize", resize);
  return {
    set,
    destroy() {
      cancelAnimationFrame(frame);
      window.removeEventListener("resize", resize);
      front.canvas.remove();
      back.canvas.remove();
    },
  };
}
