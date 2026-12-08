(function () {
  "use strict";

  const cards = window.GAME_CARDS;
  const defaultSettings = { thinkTime: 15, soundEnabled: true, shuffleCards: false };
  const validThinkTimes = [10, 15, 20, 30];

  const elements = {
    startScreen: document.getElementById("startScreen"),
    gameScreen: document.getElementById("gameScreen"),
    startButton: document.getElementById("startButton"),
    thinkTime: document.getElementById("thinkTime"),
    soundEnabled: document.getElementById("soundEnabled"),
    shuffleCards: document.getElementById("shuffleCards"),
    storageNotice: document.getElementById("storageNotice"),
    gameNotice: document.getElementById("gameNotice"),
    cardCounter: document.getElementById("cardCounter"),
    roundPercent: document.getElementById("roundPercent"),
    roundProgress: document.getElementById("roundProgress"),
    fullscreenButton: document.getElementById("fullscreenButton"),
    truthNote: document.getElementById("truthNote"),
    gameLayout: document.getElementById("gameLayout"),
    socialPost: document.getElementById("socialPost"),
    postAvatar: document.getElementById("postAvatar"),
    postUsername: document.getElementById("postUsername"),
    postTime: document.getElementById("postTime"),
    postImage: document.getElementById("postImage"),
    postVisual: document.getElementById("postVisual"),
    postLikes: document.getElementById("postLikes"),
    postComments: document.getElementById("postComments"),
    postCaption: document.getElementById("postCaption"),
    answerFields: document.getElementById("answerFields"),
    countdownOverlay: document.getElementById("countdownOverlay"),
    countdownText: document.getElementById("countdownText"),
    verdictStamp: document.getElementById("verdictStamp"),
    stagePanel: document.getElementById("stagePanel"),
    endScreen: document.getElementById("endScreen"),
    backButton: document.getElementById("backButton"),
    nextButton: document.getElementById("nextButton"),
    gameFooter: document.querySelector(".game-footer"),
    playAgainButton: document.getElementById("playAgainButton")
  };

  let settings = { ...defaultSettings };
  let currentCards = [];
  let cardIndex = 0;
  let stage = "start";
  let thinkingInterval = null;
  let countdownTimeout = null;
  let countdownToken = 0;
  let thinkingEndsAt = 0;
  let countdownText = "";
  let audioContext = null;
  let gameNoticeTimeout = null;

  function showStorageNotice(message) {
    elements.storageNotice.textContent = message;
    elements.storageNotice.hidden = false;
  }

  function showGameNotice(message) {
    window.clearTimeout(gameNoticeTimeout);
    elements.gameNotice.textContent = message;
    elements.gameNotice.hidden = !message;
    if (message) {
      gameNoticeTimeout = window.setTimeout(function () {
        elements.gameNotice.hidden = true;
      }, 7000);
    }
  }

  function loadSettings() {
    try {
      const saved = window.localStorage.getItem("wahrheitsdetektive-settings");
      if (!saved) return;
      const parsed = JSON.parse(saved);
      if (!parsed || typeof parsed !== "object") {
        throw new Error("Die gespeicherten Einstellungen haben ein ungültiges Format.");
      }

      settings.thinkTime = validThinkTimes.includes(Number(parsed.thinkTime))
        ? Number(parsed.thinkTime)
        : defaultSettings.thinkTime;
      settings.soundEnabled = typeof parsed.soundEnabled === "boolean"
        ? parsed.soundEnabled
        : defaultSettings.soundEnabled;
      settings.shuffleCards = typeof parsed.shuffleCards === "boolean"
        ? parsed.shuffleCards
        : defaultSettings.shuffleCards;
    } catch (error) {
      showStorageNotice("Die Einstellungen konnten nicht geladen werden. Die Standardwerte sind aktiv.");
    }
  }

  function saveSettings() {
    settings.thinkTime = validThinkTimes.includes(Number(elements.thinkTime.value))
      ? Number(elements.thinkTime.value)
      : defaultSettings.thinkTime;
    settings.soundEnabled = elements.soundEnabled.checked;
    settings.shuffleCards = elements.shuffleCards.checked;

    try {
      window.localStorage.setItem("wahrheitsdetektive-settings", JSON.stringify(settings));
      elements.storageNotice.hidden = true;
    } catch (error) {
      showStorageNotice("Die Einstellungen gelten für diese Runde, konnten aber nicht für später gespeichert werden.");
    }
  }

  function escapeHtml(value) {
    return String(value).replace(/[&<>"']/g, function (character) {
      const replacements = {
        "&": "&amp;",
        "<": "&lt;",
        ">": "&gt;",
        "\"": "&quot;",
        "'": "&#39;"
      };
      return replacements[character];
    });
  }

  function cardAtIndex() {
    return currentCards[cardIndex];
  }

  function clearThinkingInterval() {
    if (thinkingInterval !== null) {
      window.clearInterval(thinkingInterval);
      thinkingInterval = null;
    }
  }

  function stopCountdown() {
    countdownToken += 1;
    if (countdownTimeout !== null) {
      window.clearTimeout(countdownTimeout);
      countdownTimeout = null;
    }
  }

  function shuffle(items) {
    for (let index = items.length - 1; index > 0; index -= 1) {
      const otherIndex = Math.floor(Math.random() * (index + 1));
      [items[index], items[otherIndex]] = [items[otherIndex], items[index]];
    }
    return items;
  }

  function startGame() {
    clearThinkingInterval();
    stopCountdown();
    if (!Array.isArray(cards) || cards.length === 0) {
      showStorageNotice("Die Kartendaten fehlen. Bitte prüft, ob cards.js neben index.html liegt.");
      return;
    }

    saveSettings();
    const settingsWarning = elements.storageNotice.hidden ? "" : elements.storageNotice.textContent;
    currentCards = cards.slice();
    if (settings.shuffleCards) shuffle(currentCards);
    cardIndex = 0;
    stage = "prepare";
    countdownText = "";
    elements.startScreen.hidden = true;
    elements.gameScreen.hidden = false;
    elements.endScreen.hidden = true;
    elements.gameLayout.hidden = false;
    elements.gameFooter.hidden = false;
    elements.truthNote.hidden = false;
    elements.gameNotice.hidden = true;
    if (settingsWarning) showGameNotice(settingsWarning);
    if (settings.soundEnabled) activateAudio();
    render();
  }

  function renderProgress() {
    const total = currentCards.length;
    const percent = total ? Math.round(((cardIndex + 1) / total) * 100) : 0;
    elements.cardCounter.textContent = "KARTE " + (cardIndex + 1) + " / " + total;
    elements.roundPercent.textContent = percent + "%";
    elements.roundProgress.style.width = percent + "%";
  }

  function renderCard() {
    const card = cardAtIndex();
    elements.postAvatar.src = card.avatar;
    elements.postAvatar.alt = "Profilbild von " + card.username;
    elements.postUsername.textContent = card.username;
    elements.postTime.textContent = card.time;
    elements.postImage.src = card.image;
    elements.postImage.alt = "Beitragsbild zur Nachricht von " + card.username;
    elements.postLikes.textContent = String(card.likes);
    elements.postComments.textContent = String(card.comments);
    elements.postCaption.innerHTML = "<strong>" + escapeHtml(card.username) + "</strong> " + escapeHtml(card.text);
  }

  function renderAnswerFields() {
    const showAnswer = stage === "info";
    elements.answerFields.hidden = !showAnswer;
    elements.answerFields.parentElement.classList.toggle("fields-hidden", !showAnswer);
    elements.answerFields.querySelectorAll(".answer-field").forEach(function (field) {
      const isCorrect = showAnswer && field.dataset.verdict === cardAtIndex().verdict;
      field.classList.toggle("is-correct", isCorrect);
      field.classList.toggle("is-dimmed", showAnswer && !isCorrect);
    });

    elements.postVisual.classList.toggle("is-revealed", showAnswer);
    elements.verdictStamp.hidden = !showAnswer;
    if (showAnswer) {
      const verdictLabels = { echt: "ECHT", unsicher: "UNSICHER", falsch: "FALSCH" };
      elements.verdictStamp.className = "verdict-stamp verdict-" + cardAtIndex().verdict;
      elements.verdictStamp.textContent = verdictLabels[cardAtIndex().verdict];
    }

    elements.countdownOverlay.hidden = stage !== "countdown";
    if (stage === "countdown") {
      elements.countdownText.textContent = countdownText;
    }
  }

  function renderStagePanel() {
    const card = cardAtIndex();
    if (stage === "prepare") {
      elements.stagePanel.innerHTML =
        '<div class="panel-content">' +
          '<p class="panel-eyebrow">Eure Mission · Karte ' + (cardIndex + 1) + "</p>" +
          "<h2>Was glaubt ihr?</h2>" +
          "<p>Schaut euch den Beitrag genau an. Entscheidet, ob die Nachricht dahinter stimmen kann – nicht, ob das Bild von einer KI ist.</p>" +
        "</div>";
    } else if (stage === "thinking") {
      const total = settings.thinkTime;
      elements.stagePanel.innerHTML =
        '<div class="panel-content">' +
          '<p class="panel-eyebrow">Denkzeit läuft</p>' +
          "<h2>Genau hinschauen!</h2>" +
          "<p>Was ist plausibel? Wer postet das – und was könnte die Person damit wollen?</p>" +
          '<div class="timer-readout"><strong id="remainingSeconds">' + total + '</strong><span>Sekunden</span></div>' +
          '<div class="timer-track" role="progressbar" aria-label="Verbleibende Denkzeit" aria-valuemin="0" aria-valuemax="' + total + '" aria-valuenow="' + total + '"><span id="timerProgress"></span></div>' +
          '<p class="panel-small">Ihr dürft eure Meinung jederzeit ändern. Alle drei Felder sind erlaubt!</p>' +
        "</div>";
      updateTimerDisplay(total * 1000, total * 1000);
    } else if (stage === "countdown") {
      elements.stagePanel.innerHTML =
        '<div class="countdown-panel">' +
          '<p class="panel-eyebrow">Die letzte Entscheidung</p>' +
          "<h2>Fertig gedacht?</h2>" +
          "<p>Gleich geht das Licht an – jetzt ist eure letzte Chance, das Feld zu wechseln.</p>" +
        "</div>";
    } else if (stage === "info") {
      const checks = card.checks.map(function (check) {
        return "<li>" + escapeHtml(check) + "</li>";
      }).join("");
      elements.stagePanel.innerHTML =
        '<div class="panel-content">' +
          '<p class="panel-eyebrow">Der Fakten-Check</p>' +
          "<h2>Was steckt dahinter?</h2>" +
          "<p>" + escapeHtml(card.explanation) + "</p>" +
          '<h3 class="panel-eyebrow">Woran kann man’s festmachen?</h3>' +
          '<ul class="check-list">' + checks + "</ul>" +
        "</div>";
    }
  }

  function updateTimerDisplay(remainingMilliseconds, totalMilliseconds) {
    const seconds = Math.ceil(remainingMilliseconds / 1000);
    const remaining = document.getElementById("remainingSeconds");
    const progress = document.getElementById("timerProgress");
    const progressbar = elements.stagePanel.querySelector('[role="progressbar"]');
    if (remaining) remaining.textContent = String(seconds);
    if (progress) progress.style.transform = "scaleX(" + Math.max(0, remainingMilliseconds / totalMilliseconds) + ")";
    if (progressbar) progressbar.setAttribute("aria-valuenow", String(seconds));
  }

  function updateNextButton() {
    const labels = {
      prepare: "Denkzeit starten",
      thinking: "Countdown starten",
      countdown: "Lösung zeigen",
      info: cardIndex === currentCards.length - 1 ? "Tipps gegen Fake News ansehen" : "Nächste Karte"
    };
    elements.nextButton.innerHTML = escapeHtml(labels[stage] || "Weiter") + ' <kbd>→</kbd>';
    elements.backButton.disabled = false;
  }

  function render() {
    if (stage === "finish") {
      elements.gameLayout.hidden = true;
      elements.endScreen.hidden = false;
      elements.gameFooter.hidden = true;
      elements.truthNote.hidden = true;
      elements.cardCounter.textContent = "RUNDE BEENDET";
      elements.roundPercent.textContent = "100%";
      elements.roundProgress.style.width = "100%";
      return;
    }

    elements.gameLayout.hidden = false;
    elements.endScreen.hidden = true;
    elements.gameFooter.hidden = false;
    elements.truthNote.hidden = false;
    renderProgress();
    renderCard();
    renderAnswerFields();
    renderStagePanel();
    updateNextButton();
  }

  function startThinking() {
    clearThinkingInterval();
    stopCountdown();
    stage = "thinking";
    thinkingEndsAt = Date.now() + settings.thinkTime * 1000;
    render();
    thinkingInterval = window.setInterval(function () {
      const remaining = Math.max(0, thinkingEndsAt - Date.now());
      updateTimerDisplay(remaining, settings.thinkTime * 1000);
      if (remaining <= 0) startCountdown();
    }, 100);
  }

  function activateAudio() {
    if (!settings.soundEnabled) return false;
    const AudioContextConstructor = window.AudioContext || window.webkitAudioContext;
    if (!AudioContextConstructor) {
      showGameNotice("Dieser Browser unterstützt keine Show-Töne. Ihr könnt ohne Ton weiterspielen.");
      return false;
    }
    try {
      if (!audioContext) audioContext = new AudioContextConstructor();
      if (audioContext.state === "suspended") {
        audioContext.resume().catch(function (error) {
          showGameNotice("Der Ton konnte nicht gestartet werden. Prüft die Toneinstellung im Browser.");
        });
      }
      return true;
    } catch (error) {
      showGameNotice("Der Ton konnte nicht gestartet werden. Ihr könnt ohne Ton weiterspielen.");
      return false;
    }
  }

  function playTick(index) {
    if (!settings.soundEnabled || !activateAudio()) return;
    const oscillator = audioContext.createOscillator();
    const gain = audioContext.createGain();
    const now = audioContext.currentTime;
    oscillator.type = "sine";
    oscillator.frequency.setValueAtTime(index === 3 ? 680 : 510 + index * 45, now);
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.exponentialRampToValueAtTime(0.12, now + 0.015);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.19);
    oscillator.connect(gain);
    gain.connect(audioContext.destination);
    oscillator.start(now);
    oscillator.stop(now + 0.2);
  }

  function playGong() {
    if (!settings.soundEnabled || !activateAudio()) return;
    const oscillator = audioContext.createOscillator();
    const gain = audioContext.createGain();
    const now = audioContext.currentTime;
    oscillator.type = "sine";
    oscillator.frequency.setValueAtTime(440, now);
    oscillator.frequency.exponentialRampToValueAtTime(135, now + 1.1);
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.exponentialRampToValueAtTime(0.18, now + 0.035);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 1.2);
    oscillator.connect(gain);
    gain.connect(audioContext.destination);
    oscillator.start(now);
    oscillator.stop(now + 1.25);
  }

  function setCountdownText(text) {
    countdownText = text;
    elements.countdownText.textContent = text;
    elements.countdownText.style.animation = "none";
    void elements.countdownText.offsetWidth;
    elements.countdownText.style.animation = "";
  }

  function startCountdown() {
    clearThinkingInterval();
    stopCountdown();
    stage = "countdown";
    countdownText = "";
    const token = countdownToken;
    const sequence = ["1", "2", "oder 3", "Letzte Chance!", "VORBEI!"];
    render();

    function showStep(index) {
      if (token !== countdownToken || stage !== "countdown") return;
      setCountdownText(sequence[index]);
      if (index === sequence.length - 1) {
        playGong();
        countdownTimeout = window.setTimeout(function () {
          if (token !== countdownToken || stage !== "countdown") return;
          showSolution();
        }, 1150);
        return;
      }

      playTick(index);
      countdownTimeout = window.setTimeout(function () {
        showStep(index + 1);
      }, 820);
    }

    showStep(0);
  }

  function showSolution() {
    clearThinkingInterval();
    stopCountdown();
    stage = "info";
    countdownText = "";
    render();
  }

  function advance() {
    showGameNotice("");
    if (stage === "prepare") {
      startThinking();
    } else if (stage === "thinking") {
      startCountdown();
    } else if (stage === "countdown") {
      showSolution();
    } else if (stage === "info") {
      if (cardIndex < currentCards.length - 1) {
        cardIndex += 1;
        stage = "prepare";
      } else {
        stage = "finish";
      }
      render();
    }
  }

  function goBack() {
    showGameNotice("");
    if (stage === "thinking" || stage === "countdown" || stage === "info") {
      clearThinkingInterval();
      stopCountdown();
      stage = "prepare";
    } else if (stage === "prepare" && cardIndex > 0) {
      cardIndex -= 1;
      stage = "info";
    } else if (stage === "prepare" && cardIndex === 0) {
      clearThinkingInterval();
      stopCountdown();
      stage = "start";
      elements.gameScreen.hidden = true;
      elements.startScreen.hidden = false;
      return;
    } else if (stage === "finish") {
      cardIndex = currentCards.length - 1;
      stage = "info";
    }
    render();
  }

  function toggleFullscreen() {
    const action = document.fullscreenElement
      ? document.exitFullscreen()
      : document.documentElement.requestFullscreen();
    action.then(function () {
      const enabled = Boolean(document.fullscreenElement);
      elements.fullscreenButton.setAttribute("aria-label", enabled ? "Vollbild beenden" : "Vollbild einschalten");
    }).catch(function () {
      showGameNotice("Vollbild ließ sich nicht einschalten. Probiert es bitte noch einmal über die Taste F.");
    });
  }

  function onKeydown(event) {
    const target = event.target;
    if (target instanceof HTMLElement && target.closest("input, select, textarea")) return;

    if (event.key.toLowerCase() === "f" && !event.ctrlKey && !event.metaKey && !event.altKey) {
      event.preventDefault();
      toggleFullscreen();
      return;
    }
    if (stage === "start") return;

    if (event.key === "ArrowLeft") {
      event.preventDefault();
      goBack();
    } else if (event.key === "ArrowRight" || event.key === "Enter" || event.code === "Space") {
      if (stage === "finish") return;
      event.preventDefault();
      advance();
    }
  }

  function initialize() {
    loadSettings();
    elements.thinkTime.value = String(settings.thinkTime);
    elements.soundEnabled.checked = settings.soundEnabled;
    elements.shuffleCards.checked = settings.shuffleCards;

    elements.startButton.addEventListener("click", startGame);
    elements.nextButton.addEventListener("click", advance);
    elements.backButton.addEventListener("click", goBack);
    elements.fullscreenButton.addEventListener("click", toggleFullscreen);
    elements.playAgainButton.addEventListener("click", startGame);
    elements.thinkTime.addEventListener("change", saveSettings);
    elements.soundEnabled.addEventListener("change", function () {
      saveSettings();
      if (settings.soundEnabled && stage !== "start") activateAudio();
    });
    elements.shuffleCards.addEventListener("change", saveSettings);
    document.addEventListener("keydown", onKeydown);
    document.addEventListener("fullscreenchange", function () {
      const enabled = Boolean(document.fullscreenElement);
      elements.fullscreenButton.setAttribute("aria-label", enabled ? "Vollbild beenden" : "Vollbild einschalten");
    });
  }

  initialize();
}());
