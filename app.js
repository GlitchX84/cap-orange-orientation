"use strict";

(() => {
  const ORANGE = [44.1378, 4.8084];
  const COURSE_KEY = "cap-orange-course-v1";
  const COURSE_REVISION_KEY = "cap-orange-course-revision";
  const COURSE_REVISION = 2;
  const PROGRESS_PREFIX = "cap-orange-progress-v1:";
  const initialCourse = [
    {
      id: "theatre",
      title: "Le théâtre antique",
      question: "Depuis quelle année le théâtre antique d’Orange est-il inscrit au patrimoine mondial de l’UNESCO ?",
      answers: ["1975", "1981", "1994", "2007"],
      correct: 2,
      lat: 44.13605,
      lng: 4.80854,
      radius: 65,
    },
    {
      id: "cathedral",
      title: "La cathédrale Notre-Dame",
      question: "Quel est le nom complet de la cathédrale d’Orange ?",
      answers: ["Saint-Florent", "Notre-Dame-de-Nazareth", "Saint-Eutrope", "Saint-Ruf"],
      correct: 1,
      lat: 44.13778,
      lng: 4.80719,
      radius: 55,
    },
    {
      id: "raimbaut-statue",
      title: "La statue de Raimbaut d’Orange",
      question: "Quel art pratiquait Raimbaut d’Orange au Moyen Âge ?",
      answers: ["La poésie des troubadours", "La peinture de fresques", "La sculpture sur pierre", "La musique d’orgue"],
      correct: 0,
      lat: 44.13703,
      lng: 4.80673,
      radius: 45,
    },
    {
      id: "mairie",
      title: "La mairie d’Orange",
      question: "Quel acte officiel peut-on notamment célébrer à la mairie ?",
      answers: ["Un mariage civil", "Un baptême religieux", "Une remise de diplôme", "Une cérémonie militaire"],
      correct: 0,
      lat: 44.13720,
      lng: 4.80900,
      radius: 45,
    },
    {
      id: "museum",
      title: "Le musée d’Art et d’Histoire",
      question: "Quelle civilisation est particulièrement présente dans les collections du musée d’Orange ?",
      answers: ["La civilisation romaine", "La civilisation viking", "La civilisation aztèque", "La civilisation japonaise"],
      correct: 0,
      lat: 44.13593,
      lng: 4.80702,
      radius: 45,
    },
    {
      id: "saint-florent-church",
      title: "L’église Saint-Florent",
      question: "À quel saint l’église Saint-Florent d’Orange est-elle dédiée ?",
      answers: ["Saint Florent", "Saint Eutrope", "Saint Ruf", "Saint Vincent"],
      correct: 0,
      lat: 44.13845,
      lng: 4.80955,
      radius: 45,
    },
    {
      id: "saint-eutrope",
      title: "La colline Saint-Eutrope",
      question: "Quel monument antique domine la ville depuis la colline Saint-Eutrope ?",
      answers: ["Le théâtre antique", "L’arc de triomphe", "Les arènes", "Un aqueduc"],
      correct: 0,
      lat: 44.13459,
      lng: 4.81163,
      radius: 75,
    },
    {
      id: "arc",
      title: "L’arc de triomphe",
      question: "À quelle époque l’arc de triomphe d’Orange a-t-il été érigé ?",
      answers: ["À l’époque romaine", "Au Moyen Âge", "À la Renaissance", "Au XIXe siècle"],
      correct: 0,
      lat: 44.14071,
      lng: 4.81204,
      radius: 65,
    },
  ];

  const $ = (selector) => document.querySelector(selector);
  if (!window.L) return;
  const map = L.map("map", { zoomControl: false }).setView(ORANGE, 16);
  L.tileLayer("https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png", {
    maxZoom: 19,
    attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors',
  }).addTo(map);
  L.control.zoom({ position: "bottomleft" }).addTo(map);

  let course = loadCourse();
  let mode = "student";
  let progress = loadProgress("");
  let editingId = null;
  let pendingCoordinates = null;
  let awaitingPlacement = false;
  let activeQuestion = null;
  let selectedAnswer = null;
  let questionAnswered = false;
  let testMode = false;
  let savedProgress = null;
  let userMarker = null;
  let userAccuracyCircle = null;
  let locationWatchId = null;
  let trackingActive = false;
  let hasLocationFix = false;
  let backendTeamJoined = false;
  let backendSyncTimer = null;
  let courseStartedAt = null;
  let courseFinishedAt = null;
  let distanceMetersTotal = 0;
  let lastTrackedPosition = null;
  let answerResults = [];
  let finalScreenShown = false;
  let toastTimer;
  const markers = new Map();
  const courseLine = L.polyline([], { color: "#e77742", weight: 2, opacity: 0.7, dashArray: "5 7" }).addTo(map);
  const checkpointDialog = $("#checkpoint-dialog");
  const questionDialog = $("#question-dialog");
  const checkpointForm = $("#checkpoint-form");
  const teamInput = $("#team-name");
  const courseCodeInput = $("#course-code");
  const teamNumberInput = $("#team-number");
  const teamStorageKey = `${PROGRESS_PREFIX}team-name`;

  function loadCourse() {
    try {
      const saved = localStorage.getItem(COURSE_KEY);
      if (!saved) {
        localStorage.setItem(COURSE_REVISION_KEY, String(COURSE_REVISION));
        return structuredClone(initialCourse);
      }
      const parsed = JSON.parse(saved);
      if (!validateCourse(parsed)) return structuredClone(initialCourse);
      if (Number(localStorage.getItem(COURSE_REVISION_KEY) || 1) < COURSE_REVISION) {
        const previousCathedralQuestions = [
          "Quel nom latin était donné à l’ancienne cité romaine d’Orange ?",
          "Quelle couleur reconnaît-on sur la façade de la cathédrale ?",
        ];
        let changed = false;
        for (const point of initialCourse) {
          const existing = parsed.find((savedPoint) => savedPoint.id === point.id);
          if (!existing) {
            parsed.push(structuredClone(point));
            changed = true;
          } else if (point.id === "cathedral" && previousCathedralQuestions.includes(existing.question)) {
            existing.question = point.question;
            existing.answers = [...point.answers];
            existing.correct = point.correct;
            changed = true;
          }
        }
        localStorage.setItem(COURSE_REVISION_KEY, String(COURSE_REVISION));
        if (changed) localStorage.setItem(COURSE_KEY, JSON.stringify(parsed));
      }
      return parsed;
    } catch (error) {
      console.warn("Impossible de charger le parcours sauvegardé.", error);
      return structuredClone(initialCourse);
    }
  }

  function validateCourse(value) {
    return Array.isArray(value) && value.every((point) =>
      point && typeof point.id === "string" && typeof point.title === "string" &&
      typeof point.question === "string" && Array.isArray(point.answers) &&
      point.answers.length === 4 && Number.isInteger(point.correct) &&
      point.correct >= 0 && point.correct < 4 &&
      Number.isFinite(point.lat) && Number.isFinite(point.lng) &&
      Number.isFinite(point.radius) && point.radius >= 15 && point.radius <= 200
    );
  }

  function saveCourse() {
    localStorage.setItem(COURSE_KEY, JSON.stringify(course));
    localStorage.setItem(COURSE_REVISION_KEY, String(COURSE_REVISION));
  }

  function currentTeam() {
    return teamInput.value.trim();
  }

  function loadProgress(team) {
    if (!team) return [];
    try {
      const saved = JSON.parse(localStorage.getItem(`${PROGRESS_PREFIX}${team.toLowerCase()}`) || "[]");
      return Array.isArray(saved) ? saved.filter((id) => typeof id === "string") : [];
    } catch (error) {
      console.warn("Impossible de charger la progression de l’équipe.", error);
      return [];
    }
  }

  function saveProgress() {
    const team = currentTeam();
    if (team) localStorage.setItem(`${PROGRESS_PREFIX}${team.toLowerCase()}`, JSON.stringify(progress));
    if (backendTeamJoined && window.CapOrangeBackend) {
      window.CapOrangeBackend.saveProgress(progress, answerResults).catch((error) => {
        console.warn("Progression distante non enregistrée.", error);
      });
    }
  }

  function formatDuration(milliseconds) {
    const totalSeconds = Math.max(0, Math.floor(milliseconds / 1000));
    const hours = Math.floor(totalSeconds / 3600);
    const minutes = Math.floor((totalSeconds % 3600) / 60);
    const seconds = totalSeconds % 60;
    return hours > 0
      ? `${String(hours).padStart(2, "0")}:${String(minutes).padStart(2, "0")}:${String(seconds).padStart(2, "0")}`
      : `${String(minutes).padStart(2, "0")}:${String(seconds).padStart(2, "0")}`;
  }

  function getAnswerStorageKey() {
    const name = currentTeam();
    return name ? `${PROGRESS_PREFIX}${name.toLowerCase()}:answers` : null;
  }

  function loadAnswerResults() {
    const key = getAnswerStorageKey();
    if (!key) return [];
    try {
      const saved = JSON.parse(localStorage.getItem(key) || "[]");
      return Array.isArray(saved) ? saved : [];
    } catch (error) {
      console.warn("Impossible de charger les réponses.", error);
      return [];
    }
  }

  function saveAnswerResults() {
    const key = getAnswerStorageKey();
    if (key) localStorage.setItem(key, JSON.stringify(answerResults));
  }

  function calculateDistanceBetween(a, b) {
    const radians = (degrees) => degrees * Math.PI / 180;
    const dLat = radians(b[0] - a[0]);
    const dLng = radians(b[1] - a[1]);
    const value = Math.sin(dLat / 2) ** 2 +
      Math.cos(radians(a[0])) * Math.cos(radians(b[0])) * Math.sin(dLng / 2) ** 2;
    return 6371000 * 2 * Math.atan2(Math.sqrt(value), Math.sqrt(1 - value));
  }

  function openFinishScreen() {
    if (testMode || finalScreenShown) return;
    courseFinishedAt = Date.now();
    if (!courseStartedAt) courseStartedAt = courseFinishedAt - 1;
    const elapsed = courseFinishedAt - courseStartedAt;
    const goodCount = answerResults.filter((result) => result.correct).length;
    const badCount = answerResults.filter((result) => !result.correct).length;
    const distanceKm = distanceMetersTotal / 1000;
    const speed = elapsed > 0 ? (distanceKm / (elapsed / 3600000)) : 0;
    const teamName = currentTeam() || "Votre équipe";

    $("#finish-title").textContent = `Bravo, ${teamName} !`;
    $("#finish-subtitle").textContent = "Vous avez relevé toutes les épreuves.";
    $("#finish-time").textContent = formatDuration(elapsed);
    $("#finish-distance").textContent = `${distanceKm.toFixed(2).replace(".", ",")} km`;
    $("#finish-speed").textContent = `${speed.toFixed(1).replace(".", ",")} km/h`;
    $("#finish-good").textContent = String(goodCount);
    $("#finish-bad").textContent = String(badCount);
    $("#finish-attempt-count").textContent = `${answerResults.length} TENTATIVE${answerResults.length > 1 ? "S" : ""}`;

    const responseList = $("#finish-response-list");
    responseList.innerHTML = "";
    const uniqueResults = [];
    const bestByCheckpoint = new Map();
    answerResults.forEach((result) => {
      const previous = bestByCheckpoint.get(result.checkpointId);
      if (!previous || result.correct || (!previous.correct && result.correct)) {
        bestByCheckpoint.set(result.checkpointId, result);
      }
    });
    course.forEach((point) => {
      const result = bestByCheckpoint.get(point.id);
      if (result) uniqueResults.push({ point, result });
    });

    uniqueResults.forEach(({ point, result }, index) => {
      const row = document.createElement("div");
      row.className = `response-row ${result.correct ? "is-good" : "is-bad"}`;
      row.innerHTML = `
        <span class="response-status">${result.correct ? "✓" : "×"}</span>
        <span class="response-copy"><strong>${escapeHtml(point.title)}</strong><span>${escapeHtml(result.selectedAnswer || "Sans réponse")}</span></span>
        <span class="response-result">${result.correct ? "BONNE RÉPONSE" : `Réponse : ${escapeHtml(result.correctAnswer)}`}</span>
      `;
      responseList.append(row);
    });

    if (!answerResults.length) {
      responseList.innerHTML = '<div class="response-row"><span class="response-status">—</span><span class="response-copy"><strong>Aucune réponse enregistrée</strong><span>Le parcours a été terminé en mode test ou sans tentatives</span></span></div>';
    }

    localStorage.setItem(`${PROGRESS_PREFIX}final:${teamName.toLowerCase()}`, JSON.stringify({
      teamName,
      elapsed,
      distanceMeters: Math.round(distanceMetersTotal),
      speedKmh: speed,
      answerResults,
      finishedAt: new Date().toISOString(),
    }));

    if (backendTeamJoined && window.CapOrangeBackend) {
      window.CapOrangeBackend.saveFinalStats({
        startedAt: new Date(courseStartedAt).toISOString(),
        finishedAt: new Date(courseFinishedAt).toISOString(),
        distanceMeters: Math.round(distanceMetersTotal),
        speedKmh: speed,
        answerResults,
      }).catch((error) => console.warn("Résultats finaux non enregistrés.", error));
    }

    finalScreenShown = true;
    const dialog = $("#finish-dialog");
    if (!dialog.open) dialog.showModal();
  }

  function completedCount() {
    let count = 0;
    while (count < course.length && progress.includes(course[count].id)) count += 1;
    return count;
  }

  function showToast(message) {
    const toast = $("#map-toast");
    toast.textContent = message;
    toast.classList.remove("hidden");
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => toast.classList.add("hidden"), 3500);
    $("#live-region").textContent = message;
  }

  function escapeHtml(text) {
    return String(text).replace(/[&<>"']/g, (char) => ({
      "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;",
    })[char]);
  }

  function checkpointStatus(index) {
    const completed = completedCount();
    if (index < completed) return "complete";
    return index === completed ? "active" : "locked";
  }

  function renderLists() {
    const studentList = $("#checkpoint-list");
    const teacherList = $("#teacher-checkpoint-list");
    studentList.innerHTML = "";
    teacherList.innerHTML = "";

    course.forEach((point, index) => {
      const status = checkpointStatus(index);
      const studentItem = document.createElement("li");
      studentItem.className = `checkpoint-item is-${status}`;
      studentItem.tabIndex = status === "locked" ? -1 : 0;
      studentItem.setAttribute("aria-label", `${index + 1}. ${point.title}, ${status === "locked" ? "verrouillée" : status === "complete" ? "terminée" : "disponible"}`);
      const stateLabel = status === "complete" ? "Terminée" : status === "locked" ? "Verrouillée" : "À découvrir";
      studentItem.innerHTML = `<span class="checkpoint-number">${status === "complete" ? "✓" : String(index + 1).padStart(2, "0")}</span><span class="checkpoint-copy"><span class="checkpoint-name">${escapeHtml(point.title)}</span><span class="checkpoint-sub">${status === "complete" ? "Réponse validée" : status === "locked" ? "Réponds à l’étape précédente" : `Balise ${String(index + 1).padStart(2, "0")}`}</span></span><span class="checkpoint-state">${stateLabel}</span>`;
      if (status !== "locked") {
        studentItem.addEventListener("click", () => tryOpenCheckpoint(point.id));
        studentItem.addEventListener("keydown", (event) => {
          if (event.key === "Enter" || event.key === " ") {
            event.preventDefault();
            tryOpenCheckpoint(point.id);
          }
        });
      }
      studentList.append(studentItem);

      const teacherItem = document.createElement("li");
      teacherItem.className = "checkpoint-item";
      teacherItem.innerHTML = `<span class="checkpoint-number">${String(index + 1).padStart(2, "0")}</span><span class="checkpoint-copy"><span class="checkpoint-name">${escapeHtml(point.title)}</span><span class="checkpoint-sub">${point.radius} m de rayon · question à choix multiple</span></span><span class="checkpoint-state"><button class="text-action test-point" type="button" aria-label="Tester ${escapeHtml(point.title)}" title="Simuler une présence à cette balise">Tester ici</button><button class="text-action edit-point" type="button">Modifier</button><button class="text-action delete-point" type="button">Supprimer</button></span>`;
      teacherItem.querySelector(".test-point").addEventListener("click", () => startTest(point.id));
      teacherItem.querySelector(".edit-point").addEventListener("click", () => openEditor(point));
      teacherItem.querySelector(".delete-point").addEventListener("click", () => deleteCheckpoint(point.id));
      teacherList.append(teacherItem);
    });

    const completed = completedCount();
    const count = `${String(completed).padStart(2, "0")} / ${String(course.length).padStart(2, "0")}`;
    $("#progress-count").textContent = count;
    $("#progress-fill").style.width = `${course.length ? (completed / course.length) * 100 : 0}%`;
    $("#checkpoint-total").textContent = `${String(course.length).padStart(2, "0")} ÉTAPES`;
    $("#teacher-checkpoint-total").textContent = `${String(course.length).padStart(2, "0")} ÉTAPES`;
    renderMarkers();
  }

  function markerIcon(index, state, preview = false) {
    const classes = ["custom-marker", state === "locked" ? "is-locked" : "", state === "complete" ? "is-complete" : "", preview ? "is-preview" : ""].filter(Boolean).join(" ");
    const label = state === "complete" ? "✓" : String(index + 1).padStart(2, "0");
    return L.divIcon({
      className: "",
      html: `<div class="${classes}"><div class="custom-marker-pin"><span>${label}</span></div></div>`,
      iconSize: [34, 42],
      iconAnchor: [17, 38],
    });
  }

  function renderMarkers() {
    for (const marker of markers.values()) map.removeLayer(marker);
    markers.clear();
    const visiblePoints = mode === "teacher" ? course : course.slice(0, Math.min(completedCount() + 1, course.length));
    const linePoints = [];
    course.forEach((point, index) => {
      if (mode === "teacher" || index <= completedCount()) {
        linePoints.push([point.lat, point.lng]);
      }
      if (!visiblePoints.includes(point)) return;
      const status = mode === "teacher" ? "active" : checkpointStatus(index);
      const marker = L.marker([point.lat, point.lng], {
        icon: markerIcon(index, status),
        keyboard: true,
        title: point.title,
        draggable: mode === "teacher",
      }).addTo(map);
      if (mode === "teacher") {
        marker.bindTooltip(`${String(index + 1).padStart(2, "0")} · ${escapeHtml(point.title)} · glisser pour déplacer`, { direction: "top", offset: [0, -25] });
        marker.on("click", () => openEditor(point));
        marker.on("dragend", () => {
          const position = marker.getLatLng();
          course = course.map((item) => item.id === point.id
            ? { ...item, lat: position.lat, lng: position.lng }
            : item);
          saveCourse();
          renderLists();
          showToast("Emplacement de la balise mis à jour.");
        });
      } else {
        marker.on("click", () => tryOpenCheckpoint(point.id));
      }
      markers.set(point.id, marker);
    });
    courseLine.setLatLngs(linePoints);
  }

  function setMode(nextMode) {
    mode = nextMode;
    $("#student-mode").classList.toggle("active", mode === "student");
    $("#teacher-mode").classList.toggle("active", mode === "teacher");
    $("#student-panel").classList.toggle("hidden", mode !== "student");
    $("#teacher-panel").classList.toggle("hidden", mode !== "teacher");
    $(".map-legend span:nth-child(2)").textContent = mode === "teacher" ? "Balises à modifier" : "Votre parcours";
    renderMarkers();
    setTimeout(() => map.invalidateSize(), 50);
  }

  function openEditor(point = null) {
    editingId = point?.id ?? null;
    pendingCoordinates = point ? { lat: point.lat, lng: point.lng } : null;
    $("#modal-title").textContent = point ? "Modifier la balise" : "Créer une étape";
    $("#save-checkpoint").textContent = point ? "Enregistrer les modifications" : "Enregistrer la balise";
    $("#point-title").value = point?.title ?? "";
    $("#point-question").value = point?.question ?? "";
    $("#point-radius").value = point?.radius ?? 50;
    document.querySelectorAll(".answer-input").forEach((input, index) => {
      input.value = point?.answers[index] ?? "";
    });
    const correct = point?.correct ?? 0;
    const correctInput = document.querySelector(`input[name="correct-answer"][value="${correct}"]`);
    if (correctInput) correctInput.checked = true;
    updateCoordinateStatus();
    checkpointDialog.showModal();
  }

  function updateCoordinateStatus() {
    const output = $("#coordinate-status");
    output.textContent = pendingCoordinates
      ? `Point placé · ${pendingCoordinates.lat.toFixed(5)}, ${pendingCoordinates.lng.toFixed(5)}`
      : "Cliquez sur la carte pour placer le point";
  }

  function deleteCheckpoint(id) {
    const point = course.find((item) => item.id === id);
    if (!point || !window.confirm(`Supprimer « ${point.title} » et sa question ?`)) return;
    course = course.filter((item) => item.id !== id);
    progress = progress.filter((completedId) => completedId !== id);
    saveCourse();
    saveProgress();
    renderLists();
    showToast("Balise supprimée.");
  }

  function distanceMeters(aLat, aLng, bLat, bLng) {
    const radians = (degrees) => degrees * Math.PI / 180;
    const dLat = radians(bLat - aLat);
    const dLng = radians(bLng - aLng);
    const a = Math.sin(dLat / 2) ** 2 +
      Math.cos(radians(aLat)) * Math.cos(radians(bLat)) * Math.sin(dLng / 2) ** 2;
    return 6371000 * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  }

  function tryOpenCheckpoint(id) {
    if (mode !== "student") return;
    const index = course.findIndex((point) => point.id === id);
    if (index < 0) return;
    const completed = completedCount();
    if (index < completed) {
      showToast("Cette balise est déjà validée. Continue vers la suivante !");
      return;
    }
    if (index > completed) {
      showToast("Termine d’abord l’étape précédente pour débloquer cette balise.");
      return;
    }
    if (!currentTeam()) {
      teamInput.focus();
      showToast("Saisis le nom de ton équipe avant de commencer.");
      return;
    }
    if (!navigator.geolocation) {
      showToast("La géolocalisation n’est pas disponible sur cet appareil.");
      return;
    }
    showToast("Vérification de ta position… Autorise la localisation si ton navigateur le demande.");
    navigator.geolocation.getCurrentPosition(
      (position) => {
        const point = course[index];
        const accuracy = position.coords.accuracy;
        const distance = distanceMeters(position.coords.latitude, position.coords.longitude, point.lat, point.lng);
        if (accuracy > Math.max(100, point.radius * 2)) {
          showToast(`Position trop imprécise (±${Math.round(accuracy)} m). Réessaie dehors ou vérifie les réglages GPS.`);
          return;
        }
        if (distance > point.radius + accuracy * 0.25) {
          showToast(`Tu es encore à environ ${Math.max(1, Math.round(distance))} m de la balise. Rapproche-toi !`);
          return;
        }
        openQuestion(point, index);
      },
      (error) => {
        const messages = {
          1: "Autorise la localisation dans ton navigateur pour valider la balise.",
          2: "Position indisponible. Vérifie le GPS ou la connexion et réessaie.",
          3: "La demande de localisation a expiré. Réessaie.",
        };
        showToast(messages[error.code] || "Impossible de vérifier la position. Réessaie.");
      },
      { enableHighAccuracy: true, timeout: 15000, maximumAge: 0 },
    );
  }

  function openQuestion(point, index) {
    activeQuestion = point;
    selectedAnswer = null;
    questionAnswered = false;
    $("#question-step").textContent = `ÉTAPE ${String(index + 1).padStart(2, "0")}`;
    $("#student-question-title").textContent = "Une question pour toi.";
    $("#student-question-place").textContent = point.title;
    $("#student-question-copy").textContent = point.question;
    $("#answer-feedback").textContent = "";
    $("#answer-feedback").className = "answer-feedback";
    $("#simulation-banner").classList.toggle("hidden", !testMode);
    $("#submit-answer").disabled = false;
    $("#submit-answer").innerHTML = 'Valider ma réponse <span>→</span>';
    $("#student-answers").innerHTML = "";
    point.answers.forEach((answer, answerIndex) => {
      const label = document.createElement("label");
      label.className = "student-answer";
      label.innerHTML = `<input type="radio" name="student-answer" value="${answerIndex}" /><span>${escapeHtml(answer)}</span>`;
      label.querySelector("input").addEventListener("change", () => {
        selectedAnswer = answerIndex;
        $("#answer-feedback").textContent = "";
      });
      $("#student-answers").append(label);
    });
    if (!questionDialog.open) questionDialog.showModal();
  }

  function startTest(id) {
    const index = course.findIndex((point) => point.id === id);
    if (index < 0) return;
    savedProgress = [...progress];
    testMode = true;
    progress = course.slice(0, index).map((point) => point.id);
    renderLists();
    openQuestion(course[index], index);
    showToast("Test GPS : la position est simulée, aucune progression ne sera enregistrée.");
  }

  function finishTest() {
    if (!testMode) return;
    testMode = false;
    progress = savedProgress || [];
    savedProgress = null;
    renderLists();
  }

  function answerQuestion(event) {
    event.preventDefault();
    if (!activeQuestion) return;
    if (questionAnswered) {
      questionAnswered = false;
      const next = course[completedCount()];
      if (testMode && next) {
        openQuestion(next, completedCount());
        return;
      }
      if (testMode) finishTest();
      if (next) {
        questionDialog.close();
        map.flyTo([next.lat, next.lng], Math.max(map.getZoom(), 16), { duration: 0.8 });
        showToast("Étape validée ! La prochaine balise est débloquée.");
      } else {
        openFinishScreen();
        questionDialog.close();
      }
      return;
    }
    const feedback = $("#answer-feedback");
    if (selectedAnswer === null) {
      feedback.className = "answer-feedback";
      feedback.textContent = "Choisis une réponse avant de valider.";
      return;
    }
    if (selectedAnswer !== activeQuestion.correct) {
      if (!testMode) {
        answerResults.push({
          checkpointId: activeQuestion.id,
          title: activeQuestion.title,
          correct: false,
          selectedAnswer: activeQuestion.answers[selectedAnswer],
          correctAnswer: activeQuestion.answers[activeQuestion.correct],
          at: new Date().toISOString(),
        });
        saveAnswerResults();
        saveProgress();
      }
      feedback.className = "answer-feedback";
      feedback.textContent = "Pas tout à fait… Observe bien autour de toi et réessaie.";
      return;
    }
    if (!testMode) {
      answerResults.push({
        checkpointId: activeQuestion.id,
        title: activeQuestion.title,
        correct: true,
        selectedAnswer: activeQuestion.answers[selectedAnswer],
        correctAnswer: activeQuestion.answers[activeQuestion.correct],
        at: new Date().toISOString(),
      });
      saveAnswerResults();
    }
    if (!progress.includes(activeQuestion.id)) progress.push(activeQuestion.id);
    if (!testMode) saveProgress();
    renderLists();
    feedback.className = "answer-feedback correct";
    feedback.textContent = "Bonne réponse ! La prochaine balise est débloquée.";
    questionAnswered = true;
    $("#submit-answer").innerHTML = "Continuer <span>→</span>";
  }

  $("#student-mode").addEventListener("click", () => setMode("student"));
  $("#teacher-mode").addEventListener("click", () => setMode("teacher"));
  $("#add-checkpoint").addEventListener("click", () => {
    awaitingPlacement = true;
    pendingCoordinates = null;
    showToast("Cliquez sur la carte pour choisir l’emplacement de la nouvelle balise.");
  });
  map.on("click", (event) => {
    if (mode !== "teacher") return;
    pendingCoordinates = { lat: event.latlng.lat, lng: event.latlng.lng };
    if (!awaitingPlacement) {
      showToast("Emplacement sélectionné. Cliquez sur « Ajouter une balise » pour créer une étape ici.");
      return;
    }
    awaitingPlacement = false;
    editingId = null;
    openEditor();
  });

  checkpointForm.addEventListener("submit", (event) => {
    event.preventDefault();
    const title = $("#point-title").value.trim();
    const question = $("#point-question").value.trim();
    const answers = [...document.querySelectorAll(".answer-input")].map((input) => input.value.trim());
    const radius = Number($("#point-radius").value);
    const correct = Number(document.querySelector('input[name="correct-answer"]:checked')?.value);
    if (!title || !question || answers.some((answer) => !answer)) {
      showToast("Complétez le nom, la question et les quatre réponses.");
      return;
    }
    if (!Number.isFinite(radius) || radius < 15 || radius > 200) {
      showToast("Le rayon doit être compris entre 15 et 200 mètres.");
      return;
    }
    const existing = editingId ? course.find((point) => point.id === editingId) : null;
    const coords = pendingCoordinates || (existing ? { lat: existing.lat, lng: existing.lng } : null);
    if (!coords) {
      showToast("Cliquez sur la carte pour choisir l’emplacement de la balise.");
      return;
    }
    const point = {
      id: editingId || `point-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
      title,
      question,
      answers,
      correct,
      lat: coords.lat,
      lng: coords.lng,
      radius,
    };
    if (editingId) {
      course = course.map((item) => item.id === editingId ? point : item);
    } else {
      course.push(point);
    }
    saveCourse();
    renderLists();
    checkpointDialog.close();
    map.flyTo([point.lat, point.lng], Math.max(map.getZoom(), 16), { duration: 0.6 });
    showToast(editingId ? "Balise mise à jour." : "Balise ajoutée au parcours.");
    editingId = null;
    pendingCoordinates = null;
  });

  $(".close-modal").addEventListener("click", () => checkpointDialog.close());
  $(".cancel-modal").addEventListener("click", () => checkpointDialog.close());
  $(".close-question").addEventListener("click", () => {
    finishTest();
    questionDialog.close();
  });
  questionDialog.addEventListener("close", finishTest);
  $("#question-form").addEventListener("submit", answerQuestion);
  $("#finish-close").addEventListener("click", () => {
    $("#finish-dialog").close();
  });
  $("#export-course").addEventListener("click", () => {
    const file = new Blob([JSON.stringify({ version: 1, city: "Orange, Vaucluse", checkpoints: course }, null, 2)], { type: "application/json" });
    const link = document.createElement("a");
    link.href = URL.createObjectURL(file);
    link.download = "parcours-cap-orange.json";
    link.click();
    URL.revokeObjectURL(link.href);
    showToast("Fichier du parcours téléchargé.");
  });
  $("#import-course").addEventListener("click", () => $("#import-file").click());
  $("#import-file").addEventListener("change", async (event) => {
    const [file] = event.target.files;
    if (!file) return;
    try {
      const content = JSON.parse(await file.text());
      const imported = Array.isArray(content) ? content : content.checkpoints;
      if (!validateCourse(imported)) throw new Error("Format invalide");
      course = imported;
      progress = [];
      saveCourse();
      saveProgress();
      renderLists();
      if (course[0]) map.fitBounds(course.map((point) => [point.lat, point.lng]), { padding: [50, 50], maxZoom: 17 });
      showToast("Parcours importé. La progression a été réinitialisée.");
    } catch {
      showToast("Fichier invalide : vérifiez qu’il s’agit d’un export Cap Orange.");
    } finally {
      event.target.value = "";
    }
  });

  teamInput.value = localStorage.getItem(teamStorageKey) || "";
  progress = loadProgress(teamInput.value.trim());
  answerResults = loadAnswerResults();
  courseCodeInput.value = localStorage.getItem(`${PROGRESS_PREFIX}course-code`) || "ORANGE84";
  teamNumberInput.value = localStorage.getItem(`${PROGRESS_PREFIX}team-number`) || "1";

  async function syncBackendTeam() {
    if (!window.CapOrangeBackend) return;
    if (!window.CapOrangeBackend.init()) {
      showToast("La synchronisation Supabase n’est pas disponible.");
      return;
    }
    const name = teamInput.value.trim();
    const code = courseCodeInput.value.trim();
    const number = teamNumberInput.value;
    if (!name) return;
    try {
      const session = await window.CapOrangeBackend.join(code, name, number);
      course = session.route;
      progress = session.completed || [];
      answerResults = session.team.answer_results || loadAnswerResults();
      distanceMetersTotal = Number(session.team.distance_meters || 0);
      if (session.team.started_at) courseStartedAt = new Date(session.team.started_at).getTime();
      if (!courseStartedAt) courseStartedAt = Date.now();
      backendTeamJoined = true;
      localStorage.setItem(teamStorageKey, name);
      localStorage.setItem(`${PROGRESS_PREFIX}course-code`, code.toUpperCase());
      localStorage.setItem(`${PROGRESS_PREFIX}team-number`, String(number));
      renderLists();
      if (course.length > 0) {
        map.fitBounds(course.map((point) => [point.lat, point.lng]), {
          padding: [70, 70],
          maxZoom: 16,
        });
      }
      showToast(`Équipe ${number} connectée : parcours personnalisé chargé.`);
    } catch (error) {
      backendTeamJoined = false;
      console.warn("Connexion de l’équipe impossible.", error);
      showToast(error.message || "Impossible de rejoindre la course.");
    }
  }

  function scheduleBackendSync() {
    clearTimeout(backendSyncTimer);
    backendSyncTimer = setTimeout(syncBackendTeam, 700);
  }

  teamInput.addEventListener("input", () => {
    localStorage.setItem(teamStorageKey, teamInput.value.trim());
    progress = loadProgress(teamInput.value.trim());
    renderLists();
    scheduleBackendSync();
  });
  courseCodeInput.addEventListener("input", scheduleBackendSync);
  teamNumberInput.addEventListener("change", scheduleBackendSync);

  if (teamInput.value.trim()) {
    scheduleBackendSync();
  }

  function setTrackingButton(active) {
    const button = $("#locate-me");
    const label = active ? "Arrêter le suivi GPS" : "Démarrer le suivi GPS";
    button.classList.toggle("is-tracking", active);
    button.setAttribute("aria-pressed", String(active));
    button.setAttribute("aria-label", label);
    button.title = label;
  }

  function stopLocationTracking() {
    trackingActive = false;
    if (locationWatchId !== null) navigator.geolocation.clearWatch(locationWatchId);
    locationWatchId = null;
    setTrackingButton(false);
    $("#location-status").classList.add("hidden");
    if (userMarker) map.removeLayer(userMarker);
    if (userAccuracyCircle) map.removeLayer(userAccuracyCircle);
    userMarker = null;
    userAccuracyCircle = null;
  }

  function startLocationTracking() {
    if (!navigator.geolocation) {
      showToast("La géolocalisation n’est pas disponible sur cet appareil.");
      return;
    }
    trackingActive = true;
    hasLocationFix = false;
    setTrackingButton(true);
    $("#location-status-text").textContent = "Recherche du GPS…";
    $("#location-status").classList.remove("hidden");
    locationWatchId = navigator.geolocation.watchPosition((position) => {
      if (!trackingActive) return;
      const location = [position.coords.latitude, position.coords.longitude];
      const accuracy = position.coords.accuracy;
      if (!Number.isFinite(location[0]) || !Number.isFinite(location[1]) || !Number.isFinite(accuracy)) {
        showToast("Le GPS a renvoyé une position invalide. Réessaie.");
        return;
      }
      if (!courseStartedAt && !testMode) courseStartedAt = Date.now();
      if (lastTrackedPosition) {
        const movement = calculateDistanceBetween(lastTrackedPosition, location);
        if (movement > 2 && movement < 500) distanceMetersTotal += movement;
      }
      lastTrackedPosition = location;
      if (!userAccuracyCircle) {
        userAccuracyCircle = L.circle(location, {
          radius: accuracy,
          color: "#3974c6",
          weight: 1,
          opacity: 0.6,
          fillColor: "#3974c6",
          fillOpacity: 0.12,
          interactive: false,
        }).addTo(map);
        userMarker = L.circleMarker(location, {
          radius: 8,
          color: "#fff",
          weight: 3,
          fillColor: "#3974c6",
          fillOpacity: 1,
        }).addTo(map);
      } else {
        userAccuracyCircle.setLatLng(location);
        userAccuracyCircle.setRadius(accuracy);
        userMarker.setLatLng(location);
      }
      userMarker.bindTooltip(`Votre position · précision ±${Math.round(accuracy)} m`);
      $("#location-status-text").textContent = `Position à jour · précision ±${Math.round(accuracy)} m`;
      if (!hasLocationFix) {
        map.flyTo(location, 17, { duration: 0.7 });
        showToast(`Position trouvée · précision estimée ±${Math.round(accuracy)} m.`);
        hasLocationFix = true;
      } else {
        map.panTo(location, { animate: true, duration: 0.4 });
      }
    }, (error) => {
      const messages = {
        1: "Autorisez la localisation dans les réglages du navigateur.",
        2: "Position indisponible. Vérifiez le GPS ou la connexion ; le suivi continue d’essayer.",
        3: "Le GPS tarde à répondre ; le suivi continue d’essayer.",
      };
      showToast(messages[error.code] || "Impossible de récupérer votre position.");
      if (error.code === 1) stopLocationTracking();
    }, { enableHighAccuracy: true, timeout: 20000, maximumAge: 0 });
  }

  $("#locate-me").addEventListener("click", () => {
    if (trackingActive) stopLocationTracking();
    else startLocationTracking();
  });
  window.addEventListener("pagehide", () => {
    if (locationWatchId !== null && navigator.geolocation) navigator.geolocation.clearWatch(locationWatchId);
  });

  map.on("baselayerchange", renderMarkers);
  renderLists();
  if (course.length > 0) {
    map.fitBounds(course.map((point) => [point.lat, point.lng]), { padding: [70, 70], maxZoom: 16 });
  }
})();
