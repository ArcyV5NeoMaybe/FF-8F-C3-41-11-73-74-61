import { Chess } from "https://cdn.jsdelivr.net/npm/chess.js@1.4.0/dist/esm/chess.js";

const MODEL_URL = "https://github.com/ArcyV5NeoMaybe/-/releases/download/witty-alien-r1/witty-alien-policy.onnx";
const WORKER_URL = "../userscript/engines/witty-alien-worker.js";
const boardEl = document.querySelector("#board");
const statusEl = document.querySelector("#game-status");
const engineEl = document.querySelector("#engine-status");
const botStatusEl = document.querySelector("#bot-status");
const turnEl = document.querySelector("#turn-status");
const moveListEl = document.querySelector("#move-list");
const moveCountEl = document.querySelector("#move-count");
const ranksEl = document.querySelector("#ranks");
const filesEl = document.querySelector("#files");
const promotionDialog = document.querySelector("#promotion-dialog");
const promotionOptions = document.querySelector("#promotion-options");
const pieceImages = {wk:"wK",wq:"wQ",wr:"wR",wb:"wB",wn:"wN",wp:"wP",bk:"bK",bq:"bQ",br:"bR",bb:"bB",bn:"bN",bp:"bP"};
let game = new Chess();
let orientation = "w";
let selected = null;
let legalTargets = [];
let lastMove = null;
let thinking = false;
let modelReady = false;
let worker = null;
let requestId = 0;
let pendingPromotion = null;
let historySnapshots = [];

function makeWorker() {
  try {
    worker = new Worker(WORKER_URL);
    worker.onmessage = event => {
      const data = event.data || {};
      if (data.type === "ready") {
        modelReady = true;
        engineEl.textContent = "Witty Alien R1 is ready.";
        botStatusEl.textContent = "Neural policy · R1 · Ready";
      } else if (data.type === "move" && data.id === requestId && data.fen === game.fen() && thinking) {
        playBotMove(data.move);
      } else if (data.type === "error") {
        engineEl.textContent = "Model error: " + data.message + " · Using legal fallback.";
        makeFallbackMove();
      }
    };
    worker.onerror = () => {
      engineEl.textContent = "Engine worker unavailable · Using legal fallback.";
      makeFallbackMove();
    };
    fetch(MODEL_URL).then(response => {
      if (!response.ok) throw new Error("Model download failed (" + response.status + ")");
      return response.arrayBuffer();
    }).then(buffer => {
      if (!worker) return;
      worker.postMessage({type:"init",model:buffer},[buffer]);
    }).catch(error => {
      engineEl.textContent = error.message + " · You can still play with random legal moves.";
      botStatusEl.textContent = "Fallback mode";
    });
  } catch (error) {
    engineEl.textContent = "Worker unavailable · Using legal fallback.";
  }
}

function render() {
  boardEl.innerHTML = "";
  const files = orientation === "w" ? "abcdefgh".split("") : "hgfedcba".split("");
  const ranks = orientation === "w" ? "87654321".split("") : "12345678".split("");
  ranksEl.innerHTML = ranks.map(rank => "<span>" + rank + "</span>").join("");
  filesEl.innerHTML = files.map(file => "<span>" + file + "</span>").join("");
  const moves = game.moves({verbose:true});
  for (const rank of ranks) {
    for (const file of files) {
      const squareName = file + rank;
      const piece = game.get(squareName);
      const square = document.createElement("button");
      square.type = "button";
      square.className = "square " + ((("abcdefgh".indexOf(file) + Number(rank)) % 2) ? "dark" : "light");
      if (selected === squareName) square.classList.add("selected");
      if (lastMove && (lastMove.from === squareName || lastMove.to === squareName)) square.classList.add("last-move");
      if (legalTargets.includes(squareName)) square.classList.add("legal",piece ? "capture" : "quiet");
      square.setAttribute("aria-label",squareName + (piece ? " " + piece.color + " " + piece.type : ""));
      if (piece) {
        const span = document.createElement("span");
        span.className = "piece";
        const image = document.createElement("img");
        image.src = "https://images.chesscomfiles.com/chess-themes/pieces/neo/150/" + pieceImages[piece.color + piece.type] + ".png";
        image.alt = piece.color === "w" ? "White " + piece.type : "Black " + piece.type;
        image.draggable = false;
        span.append(image);
        square.append(span);
      }
      square.addEventListener("click",() => onSquareClick(squareName));
      boardEl.append(square);
    }
  }
  renderHistory();
  updateStatus();
}

function renderHistory() {
  const history = game.history();
  moveCountEl.textContent = history.length + " plies";
  if (!history.length) {
    moveListEl.innerHTML = '<div class="empty-moves">Your game moves will appear here.</div>';
    return;
  }
  const rows = [];
  for (let i=0;i<history.length;i+=2) {
    rows.push('<div class="move-pair"><span class="move-number">'+(i/2+1)+'.</span><span class="move-san">'+history[i]+'</span><span class="move-san">'+(history[i+1] || "")+'</span></div>');
  }
  moveListEl.innerHTML = rows.join("");
  moveListEl.scrollTop = moveListEl.scrollHeight;
}

function updateStatus() {
  const over = game.isGameOver();
  if (game.isCheckmate()) statusEl.textContent = "Checkmate · " + (game.turn() === "w" ? "Black wins" : "White wins");
  else if (game.isStalemate()) statusEl.textContent = "Draw · Stalemate";
  else if (game.isDraw()) statusEl.textContent = "Draw game";
  else if (game.isCheck()) statusEl.textContent = "Check!";
  else statusEl.textContent = thinking ? "Witty Alien is thinking…" : game.turn() === "w" ? "Your move" : "Witty Alien to move";
  turnEl.textContent = game.turn() === "w" ? "White to move" : "Black to move";
  document.querySelector("#undo").disabled = game.history().length === 0 || thinking;
  document.querySelector("#new-game").disabled = thinking;
  if (over) engineEl.textContent = "Game finished.";
}

function onSquareClick(square) {
  if (thinking || game.isGameOver() || game.turn() !== "w") return;
  const piece = game.get(square);
  if (selected && legalTargets.includes(square)) {
    const candidate = game.moves({verbose:true}).find(move => move.from === selected && move.to === square);
    if (candidate && candidate.flags.includes("p")) {
      pendingPromotion = {from:selected,to:square};
      showPromotion();
      return;
    }
    commitMove(selected,square);
    return;
  }
  if (piece && piece.color === "w") {
    selected = square;
    legalTargets = game.moves({square,verbose:true}).map(move => move.to);
  } else {
    selected = null;
    legalTargets = [];
  }
  render();
}

function commitMove(from,to,promotion="q") {
  try {
    const move = game.move({from,to,promotion});
    if (!move) return;
    lastMove = {from:move.from,to:move.to};
    selected = null;
    legalTargets = [];
    historySnapshots.push(game.fen());
    render();
    if (!game.isGameOver()) requestBotMove();
  } catch (error) {
    selected = null;
    legalTargets = [];
    render();
  }
}

function showPromotion() {
  promotionOptions.innerHTML = "";
  for (const type of ["q","r","b","n"]) {
    const button = document.createElement("button");
    button.textContent = glyphs["w"+type];
    button.addEventListener("click",() => {
      promotionDialog.classList.add("hidden");
      commitMove(pendingPromotion.from,pendingPromotion.to,type);
      pendingPromotion = null;
    });
    promotionOptions.append(button);
  }
  promotionDialog.classList.remove("hidden");
}

function requestBotMove() {
  if (game.isGameOver()) return;
  thinking = true;
  requestId++;
  const id = requestId;
  updateStatus();
  if (modelReady && worker) {
    const legalMoves = game.moves({verbose:true}).map(move => move.from + move.to + (move.promotion || ""));
    engineEl.textContent = "Witty Alien R1 is evaluating " + legalMoves.length + " legal moves…";
    worker.postMessage({type:"predict",id,fen:game.fen(),legalMoves});
  } else {
    engineEl.textContent = "Waiting for Witty Alien model…";
    setTimeout(() => {
      if (thinking && id === requestId) makeFallbackMove();
    },900);
  }
}

function playBotMove(uci) {
  const move = {from:uci.slice(0,2),to:uci.slice(2,4),promotion:uci[4] || "q"};
  try {
    const played = game.move(move);
    if (!played) throw new Error("Model returned an illegal move.");
    lastMove = {from:played.from,to:played.to};
    thinking = false;
    render();
    engineEl.textContent = "Witty Alien R1 · Move selected by trained policy.";
  } catch (error) {
    makeFallbackMove();
  }
}

function makeFallbackMove() {
  if (!thinking || game.isGameOver()) return;
  const legal = game.moves({verbose:true});
  if (!legal.length) { thinking = false; render(); return; }
  const move = legal[Math.floor(Math.random()*legal.length)];
  const played = game.move({from:move.from,to:move.to,promotion:move.promotion || "q"});
  lastMove = {from:played.from,to:played.to};
  thinking = false;
  render();
  engineEl.textContent = "Fallback opponent made a random legal move. Witty Alien model is not active.";
}

function newGame() {
  requestId++;
  thinking = false;
  game = new Chess();
  orientation = "w";
  selected = null;
  legalTargets = [];
  lastMove = null;
  historySnapshots = [];
  engineEl.textContent = modelReady ? "Witty Alien R1 is ready." : "Loading Witty Alien model…";
  render();
}

document.querySelector("#new-game").addEventListener("click",newGame);
document.querySelector("#undo").addEventListener("click",() => {
  if (thinking) return;
  game.undo();
  if (game.turn() === "b") game.undo();
  lastMove = null;
  selected = null;
  legalTargets = [];
  render();
  engineEl.textContent = modelReady ? "Witty Alien R1 is ready." : "Model is still loading.";
});
document.querySelector("#flip").addEventListener("click",() => {
  orientation = orientation === "w" ? "b" : "w";
  render();
});
render();
makeWorker();