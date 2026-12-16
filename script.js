"use strict";

const ROWS = 10;
const COLS = 10;
const MINE_TOTAL = 15;
const boardElement = document.querySelector("#board");
const mineCountElement = document.querySelector("#mine-count");
const timerElement = document.querySelector("#timer");
const messageElement = document.querySelector("#message");
const resetButton = document.querySelector("#reset-button");

let cells = [];
let flaggedCount = 0;
let revealedCount = 0;
let gameStarted = false;
let gameOver = false;
let elapsedSeconds = 0;
let timerInterval = null;
let firstCell = null;

function startNewGame() {
  window.clearInterval(timerInterval);
  cells = Array.from({ length: ROWS * COLS }, () => ({
    mine: false,
    adjacent: 0,
    revealed: false,
    flagged: false
  }));
  flaggedCount = 0;
  revealedCount = 0;
  gameStarted = false;
  gameOver = false;
  elapsedSeconds = 0;
  firstCell = null;
  timerElement.textContent = "000";
  mineCountElement.textContent = String(MINE_TOTAL).padStart(3, "0");
  messageElement.textContent = "¡Buena suerte!";
  resetButton.textContent = "☺";
  boardElement.replaceChildren();

  cells.forEach((cell, index) => {
    const button = document.createElement("button");
    const row = Math.floor(index / COLS) + 1;
    const col = (index % COLS) + 1;
    button.className = "cell";
    button.type = "button";
    button.setAttribute("role", "gridcell");
    button.setAttribute("aria-label", `Fila ${row}, columna ${col}, sin descubrir`);
    button.addEventListener("click", () => revealCell(index));
    button.addEventListener("contextmenu", (event) => {
      event.preventDefault();
      toggleFlag(index);
    });
    cell.button = button;
    boardElement.append(button);
  });
}

function placeMines(safeIndex) {
  const available = cells
    .map((_, index) => index)
    .filter((index) => index !== safeIndex);

  for (let i = 0; i < MINE_TOTAL; i += 1) {
    const randomIndex = Math.floor(Math.random() * available.length);
    const [mineIndex] = available.splice(randomIndex, 1);
    cells[mineIndex].mine = true;
  }

  cells.forEach((cell, index) => {
    if (!cell.mine) {
      cell.adjacent = getNeighbors(index).filter((neighbor) => cells[neighbor].mine).length;
    }
  });
}

function getNeighbors(index) {
  const row = Math.floor(index / COLS);
  const col = index % COLS;
  const neighbors = [];

  for (let rowOffset = -1; rowOffset <= 1; rowOffset += 1) {
    for (let colOffset = -1; colOffset <= 1; colOffset += 1) {
      if (rowOffset === 0 && colOffset === 0) continue;
      const neighborRow = row + rowOffset;
      const neighborCol = col + colOffset;
      if (neighborRow >= 0 && neighborRow < ROWS && neighborCol >= 0 && neighborCol < COLS) {
        neighbors.push(neighborRow * COLS + neighborCol);
      }
    }
  }

  return neighbors;
}

function startTimer() {
  if (gameStarted) return;
  gameStarted = true;
  timerInterval = window.setInterval(() => {
    elapsedSeconds += 1;
    timerElement.textContent = String(Math.min(elapsedSeconds, 999)).padStart(3, "0");
    if (elapsedSeconds >= 999) window.clearInterval(timerInterval);
  }, 1000);
}

function revealCell(index) {
  const cell = cells[index];
  if (gameOver || cell.revealed || cell.flagged) return;

  if (!gameStarted) {
    firstCell = index;
    placeMines(index);
    startTimer();
  }

  if (cell.mine) {
    cell.button.classList.add("revealed", "exploded");
    cell.button.textContent = "💣";
    cell.button.setAttribute("aria-label", "Mina. Partida perdida.");
    finishGame(false);
    return;
  }

  revealSafeCell(index);
  if (revealedCount === cells.length - MINE_TOTAL) finishGame(true);
}

function revealSafeCell(index) {
  const cell = cells[index];
  if (cell.revealed || cell.flagged || cell.mine) return;

  cell.revealed = true;
  revealedCount += 1;
  cell.button.disabled = true;
  cell.button.classList.add("revealed");

  const row = Math.floor(index / COLS) + 1;
  const col = (index % COLS) + 1;
  if (cell.adjacent > 0) {
    cell.button.textContent = String(cell.adjacent);
    cell.button.classList.add(`number-${cell.adjacent}`);
    cell.button.setAttribute("aria-label", `Fila ${row}, columna ${col}, ${cell.adjacent} minas cercanas`);
    return;
  }

  cell.button.setAttribute("aria-label", `Fila ${row}, columna ${col}, vacía`);
  getNeighbors(index).forEach(revealSafeCell);
}

function toggleFlag(index) {
  const cell = cells[index];
  if (gameOver || cell.revealed) return;

  cell.flagged = !cell.flagged;
  flaggedCount += cell.flagged ? 1 : -1;
  cell.button.classList.toggle("flagged", cell.flagged);
  cell.button.textContent = cell.flagged ? "🚩" : "";
  const row = Math.floor(index / COLS) + 1;
  const col = (index % COLS) + 1;
  cell.button.setAttribute(
    "aria-label",
    `Fila ${row}, columna ${col}, ${cell.flagged ? "marcada con bandera" : "sin descubrir"}`
  );
  mineCountElement.textContent = String(MINE_TOTAL - flaggedCount).padStart(3, "0");
}

function finishGame(won) {
  gameOver = true;
  window.clearInterval(timerInterval);
  resetButton.textContent = won ? "★" : "☹";
  messageElement.textContent = won ? "¡Lo lograste! No queda ninguna mina por encontrar." : "¡Boom! Has encontrado una mina.";

  cells.forEach((cell, index) => {
    if (cell.mine && !cell.flagged) {
      cell.button.textContent = "💣";
      cell.button.classList.add("revealed");
      cell.button.disabled = true;
      cell.button.setAttribute("aria-label", "Mina");
    } else if (!cell.mine && cell.flagged) {
      cell.button.textContent = "✕";
      cell.button.classList.add("wrong-flag");
      cell.button.disabled = true;
      cell.button.setAttribute("aria-label", "Bandera incorrecta");
    } else if (cell.mine && cell.flagged) {
      cell.button.disabled = true;
    }
    if (index === firstCell && !won) cell.button.classList.add("exploded");
  });
}

resetButton.addEventListener("click", startNewGame);
document.querySelector("#new-game").addEventListener("click", startNewGame);
startNewGame();
