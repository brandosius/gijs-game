const canvas = document.getElementById("gameCanvas");
const ctx = canvas.getContext("2d");

const hud = {
  position: document.getElementById("position"),
  lap: document.getElementById("lap"),
  speed: document.getElementById("speed"),
  tires: document.getElementById("tires"),
  fuel: document.getElementById("fuel"),
  boost: document.getElementById("boost"),
  status: document.getElementById("status"),
  pitInfo: document.getElementById("pitInfo"),
  message: document.getElementById("message")
};

const restartBtn = document.getElementById("restartBtn");
const boostBtn = document.getElementById("boostBtn");
const keys = new Set();
let audioContext = null;
const spriteCanvas = document.createElement("canvas");
const spriteCtx = spriteCanvas.getContext("2d");
const spriteSpecs = [
  {
    src: "Pitstop_Red_Bull_Racing.jpg",
    crop: { x: 178, y: 136, w: 336, h: 136 },
    mask: { type: "ellipse", x: 0.52, y: 0.48, rx: 0.33, ry: 0.34 }
  },
  {
    src: "start-grid-merc-russell-ham-max-red-bull-aus-64294516c6e21.webp",
    crop: { x: 346, y: 455, w: 352, h: 250 },
    mask: { type: "ellipse", x: 0.48, y: 0.58, rx: 0.29, ry: 0.31 }
  },
  {
    src: "start-grid-merc-russell-ham-max-red-bull-aus-64294516c6e21.webp",
    crop: { x: 0, y: 455, w: 315, h: 250 },
    mask: { type: "ellipse", x: 0.48, y: 0.58, rx: 0.3, ry: 0.31 }
  },
  {
    src: "start-grid-merc-russell-ham-max-red-bull-aus-64294516c6e21.webp",
    crop: { x: 822, y: 364, w: 260, h: 260 },
    mask: { type: "ellipse", x: 0.5, y: 0.56, rx: 0.27, ry: 0.31 }
  }
];
const processedSprites = [];

spriteSpecs.forEach((spec, index) => {
  const image = new Image();
  image.src = spec.src;
  image.addEventListener("load", () => {
    processedSprites[index] = buildCarSprite(image, spec.crop, spec.mask);
    render();
  });
});

const totalLaps = 8;
const aiCount = 5;
const pitStopDuration = 3.2;
const trackWidth = 112;
const pitWidth = 64;
const colors = ["#ff5a36", "#00d1ff", "#ffe066", "#7cff6b", "#ff63c3", "#ffffff"];
const favoredColor = colors[0];

const route = [
  { x: 228, y: 182 },
  { x: 366, y: 124 },
  { x: 566, y: 102 },
  { x: 812, y: 100 },
  { x: 1004, y: 124 },
  { x: 1112, y: 192 },
  { x: 1150, y: 294 },
  { x: 1140, y: 408 },
  { x: 1084, y: 500 },
  { x: 982, y: 566 },
  { x: 840, y: 618 },
  { x: 650, y: 646 },
  { x: 458, y: 628 },
  { x: 314, y: 582 },
  { x: 220, y: 502 },
  { x: 180, y: 392 },
  { x: 188, y: 276 }
];

const pitRoute = [
  { x: 940, y: 122 },
  { x: 1062, y: 130 },
  { x: 1170, y: 160 },
  { x: 1216, y: 242 },
  { x: 1228, y: 350 },
  { x: 1222, y: 458 },
  { x: 1200, y: 552 },
  { x: 1160, y: 622 },
  { x: 1080, y: 638 },
  { x: 1018, y: 604 },
  { x: 998, y: 548 },
  { x: 1026, y: 510 }
];

const track = {
  startLine: { x: 690, y: 58, w: 24, h: 90 },
  pitBox: { x: 1182, y: 506, w: 90, h: 44 },
  pitBuilding: { x: 1140, y: 222, w: 140, h: 350 },
  pitApron: { x: 1102, y: 208, w: 178, h: 378 },
  pitStalls: [
    { x: 1182, y: 252, w: 90, h: 44 },
    { x: 1182, y: 304, w: 90, h: 44 },
    { x: 1182, y: 356, w: 90, h: 44 },
    { x: 1182, y: 408, w: 90, h: 44 },
    { x: 1182, y: 460, w: 90, h: 44 },
    { x: 1182, y: 506, w: 90, h: 44 }
  ],
  checkpoints: [
    { x: 420, y: 64, w: 340, h: 64 },
    { x: 1084, y: 216, w: 84, h: 208 },
    { x: 612, y: 606, w: 260, h: 70 },
    { x: 120, y: 248, w: 80, h: 198 }
  ]
};

const trackPath = buildClosedPath(route);
const pitPath = buildOpenPath(pitRoute);

let state;
let lastFrame = performance.now();

function clamp(value, min, max) {
  return Math.max(min, Math.min(max, value));
}

function isLikelyBackground(r, g, b) {
  const brightness = (r + g + b) / 3;
  const colorSpread = Math.max(r, g, b) - Math.min(r, g, b);
  return colorSpread < 42 && brightness > 68;
}

function buildCarSprite(image, crop, mask) {
  const sourceX = crop ? crop.x : 0;
  const sourceY = crop ? crop.y : 0;
  const sourceW = crop ? crop.w : image.naturalWidth;
  const sourceH = crop ? crop.h : image.naturalHeight;

  spriteCanvas.width = sourceW;
  spriteCanvas.height = sourceH;
  spriteCtx.clearRect(0, 0, spriteCanvas.width, spriteCanvas.height);
  spriteCtx.drawImage(image, sourceX, sourceY, sourceW, sourceH, 0, 0, sourceW, sourceH);

  if (mask?.type === "ellipse") {
    spriteCtx.save();
    spriteCtx.globalCompositeOperation = "destination-in";
    spriteCtx.beginPath();
    spriteCtx.ellipse(
      sourceW * mask.x,
      sourceH * mask.y,
      sourceW * mask.rx,
      sourceH * mask.ry,
      0,
      0,
      Math.PI * 2
    );
    spriteCtx.fill();
    spriteCtx.restore();
  }

  const imageData = spriteCtx.getImageData(0, 0, spriteCanvas.width, spriteCanvas.height);
  const { data, width, height } = imageData;
  let minX = width;
  let minY = height;
  let maxX = 0;
  let maxY = 0;

  for (let index = 0; index < data.length; index += 4) {
    const r = data[index];
    const g = data[index + 1];
    const b = data[index + 2];
    const isBackground = isLikelyBackground(r, g, b);

    if (isBackground) {
      data[index + 3] = 0;
      continue;
    }

    const pixel = index / 4;
    const x = pixel % width;
    const y = Math.floor(pixel / width);
    minX = Math.min(minX, x);
    minY = Math.min(minY, y);
    maxX = Math.max(maxX, x);
    maxY = Math.max(maxY, y);
  }

  spriteCtx.putImageData(imageData, 0, 0);

  if (minX >= maxX || minY >= maxY) {
    return null;
  }

  const padding = 8;
  const cropX = Math.max(0, minX - padding);
  const cropY = Math.max(0, minY - padding);
  const cropW = Math.min(width - cropX, maxX - minX + padding * 2);
  const cropH = Math.min(height - cropY, maxY - minY + padding * 2);

  const output = document.createElement("canvas");
  output.width = cropW;
  output.height = cropH;
  const outputCtx = output.getContext("2d");
  outputCtx.drawImage(spriteCanvas, cropX, cropY, cropW, cropH, 0, 0, cropW, cropH);
  return output;
}

function pointInRect(x, y, rect) {
  return x >= rect.x && x <= rect.x + rect.w && y >= rect.y && y <= rect.y + rect.h;
}

function buildClosedPath(points) {
  const path = new Path2D();
  const total = points.length;
  const firstMid = midpoint(points[0], points[1]);
  path.moveTo(firstMid.x, firstMid.y);

  for (let index = 1; index < total; index += 1) {
    const current = points[index];
    const next = points[(index + 1) % total];
    const mid = midpoint(current, next);
    path.quadraticCurveTo(current.x, current.y, mid.x, mid.y);
  }

  path.closePath();
  return path;
}

function buildOpenPath(points) {
  const path = new Path2D();
  path.moveTo(points[0].x, points[0].y);
  for (let index = 1; index < points.length - 1; index += 1) {
    const current = points[index];
    const next = points[index + 1];
    const mid = midpoint(current, next);
    path.quadraticCurveTo(current.x, current.y, mid.x, mid.y);
  }
  const penultimate = points[points.length - 2];
  const last = points[points.length - 1];
  path.quadraticCurveTo(penultimate.x, penultimate.y, last.x, last.y);
  return path;
}

function midpoint(a, b) {
  return { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 };
}

function createCar(index, isPlayer = false) {
  const start = route[index];
  const color = colors[index % colors.length];
  return {
    id: index,
    name: isPlayer ? "Jij" : `AI-${index}`,
    color,
    favoredWinner: color === favoredColor,
    x: start.x - index * 26,
    y: start.y + index * 12,
    vx: 0,
    vy: 0,
    angle: -Math.PI / 2,
    speedStat: 0,
    tire: 100,
    fuel: 100,
    lap: 1,
    nextCheckpoint: 1,
    standingProgress: 0,
    inPit: false,
    pitTimer: 0,
    lastPitLap: 0,
    boostAvailable: isPlayer,
    boostActive: false,
    boostTimer: 0,
    wrecked: false,
    finished: false,
    spriteIndex: isPlayer ? 0 : 1 + ((index - 1) % Math.max(1, spriteSpecs.length - 1)),
    aiRoute: route,
    aiTarget: (index + 1) % route.length,
    wantsPit: false
  };
}

function createState() {
  const player = createCar(0, true);
  const aiCars = Array.from({ length: aiCount }, (_, index) => createCar(index + 1, false));
  return {
    scene: "race",
    player,
    cars: [player, ...aiCars],
    canoeRacers: [
      { name: "Kano 1", color: "#ef4444", x: 188, y: 246, speed: 112, phase: 0.2 },
      { name: "Kano 2", color: "#f59e0b", x: 166, y: 318, speed: 118, phase: 1.1 },
      { name: "Kano 3", color: "#22c55e", x: 176, y: 390, speed: 109, phase: 2.3 },
      { name: "Kano 4", color: "#38bdf8", x: 154, y: 462, speed: 122, phase: 3.4 }
    ],
    cameraMode: "top",
    raceClock: 0,
    confetti: [],
    winner: null,
    raceEnded: false,
    raceStarted: false,
    startTimer: 0,
    startLights: 0,
    greenTimer: 0,
    massCrashUsed: false,
    message: "Ontworpen F1-auto klaar. Startprocedure bezig.",
    pitInfo: "Nog geen pitstop"
  };
}

function setMessage(text) {
  state.message = text;
  hud.message.textContent = text;
}

function setPitInfo(text) {
  state.pitInfo = text;
  hud.pitInfo.textContent = text;
}

function setStatus(text) {
  hud.status.textContent = text;
}

function spawnConfettiBurst(x, y, count = 80) {
  for (let i = 0; i < count; i += 1) {
    state.confetti.push({
      x,
      y,
      vx: (Math.random() - 0.5) * 180,
      vy: -60 - Math.random() * 220,
      size: 4 + Math.random() * 6,
      life: 1.8 + Math.random() * 1.2,
      color: ["#ef4444", "#facc15", "#38bdf8", "#22c55e", "#f8fafc", "#e879f9"][i % 6]
    });
  }
}

function activateBoost() {
  const player = state.player;
  if (!state.raceStarted || state.raceEnded || player.inPit || !player.boostAvailable || player.boostActive) {
    return;
  }

  player.boostAvailable = false;
  player.boostActive = true;
  player.boostTimer = 1.8;
  hud.boost.textContent = "Actief";
  setMessage("Boost actief. Vlammen uit de uitlaat!");
  playStartBeep(1480, 0.14);
}

function switchToCanoeRace() {
  state.scene = "canoe";
  setStatus("Kano-wedstrijd");
  setPitInfo("Geen pitstop in de kano-race");
  setMessage("Je bent naar de kano-wedstrijd gegaan.");
}

function triggerAiPileup() {
  if (!state.raceStarted || state.raceEnded || state.massCrashUsed) {
    return;
  }

  state.massCrashUsed = true;
  state.cars.slice(1).forEach((car, index) => {
    car.wrecked = true;
    car.finished = true;
    car.inPit = false;
    car.vx = 0;
    car.vy = 0;
    car.speedStat = 0;
    car.boostActive = false;
    car.wantsPit = false;
    car.angle += ((index % 2 === 0 ? -1 : 1) * Math.PI) / (3.8 + index * 0.25);
    car.x += (index - 2) * 6;
    car.y += (index % 2 === 0 ? -1 : 1) * 10;
    car.standingProgress = -1 - index * 0.01;
  });

  setStatus("Vrije baan");
  setMessage("Alle andere auto's zijn gecrasht. Jij kunt doorrijden.");
}

function ensureAudio() {
  if (!audioContext) {
    audioContext = new window.AudioContext();
  }

  if (audioContext.state === "suspended") {
    audioContext.resume().catch(() => {});
  }
}

function playStartBeep(frequency = 880, duration = 0.12) {
  if (!window.AudioContext && !window.webkitAudioContext) return;
  ensureAudio();
  if (!audioContext) return;

  const oscillator = audioContext.createOscillator();
  const gainNode = audioContext.createGain();
  oscillator.type = "square";
  oscillator.frequency.value = frequency;
  gainNode.gain.setValueAtTime(0.0001, audioContext.currentTime);
  gainNode.gain.exponentialRampToValueAtTime(0.08, audioContext.currentTime + 0.01);
  gainNode.gain.exponentialRampToValueAtTime(0.0001, audioContext.currentTime + duration);
  oscillator.connect(gainNode);
  gainNode.connect(audioContext.destination);
  oscillator.start();
  oscillator.stop(audioContext.currentTime + duration);
}

function resetRace() {
  state = createState();
  setStatus("Start lights");
  setMessage(state.message);
  setPitInfo(state.pitInfo);
  updateHud();
}

function updateStartSequence(dt) {
  if (state.raceStarted) {
    if (state.greenTimer > 0) {
      state.greenTimer = Math.max(0, state.greenTimer - dt);
      if (state.greenTimer === 0 && !state.raceEnded && !state.player.inPit) {
        setStatus("Race bezig");
      }
    }
    return;
  }

  state.startTimer += dt;
  const previousLights = state.startLights;
  state.startLights = Math.min(5, Math.floor(state.startTimer / 0.8));

  if (state.startLights > previousLights) {
    playStartBeep(760 + state.startLights * 45, 0.09);
  }

  if (state.startTimer >= 4.8) {
    state.raceStarted = true;
    state.greenTimer = 1.1;
    playStartBeep(1240, 0.2);
    setStatus("GO");
    setMessage("Groen. Gas erop, toet toet toet!");
  }
}

function isOnTrack(x, y) {
  ctx.save();
  ctx.lineCap = "round";
  ctx.lineJoin = "round";
  ctx.lineWidth = trackWidth;
  const onMainTrack = ctx.isPointInStroke(trackPath, x, y);
  ctx.lineWidth = pitWidth;
  const onPitLane = ctx.isPointInStroke(pitPath, x, y);
  ctx.restore();

  return onMainTrack || onPitLane || pointInRect(x, y, track.pitBox);
}

function tryPlayerPitStop() {
  const player = state.player;
  if (player.inPit || state.raceEnded) return;

  if (pointInRect(player.x, player.y, track.pitBox)) {
    player.inPit = true;
    player.pitTimer = pitStopDuration;
    player.vx = 0;
    player.vy = 0;
    setStatus("Pitstop");
    setMessage("Pitcrew werkt. Even wachten.");
  } else {
    setMessage("Ga op de gele pitbalk staan en druk dan op spatie.");
  }
}

function finishPitStop(car) {
  car.inPit = false;
  car.pitTimer = 0;
  car.tire = 100;
  car.fuel = 100;
  car.lastPitLap = car.lap;

  if (car === state.player) {
    setStatus("Race bezig");
    setPitInfo(`Pitstop in ronde ${car.lap}`);
    setMessage("Pitstop klaar. De baan ligt weer open.");
  }
}

function driveCarOnRoute(car, dt, pathPoints, baseSpeed) {
  const target = pathPoints[car.aiTarget];
  const dx = target.x - car.x;
  const dy = target.y - car.y;
  const dist = Math.hypot(dx, dy) || 1;
  const dirX = dx / dist;
  const dirY = dy / dist;
  const moveSpeed = Math.max(90, baseSpeed - (100 - car.tire) * 0.7 - (100 - car.fuel) * 0.24);

  car.vx = dirX * moveSpeed;
  car.vy = dirY * moveSpeed;
  car.x += car.vx * dt;
  car.y += car.vy * dt;
  car.angle = Math.atan2(car.vy, car.vx) + Math.PI / 2;
  car.speedStat = moveSpeed;

  if (dist < 22) {
    car.aiTarget = (car.aiTarget + 1) % pathPoints.length;
  }
}

function updatePlayer(dt) {
  const player = state.player;
  if (player.finished) return;

  if (player.inPit) {
    player.pitTimer -= dt;
    if (player.pitTimer <= 0) finishPitStop(player);
    return;
  }

  if (player.boostActive) {
    player.boostTimer = Math.max(0, player.boostTimer - dt);
    if (player.boostTimer === 0) {
      player.boostActive = false;
      setMessage("Boost verbruikt. Terug naar normale power.");
    }
  }

  let ax = 0;
  let ay = 0;
  if (keys.has("arrowup")) ay -= 900;
  if (keys.has("arrowdown")) ay += 900;
  if (keys.has("arrowleft")) ax -= 900;
  if (keys.has("arrowright")) ax += 900;

  if (!state.raceStarted) {
    player.vx = 0;
    player.vy = 0;
    player.speedStat = 0;
    if (keys.has("arrowup")) {
      setMessage(`Gas erop. ${Math.max(0, 5 - state.startLights)} licht${state.startLights === 4 ? "" : "en"} te gaan.`);
    }
    return;
  }

  player.vx += ax * dt;
  player.vy += ay * dt;
  if (player.boostActive) {
    player.vx *= 1.035;
    player.vy *= 1.035;
  }

  const onTrack = isOnTrack(player.x, player.y);
  const grip = player.favoredWinner ? (onTrack ? 0.955 : 0.86) : (onTrack ? 0.94 : 0.82);
  player.vx *= grip;
  player.vy *= grip;

  const maxSpeed = onTrack
    ? player.favoredWinner
      ? (player.boostActive ? 560 : 450)
      : (player.boostActive ? 470 : 360)
    : player.favoredWinner
      ? 210
      : 170;
  const speed = Math.hypot(player.vx, player.vy);
  if (speed > maxSpeed) {
    const ratio = maxSpeed / speed;
    player.vx *= ratio;
    player.vy *= ratio;
  }

  player.x = clamp(player.x + player.vx * dt, 24, canvas.width - 24);
  player.y = clamp(player.y + player.vy * dt, 24, canvas.height - 24);

  if (speed > 2) {
    player.angle = Math.atan2(player.vy, player.vx) + Math.PI / 2;
  }

  player.speedStat = Math.hypot(player.vx, player.vy);
  const tireWear = player.favoredWinner ? (onTrack ? 0.72 : 1.45) : (onTrack ? 1.5 : 3.1);
  const fuelUse = player.favoredWinner
    ? (0.72 + player.speedStat * 0.0007)
    : (1.2 + player.speedStat * 0.0012);
  player.tire = Math.max(0, player.tire - tireWear * dt);
  player.fuel = Math.max(0, player.fuel - fuelUse * dt);

  if (pointInRect(player.x, player.y, track.pitBox)) {
    setMessage("Pitbalk bereikt. Druk op spatie.");
  } else if (!state.raceEnded && player.fuel < 30) {
    setMessage("Brandstof zakt. Pitlane ligt naast de baan rechts.");
  }
}

function updateAi(car, dt) {
  if (car.finished) return;

  if (car.inPit) {
    car.pitTimer -= dt;
    if (car.pitTimer <= 0) {
      finishPitStop(car);
      car.aiRoute = route;
      car.aiTarget = 9;
      car.x = pitRoute[pitRoute.length - 1].x;
      car.y = pitRoute[pitRoute.length - 1].y;
    }
    return;
  }

  if (!car.wantsPit && (car.tire < 34 || car.fuel < 28) && car.lap - car.lastPitLap > 1) {
    car.wantsPit = true;
  }

  if (car.wantsPit && car.aiRoute === route && car.aiTarget >= 3 && car.aiTarget <= 5) {
    car.aiRoute = pitRoute;
    car.aiTarget = 0;
  }

  const baseSpeed = car.aiRoute === pitRoute
    ? 135
    : car.favoredWinner
      ? 300
      : 210 + (car.id % 3) * 10;
  const previousTarget = car.aiTarget;
  driveCarOnRoute(car, dt, car.aiRoute, baseSpeed);

  if (previousTarget !== car.aiTarget && car.aiRoute === pitRoute && car.aiTarget === 6) {
    car.inPit = true;
    car.pitTimer = pitStopDuration + car.id * 0.15;
    car.vx = 0;
    car.vy = 0;
    car.wantsPit = false;
  }

  car.tire = Math.max(
    0,
    car.tire - (car.aiRoute === pitRoute ? 0.35 : car.favoredWinner ? 0.55 : 1.3) * dt
  );
  car.fuel = Math.max(
    0,
    car.fuel - (car.aiRoute === pitRoute ? 0.25 : car.favoredWinner ? 0.46 : 1.05) * dt
  );
}

function routeProgress(car) {
  return car.aiTarget / car.aiRoute.length;
}

function updateLap(car) {
  if (car.finished) return;

  const checkpoint = track.checkpoints[(car.nextCheckpoint - 1) % track.checkpoints.length];
  if (pointInRect(car.x, car.y, checkpoint)) {
    car.nextCheckpoint += 1;
  }

  const canCountLap = car.nextCheckpoint > track.checkpoints.length && pointInRect(car.x, car.y, track.startLine);
  if (canCountLap) {
    car.lap += 1;
    car.nextCheckpoint = 1;

    if (car === state.player && car.lap <= totalLaps) {
      setMessage(`Ronde ${car.lap - 1} voltooid. De volgende bocht komt snel.`);
    }

    if (car.lap > totalLaps) {
      car.finished = true;
      if (!state.winner) state.winner = car;
      if (car === state.player) {
        state.raceEnded = true;
        setStatus("Gefinisht");
        setMessage(`Finish. Winnaar: ${state.winner ? state.winner.name : "Jij"}.`);
        spawnConfettiBurst(626, 150, 96);
      }
    }
  }

  car.standingProgress = (car.lap - 1) + ((car.nextCheckpoint - 1) / track.checkpoints.length);
  if (car !== state.player) {
    car.standingProgress += routeProgress(car) * 0.2;
  }
}

function updateHud() {
  const standings = [...state.cars].sort((a, b) => b.standingProgress - a.standingProgress);
  const playerPos = standings.findIndex((car) => car === state.player) + 1;
  const player = state.player;

  hud.position.textContent = `${playerPos} / ${state.cars.length}`;
  hud.lap.textContent = `${Math.min(player.lap, totalLaps)} / ${totalLaps}`;
  hud.speed.textContent = `${Math.round(player.speedStat)} km/u`;
  hud.tires.textContent = `${Math.round(player.tire)}%`;
  hud.fuel.textContent = `${Math.round(player.fuel)}%`;
  hud.boost.textContent = player.boostActive ? "Actief" : player.boostAvailable ? "Klaar" : "Gebruikt";
  boostBtn.disabled = !player.boostAvailable || player.boostActive || !state.raceStarted || state.raceEnded;
  boostBtn.textContent = player.boostActive ? "Boost Actief" : player.boostAvailable ? "Gebruik Boost" : "Boost Gebruikt";
}

function drawTrackSurface(path, width, color) {
  ctx.lineCap = "round";
  ctx.lineJoin = "round";
  ctx.strokeStyle = color;
  ctx.lineWidth = width;
  ctx.stroke(path);
}

function drawCenterLine(path) {
  ctx.save();
  ctx.lineCap = "round";
  ctx.lineJoin = "round";
  ctx.setLineDash([20, 16]);
  ctx.strokeStyle = "rgba(248, 250, 252, 0.78)";
  ctx.lineWidth = 4;
  ctx.stroke(path);
  ctx.restore();
}

function drawGrandstand(x, y, width, height, facing = "down") {
  ctx.save();
  ctx.translate(x, y);

  ctx.fillStyle = "#64748b";
  ctx.fillRect(0, 0, width, height);
  ctx.fillStyle = "#475569";
  ctx.fillRect(0, 0, width, 16);

  const stripeHeight = Math.max(10, Math.floor((height - 26) / 5));
  for (let row = 0; row < 5; row += 1) {
    ctx.fillStyle = row % 2 === 0 ? "#94a3b8" : "#cbd5e1";
    ctx.fillRect(8, 18 + row * stripeHeight, width - 16, stripeHeight - 3);
  }

  for (let seat = 0; seat < width - 24; seat += 14) {
    const crowdColors = ["#ef4444", "#f59e0b", "#22c55e", "#38bdf8", "#e879f9", "#f8fafc"];
    ctx.fillStyle = crowdColors[(seat / 14) % crowdColors.length];
    if (facing === "down") {
      ctx.fillRect(12 + seat, height - 14, 8, 8);
    } else if (facing === "up") {
      ctx.fillRect(12 + seat, 6, 8, 8);
    } else if (facing === "left") {
      ctx.fillRect(6, 12 + (seat % Math.max(14, height - 28)), 8, 8);
    } else {
      ctx.fillRect(width - 14, 12 + (seat % Math.max(14, height - 28)), 8, 8);
    }
  }

  ctx.strokeStyle = "rgba(255, 255, 255, 0.22)";
  ctx.strokeRect(0, 0, width, height);

  const wave = Math.sin(state.raceClock * 4 + x * 0.01) * 4;
  ctx.strokeStyle = "#e2e8f0";
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(12, 0);
  ctx.lineTo(12, -18);
  ctx.stroke();
  ctx.fillStyle = "#ef4444";
  ctx.beginPath();
  ctx.moveTo(12, -18);
  ctx.quadraticCurveTo(24 + wave, -16, 30, -8);
  ctx.lineTo(12, -6);
  ctx.closePath();
  ctx.fill();
  ctx.restore();
}

function drawBoat(x, y, scale = 1, hue = 0) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(scale, scale);

  ctx.fillStyle = `hsl(${hue} 72% 56%)`;
  ctx.beginPath();
  ctx.moveTo(-28, 0);
  ctx.quadraticCurveTo(-10, -16, 24, -10);
  ctx.quadraticCurveTo(36, 0, 24, 10);
  ctx.quadraticCurveTo(-10, 16, -28, 0);
  ctx.closePath();
  ctx.fill();

  ctx.fillStyle = "#0f172a";
  ctx.fillRect(-10, -7, 18, 14);
  ctx.strokeStyle = "rgba(255, 255, 255, 0.24)";
  ctx.lineWidth = 2;
  ctx.stroke();

  ctx.restore();
}

function drawCanoe(x, y, color, phase = 0) {
  const paddleSwing = Math.sin(state.raceClock * 7 + phase) * 7;
  ctx.save();
  ctx.translate(x, y);

  ctx.fillStyle = "#7c3f14";
  ctx.beginPath();
  ctx.moveTo(-32, 0);
  ctx.quadraticCurveTo(-12, -10, 30, -5);
  ctx.quadraticCurveTo(40, 0, 30, 5);
  ctx.quadraticCurveTo(-12, 10, -32, 0);
  ctx.closePath();
  ctx.fill();

  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.ellipse(-2, 0, 13, 7, 0, 0, Math.PI * 2);
  ctx.fill();

  ctx.strokeStyle = "#f8fafc";
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(4, -14);
  ctx.lineTo(14 + paddleSwing, 14);
  ctx.stroke();
  ctx.fillStyle = "#e2e8f0";
  ctx.beginPath();
  ctx.ellipse(16 + paddleSwing, 16, 5, 9, 0.5, 0, Math.PI * 2);
  ctx.fill();

  ctx.restore();
}

function drawCanoeScene() {
  ctx.save();
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.clearRect(0, 0, canvas.width, canvas.height);
  ctx.restore();

  const waterGradient = ctx.createLinearGradient(0, 0, 0, canvas.height);
  waterGradient.addColorStop(0, "#0f3d68");
  waterGradient.addColorStop(0.55, "#0f6fa6");
  waterGradient.addColorStop(1, "#36a9db");
  ctx.fillStyle = waterGradient;
  ctx.fillRect(0, 0, canvas.width, canvas.height);

  for (let i = 0; i < 7; i += 1) {
    ctx.fillStyle = `rgba(255,255,255,${0.06 + i * 0.012})`;
    ctx.fillRect(0, 112 + i * 72 + Math.sin(state.raceClock * 2 + i) * 6, canvas.width, 2);
  }

  ctx.fillStyle = "#d9c59a";
  ctx.fillRect(0, 74, canvas.width, 26);
  ctx.fillRect(0, 622, canvas.width, 38);

  ctx.strokeStyle = "rgba(255,255,255,0.65)";
  ctx.lineWidth = 3;
  for (let i = 0; i < 4; i += 1) {
    const y = 246 + i * 72;
    ctx.beginPath();
    ctx.moveTo(86, y);
    ctx.lineTo(1190, y);
    ctx.stroke();
  }

  ctx.fillStyle = "rgba(7, 15, 28, 0.76)";
  ctx.fillRect(402, 28, 474, 72);
  ctx.strokeStyle = "rgba(255,255,255,0.16)";
  ctx.strokeRect(402, 28, 474, 72);
  ctx.fillStyle = "#f8fafc";
  ctx.font = "700 30px Trebuchet MS";
  ctx.fillText("KANO-WEDSTRIJD", 520, 72);

  ctx.font = "700 18px Trebuchet MS";
  state.canoeRacers.forEach((racer, index) => {
    drawCanoe(racer.x, racer.y, racer.color, racer.phase);
    ctx.fillStyle = "#f8fafc";
    ctx.fillText(racer.name, 98, racer.y - 18);
    if (index === 0) {
      ctx.fillStyle = "#fde68a";
      ctx.fillText("LEIDER", racer.x + 48, racer.y + 6);
    }
  });
}

function drawPalmTree(x, y, scale = 1) {
  const sway = Math.sin(state.raceClock * 2.3 + x * 0.02) * 4;
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(scale, scale);

  ctx.strokeStyle = "#7c4a1d";
  ctx.lineWidth = 7;
  ctx.beginPath();
  ctx.moveTo(0, 24);
  ctx.quadraticCurveTo(sway * 0.4, -6, sway, -34);
  ctx.stroke();

  const leafColors = ["#16a34a", "#22c55e", "#15803d", "#4ade80"];
  leafColors.forEach((color, index) => {
    ctx.strokeStyle = color;
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.moveTo(sway, -34);
    ctx.quadraticCurveTo(sway + (index - 1.5) * 16, -56 - index * 2, sway + (index - 1.5) * 30, -40);
    ctx.stroke();
  });

  ctx.restore();
}

function drawMarshalPost(x, y, flagColor = "#facc15") {
  const wave = Math.sin(state.raceClock * 6 + y * 0.03) * 5;
  ctx.save();
  ctx.translate(x, y);
  ctx.fillStyle = "#334155";
  ctx.fillRect(-12, 0, 24, 18);
  ctx.strokeStyle = "#e2e8f0";
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.lineTo(0, -28);
  ctx.stroke();
  ctx.fillStyle = flagColor;
  ctx.beginPath();
  ctx.moveTo(0, -28);
  ctx.quadraticCurveTo(18 + wave, -26, 22, -18);
  ctx.lineTo(0, -14);
  ctx.closePath();
  ctx.fill();
  ctx.restore();
}

function drawSponsorBoard(x, y, width, height, label, bg, fg = "#f8fafc") {
  ctx.save();
  ctx.fillStyle = bg;
  ctx.fillRect(x, y, width, height);
  ctx.strokeStyle = "rgba(255, 255, 255, 0.22)";
  ctx.lineWidth = 2;
  ctx.strokeRect(x, y, width, height);
  ctx.fillStyle = fg;
  ctx.font = "700 16px Trebuchet MS";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText(label, x + width / 2, y + height / 2);
  ctx.restore();
}

function drawFence(x1, y1, x2, y2, posts = 10) {
  ctx.save();
  ctx.strokeStyle = "rgba(226, 232, 240, 0.75)";
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(x1, y1);
  ctx.lineTo(x2, y2);
  ctx.stroke();

  for (let i = 0; i <= posts; i += 1) {
    const t = i / posts;
    const x = x1 + (x2 - x1) * t;
    const y = y1 + (y2 - y1) * t;
    ctx.beginPath();
    ctx.moveTo(x, y - 8);
    ctx.lineTo(x, y + 8);
    ctx.stroke();
  }
  ctx.restore();
}

function drawServiceTruck(x, y, width, height, body = "#dc2626") {
  ctx.save();
  ctx.translate(x, y);
  ctx.fillStyle = body;
  ctx.fillRect(0, 10, width * 0.72, height - 10);
  ctx.fillStyle = "#111827";
  ctx.fillRect(width * 0.72, 18, width * 0.2, height - 18);
  ctx.fillStyle = "#dbeafe";
  ctx.fillRect(width * 0.74, 22, width * 0.12, height * 0.28);
  ctx.fillStyle = "#020617";
  ctx.fillRect(8, height - 6, 12, 6);
  ctx.fillRect(width * 0.46, height - 6, 12, 6);
  ctx.fillRect(width * 0.76, height - 6, 12, 6);
  ctx.strokeStyle = "rgba(255, 255, 255, 0.2)";
  ctx.strokeRect(0, 10, width * 0.72, height - 10);
  ctx.strokeRect(width * 0.72, 18, width * 0.2, height - 18);
  ctx.restore();
}

function drawCameraTower(x, y) {
  ctx.save();
  ctx.translate(x, y);
  ctx.strokeStyle = "#cbd5e1";
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.lineTo(-18, 58);
  ctx.lineTo(18, 58);
  ctx.closePath();
  ctx.stroke();
  ctx.fillStyle = "#1e293b";
  ctx.fillRect(-20, -14, 40, 18);
  ctx.fillStyle = "#0f172a";
  ctx.fillRect(-8, -8, 16, 10);
  ctx.restore();
}

function drawRacingLine(path) {
  ctx.save();
  ctx.lineCap = "round";
  ctx.lineJoin = "round";
  ctx.setLineDash([30, 22]);
  ctx.strokeStyle = "rgba(248, 113, 113, 0.26)";
  ctx.lineWidth = 10;
  ctx.stroke(path);
  ctx.restore();
}

function drawFloodlight(x, y, height = 70) {
  const glow = 0.68 + Math.sin(state.raceClock * 3 + x * 0.01) * 0.08;
  ctx.save();
  ctx.translate(x, y);
  ctx.strokeStyle = "#cbd5e1";
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.lineTo(0, -height);
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(-16, -height + 10);
  ctx.lineTo(16, -height + 10);
  ctx.stroke();
  ctx.fillStyle = `rgba(255, 248, 200, ${glow})`;
  ctx.fillRect(-20, -height - 2, 10, 10);
  ctx.fillRect(-5, -height - 2, 10, 10);
  ctx.fillRect(10, -height - 2, 10, 10);
  ctx.fillStyle = `rgba(255, 248, 200, ${glow * 0.18})`;
  ctx.beginPath();
  ctx.moveTo(-26, -height + 8);
  ctx.lineTo(26, -height + 8);
  ctx.lineTo(48, -height + 64);
  ctx.lineTo(-48, -height + 64);
  ctx.closePath();
  ctx.fill();
  ctx.restore();
}

function drawMiniMap() {
  const mapX = 972;
  const mapY = 540;
  const mapW = 250;
  const mapH = 150;
  const scaleX = mapW / canvas.width;
  const scaleY = mapH / canvas.height;

  ctx.save();
  ctx.fillStyle = "rgba(7, 15, 28, 0.84)";
  ctx.fillRect(mapX, mapY, mapW, mapH);
  ctx.strokeStyle = "rgba(255, 255, 255, 0.14)";
  ctx.strokeRect(mapX, mapY, mapW, mapH);
  ctx.fillStyle = "#f8fafc";
  ctx.font = "700 16px Trebuchet MS";
  ctx.fillText("MINIMAP", mapX + 14, mapY + 22);

  ctx.translate(mapX, mapY);
  ctx.scale(scaleX, scaleY);

  ctx.strokeStyle = "#f8fafc";
  ctx.lineWidth = 18;
  ctx.lineCap = "round";
  ctx.lineJoin = "round";
  ctx.stroke(trackPath);
  ctx.lineWidth = 10;
  ctx.strokeStyle = "#4b5563";
  ctx.stroke(pitPath);
  ctx.strokeStyle = "#111827";
  ctx.lineWidth = 11;
  ctx.stroke(trackPath);

  state.cars.forEach((car) => {
    ctx.fillStyle = car === state.player ? "#facc15" : car.color;
    ctx.beginPath();
    ctx.arc(car.x, car.y, car === state.player ? 7 : 5, 0, Math.PI * 2);
    ctx.fill();
  });

  ctx.restore();
}

function updateConfetti(dt) {
  state.confetti = state.confetti
    .map((piece) => ({
      ...piece,
      x: piece.x + piece.vx * dt,
      y: piece.y + piece.vy * dt,
      vy: piece.vy + 260 * dt,
      life: piece.life - dt
    }))
    .filter((piece) => piece.life > 0 && piece.y < canvas.height + 20);
}

function applyCameraTransform() {
  const player = state.player;
  if (state.cameraMode === "top") {
    return;
  }

  const isRear = state.cameraMode === "rear";
  const rotation = isRear ? -player.angle : Math.PI - player.angle;
  const offsetY = isRear ? 130 : -120;

  ctx.translate(canvas.width / 2, canvas.height / 2 + offsetY);
  ctx.rotate(rotation);
  ctx.translate(-player.x, -player.y);
}

function drawConfetti() {
  state.confetti.forEach((piece) => {
    ctx.save();
    ctx.globalAlpha = Math.max(0, Math.min(1, piece.life / 1.5));
    ctx.fillStyle = piece.color;
    ctx.fillRect(piece.x, piece.y, piece.size, piece.size * 0.7);
    ctx.restore();
  });
}

function drawStartOverlay() {
  if (state.raceStarted && state.greenTimer <= 0) return;

  ctx.fillStyle = "rgba(5, 8, 14, 0.5)";
  ctx.fillRect(360, 34, 560, 96);

  ctx.fillStyle = "#0f172a";
  ctx.fillRect(452, 44, 376, 68);
  ctx.strokeStyle = "rgba(255, 255, 255, 0.18)";
  ctx.lineWidth = 2;
  ctx.strokeRect(452, 44, 376, 68);

  for (let index = 0; index < 5; index += 1) {
    ctx.beginPath();
    ctx.fillStyle =
      state.raceStarted || index < state.startLights
        ? state.raceStarted
          ? "#22c55e"
          : "#ef4444"
        : "#3f3f46";
    ctx.arc(500 + index * 70, 78, 22, 0, Math.PI * 2);
    ctx.fill();
  }

  ctx.fillStyle = "#f8fafc";
  ctx.font = "700 18px Trebuchet MS";
  ctx.fillText(state.raceStarted ? "GO GO GO" : "START LIGHTS", 586, 66);
  ctx.fillStyle = "#cbd5e1";
  ctx.font = "16px Trebuchet MS";
  ctx.fillText(
    state.raceStarted ? "Vrij rijden" : "Gas mag al, wielen blijven vast tot groen",
    522,
    100
  );
}

function drawFormulaCar(car) {
  const accent = car.color;

  ctx.save();
  ctx.translate(car.x, car.y);
  ctx.rotate(car.angle);

  ctx.fillStyle = "rgba(15, 23, 42, 0.28)";
  ctx.beginPath();
  ctx.ellipse(0, 2, 16, 38, 0, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = "#0b1220";
  ctx.fillRect(-17, -27, 8, 14);
  ctx.fillRect(9, -27, 8, 14);
  ctx.fillRect(-17, 12, 8, 14);
  ctx.fillRect(9, 12, 8, 14);

  if (car.boostActive) {
    const flame = 10 + Math.sin(state.raceClock * 36) * 4;
    ctx.fillStyle = "#fde68a";
    ctx.beginPath();
    ctx.moveTo(-4, 31);
    ctx.lineTo(0, 31 + flame);
    ctx.lineTo(4, 31);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = "#fb7185";
    ctx.beginPath();
    ctx.moveTo(-8, 27);
    ctx.lineTo(-4, 27 + flame * 0.75);
    ctx.lineTo(0, 27);
    ctx.closePath();
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(0, 27);
    ctx.lineTo(4, 27 + flame * 0.75);
    ctx.lineTo(8, 27);
    ctx.closePath();
    ctx.fill();
  }

  ctx.fillStyle = accent;
  ctx.beginPath();
  ctx.moveTo(0, -36);
  ctx.lineTo(10, -26);
  ctx.lineTo(13, -4);
  ctx.lineTo(16, 12);
  ctx.lineTo(7, 28);
  ctx.lineTo(0, 34);
  ctx.lineTo(-7, 28);
  ctx.lineTo(-16, 12);
  ctx.lineTo(-13, -4);
  ctx.lineTo(-10, -26);
  ctx.closePath();
  ctx.fill();

  ctx.fillStyle = "#111827";
  ctx.fillRect(-12, -30, 24, 5);
  ctx.fillRect(-9, 28, 18, 4);
  ctx.fillRect(-20, -18, 40, 4);

  ctx.fillStyle = "#dbeafe";
  ctx.beginPath();
  ctx.moveTo(-5, -10);
  ctx.lineTo(5, -10);
  ctx.lineTo(7, 7);
  ctx.lineTo(0, 13);
  ctx.lineTo(-7, 7);
  ctx.closePath();
  ctx.fill();

  ctx.strokeStyle = "rgba(255, 255, 255, 0.55)";
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(0, -26);
  ctx.lineTo(0, 27);
  ctx.stroke();

  ctx.fillStyle = "#f8fafc";
  ctx.fillRect(-2, -32, 4, 8);
  ctx.fillRect(-2, 26, 4, 6);

  if (car.wrecked) {
    ctx.fillStyle = "rgba(15, 23, 42, 0.55)";
    ctx.fillRect(-18, -8, 36, 18);
    ctx.strokeStyle = "rgba(248, 250, 252, 0.7)";
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(-14, -18);
    ctx.lineTo(14, 18);
    ctx.moveTo(14, -18);
    ctx.lineTo(-14, 18);
    ctx.stroke();

    const smoke = 0.55 + Math.sin(state.raceClock * 5 + car.id) * 0.1;
    ctx.fillStyle = `rgba(71, 85, 105, ${smoke})`;
    ctx.beginPath();
    ctx.arc(-10, -28, 9, 0, Math.PI * 2);
    ctx.arc(2, -40, 12, 0, Math.PI * 2);
    ctx.arc(14, -30, 8, 0, Math.PI * 2);
    ctx.fill();
  }

  ctx.restore();
}

function drawTrack() {
  ctx.save();
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.clearRect(0, 0, canvas.width, canvas.height);
  ctx.restore();

  ctx.fillStyle = "#2f6a2c";
  ctx.fillRect(0, 0, canvas.width, canvas.height);

  ctx.fillStyle = "#3f7c38";
  for (let index = 0; index < 26; index += 1) {
    ctx.beginPath();
    ctx.arc(40 + index * 52, 40 + (index % 5) * 140, 14 + (index % 4) * 4, 0, Math.PI * 2);
    ctx.fill();
  }

  drawGrandstand(210, 18, 520, 54, "down");
  drawGrandstand(780, 28, 220, 46, "down");
  drawGrandstand(40, 220, 54, 210, "right");
  drawGrandstand(250, 674, 470, 40, "up");
  drawGrandstand(1088, 210, 34, 330, "left");
  drawGrandstand(1118, 188, 108, 230, "left");
  drawGrandstand(388, 246, 138, 38, "down");
  drawGrandstand(714, 246, 138, 38, "down");
  drawGrandstand(820, 500, 34, 110, "left");
  drawGrandstand(390, 520, 150, 34, "up");
  drawFloodlight(170, 126, 64);
  drawFloodlight(1020, 126, 64);
  drawFloodlight(1128, 616, 70);
  drawFloodlight(220, 642, 66);
  drawFloodlight(930, 642, 66);

  drawPalmTree(334, 322, 0.9);
  drawPalmTree(760, 312, 0.82);
  drawPalmTree(872, 430, 0.76);
  drawPalmTree(486, 470, 0.88);
  drawMarshalPost(228, 114, "#facc15");
  drawMarshalPost(1084, 214, "#ef4444");
  drawMarshalPost(972, 620, "#22c55e");
  drawMarshalPost(176, 610, "#38bdf8");
  drawFence(180, 92, 1085, 92, 22);
  drawFence(1148, 176, 1148, 602, 16);
  drawFence(178, 650, 1040, 650, 20);
  drawFence(1088, 180, 1088, 600, 12);

  drawSponsorBoard(214, 96, 104, 28, "rijlessen.nl", "#ef4444");
  drawSponsorBoard(352, 96, 120, 28, "ischoice", "#0f766e");
  drawSponsorBoard(516, 96, 112, 28, "autoschool XL", "#1d4ed8");
  drawSponsorBoard(660, 96, 120, 28, "snelgeslaagd", "#111827");
  drawSponsorBoard(812, 96, 126, 28, "theorieboost", "#7c3aed");
  drawSponsorBoard(956, 96, 110, 28, "drivepro", "#facc15", "#111827");

  drawSponsorBoard(1050, 214, 90, 26, "ischoice", "#f97316");
  drawSponsorBoard(1050, 280, 90, 26, "rijlessen", "#0891b2");
  drawSponsorBoard(1050, 346, 90, 26, "theorie", "#1d4ed8");
  drawSponsorBoard(1050, 412, 90, 26, "lesauto", "#b91c1c");
  drawSponsorBoard(1050, 478, 90, 26, "examens", "#1f2937");

  drawSponsorBoard(270, 612, 110, 26, "rijbewijs", "#111827");
  drawSponsorBoard(406, 612, 100, 26, "ischoice", "#7e22ce");
  drawSponsorBoard(528, 612, 122, 26, "rijlessen.nl", "#2563eb");
  drawSponsorBoard(676, 612, 96, 26, "schakel", "#dc2626");
  drawSponsorBoard(796, 612, 108, 26, "automaat", "#1d4ed8");

  ctx.fillStyle = "#14532d";
  ctx.beginPath();
  ctx.ellipse(620, 388, 220, 132, 0, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = "#38bdf8";
  ctx.beginPath();
  ctx.ellipse(620, 388, 198, 114, 0, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = "rgba(255, 255, 255, 0.18)";
  ctx.beginPath();
  ctx.ellipse(572, 350, 84, 30, -0.2, 0, Math.PI * 2);
  ctx.fill();
  ctx.beginPath();
  ctx.ellipse(676, 420, 72, 24, 0.3, 0, Math.PI * 2);
  ctx.fill();

  drawBoat(565, 368, 0.95, 12);
  drawBoat(662, 410, 0.8, 38);
  drawBoat(620, 442, 0.72, 350);

  drawTrackSurface(trackPath, trackWidth + 18, "#bd1e1e");
  drawTrackSurface(trackPath, trackWidth + 8, "#f8fafc");
  drawTrackSurface(trackPath, trackWidth, "#30343f");
  drawTrackSurface(pitPath, pitWidth + 12, "#f8fafc");
  drawTrackSurface(pitPath, pitWidth, "#4b5563");
  drawRacingLine(trackPath);

  ctx.fillStyle = "#4b5563";
  ctx.beginPath();
  ctx.moveTo(1012, 110);
  ctx.lineTo(1092, 118);
  ctx.lineTo(1110, 170);
  ctx.lineTo(1018, 156);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = "#f8fafc";
  ctx.lineWidth = 6;
  ctx.stroke();

  ctx.beginPath();
  ctx.moveTo(996, 516);
  ctx.lineTo(1068, 542);
  ctx.lineTo(1090, 590);
  ctx.lineTo(1016, 566);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  drawCenterLine(trackPath);
  drawCenterLine(pitPath);

  drawServiceTruck(1124, 618, 58, 24, "#dc2626");
  drawServiceTruck(1192, 618, 58, 24, "#2563eb");
  drawServiceTruck(1116, 154, 64, 24, "#f97316");
  drawCameraTower(1020, 74);

  ctx.fillStyle = "#111827";
  ctx.fillRect(562, 54, 128, 22);
  ctx.fillStyle = "#f8fafc";
  ctx.font = "700 16px Trebuchet MS";
  ctx.fillText("NEON GP", 590, 70);
  ctx.fillStyle = "#334155";
  ctx.fillRect(534, 182, 186, 16);
  ctx.fillRect(548, 198, 34, 28);
  ctx.fillRect(608, 190, 34, 36);
  ctx.fillRect(668, 198, 34, 28);
  ctx.fillStyle = "#f8fafc";
  ctx.font = "700 14px Trebuchet MS";
  ctx.fillText("2", 560, 216);
  ctx.fillText("1", 620, 214);
  ctx.fillText("3", 680, 216);

  ctx.fillStyle = "#9ca3af";
  ctx.fillRect(track.pitApron.x, track.pitApron.y, track.pitApron.w, track.pitApron.h);
  ctx.strokeStyle = "rgba(255, 255, 255, 0.16)";
  ctx.strokeRect(track.pitApron.x, track.pitApron.y, track.pitApron.w, track.pitApron.h);

  ctx.fillStyle = "#0f172a";
  ctx.fillRect(track.pitBuilding.x, track.pitBuilding.y, track.pitBuilding.w, track.pitBuilding.h);
  ctx.fillStyle = "#1e293b";
  ctx.fillRect(track.pitBuilding.x - 10, track.pitBuilding.y - 18, track.pitBuilding.w + 20, 18);
  ctx.fillStyle = "#111827";
  ctx.strokeStyle = "rgba(255, 255, 255, 0.14)";
  ctx.strokeRect(track.pitBuilding.x, track.pitBuilding.y, track.pitBuilding.w, track.pitBuilding.h);
  ctx.strokeRect(track.pitBuilding.x - 10, track.pitBuilding.y - 18, track.pitBuilding.w + 20, 18);

  ctx.fillStyle = "#334155";
  ctx.fillRect(track.pitBuilding.x + 10, track.pitBuilding.y + 18, track.pitBuilding.w - 20, 36);
  for (let i = 0; i < 8; i += 1) {
    const columnX = track.pitBuilding.x + 10 + i * 15;
    ctx.fillStyle = "rgba(226, 232, 240, 0.8)";
    ctx.fillRect(columnX, track.pitBuilding.y + 56, 4, track.pitBuilding.h - 72);
  }

  track.pitStalls.forEach((stall, index) => {
    const isActivePitBox =
      stall.x === track.pitBox.x &&
      stall.y === track.pitBox.y &&
      stall.w === track.pitBox.w &&
      stall.h === track.pitBox.h;
    ctx.fillStyle = isActivePitBox ? "#fef08a" : "#475569";
    ctx.fillRect(stall.x, stall.y, stall.w, stall.h);
    ctx.strokeStyle = "rgba(255, 255, 255, 0.1)";
    ctx.strokeRect(stall.x, stall.y, stall.w, stall.h);
    ctx.fillStyle = "#cbd5e1";
    ctx.font = "12px Trebuchet MS";
    ctx.fillText(`BOX ${index + 1}`, stall.x + 14, stall.y + 21);
    ctx.strokeStyle = "rgba(255, 255, 255, 0.32)";
    ctx.beginPath();
    ctx.moveTo(stall.x - 22, stall.y + stall.h / 2);
    ctx.lineTo(stall.x, stall.y + stall.h / 2);
    ctx.stroke();
  });

  ctx.strokeStyle = "#facc15";
  ctx.lineWidth = 3;
  for (let i = 0; i < 5; i += 1) {
    const y = 240 + i * 66;
    ctx.beginPath();
    ctx.moveTo(1128, y);
    ctx.lineTo(1174, y);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(1128, y + 18);
    ctx.lineTo(1162, y + 18);
    ctx.stroke();
  }

  ctx.fillStyle = "#111827";
  ctx.font = "700 18px Trebuchet MS";
  ctx.fillText("PIT", track.pitBuilding.x + 44, track.pitBuilding.y - 28);

  const finishCell = 14;
  for (let row = 0; row < Math.ceil(track.startLine.h / finishCell); row += 1) {
    for (let col = 0; col < Math.ceil(track.startLine.w / finishCell); col += 1) {
      ctx.fillStyle = (row + col) % 2 === 0 ? "#111827" : "#ffffff";
      ctx.fillRect(
        track.startLine.x + col * finishCell,
        track.startLine.y + row * finishCell,
        finishCell,
        finishCell
      );
    }
  }
  ctx.strokeStyle = "rgba(255, 255, 255, 0.7)";
  ctx.lineWidth = 3;
  ctx.strokeRect(track.startLine.x, track.startLine.y, track.startLine.w, track.startLine.h);
  ctx.save();
  ctx.translate(track.startLine.x - 14, track.startLine.y + track.startLine.h / 2);
  ctx.rotate(-Math.PI / 2);
  ctx.fillStyle = "#f8fafc";
  ctx.font = "700 16px Trebuchet MS";
  ctx.fillText("FINISH", -30, 0);
  ctx.restore();

  ctx.fillStyle = "rgba(10, 15, 28, 0.84)";
  ctx.fillRect(500, 272, 288, 132);
  ctx.strokeStyle = "rgba(255, 255, 255, 0.1)";
  ctx.strokeRect(500, 272, 288, 132);
  ctx.fillStyle = "#f8fafc";
  ctx.font = "700 22px Trebuchet MS";
  ctx.fillText("Circuit", 605, 309);
  ctx.fillStyle = "#94a3b8";
  ctx.font = "16px Trebuchet MS";
  ctx.fillText("Snelle bovenkant, brede hairpin en lange exit rechts", 514, 341);
  ctx.fillText("Pitstraat loopt strak mee langs de buitenzijde", 532, 366);
}

function drawSpriteCar(car) {
  drawFormulaCar(car);
}

function updateCanoeRace(dt) {
  state.canoeRacers.forEach((racer, index) => {
    racer.x += (racer.speed + Math.sin(state.raceClock * 4 + racer.phase) * 10) * dt;
    if (racer.x > canvas.width + 80) {
      racer.x = -80 - index * 24;
    }
  });
}

function drawOverlay() {
  if (state.scene === "canoe") {
    ctx.fillStyle = "rgba(7, 15, 28, 0.8)";
    ctx.fillRect(24, 24, 320, 86);
    ctx.strokeStyle = "rgba(255, 255, 255, 0.12)";
    ctx.strokeRect(24, 24, 320, 86);
    ctx.fillStyle = "#f8fafc";
    ctx.font = "700 24px Trebuchet MS";
    ctx.fillText("Kano-Wedstrijd", 42, 58);
    ctx.fillStyle = "#cbd5e1";
    ctx.font = "16px Trebuchet MS";
    ctx.fillText("Druk op Race opnieuw om terug te gaan naar F1.", 42, 88);
    return;
  }

  const standings = [...state.cars].sort((a, b) => b.standingProgress - a.standingProgress).slice(0, 6);

  ctx.fillStyle = "rgba(7, 15, 28, 0.8)";
  ctx.fillRect(24, 24, 210, 168);
  ctx.strokeStyle = "rgba(255, 255, 255, 0.12)";
  ctx.strokeRect(24, 24, 210, 168);
  ctx.fillStyle = "#f8fafc";
  ctx.font = "700 22px Trebuchet MS";
  ctx.fillText("Stand", 40, 54);

  ctx.font = "16px Trebuchet MS";
  standings.forEach((car, index) => {
    ctx.fillStyle = car.color;
    ctx.fillRect(40, 70 + index * 20, 10, 10);
    ctx.fillStyle = "#e2e8f0";
    ctx.fillText(`${index + 1}. ${car.name}`, 58, 80 + index * 20);
  });

  if (state.player.inPit) {
    ctx.fillStyle = "rgba(7, 15, 28, 0.84)";
    ctx.fillRect(912, 30, 318, 82);
    ctx.strokeStyle = "rgba(255, 255, 255, 0.12)";
    ctx.strokeRect(912, 30, 318, 82);
    ctx.fillStyle = "#f8fafc";
    ctx.font = "700 20px Trebuchet MS";
    ctx.fillText("Pitstop bezig", 936, 61);
    ctx.fillStyle = "#94a3b8";
    ctx.font = "16px Trebuchet MS";
    ctx.fillText(`Nog ${state.player.pitTimer.toFixed(1)} seconden`, 936, 91);
  }

  if (state.raceEnded) {
    ctx.fillStyle = "rgba(5, 8, 14, 0.78)";
    ctx.fillRect(340, 240, 600, 190);
    ctx.strokeStyle = "rgba(255, 255, 255, 0.12)";
    ctx.strokeRect(340, 240, 600, 190);
    ctx.fillStyle = "#f8fafc";
    ctx.font = "700 44px Trebuchet MS";
    ctx.fillText("Finish", 575, 305);
    ctx.font = "22px Trebuchet MS";
    ctx.fillText(`Winnaar: ${state.winner ? state.winner.name : "Jij"}`, 500, 355);
    ctx.fillText("Druk op 'Race opnieuw' voor een nieuwe race.", 414, 390);
  }

  drawMiniMap();
  drawStartOverlay();
  drawConfetti();
}

function render() {
  if (state.scene === "canoe") {
    drawCanoeScene();
  } else {
    ctx.save();
    applyCameraTransform();
    drawTrack();
    state.cars.forEach(drawSpriteCar);
    ctx.restore();
  }
  drawOverlay();
}

function tick(now) {
  const dt = Math.min(0.033, (now - lastFrame) / 1000);
  lastFrame = now;

  state.raceClock += dt;
  if (state.scene === "canoe") {
    updateCanoeRace(dt);
    render();
    requestAnimationFrame(tick);
    return;
  }

  updateConfetti(dt);
  updateStartSequence(dt);
  updatePlayer(dt);
  if (state.raceStarted) {
    state.cars.slice(1).forEach((car) => updateAi(car, dt));
  }
  state.cars.forEach((car) => updateLap(car));
  updateHud();
  render();
  requestAnimationFrame(tick);
}

window.addEventListener("keydown", (event) => {
  const key = event.key.toLowerCase();
  ensureAudio();
  if (["arrowup", "arrowdown", "arrowleft", "arrowright", " ", "b", "m", "e", "c", "u", "9"].includes(key)) {
    event.preventDefault();
  }

  if (key === "9") {
    switchToCanoeRace();
    return;
  }

  if (key === " ") {
    tryPlayerPitStop();
    return;
  }

  if (key === "b") {
    activateBoost();
    return;
  }

  if (key === "u") {
    triggerAiPileup();
    return;
  }

  if (key === "m") {
    state.cameraMode = "rear";
    setMessage("Camera: achterkant van de auto.");
    return;
  }

  if (key === "e") {
    state.cameraMode = "top";
    setMessage("Camera: bovenaanzicht.");
    return;
  }

  if (key === "c") {
    state.cameraMode = "front";
    setMessage("Camera: voorkant van de auto.");
    return;
  }

  keys.add(key);
});

window.addEventListener("keyup", (event) => {
  keys.delete(event.key.toLowerCase());
});

restartBtn.addEventListener("click", resetRace);
boostBtn.addEventListener("click", activateBoost);

resetRace();
render();
requestAnimationFrame((time) => {
  lastFrame = time;
  requestAnimationFrame(tick);
});
