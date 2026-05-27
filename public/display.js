const displayState = {
  gameCode: new URLSearchParams(window.location.search).get("gameCode") || "",
  lastEventId: 0,
};

const displayElements = {
  question: document.getElementById("displayQuestion"),
  questionNumber: document.getElementById("displayQuestionNumber"),
  answered: document.getElementById("displayAnswered"),
  leaderboard: document.getElementById("displayLeaderboard"),
};

function renderLeaderboard(leaderboard) {
  displayElements.leaderboard.innerHTML = "";

  const podium = document.createElement("div");
  const restList = document.createElement("div");
  const topPlayers = leaderboard.slice(0, 3);
  const otherPlayers = leaderboard.slice(3);

  podium.className = "display-podium";
  restList.className = "display-rest";

  topPlayers.forEach((player, index) => {
    const item = document.createElement("li");
    const place = document.createElement("span");
    const name = document.createElement("strong");
    const score = document.createElement("span");

    item.className = `podium-place place-${index + 1}`;
    place.textContent = `${index + 1}.`;
    name.textContent = player.name;
    score.textContent = `${player.score} pts`;

    item.append(place, name, score);
    podium.appendChild(item);
  });

  otherPlayers.forEach((player, index) => {
    const item = document.createElement("li");
    const rank = document.createElement("span");
    const name = document.createElement("strong");
    const score = document.createElement("span");

    rank.textContent = `${index + 4}.`;
    name.textContent = player.name;
    score.textContent = `${player.score} pts`;

    item.append(rank, name, score);
    restList.appendChild(item);
  });

  displayElements.leaderboard.appendChild(podium);
  if (otherPlayers.length > 0) {
    displayElements.leaderboard.appendChild(restList);
  }
}

function renderDisplay(room) {
  if (!room) {
    return;
  }

  if (room.state === "finished") {
    displayElements.question.textContent = "Leaderboard final";
    displayElements.questionNumber.textContent = `${room.totalQuestions}/${room.totalQuestions}`;
    displayElements.answered.textContent = "--";
    renderLeaderboard(room.leaderboard || []);
    displayElements.leaderboard.classList.remove("hidden");
    return;
  }

  displayElements.leaderboard.classList.add("hidden");

  if (!room.currentQuestion) {
    displayElements.question.textContent = "Aguardando pergunta...";
    displayElements.questionNumber.textContent = "--";
    displayElements.answered.textContent = "--";
    return;
  }

  const totalPlayers = room.leaderboard.length;
  const answeredPlayers = room.leaderboard.filter((player) => player.answeredCurrent).length;

  displayElements.question.textContent = room.currentQuestion.text;
  displayElements.questionNumber.textContent = `${room.questionIndex + 1}/${room.totalQuestions}`;
  displayElements.answered.textContent = `${answeredPlayers}/${totalPlayers}`;
}

async function loadInitialState() {
  if (!displayState.gameCode) {
    displayElements.question.textContent = "Codigo da sala em falta.";
    return;
  }

  const response = await fetch(`/state?gameCode=${encodeURIComponent(displayState.gameCode)}`);
  const data = await response.json();
  renderDisplay(data.room);
}

async function pollDisplayUpdates() {
  while (displayState.gameCode) {
    try {
      const response = await fetch(
        `/updates?gameCode=${encodeURIComponent(displayState.gameCode)}&since=${displayState.lastEventId}`
      );
      const data = await response.json();

      (data.events || []).forEach((event) => {
        displayState.lastEventId = Math.max(displayState.lastEventId, event.id);
        if (event.payload?.room) {
          renderDisplay(event.payload.room);
        }
      });
    } catch (error) {
      await new Promise((resolve) => setTimeout(resolve, 2000));
    }
  }
}

loadInitialState().then(pollDisplayUpdates).catch(() => {
  displayElements.question.textContent = "Nao foi possivel carregar a sala.";
});
