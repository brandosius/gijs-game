const canvas = document.getElementById("gameCanvas");
const ctx = canvas.getContext("2d");

const startOverlay = document.getElementById("startOverlay");
const winnerOverlay = document.getElementById("winnerOverlay");
const startForm = document.getElementById("startForm");
const restartButton = document.getElementById("restartButton");
const winnerText = document.getElementById("winnerText");
const statusFlash = document.getElementById("statusFlash");

const player1Label = document.getElementById("player1Label");
const player2Label = document.getElementById("player2Label");
const player1Points = document.getElementById("player1Points");
const player2Points = document.getElementById("player2Points");
const player1Games = document.getElementById("player1Games");
const player2Games = document.getElementById("player2Games");
const serverLabel = document.getElementById("serverLabel");
const player1LabelBottom = document.getElementById("player1LabelBottom");
const player2LabelBottom = document.getElementById("player2LabelBottom");
const player1PointsBottom = document.getElementById("player1PointsBottom");
const player2PointsBottom = document.getElementById("player2PointsBottom");
const player1GamesBottom = document.getElementById("player1GamesBottom");
const player2GamesBottom = document.getElementById("player2GamesBottom");
const serverLabelBottom = document.getElementById("serverLabelBottom");
const pointSummary = document.getElementById("pointSummary");

const court = {
  width: canvas.width,
  height: canvas.height,
  marginX: 110,
  marginY: 60,
};

const paddle = {
  width: 18,
  baseHeight: 118,
  speed: 8,
};

const ball = {
  radius: 10,
  baseSpeed: 6.2,
  maxSpeed: 11.2,
  speedIncrease: 0.35,
};

const controls = {
  player1Up: false,
  player1Down: false,
  player2Up: false,
  player2Down: false,
};

const keyMap = {
  ArrowUp: "player1Up",
  ArrowDown: "player1Down",
  KeyA: "player2Up",
  KeyZ: "player2Down",
};

const state = {
  player1Name: "Player 1",
  player2Name: "computer",
  isComputerOpponent: true,
  server: 0,
  waitingForServe: true,
  matchOver: false,
  lastScorer: null,
  players: [
    { y: canvas.height / 2 - paddle.baseHeight / 2, points: 0, games: 0 },
    { y: canvas.height / 2 - paddle.baseHeight / 2, points: 0, games: 0 },
  ],
  ball: {
    x: canvas.width / 2,
    y: canvas.height / 2,
    vx: 0,
    vy: 0,
  },
};

const tennisPointLabels = ["0", "15", "30", "40"];
const hitSound = new Audio("bal.mp3");
const pointSounds = ["yes1.mp3", "yes2.mp3", "yes3.mp3", "yes4.mp3", "yes5.mp3"].map((file) => new Audio(file));
let statusFlashTimeout = null;

hitSound.preload = "auto";
pointSounds.forEach((sound) => {
  sound.preload = "auto";
});

function clamp(value, min, max) {
  return Math.max(min, Math.min(max, value));
}

function resetMatch() {
  state.players = [
    { y: canvas.height / 2 - paddle.baseHeight / 2, points: 0, games: 0 },
    { y: canvas.height / 2 - paddle.baseHeight / 2, points: 0, games: 0 },
  ];
  state.server = 0;
  state.lastScorer = null;
  state.matchOver = false;
  hideStatusFlash();
  resetRally();
  clampPlayersToCourt();
  updateScoreboard();
}

function resetRally() {
  state.ball.x = canvas.width / 2;
  state.ball.y = canvas.height / 2;
  state.ball.vx = 0;
  state.ball.vy = 0;
  state.waitingForServe = true;
}

function startServe() {
  if (!state.waitingForServe || state.matchOver) {
    return;
  }

  const direction = state.server === 0 ? 1 : -1;
  const angle = (Math.random() * 0.9 - 0.45);

  state.ball.vx = direction * ball.baseSpeed;
  state.ball.vy = angle * ball.baseSpeed;
  state.waitingForServe = false;
  playSound(hitSound);
}

function updateScoreboard() {
  player1Label.textContent = state.player1Name;
  player2Label.textContent = state.player2Name;
  player1Points.textContent = formatTennisPoints(0);
  player2Points.textContent = formatTennisPoints(1);
  player1Games.textContent = `Games: ${state.players[0].games}`;
  player2Games.textContent = `Games: ${state.players[1].games}`;
  serverLabel.textContent = state.server === 0 ? state.player1Name : state.player2Name;

  player1LabelBottom.textContent = state.player1Name;
  player2LabelBottom.textContent = state.player2Name;
  player1PointsBottom.textContent = formatTennisPoints(0);
  player2PointsBottom.textContent = formatTennisPoints(1);
  player1GamesBottom.textContent = `Games: ${state.players[0].games}`;
  player2GamesBottom.textContent = `Games: ${state.players[1].games}`;
  pointSummary.textContent = `${formatTennisPoints(0)} - ${formatTennisPoints(1)}`;
  serverLabelBottom.textContent = `Serve: ${state.server === 0 ? state.player1Name : state.player2Name}`;
}

function formatTennisPoints(index) {
  const own = state.players[index].points;
  const opp = state.players[1 - index].points;

  if (own >= 3 && opp >= 3) {
    if (own === opp) {
      return "DEUCE";
    }
    if (own === opp + 1) {
      return "ADV";
    }
    if (opp === own + 1) {
      return "-";
    }
  }

  return tennisPointLabels[own] ?? "GAME";
}

function getPaddleHeights() {
  const pointDiff = state.players[0].points - state.players[1].points;

  if (Math.abs(pointDiff) < 2) {
    return [paddle.baseHeight, paddle.baseHeight];
  }

  const leaderIndex = pointDiff > 0 ? 0 : 1;
  const followerIndex = 1 - leaderIndex;
  const heights = [paddle.baseHeight, paddle.baseHeight];

  heights[leaderIndex] = paddle.baseHeight * 0.8;
  heights[followerIndex] = paddle.baseHeight * 1.2;

  return heights;
}

function clampPlayersToCourt() {
  const paddleHeights = getPaddleHeights();

  state.players[0].y = clamp(state.players[0].y, court.marginY, court.height - court.marginY - paddleHeights[0]);
  state.players[1].y = clamp(state.players[1].y, court.marginY, court.height - court.marginY - paddleHeights[1]);
}

function awardPoint(winnerIndex) {
  const loserIndex = 1 - winnerIndex;
  state.lastScorer = winnerIndex;
  state.players[winnerIndex].points += 1;
  clampPlayersToCourt();
  playRandomPointSound();
  updateScoreboard();

  const own = state.players[winnerIndex].points;
  const opp = state.players[loserIndex].points;

  if (own >= 4 && own >= opp + 2) {
    const gameWinnerName = winnerIndex === 0 ? state.player1Name : state.player2Name;
    state.players[winnerIndex].games += 1;
    state.players[0].points = 0;
    state.players[1].points = 0;
    state.server = 1 - state.server;
    showStatusFlash(`${gameWinnerName} wint de game. Volgende game serveert ${state.server === 0 ? state.player1Name : state.player2Name}.`, 2600);

    if (hasWonMatch(winnerIndex)) {
      state.matchOver = true;
      winnerText.textContent = `${winnerIndex === 0 ? state.player1Name : state.player2Name} wint de wedstrijd`;
      winnerOverlay.classList.remove("hidden");
    }
  } else {
    showStatusFlash(`Stand: ${state.player1Name} ${formatTennisPoints(0)} - ${formatTennisPoints(1)} ${state.player2Name}`, 1800);
  }

  resetRally();
  clampPlayersToCourt();
  updateScoreboard();
}

function hasWonMatch(index) {
  const ownGames = state.players[index].games;
  const oppGames = state.players[1 - index].games;
  return ownGames >= 6 && ownGames >= oppGames + 2;
}

function updatePlayers() {
  const paddleHeights = getPaddleHeights();

  if (controls.player1Up) {
    state.players[0].y -= paddle.speed;
  }
  if (controls.player1Down) {
    state.players[0].y += paddle.speed;
  }

  state.players[0].y = clamp(state.players[0].y, court.marginY, court.height - court.marginY - paddleHeights[0]);

  if (state.isComputerOpponent) {
    const target = state.waitingForServe
      ? canvas.height / 2 - paddleHeights[1] / 2
      : state.ball.y - paddleHeights[1] / 2;
    const center = state.players[1].y + paddleHeights[1] / 2;
    const diff = target - center;
    const reaction = clamp(diff * (state.waitingForServe ? 0.08 : 0.12), -6.2, 6.2);
    state.players[1].y += reaction;
  } else {
    if (controls.player2Up) {
      state.players[1].y -= paddle.speed;
    }
    if (controls.player2Down) {
      state.players[1].y += paddle.speed;
    }
  }

  state.players[1].y = clamp(state.players[1].y, court.marginY, court.height - court.marginY - paddleHeights[1]);
}

function handleWallBounce() {
  if (state.ball.y - ball.radius <= court.marginY || state.ball.y + ball.radius >= court.height - court.marginY) {
    state.ball.vy *= -1;
    state.ball.y = clamp(state.ball.y, court.marginY + ball.radius, court.height - court.marginY - ball.radius);
  }
}

function handlePaddleCollision(index) {
  const paddleHeights = getPaddleHeights();
  const isLeft = index === 0;
  const paddleX = isLeft ? court.marginX + 22 : court.width - court.marginX - 22 - paddle.width;
  const paddleY = state.players[index].y;
  const paddleHeight = paddleHeights[index];
  const withinY = state.ball.y + ball.radius >= paddleY && state.ball.y - ball.radius <= paddleY + paddleHeight;
  const withinX = isLeft
    ? state.ball.x - ball.radius <= paddleX + paddle.width && state.ball.x > paddleX
    : state.ball.x + ball.radius >= paddleX && state.ball.x < paddleX + paddle.width;

  if (!withinX || !withinY) {
    return;
  }

  const relativeImpact = ((state.ball.y - (paddleY + paddleHeight / 2)) / (paddleHeight / 2));
  const nextSpeed = Math.min(ball.maxSpeed, Math.abs(state.ball.vx) + ball.speedIncrease);

  state.ball.vx = (isLeft ? 1 : -1) * nextSpeed;
  state.ball.vy = relativeImpact * nextSpeed * 0.95;
  state.ball.x = isLeft ? paddleX + paddle.width + ball.radius : paddleX - ball.radius;
  playSound(hitSound);
}

function updateBall() {
  if (state.waitingForServe || state.matchOver) {
    return;
  }

  state.ball.x += state.ball.vx;
  state.ball.y += state.ball.vy;

  handleWallBounce();
  handlePaddleCollision(0);
  handlePaddleCollision(1);

  if (state.ball.x < 0) {
    awardPoint(1);
  } else if (state.ball.x > court.width) {
    awardPoint(0);
  }
}

function drawCourt() {
  ctx.clearRect(0, 0, court.width, court.height);

  ctx.fillStyle = "#d66f1a";
  ctx.fillRect(0, 0, court.width, court.height);

  ctx.strokeStyle = "#fff4cf";
  ctx.lineWidth = 6;

  ctx.strokeRect(court.marginX, court.marginY, court.width - court.marginX * 2, court.height - court.marginY * 2);

  ctx.beginPath();
  ctx.moveTo(court.width / 2, court.marginY);
  ctx.lineTo(court.width / 2, court.height - court.marginY);
  ctx.stroke();

  ctx.beginPath();
  ctx.moveTo(court.marginX, court.height / 2);
  ctx.lineTo(court.width - court.marginX, court.height / 2);
  ctx.stroke();

  ctx.beginPath();
  ctx.moveTo(court.width / 2 - 150, court.marginY);
  ctx.lineTo(court.width / 2 - 150, court.height - court.marginY);
  ctx.moveTo(court.width / 2 + 150, court.marginY);
  ctx.lineTo(court.width / 2 + 150, court.height - court.marginY);
  ctx.stroke();

  ctx.setLineDash([18, 14]);
  ctx.beginPath();
  ctx.moveTo(court.width / 2, court.marginY - 12);
  ctx.lineTo(court.width / 2, court.height + 12 - court.marginY);
  ctx.strokeStyle = "rgba(255, 244, 207, 0.65)";
  ctx.lineWidth = 3;
  ctx.stroke();
  ctx.setLineDash([]);
}

function drawPaddles() {
  const paddleHeights = getPaddleHeights();
  ctx.fillStyle = "#fff7e0";

  const leftX = court.marginX + 22;
  const rightX = court.width - court.marginX - 22 - paddle.width;

  ctx.fillRect(leftX, state.players[0].y, paddle.width, paddleHeights[0]);
  ctx.fillRect(rightX, state.players[1].y, paddle.width, paddleHeights[1]);
}

function drawBall() {
  const paddleHeights = getPaddleHeights();
  if (state.waitingForServe) {
    const serverX = state.server === 0 ? court.marginX + 80 : court.width - court.marginX - 80;
    const serverY = state.server === 0
      ? state.players[0].y + paddleHeights[0] / 2
      : state.players[1].y + paddleHeights[1] / 2;
    state.ball.x = serverX;
    state.ball.y = serverY;
  }

  ctx.beginPath();
  ctx.fillStyle = "#ffe87d";
  ctx.arc(state.ball.x, state.ball.y, ball.radius, 0, Math.PI * 2);
  ctx.fill();
}

function drawArcadeBanner() {
  ctx.fillStyle = "rgba(52, 17, 1, 0.22)";
  ctx.fillRect(0, 0, court.width, 48);

  ctx.fillStyle = "#fff7de";
  ctx.font = '18px "Press Start 2P"';
  ctx.textAlign = "center";
  ctx.fillText("ARCADE TENNIS", court.width / 2, 31);
}

function playSound(audio) {
  audio.currentTime = 0;
  audio.play().catch(() => {});
}

function playRandomPointSound() {
  const index = Math.floor(Math.random() * pointSounds.length);
  playSound(pointSounds[index]);
}

function showStatusFlash(message, duration = 2200) {
  statusFlash.textContent = message;
  statusFlash.classList.remove("hidden");

  if (statusFlashTimeout) {
    clearTimeout(statusFlashTimeout);
  }

  statusFlashTimeout = setTimeout(() => {
    hideStatusFlash();
  }, duration);
}

function hideStatusFlash() {
  statusFlash.classList.add("hidden");
}

function render() {
  drawCourt();
  drawPaddles();
  drawBall();
  drawArcadeBanner();
}

function tick() {
  updatePlayers();
  updateBall();
  render();
  requestAnimationFrame(tick);
}

function startGame(player1Name, player2Name) {
  state.player1Name = player1Name.trim() || "Player 1";
  state.player2Name = player2Name.trim() || "computer";
  state.isComputerOpponent = state.player2Name.trim() === "computer";
  winnerOverlay.classList.add("hidden");
  startOverlay.classList.add("hidden");
  resetMatch();
  clampPlayersToCourt();
}

function restartCurrentMatch() {
  startGame(state.player1Name, state.player2Name);
}

document.addEventListener("keydown", (event) => {
  if (event.key === " ") {
    event.preventDefault();
    startServe();
    return;
  }

  const control = keyMap[event.code] ?? keyMap[event.key];
  if (control) {
    event.preventDefault();
    controls[control] = true;
  }
});

document.addEventListener("keyup", (event) => {
  const control = keyMap[event.code] ?? keyMap[event.key];
  if (control) {
    event.preventDefault();
    controls[control] = false;
  }
});

startForm.addEventListener("submit", (event) => {
  event.preventDefault();
  const formData = new FormData(startForm);
  startGame(formData.get("player1Name"), formData.get("player2Name"));
});

restartButton.addEventListener("click", () => {
  restartCurrentMatch();
  hideStatusFlash();
});

restartButton.addEventListener("touchend", (event) => {
  event.preventDefault();
  restartCurrentMatch();
  hideStatusFlash();
}, { passive: false });

restartButton.addEventListener("pointerup", (event) => {
  event.preventDefault();
  restartCurrentMatch();
  hideStatusFlash();
}, { passive: false });

updateScoreboard();
render();
tick();
