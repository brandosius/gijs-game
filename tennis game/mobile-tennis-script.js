const canvas = document.getElementById("gameCanvas");
const ctx = canvas.getContext("2d");

const startOverlay = document.getElementById("startOverlay");
const winnerOverlay = document.getElementById("winnerOverlay");
const startForm = document.getElementById("startForm");
const restartButton = document.getElementById("restartButton");
const winnerText = document.getElementById("winnerText");
const serveButton = document.getElementById("serveButton");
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
const touchZoneLeft = document.getElementById("touchZoneLeft");
const touchZoneRight = document.getElementById("touchZoneRight");

const court = {
  width: canvas.width,
  height: canvas.height,
  marginX: 92,
  marginY: 90,
};

const paddle = {
  width: 24,
  height: 180,
};

const ball = {
  radius: 14,
  speed: 8.2,
  maxSpeed: 13.5,
};

const tennisPointLabels = ["0", "15", "30", "40"];
let statusFlashTimeout = null;

const state = {
  player1Name: "Speler 1",
  player2Name: "computer",
  isComputerOpponent: true,
  server: 0,
  waitingForServe: true,
  matchOver: false,
  players: [
    { y: canvas.height / 2 - paddle.height / 2, points: 0, games: 0 },
    { y: canvas.height / 2 - paddle.height / 2, points: 0, games: 0 },
  ],
  ball: {
    x: canvas.width / 2,
    y: canvas.height / 2,
    vx: 0,
    vy: 0,
  },
};

function clamp(value, min, max) {
  return Math.max(min, Math.min(max, value));
}

function formatTennisPoints(index) {
  const own = state.players[index].points;
  const opp = state.players[1 - index].points;

  if (own >= 3 && opp >= 3) {
    if (own === opp) return "DEUCE";
    if (own === opp + 1) return "ADV";
    if (opp === own + 1) return "-";
  }

  return tennisPointLabels[own] ?? "GAME";
}

function updateScoreboard() {
  const p1 = formatTennisPoints(0);
  const p2 = formatTennisPoints(1);
  const server = state.server === 0 ? state.player1Name : state.player2Name;

  player1Label.textContent = state.player1Name;
  player2Label.textContent = state.player2Name;
  player1Points.textContent = p1;
  player2Points.textContent = p2;
  player1Games.textContent = `Games: ${state.players[0].games}`;
  player2Games.textContent = `Games: ${state.players[1].games}`;
  serverLabel.textContent = server;

  player1LabelBottom.textContent = state.player1Name;
  player2LabelBottom.textContent = state.player2Name;
  player1PointsBottom.textContent = p1;
  player2PointsBottom.textContent = p2;
  player1GamesBottom.textContent = `Games: ${state.players[0].games}`;
  player2GamesBottom.textContent = `Games: ${state.players[1].games}`;
  pointSummary.textContent = `${p1} - ${p2}`;
  serverLabelBottom.textContent = `Serve: ${server}`;
}

function showStatusFlash(message, duration = 1800) {
  statusFlash.textContent = message;
  statusFlash.classList.remove("hidden");
  if (statusFlashTimeout) clearTimeout(statusFlashTimeout);
  statusFlashTimeout = setTimeout(() => {
    statusFlash.classList.add("hidden");
  }, duration);
}

function resetRally() {
  state.ball.x = canvas.width / 2;
  state.ball.y = canvas.height / 2;
  state.ball.vx = 0;
  state.ball.vy = 0;
  state.waitingForServe = true;
}

function resetMatch() {
  state.players = [
    { y: canvas.height / 2 - paddle.height / 2, points: 0, games: 0 },
    { y: canvas.height / 2 - paddle.height / 2, points: 0, games: 0 },
  ];
  state.server = 0;
  state.matchOver = false;
  resetRally();
  statusFlash.classList.add("hidden");
  updateScoreboard();
}

function hasWonMatch(index) {
  const own = state.players[index].games;
  const opp = state.players[1 - index].games;
  return own >= 6 && own >= opp + 2;
}

function awardPoint(winnerIndex) {
  const loserIndex = 1 - winnerIndex;
  state.players[winnerIndex].points += 1;
  const own = state.players[winnerIndex].points;
  const opp = state.players[loserIndex].points;

  if (own >= 4 && own >= opp + 2) {
    const winnerName = winnerIndex === 0 ? state.player1Name : state.player2Name;
    state.players[winnerIndex].games += 1;
    state.players[0].points = 0;
    state.players[1].points = 0;
    state.server = 1 - state.server;

    if (hasWonMatch(winnerIndex)) {
      state.matchOver = true;
      winnerText.textContent = `${winnerName} wint de wedstrijd`;
      winnerOverlay.classList.remove("hidden");
    } else {
      showStatusFlash(`${winnerName} wint de game. Volgende service: ${state.server === 0 ? state.player1Name : state.player2Name}.`, 2400);
    }
  } else {
    showStatusFlash(`Stand: ${state.player1Name} ${formatTennisPoints(0)} - ${formatTennisPoints(1)} ${state.player2Name}`);
  }

  resetRally();
  updateScoreboard();
}

function startServe() {
  if (!state.waitingForServe || state.matchOver) return;
  const direction = state.server === 0 ? 1 : -1;
  const angle = Math.random() * 0.9 - 0.45;
  state.ball.vx = direction * ball.speed;
  state.ball.vy = angle * ball.speed;
  state.waitingForServe = false;
}

function movePaddle(index, clientY) {
  if (index === 1 && state.isComputerOpponent) return;
  const rect = canvas.getBoundingClientRect();
  const relativeY = ((clientY - rect.top) / rect.height) * canvas.height;
  state.players[index].y = clamp(relativeY - paddle.height / 2, court.marginY, court.height - court.marginY - paddle.height);
}

function bindTouchZone(element, playerIndex) {
  element.addEventListener("pointerdown", (event) => {
    event.preventDefault();
    movePaddle(playerIndex, event.clientY);
    element.setPointerCapture(event.pointerId);
  });

  element.addEventListener("pointermove", (event) => {
    if (event.pressure === 0 && event.buttons === 0) return;
    event.preventDefault();
    movePaddle(playerIndex, event.clientY);
  });
}

function updateComputer() {
  if (!state.isComputerOpponent || state.matchOver) return;

  const target = state.waitingForServe
    ? canvas.height / 2 - paddle.height / 2
    : state.ball.y - paddle.height / 2;
  const center = state.players[1].y + paddle.height / 2;
  const diff = target - center;
  const reaction = clamp(diff * (state.waitingForServe ? 0.09 : 0.14), -8.2, 8.2);
  state.players[1].y = clamp(
    state.players[1].y + reaction,
    court.marginY,
    court.height - court.marginY - paddle.height
  );
}

function handleWallBounce() {
  if (state.ball.y - ball.radius <= court.marginY || state.ball.y + ball.radius >= court.height - court.marginY) {
    state.ball.vy *= -1;
    state.ball.y = clamp(state.ball.y, court.marginY + ball.radius, court.height - court.marginY - ball.radius);
  }
}

function handlePaddleCollision(index) {
  const isLeft = index === 0;
  const paddleX = isLeft ? court.marginX + 22 : court.width - court.marginX - 22 - paddle.width;
  const paddleY = state.players[index].y;
  const withinY = state.ball.y + ball.radius >= paddleY && state.ball.y - ball.radius <= paddleY + paddle.height;
  const withinX = isLeft
    ? state.ball.x - ball.radius <= paddleX + paddle.width && state.ball.x > paddleX
    : state.ball.x + ball.radius >= paddleX && state.ball.x < paddleX + paddle.width;

  if (!withinX || !withinY) return;

  const impact = (state.ball.y - (paddleY + paddle.height / 2)) / (paddle.height / 2);
  const nextSpeed = Math.min(ball.maxSpeed, Math.abs(state.ball.vx) + 0.3);
  state.ball.vx = (isLeft ? 1 : -1) * nextSpeed;
  state.ball.vy = impact * nextSpeed * 0.95;
  state.ball.x = isLeft ? paddleX + paddle.width + ball.radius : paddleX - ball.radius;
}

function updateBall() {
  if (state.waitingForServe || state.matchOver) return;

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
  ctx.fillStyle = "#d56f1c";
  ctx.fillRect(0, 0, court.width, court.height);
  ctx.strokeStyle = "#fff1c8";
  ctx.lineWidth = 7;
  ctx.strokeRect(court.marginX, court.marginY, court.width - court.marginX * 2, court.height - court.marginY * 2);

  ctx.beginPath();
  ctx.moveTo(court.width / 2, court.marginY);
  ctx.lineTo(court.width / 2, court.height - court.marginY);
  ctx.moveTo(court.marginX, court.height / 2);
  ctx.lineTo(court.width - court.marginX, court.height / 2);
  ctx.moveTo(court.width / 2 - 150, court.marginY);
  ctx.lineTo(court.width / 2 - 150, court.height - court.marginY);
  ctx.moveTo(court.width / 2 + 150, court.marginY);
  ctx.lineTo(court.width / 2 + 150, court.height - court.marginY);
  ctx.stroke();
}

function drawPaddles() {
  const leftX = court.marginX + 22;
  const rightX = court.width - court.marginX - 22 - paddle.width;
  ctx.fillStyle = "#fff7e3";
  ctx.fillRect(leftX, state.players[0].y, paddle.width, paddle.height);
  ctx.fillRect(rightX, state.players[1].y, paddle.width, paddle.height);
}

function drawBall() {
  if (state.waitingForServe) {
    const serverX = state.server === 0 ? court.marginX + 82 : court.width - court.marginX - 82;
    const serverY = state.server === 0
      ? state.players[0].y + paddle.height / 2
      : state.players[1].y + paddle.height / 2;
    state.ball.x = serverX;
    state.ball.y = serverY;
  }

  ctx.beginPath();
  ctx.arc(state.ball.x, state.ball.y, ball.radius, 0, Math.PI * 2);
  ctx.fillStyle = "#ffe482";
  ctx.fill();
}

function drawBanner() {
  ctx.fillStyle = "rgba(61, 22, 2, 0.22)";
  ctx.fillRect(0, 0, court.width, 62);
  ctx.fillStyle = "#fff9e9";
  ctx.font = "bold 28px Arial";
  ctx.textAlign = "center";
  ctx.fillText("MOBILE TENNISGAME", court.width / 2, 40);
}

function render() {
  drawCourt();
  drawPaddles();
  drawBall();
  drawBanner();
}

function tick() {
  updateComputer();
  updateBall();
  render();
  requestAnimationFrame(tick);
}

function startGame(player1Name, player2Name) {
  state.player1Name = player1Name.trim() || "Speler 1";
  state.player2Name = player2Name.trim() || "computer";
  state.isComputerOpponent = state.player2Name === "computer";
  winnerOverlay.classList.add("hidden");
  startOverlay.classList.add("hidden");
  resetMatch();
}

function restartCurrentMatch() {
  startGame(state.player1Name, state.player2Name);
}

serveButton.addEventListener("click", startServe);
serveButton.addEventListener("touchstart", (event) => {
  event.preventDefault();
  startServe();
}, { passive: false });

bindTouchZone(touchZoneLeft, 0);
bindTouchZone(touchZoneRight, 1);

startForm.addEventListener("submit", (event) => {
  event.preventDefault();
  const formData = new FormData(startForm);
  startGame(formData.get("player1Name"), formData.get("player2Name"));
});

restartButton.addEventListener("click", () => {
  restartCurrentMatch();
});

restartButton.addEventListener("touchend", (event) => {
  event.preventDefault();
  restartCurrentMatch();
}, { passive: false });

restartButton.addEventListener("pointerup", (event) => {
  event.preventDefault();
  restartCurrentMatch();
}, { passive: false });

updateScoreboard();
render();
tick();
