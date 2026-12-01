
function getProgress() {
  return Number(localStorage.getItem("bridgeCreekProgress")) || 1;
}

function saveProgress(level) {
  const current = getProgress();

  if (level > current) {
    localStorage.setItem("bridgeCreekProgress", level);
  }
}

async function checkAccessCode() {
  const input = document.getElementById("accessCode");
  const result = document.getElementById("accessResult");

  const code = input.value.trim().toUpperCase();

  if (!code) {
    result.innerHTML = `<div class="error-box">Введите код доступа.</div>`;
    return;
  }

  try {
    const response = await fetch("../data/envelopes.json?v=" + Date.now());

    if (!response.ok) {
      throw new Error("Файл envelopes.json не найден");
    }

    const envelopes = await response.json();

    const found = envelopes.find(item => item.code.toUpperCase() === code);

    if (found) {

      const currentLevel = getProgress();

      if (found.id > currentLevel + 1) {
        result.innerHTML = `
          <div class="error-box">
            <h2>ДОСТУП ЗАПРЕЩЁН</h2>
            <p>Нарушена последовательность расследования.</p>
            <p>Сначала откройте предыдущий конверт.</p>
          </div>
        `;
        return;
      }

      saveProgress(found.id);

      if (found.id === 9) {
  setTimeout(() => {
    showBCPDAlert(
      "ОБНАРУЖЕНЫ ПРОТИВОРЕЧИЯ",
      "Новые материалы противоречат текущей версии расследования.\n\nРекомендуется повторно изучить все документы по делу перед вынесением окончательного заключения.",
      "warning"
    );
  }, 500);
}

if (found.id === 10) {
  setTimeout(() => {
    showBCPDAlert(
      "ВСЕ ДОКАЗАТЕЛЬСТВА СОБРАНЫ",
      "Система BCPD ожидает официального заключения детектива.\n\nПеред подтверждением заключения убедитесь, что ваша версия подтверждается собранными доказательствами.",
      "info"
    );
  }, 500);
}

      result.innerHTML = `
        <div class="success-box">
          <h2>НОВЫЕ МАТЕРИАЛЫ ДОБАВЛЕНЫ</h2>
          <h3>${found.title}</h3>
          <p>${found.description}</p>
          <p>Прогресс расследования: ${found.progress}%</p>

          <ul class="unlock-list">
            ${found.unlocks.map(item => `<li>✓ ${item}</li>`).join("")}
          </ul>

          <button onclick="location.href='desktop.html'">Перейти к расследованию</button>
        </div>
      `;

    } else {
      result.innerHTML = `
        <div class="error-box">
          Код доступа не найден. Проверьте конверт и попробуйте снова.
        </div>
      `;
    }

  } catch (error) {
    result.innerHTML = `
      <div class="error-box">
        Ошибка загрузки кодов: ${error.message}
      </div>
    `;
  }
}

async function loadSuspects() {
  const grid = document.getElementById("suspectsGrid");
  const progress = getProgress();

  const response = await fetch("data/suspects.json");
  const suspects = await response.json();

  grid.innerHTML = "";

  suspects.forEach(person => {
    if (person.unlockLevel <= progress) {
      grid.innerHTML += `
        <div class="card">
          <img src="assets/images/${person.photo}" alt="${person.name}">
          <div class="info">
            <span class="tag blue">${person.role}</span>
            <h2>${person.name}</h2>
            <p><strong>Возраст:</strong> ${person.age}</p>
            <p>${person.description}</p>

            <button onclick="openSuspect('${person.id}')">Открыть досье</button>
          </div>
        </div>
      `;
    } else {
      grid.innerHTML += `
        <div class="card locked-card suspect-locked">
          <div class="locked-silhouette">?</div>
          <div class="info">
            <span class="tag gray">ЗАБЛОКИРОВАНО</span>
            <h2>Личность не установлена</h2>
            <p>Досье скрыто. Требуется новый код доступа.</p>
          </div>
        </div>
      `;
    }
  });
}

function updateDesktopProgress() {
  const progressText = document.getElementById("progressText");
  const level = getProgress();
  const percent = level * 10;

  if (progressText) {
    progressText.textContent = percent + "%";
  }
}

function resetProgress() {

  if (document.getElementById("resetModal")) return;

  const modal = document.createElement("div");

  modal.id = "resetModal";

  modal.style.cssText = `
    position: fixed;
    inset: 0;
    background: rgba(0, 0, 0, 0.85);
    display: flex;
    align-items: center;
    justify-content: center;
    z-index: 99999;
    padding: 20px;
  `;

  modal.innerHTML = `
    <div style="
      background: #111827;
      border: 1px solid #ef4444;
      border-top: 4px solid #ef4444;
      border-radius: 8px;
      padding: 30px;
      width: 100%;
      max-width: 500px;
      color: #e2e8f0;
      box-sizing: border-box;
    ">

      <p style="color: #94a3b8; letter-spacing: 2px;">
        BCPD • SYSTEM WARNING
      </p>

      <h2 style="color: #ef4444;">
        СБРОС РАССЛЕДОВАНИЯ
      </h2>

      <p>
        Вы действительно хотите начать расследование заново?
      </p>

      <p style="line-height: 1.6;">
        Все открытые материалы, полученные уровни допуска
        и результаты расследования будут сброшены.
        Восстановление прогресса невозможно.
      </p>

      <div style="
        display: flex;
        flex-wrap: wrap;
        gap: 12px;
        margin-top: 25px;
        justify-content: flex-end;
      ">

        <button id="cancelReset">
          Отмена
        </button>

        <button id="confirmReset"
          style="background: #991b1b;">
          Подтвердить сброс
        </button>

      </div>

    </div>
  `;

  document.body.appendChild(modal);

  document.getElementById("cancelReset").onclick = () => {
    modal.remove();
  };

  document.getElementById("confirmReset").onclick = () => {

    localStorage.removeItem("bridgeCreekProgress");
    localStorage.removeItem("finalUnlocked");
    localStorage.removeItem("selectedSuspect");

    modal.remove();

    showBCPDAlert(
      "РАССЛЕДОВАНИЕ СБРОШЕНО",
      "Игровой прогресс удалён.\n\nСистема готова к началу нового расследования.",
      "success"
    );

    setTimeout(() => {
      location.reload();
    }, 3000);

  };
}

function updateLockedSections() {
  const level = getProgress();
  const sections = document.querySelectorAll(".locked-section");

  sections.forEach(section => {
    const unlockLevel = Number(section.dataset.unlock);
    const tag = section.querySelector(".tag");
    const button = section.querySelector(".section-button");

    if (level >= unlockLevel) {
      section.classList.add("unlocked");

      if (tag) {
        tag.textContent = "ДОСТУПНО";
        tag.className = "tag blue";
      }

      if (button) {
        button.disabled = false;
        button.textContent = "Открыть";

        button.onclick = function () {
          location.href = button.dataset.link;
        };
      }
    }
  });
}

async function loadTimeline() {
  const list = document.getElementById("timelineList");
  if (!list) return;

  const progress = getProgress();

  const response = await fetch("../data/timeline.json");
  const timeline = await response.json();

  list.innerHTML = "";

  timeline.forEach(item => {
    if (item.level <= progress) {
      list.innerHTML += `
        <div class="journal-item">
          <div class="journal-time">${item.time}</div>
          <div>
            <h3>${item.title}</h3>
            <p>${item.text}</p>
          </div>
        </div>
      `;
    }
  });
}

async function loadEvidence() {
  const list = document.getElementById("evidenceList");
  if (!list) return;

  const progress = getProgress();

  const response = await fetch("data/evidence.json?v=" + Date.now());
  const evidence = await response.json();

  list.innerHTML = "";

  evidence.forEach(item => {
    if (item.level <= progress) {
      list.innerHTML += `
        <div class="evidence-item">
          <div class="evidence-type">${item.type}</div>
          <div>
            <h2>${item.title}</h2>
            <p>${item.description}</p>
            <span>${item.status}</span>
            <button onclick="openDocument('${item.file}', '${item.title}')">
              Открыть документ
            </button>
          </div>
        </div>
      `;
    }
  });
}

async function loadNews() {
  const list = document.getElementById("newsList");
  if (!list) return;

  const progress = getProgress();

  const response = await fetch("../data/news.json");
  const news = await response.json();

  list.innerHTML = "";

  news.forEach(item => {
    if (item.level <= progress) {
      list.innerHTML += `
        <article class="news-card">
          <div class="news-date">${item.date}</div>
          <h2>${item.title}</h2>
          <p class="news-source">${item.source}</p>
          <p>${item.text}</p>
        </article>
      `;
    }
  });
}

function openSuspect(id) {
  localStorage.setItem("selectedSuspect", id);
  location.href = "pages/suspect-profile.html";
}

async function loadSuspectProfile() {
  const box = document.getElementById("suspectProfile");
  if (!box) return;

  const id = localStorage.getItem("selectedSuspect");
  const progress = getProgress();

  const response = await fetch("../data/suspects.json?v=" + Date.now());
  const suspects = await response.json();

  const person = suspects.find(item => item.id === id);

  if (!person) {
    box.innerHTML = "<p>Досье не найдено.</p>";
    return;
  }

  if (person.unlockLevel > progress) {
    box.innerHTML = "<p>Доступ к досье запрещён.</p>";
    return;
  }

  const visibleConnections = (person.connections || []).filter(name => {
    const relatedPerson = suspects.find(item => item.name === name);

    return relatedPerson && relatedPerson.unlockLevel <= progress;
  });

  const visibleUpdates = (person.updates || []).filter(
    item => item.level <= progress
  );

  box.innerHTML = `
    <div class="profile-card">
      <img src="../assets/images/${person.photo}" alt="${person.name}">

      <div>
        <span class="tag blue">${person.role}</span>

        <h1>${person.name}</h1>

        <p><strong>Возраст:</strong> ${person.age}</p>

        <p>${person.description}</p>

        ${visibleUpdates.length ? `
          <div class="case-section">
            <h2>Новые сведения</h2>
            <ul>
              ${visibleUpdates.map(item => `<li>${item.text}</li>`).join("")}
            </ul>
          </div>
        ` : ""}

        ${person.alibi && person.role !== "Жертва" ? `
          <div class="case-section">
            <h2>Алиби</h2>
            <p>${person.alibi}</p>
          </div>
        ` : ""}

        ${person.fingerprint && progress >= Number(person.fingerprintLevel || 6) ? `
          <div class="case-section">
            <h2>Отпечатки пальцев</h2>
            <p>Образцы доступны для сравнительного анализа.</p>

            <button type="button"
              onclick="showFingerprint('${person.fingerprint}', '${person.name}')">
              Посмотреть отпечатки пальцев
            </button>
          </div>
        ` : ""}

        <div class="case-section">
          <h2>Установленные связи</h2>

          ${visibleConnections.length ? `
            <ul>
              ${visibleConnections.map(item => `<li>${item}</li>`).join("")}
            </ul>
          ` : "<p>На данном этапе связи не установлены.</p>"}
        </div>

        <button onclick="location.href='../suspects.html'">
          Назад к базе лиц
        </button>

      </div>
    </div>
  `;
}

function openDocument(filePath, title) {
  const modal = document.getElementById("documentModal");
  const viewer = document.getElementById("documentViewer");
  const titleBox = document.getElementById("documentTitle");

  titleBox.textContent = title;

  const lower = filePath.toLowerCase();

  if (lower.endsWith(".mp4")) {
    viewer.innerHTML = `
      <video controls autoplay class="document-video">
        <source src="${filePath}" type="video/mp4">
      </video>
    `;
  } else {
    viewer.innerHTML = `
      <img src="${filePath}" class="document-image" alt="${title}">
    `;
  }

  modal.style.display = "flex";
}

function closeDocument() {
  const modal = document.getElementById("documentModal");
  const viewer = document.getElementById("documentViewer");

  viewer.innerHTML = "";
  modal.style.display = "none";
}


function submitDecision() {

  if (getProgress() < 10) {
    showBCPDAlert(
      "ДОСТУП ЗАПРЕЩЁН",
      "Сначала соберите все материалы дела.",
      "warning"
    );
    return;
  }

  const selected = document.querySelector('input[name="killer"]:checked');

  const motive = document.getElementById("decisionMotive").value.trim();
  const accomplice = document.getElementById("decisionAccomplice").value.trim();
  const reason = document.getElementById("decisionReason").value.trim();

  if (!selected) {
    showBCPDAlert(
      "ЗАКЛЮЧЕНИЕ НЕ ЗАПОЛНЕНО",
      "Укажите предполагаемого виновного.",
      "warning"
    );
    return;
  }

  if (!motive) {
    showBCPDAlert(
      "НЕДОСТАТОЧНО СВЕДЕНИЙ",
      "Опишите предполагаемый мотив преступления.",
      "warning"
    );
    return;
  }

  if (!accomplice) {
    showBCPDAlert(
      "НЕДОСТАТОЧНО СВЕДЕНИЙ",
      "Заполните раздел о причастности других лиц.",
      "warning"
    );
    return;
  }

  if (!reason) {
    showBCPDAlert(
      "НЕДОСТАТОЧНО ДОКАЗАТЕЛЬСТВ",
      "Укажите доказательства, подтверждающие вашу версию.",
      "warning"
    );
    return;
  }

  if (selected.value === "ryan") {

    localStorage.setItem("finalUnlocked", "true");

    showBCPDAlert(
      "ЗАКЛЮЧЕНИЕ ПРИНЯТО",
      "Личность виновного установлена верно.\n\nВам предоставлен доступ к засекреченным материалам дела BC-2025-017.",
      "success"
    );

    setTimeout(() => {
      location.href = "classified.html";
    }, 6000);

  } else {

    showBCPDAlert(
      "ЗАКЛЮЧЕНИЕ НЕ ПОДТВЕРЖДЕНО",
      "Ваша версия не соответствует материалам расследования.\n\nРекомендуется повторно изучить доказательства.",
      "error"
    );

  }
}

function updateSystemAlert() {

  const alertBox = document.getElementById("systemAlert");

  if (!alertBox) return;

  const progress = getProgress();

  if (progress >= 9) {

    alertBox.innerHTML = `
      ⚠ СИСТЕМА ОБНАРУЖИЛА ПРОТИВОРЕЧИЯ В РАССЛЕДОВАНИИ.<br><br>
      Повторно изучите материалы дела перед вынесением окончательного заключения.
    `;

  }
}

updateSystemAlert();

function showFingerprint(filename, name) {

  if (getProgress() < 6) return;

  if (!document.getElementById("documentModal")) {

    const modal = document.createElement("div");

    modal.id = "documentModal";
    modal.className = "document-modal";
    modal.style.display = "none";

    modal.innerHTML = `
      <div class="document-window">

        <div class="document-header">

          <strong id="documentTitle">Документ</strong>

          <button class="close-doc" onclick="closeDocument()">
            Закрыть
          </button>

        </div>

        <div id="documentViewer" class="document-frame"></div>

      </div>
    `;

    document.body.appendChild(modal);
  }

  openDocument(
    "../assets/documents/fingerprints/" + filename,
    "Отпечатки пальцев — " + name
  );
}
function showBCPDAlert(title, message, type = "info", callback = null) {

  const colors = {
    info: "#60a5fa",
    success: "#4ade80",
    warning: "#fbbf24",
    error: "#f87171"
  };

  const color = colors[type] || colors.info;

  const old = document.getElementById("bcpdNotification");

  if (old) old.remove();

  const overlay = document.createElement("div");

  overlay.id = "bcpdNotification";

  overlay.style.cssText = `
    position: fixed;
    inset: 0;
    background: rgba(2, 6, 23, 0.92);
    z-index: 99999;
    display: flex;
    align-items: center;
    justify-content: center;
    padding: 20px;
    box-sizing: border-box;
  `;

  overlay.innerHTML = `
    <div style="
      width: 100%;
      max-width: 520px;
      background: #111827;
      border: 1px solid ${color};
      border-radius: 8px;
      padding: 25px;
      box-sizing: border-box;
      color: #e2e8f0;
      font-family: Arial, sans-serif;
      box-shadow: 0 0 35px rgba(0,0,0,0.6);
    ">

      <div style="
        color: #60a5fa;
        font-size: 16px;
        font-weight: bold;
        letter-spacing: 2px;
      ">
        BCPD • SYSTEM MESSAGE
      </div>

      <div style="
        color: #64748b;
        font-size: 11px;
        margin-top: 8px;
        letter-spacing: 1px;
      ">
        BRIDGE CREEK POLICE DEPARTMENT
      </div>

      <hr style="
        border: 0;
        border-top: 1px solid #334155;
        margin: 22px 0;
      ">

      <h2 id="bcpdAlertTitle" style="
        color: ${color};
        font-size: 22px;
        margin-bottom: 20px;
      "></h2>

      <div id="bcpdAlertMessage" style="
        color: #e2e8f0;
        line-height: 1.7;
        white-space: pre-wrap;
        font-size: 15px;
      "></div>

      <hr style="
        border: 0;
        border-top: 1px solid #334155;
        margin: 25px 0;
      ">

      <div style="
        color: #64748b;
        font-size: 11px;
        margin-bottom: 15px;
      ">
        BCPD • SECURE INVESTIGATION NETWORK
      </div>

      <button id="bcpdAlertButton" style="
        width: 100%;
        background: #2563eb;
        color: white;
        border: none;
        border-radius: 5px;
        padding: 14px;
        font-weight: bold;
        cursor: pointer;
        letter-spacing: 1px;
      ">
        ПОДТВЕРДИТЬ
      </button>

    </div>
  `;

  document.body.appendChild(overlay);

  document.getElementById("bcpdAlertTitle").textContent = title;

  document.getElementById("bcpdAlertMessage").textContent = message;

  const button = document.getElementById("bcpdAlertButton");

  button.onclick = function () {
    overlay.remove();

    if (typeof callback === "function") {
      callback();
    }
  };

  button.focus();
}