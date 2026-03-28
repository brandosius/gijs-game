const setupOverlay = document.getElementById("setupOverlay");
const winnerOverlay = document.getElementById("winnerOverlay");
const setupForm = document.getElementById("setupForm");
const restartButton = document.getElementById("restartButton");

const player1Card = document.getElementById("player1Card");
const player2Card = document.getElementById("player2Card");
const player1NameLabel = document.getElementById("player1NameLabel");
const player2NameLabel = document.getElementById("player2NameLabel");
const player1Score = document.getElementById("player1Score");
const player2Score = document.getElementById("player2Score");
const player1Turn = document.getElementById("player1Turn");
const player2Turn = document.getElementById("player2Turn");
const diceFace = document.getElementById("diceFace");
const message = document.getElementById("message");
const rollButton = document.getElementById("rollButton");
const holdButton = document.getElementById("holdButton");
const winnerText = document.getElementById("winnerText");

const state = {
  names: ["Speler 1", "Speler 2"],
  scores: [0, 0],
  turnScore: 0,
  activePlayer: 0,
  gameOver: false,
};

function updateUI() {
  player1NameLabel.textContent = state.names[0];
  player2NameLabel.textContent = state.names[1];
  player1Score.textContent = state.scores[0];
  player2Score.textContent = state.scores[1];
  player1Turn.textContent = state.activePlayer === 0 ? state.turnScore : 0;
  player2Turn.textContent = state.activePlayer === 1 ? state.turnScore : 0;

  player1Card.classList.toggle("active", state.activePlayer === 0 && !state.gameOver);
  player2Card.classList.toggle("active", state.activePlayer === 1 && !state.gameOver);

  rollButton.disabled = state.gameOver;
  holdButton.disabled = state.gameOver || state.turnScore === 0;
}

function setMessage(text) {
  message.textContent = text;
}

function switchTurn(reason) {
  state.turnScore = 0;
  state.activePlayer = 1 - state.activePlayer;
  setMessage(reason);
  updateUI();
}

function rollDice() {
  if (state.gameOver) {
    return;
  }

  const value = Math.floor(Math.random() * 6) + 1;
  diceFace.textContent = value;

  if (value === 1) {
    const loserName = state.names[state.activePlayer];
    switchTurn(`${loserName} gooide 1 en verliest de punten van deze beurt. ${state.names[state.activePlayer]} is aan de beurt.`);
    return;
  }

  state.turnScore += value;
  setMessage(`${state.names[state.activePlayer]} gooide ${value}. Beurtstand: ${state.turnScore}.`);
  updateUI();
}

function holdTurn() {
  if (state.gameOver || state.turnScore === 0) {
    return;
  }

  const active = state.activePlayer;
  state.scores[active] += state.turnScore;

  if (state.scores[active] >= 100) {
    state.gameOver = true;
    winnerText.textContent = `${state.names[active]} wint met ${state.scores[active]} punten`;
    setMessage(`${state.names[active]} heeft 100 punten gehaald en wint het spel.`);
    winnerOverlay.classList.remove("hidden");
    updateUI();
    return;
  }

  const nextPlayer = state.names[1 - active];
  const savedTurn = state.turnScore;
  state.turnScore = 0;
  state.activePlayer = 1 - active;
  setMessage(`${state.names[active]} stopt en bewaart ${savedTurn} punten. ${nextPlayer} is aan de beurt.`);
  updateUI();
}

function resetGame(name1, name2) {
  state.names = [name1.trim() || "Speler 1", name2.trim() || "Speler 2"];
  state.scores = [0, 0];
  state.turnScore = 0;
  state.activePlayer = 0;
  state.gameOver = false;
  diceFace.textContent = "-";
  setMessage(`${state.names[0]} begint. Klik op gooi.`);
  winnerOverlay.classList.add("hidden");
  setupOverlay.classList.add("hidden");
  updateUI();
}

setupForm.addEventListener("submit", (event) => {
  event.preventDefault();
  const formData = new FormData(setupForm);
  resetGame(formData.get("player1Name"), formData.get("player2Name"));
});

rollButton.addEventListener("click", rollDice);
holdButton.addEventListener("click", holdTurn);

restartButton.addEventListener("click", () => {
  setupOverlay.classList.remove("hidden");
  winnerOverlay.classList.add("hidden");
});

updateUI();
