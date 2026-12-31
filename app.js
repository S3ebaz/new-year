"use strict";

var NAME_KEY = "nuevo-ano-nombre";
var NAME_PATTERN = /^[\p{L}\p{M}][\p{L}\p{M}\s'.-]*$/u;
var PALETTE = [
  [228, 184, 74],
  [244, 239, 228],
  [255, 143, 115],
  [255, 196, 122],
  [156, 196, 255],
];

function normalizeName(raw) {
  var name = raw.trim().replace(/\s+/g, " ");
  if (!name) return { ok: false, error: "Escribe tu nombre para continuar." };
  if (name.length < 2) return { ok: false, error: "Usa al menos 2 letras." };
  if (name.length > 40) return { ok: false, error: "El nombre puede tener hasta 40 caracteres." };
  if (!NAME_PATTERN.test(name)) return { ok: false, error: "Usa letras, espacios o guiones." };
  return { ok: true, name: name };
}

function loadName() {
  try {
    var raw = localStorage.getItem(NAME_KEY);
    if (!raw) return null;
    var parsed = normalizeName(raw);
    return parsed.ok ? parsed.name : null;
  } catch (error) {
    return null;
  }
}

function saveName(name) {
  try {
    localStorage.setItem(NAME_KEY, name);
  } catch (error) {
    /* La página sigue funcionando si el navegador bloquea el almacenamiento. */
  }
}

function pad2(value) {
  return String(value).padStart(2, "0");
}

function readClock(now) {
  var year = now.getFullYear();
  var startThisYear = new Date(year, 0, 1, 0, 0, 0, 0);
  if (now < startThisYear) return countdown(year, startThisYear, now);
  if (now.getMonth() === 0 && now.getDate() === 1) return { phase: "celebrate", year: year };
  return countdown(year + 1, new Date(year + 1, 0, 1, 0, 0, 0, 0), now);
}

function countdown(year, target, now) {
  var diff = target.getTime() - now.getTime();
  if (diff <= 0) return { phase: "celebrate", year: year };
  var total = Math.floor(diff / 1000);
  return {
    phase: "countdown",
    year: year,
    target: target,
    parts: {
      days: Math.floor(total / 86400),
      hours: Math.floor((total % 86400) / 3600),
      minutes: Math.floor((total % 3600) / 60),
      seconds: total % 60,
    },
  };
}

function formatTarget(date) {
  return new Intl.DateTimeFormat("es-MX", {
    weekday: "long",
    day: "numeric",
    month: "long",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
    hourCycle: "h23",
  }).format(date);
}

function celebrationMessage(year) {
  return (
    "Que este año nuevo te traiga salud para disfrutar cada día, paz para compartir con quienes quieres, aprendizajes que te hagan crecer y éxitos que lleguen con alegría. La medianoche ya quedó atrás: " +
    year +
    " empieza contigo."
  );
}

function clampColor(value) {
  return Math.max(0, Math.min(255, Math.round(value)));
}

function FireworkShow(canvas) {
  this.canvas = canvas;
  this.ctx = canvas.getContext("2d", { alpha: false });
  this.particles = [];
  this.rockets = [];
  this.stars = [];
  this.raf = 0;
  this.running = false;
  this.last = 0;
  this.launchIn = 0.45;
  this.celebrate = false;
  this.reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  this.width = 0;
  this.height = 0;
  this.dpr = 1;
  this.horizon = null;
  this.mql = window.matchMedia("(prefers-reduced-motion: reduce)");
  this.onResize = this.resize.bind(this);
  this.onVis = this.handleVisibility.bind(this);
  this.onMotion = this.handleMotion.bind(this);
  this.frame = this.drawFrame.bind(this);
}

FireworkShow.prototype.start = function () {
  if (!this.ctx || this.running) return;
  this.running = true;
  window.addEventListener("resize", this.onResize);
  document.addEventListener("visibilitychange", this.onVis);
  this.mql.addEventListener("change", this.onMotion);
  this.resize();
  this.last = 0;
  if (!this.reduced) {
    this.launchRocket();
    this.launchIn = 0.45;
  }
  this.raf = requestAnimationFrame(this.frame);
};

FireworkShow.prototype.setCelebrate = function (on) {
  if (this.celebrate === on) return;
  this.celebrate = on;
  if (on && !this.reduced) this.launchIn = 0.08;
};

FireworkShow.prototype.destroy = function () {
  this.running = false;
  if (this.raf) cancelAnimationFrame(this.raf);
  window.removeEventListener("resize", this.onResize);
  document.removeEventListener("visibilitychange", this.onVis);
  this.mql.removeEventListener("change", this.onMotion);
};

FireworkShow.prototype.handleVisibility = function () {
  if (document.hidden) {
    if (this.raf) cancelAnimationFrame(this.raf);
    this.raf = 0;
    return;
  }
  if (this.running && !this.raf) {
    this.last = 0;
    this.raf = requestAnimationFrame(this.frame);
  }
};

FireworkShow.prototype.handleMotion = function (event) {
  this.reduced = event.matches;
  if (this.reduced) {
    this.rockets = [];
    this.particles = [];
  }
};

FireworkShow.prototype.resize = function () {
  var width = window.innerWidth;
  var height = window.innerHeight;
  if (width < 2 || height < 2 || !this.ctx) return;
  this.width = width;
  this.height = height;
  this.dpr = Math.min(window.devicePixelRatio || 1, 1.75);
  this.canvas.width = Math.floor(width * this.dpr);
  this.canvas.height = Math.floor(height * this.dpr);
  var horizon = this.ctx.createLinearGradient(0, height * 0.68, 0, height);
  horizon.addColorStop(0, "rgba(7, 11, 24, 0)");
  horizon.addColorStop(1, "rgba(255, 143, 115, 0.16)");
  this.horizon = horizon;
  this.makeStars();
  this.paintBase();
};

FireworkShow.prototype.makeStars = function () {
  var count = Math.max(40, Math.min(130, Math.round((this.width * this.height) / 15000)));
  this.stars = [];
  for (var i = 0; i < count; i += 1) {
    this.stars.push({
      x: Math.random() * this.width,
      y: Math.random() * this.height * 0.86,
      size: Math.random() < 0.85 ? 1 : 1.7,
      alpha: 0.25 + Math.random() * 0.65,
      phase: Math.random() * Math.PI * 2,
      speed: 0.4 + Math.random() * 1.1,
    });
  }
};

FireworkShow.prototype.paintBase = function () {
  if (!this.ctx) return;
  this.ctx.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);
  this.ctx.globalCompositeOperation = "source-over";
  this.ctx.fillStyle = "#070b18";
  this.ctx.fillRect(0, 0, this.width, this.height);
};

FireworkShow.prototype.budget = function () {
  var mobile = this.width < 760;
  if (mobile) return this.celebrate ? 360 : 230;
  return this.celebrate ? 720 : 480;
};

FireworkShow.prototype.launchRocket = function () {
  if (this.rockets.length > 7) return;
  var color = PALETTE[Math.floor(Math.random() * PALETTE.length)];
  var heightScale = Math.max(0.72, Math.min(1.15, this.height / 900));
  this.rockets.push({
    x: this.width * (0.12 + Math.random() * 0.76),
    y: this.height + 6,
    vx: (Math.random() - 0.5) * 1.15,
    vy: -(6.4 + Math.random() * 2.5) * heightScale,
    targetY: this.height * (0.12 + Math.random() * 0.4),
    r: color[0],
    g: color[1],
    b: color[2],
    trail: [],
  });
};

FireworkShow.prototype.burst = function (x, y, color, kind) {
  var room = this.budget() - this.particles.length;
  if (room < 8) return;
  var plans = {
    chrys: { count: 78, speed: 3.15, decay: 0.0075, gravity: 0.014, drag: 0.986, size: 2.15 },
    ring: { count: 46, speed: 2.55, decay: 0.008, gravity: 0.012, drag: 0.99, size: 2 },
    willow: { count: 64, speed: 1.7, decay: 0.0046, gravity: 0.028, drag: 0.992, size: 1.8 },
    palm: { count: 34, speed: 3.4, decay: 0.0085, gravity: 0.02, drag: 0.984, size: 2.1 },
    spark: { count: 18, speed: 1.15, decay: 0.016, gravity: 0.01, drag: 0.97, size: 1.35 },
  };
  var plan = plans[kind];
  var count = Math.min(plan.count, room);
  for (var i = 0; i < count; i += 1) {
    var angle = kind === "palm"
      ? -Math.PI * (0.12 + Math.random() * 0.76)
      : (Math.PI * 2 * i) / count + (Math.random() - 0.5) * 0.18;
    var speed = kind === "ring" ? plan.speed * (0.9 + Math.random() * 0.14) : plan.speed * (0.38 + Math.random() * 0.78);
    this.particles.push({
      x: x,
      y: y,
      vx: Math.cos(angle) * speed,
      vy: Math.sin(angle) * speed,
      life: 0,
      decay: plan.decay * (0.85 + Math.random() * 0.3),
      gravity: plan.gravity,
      drag: plan.drag,
      size: plan.size * (0.7 + Math.random() * 0.7),
      r: clampColor(color[0] + (Math.random() - 0.5) * 18),
      g: clampColor(color[1] + (Math.random() - 0.5) * 18),
      b: clampColor(color[2] + (Math.random() - 0.5) * 18),
      phase: Math.random() * Math.PI * 2,
    });
  }
};

FireworkShow.prototype.explode = function (x, y, color) {
  var kinds = ["chrys", "ring", "willow", "palm"];
  this.burst(x, y, color, kinds[Math.floor(Math.random() * kinds.length)]);
  if (this.particles.length < this.budget() - 24 && Math.random() < 0.72) {
    this.burst(x, y, PALETTE[1], "spark");
  }
};

FireworkShow.prototype.drawFrame = function (time) {
  if (!this.running || !this.ctx) return;
  if (!this.last) {
    this.last = time;
    this.paintBase();
    this.raf = requestAnimationFrame(this.frame);
    return;
  }
  var dt = Math.min(2.4, (time - this.last) / 16.67);
  this.last = time;
  this.launchIn -= dt / 60;
  if (this.launchIn <= 0 && !this.reduced) {
    this.launchRocket();
    if (this.celebrate && Math.random() < 0.6) this.launchRocket();
    this.launchIn = this.celebrate ? 0.18 + Math.random() * 0.28 : 0.85 + Math.random() * 1.05;
  }

  var index = 0;
  while (index < this.rockets.length) {
    var rocket = this.rockets[index];
    rocket.vy += 0.032 * dt;
    rocket.x += rocket.vx * dt;
    rocket.y += rocket.vy * dt;
    rocket.trail.push({ x: rocket.x, y: rocket.y });
    if (rocket.trail.length > 12) rocket.trail.shift();
    if (rocket.y <= rocket.targetY || rocket.vy >= -0.25) {
      this.explode(rocket.x, rocket.y, [rocket.r, rocket.g, rocket.b]);
      var lastRocket = this.rockets.pop();
      if (lastRocket && index < this.rockets.length) this.rockets[index] = lastRocket;
      continue;
    }
    index += 1;
  }

  index = 0;
  while (index < this.particles.length) {
    var particle = this.particles[index];
    var drag = Math.pow(particle.drag, dt);
    particle.vx *= drag;
    particle.vy *= drag;
    particle.vy += particle.gravity * dt;
    particle.x += particle.vx * dt;
    particle.y += particle.vy * dt;
    particle.life += particle.decay * dt;
    if (particle.life >= 1) {
      var lastParticle = this.particles.pop();
      if (lastParticle && index < this.particles.length) this.particles[index] = lastParticle;
      continue;
    }
    index += 1;
  }

  var ctx = this.ctx;
  ctx.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);
  ctx.globalCompositeOperation = "source-over";
  ctx.fillStyle = "rgba(7, 11, 24, 0.22)";
  ctx.fillRect(0, 0, this.width, this.height);
  if (this.horizon) {
    ctx.fillStyle = this.horizon;
    ctx.fillRect(0, 0, this.width, this.height);
  }
  var seconds = time / 1000;
  for (var s = 0; s < this.stars.length; s += 1) {
    var star = this.stars[s];
    var twinkle = this.reduced ? 0.85 : 0.55 + 0.45 * Math.sin(seconds * star.speed + star.phase);
    ctx.fillStyle = "rgba(244, 239, 228, " + star.alpha * twinkle + ")";
    ctx.fillRect(star.x, star.y, star.size, star.size);
  }
  ctx.globalCompositeOperation = "lighter";
  for (var r = 0; r < this.rockets.length; r += 1) {
    var item = this.rockets[r];
    ctx.strokeStyle = "rgba(" + item.r + "," + item.g + "," + item.b + ",0.85)";
    ctx.lineWidth = 2;
    ctx.beginPath();
    for (var t = 0; t < item.trail.length; t += 1) {
      if (t === 0) ctx.moveTo(item.trail[t].x, item.trail[t].y);
      else ctx.lineTo(item.trail[t].x, item.trail[t].y);
    }
    ctx.stroke();
    ctx.fillStyle = "rgba(" + item.r + "," + item.g + "," + item.b + ",1)";
    ctx.beginPath();
    ctx.arc(item.x, item.y, 2.2, 0, Math.PI * 2);
    ctx.fill();
  }
  for (var p = 0; p < this.particles.length; p += 1) {
    var bit = this.particles[p];
    var alpha = (1 - bit.life) * (0.62 + 0.38 * Math.max(0, Math.sin(bit.life * 16 + bit.phase)));
    if (alpha < 0.03) continue;
    var radius = bit.size * (1 - bit.life * 0.35);
    if (bit.life < 0.22) {
      ctx.fillStyle = "rgba(" + bit.r + "," + bit.g + "," + bit.b + "," + alpha * 0.28 + ")";
      ctx.beginPath();
      ctx.arc(bit.x, bit.y, radius * 3.1, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.fillStyle = "rgba(" + bit.r + "," + bit.g + "," + bit.b + "," + alpha + ")";
    ctx.beginPath();
    ctx.arc(bit.x, bit.y, radius, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalCompositeOperation = "source-over";
  this.raf = requestAnimationFrame(this.frame);
};

function setDigit(node, value) {
  if (node.textContent === value) return;
  node.textContent = value;
  node.classList.remove("tick");
  void node.offsetWidth;
  node.classList.add("tick");
}

function mount() {
  var root = document.getElementById("app");
  var canvas = document.getElementById("sky");
  if (!root || !canvas) return;
  var sky = new FireworkShow(canvas);
  sky.start();

  root.innerHTML =
    '<header class="brand">' +
    '<svg viewBox="0 0 32 32" class="mark" aria-hidden="true"><circle cx="16" cy="16" r="11" fill="none" stroke="currentColor" stroke-width="1.25"></circle><path fill="currentColor" d="M16 8.2 17.35 13.3 22.6 14.4 17.35 15.6 16 20.8 14.65 15.6 9.4 14.4 14.65 13.3Z"></path></svg>' +
    "<p>Año Nuevo</p></header>" +
    '<section class="card">' +
    '<div id="view-welcome">' +
    '<p class="eyebrow">Noche de Año Nuevo</p>' +
    "<h1>¿Cómo te llamas?</h1>" +
    '<p class="lead">Así el saludo de medianoche será para ti. Si regresas, recordaré tu nombre en este dispositivo.</p>' +
    '<form id="welcome-form">' +
    '<label class="sr" for="welcome-name">Tu nombre</label>' +
    '<input id="welcome-name" type="text" maxlength="40" autocomplete="given-name" autocapitalize="words" spellcheck="false" placeholder="Por ejemplo, Ana">' +
    '<p id="welcome-error" class="error" role="alert"></p>' +
    '<button class="primary" type="submit">Empezar la cuenta</button>' +
    "</form></div>" +
    '<div id="view-count" hidden>' +
    '<p class="eyebrow">Cuenta regresiva</p>' +
    '<h1>Hola, <span id="count-name"></span></h1>' +
    '<p class="lead" id="count-lead"></p>' +
    '<div class="clock" role="timer" aria-label="Tiempo restante para el Año Nuevo">' +
    '<div class="cell"><span class="num" id="d-days">00</span><span class="unit">Días</span></div>' +
    '<div class="cell"><span class="num" id="d-hours">00</span><span class="unit">Horas</span></div>' +
    '<div class="cell"><span class="num" id="d-minutes">00</span><span class="unit">Minutos</span></div>' +
    '<div class="cell"><span class="num" id="d-seconds">00</span><span class="unit">Segundos</span></div>' +
    "</div>" +
    '<p class="note" id="count-note"></p>' +
    '<div class="row"><button type="button" class="quiet" id="simulate">Simular 00:00</button><button type="button" class="quiet" id="rename-count">Cambiar nombre</button></div>' +
    "</div>" +
    '<div id="view-party" hidden>' +
    '<p class="eyebrow">Medianoche</p>' +
    "<h1>¡Feliz Año Nuevo, <span id=\"party-name\"></span>!</h1>" +
    '<p class="message" id="party-copy"></p>' +
    '<p class="hint" id="party-hint" hidden>Esto es una prueba. La cuenta real sigue en marcha.</p>' +
    '<div class="row"><button type="button" class="quiet" id="rename-party">Cambiar nombre</button><button type="button" class="quiet" id="back" hidden>Volver a la cuenta</button></div>' +
    '<p class="sr" id="party-live" role="status"></p>' +
    "</div>" +
    '<form id="editor" class="editor" hidden>' +
    '<label class="sr" for="edit-name">Tu nombre</label>' +
    '<input id="edit-name" type="text" maxlength="40" autocomplete="given-name" autocapitalize="words" spellcheck="false" placeholder="Por ejemplo, Ana">' +
    '<p id="edit-error" class="error" role="alert"></p>' +
    '<div class="actions"><button class="primary" type="submit">Guardar</button><button class="ghost" id="edit-cancel" type="button">Cancelar</button></div>' +
    "</form></section>";

  var view = "welcome";
  var name = loadName();
  var simulated = false;
  var nodes = {
    welcome: document.getElementById("view-welcome"),
    count: document.getElementById("view-count"),
    party: document.getElementById("view-party"),
    editor: document.getElementById("editor"),
    welcomeError: document.getElementById("welcome-error"),
    editError: document.getElementById("edit-error"),
    editName: document.getElementById("edit-name"),
    countName: document.getElementById("count-name"),
    countLead: document.getElementById("count-lead"),
    countNote: document.getElementById("count-note"),
    partyName: document.getElementById("party-name"),
    partyCopy: document.getElementById("party-copy"),
    partyHint: document.getElementById("party-hint"),
    partyLive: document.getElementById("party-live"),
    back: document.getElementById("back"),
    days: document.getElementById("d-days"),
    hours: document.getElementById("d-hours"),
    minutes: document.getElementById("d-minutes"),
    seconds: document.getElementById("d-seconds"),
  };

  function show(next) {
    if (view === next) return;
    view = next;
    nodes.welcome.hidden = next !== "welcome";
    nodes.count.hidden = next !== "count";
    nodes.party.hidden = next !== "party";
    if (next !== "count" && next !== "party") nodes.editor.hidden = true;
  }

  function openEditor() {
    nodes.editName.value = name || "";
    nodes.editError.textContent = "";
    nodes.editor.hidden = false;
    nodes.editName.focus();
  }

  function render() {
    var clock = readClock(new Date());
    var party = Boolean(name && (simulated || clock.phase === "celebrate"));
    if (!name) {
      show("welcome");
      sky.setCelebrate(false);
      return;
    }
    if (party) {
      show("party");
      nodes.partyName.textContent = name;
      nodes.partyCopy.textContent = celebrationMessage(clock.year);
      var testing = simulated && clock.phase !== "celebrate";
      nodes.partyHint.hidden = !testing;
      nodes.back.hidden = !testing;
      if (nodes.partyLive.textContent !== "Feliz Año Nuevo, " + name) {
        nodes.partyLive.textContent = "Feliz Año Nuevo, " + name;
      }
      sky.setCelebrate(true);
      return;
    }
    show("count");
    sky.setCelebrate(false);
    nodes.countName.textContent = name;
    nodes.countLead.textContent = "Falta para que empiece " + clock.year + ".";
    if (clock.phase === "countdown") {
      setDigit(nodes.days, pad2(clock.parts.days));
      setDigit(nodes.hours, pad2(clock.parts.hours));
      setDigit(nodes.minutes, pad2(clock.parts.minutes));
      setDigit(nodes.seconds, pad2(clock.parts.seconds));
      nodes.countNote.textContent = "Medianoche local: " + formatTarget(clock.target) + ". La cuenta usa la hora de tu dispositivo.";
    }
  }

  document.getElementById("welcome-form").addEventListener("submit", function (event) {
    event.preventDefault();
    var input = document.getElementById("welcome-name");
    var result = normalizeName(input.value);
    if (!result.ok) {
      nodes.welcomeError.textContent = result.error;
      input.setAttribute("aria-invalid", "true");
      return;
    }
    input.removeAttribute("aria-invalid");
    nodes.welcomeError.textContent = "";
    name = result.name;
    saveName(name);
    render();
  });

  document.getElementById("welcome-name").addEventListener("input", function () {
    nodes.welcomeError.textContent = "";
  });

  document.getElementById("simulate").addEventListener("click", function () {
    simulated = true;
    render();
  });

  document.getElementById("back").addEventListener("click", function () {
    simulated = false;
    render();
  });

  document.getElementById("rename-count").addEventListener("click", openEditor);
  document.getElementById("rename-party").addEventListener("click", openEditor);

  document.getElementById("edit-cancel").addEventListener("click", function () {
    nodes.editor.hidden = true;
  });

  nodes.editor.addEventListener("submit", function (event) {
    event.preventDefault();
    var result = normalizeName(nodes.editName.value);
    if (!result.ok) {
      nodes.editError.textContent = result.error;
      nodes.editName.setAttribute("aria-invalid", "true");
      return;
    }
    nodes.editName.removeAttribute("aria-invalid");
    nodes.editError.textContent = "";
    name = result.name;
    saveName(name);
    nodes.editor.hidden = true;
    render();
  });

  render();
  window.setInterval(render, 250);

  var welcomeInput = document.getElementById("welcome-name");
  if (!name && window.matchMedia("(pointer: fine)").matches) welcomeInput.focus();
}

mount();
