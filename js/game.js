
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
          alert(
`ВНИМАНИЕ

Новые материалы противоречат текущей версии расследования.

Рекомендуется повторно изучить все документы по делу перед вынесением окончательного заключения.

Система BCPD.`
          );
        }, 500);
      }

      if (found.id === 10) {
        setTimeout(() => {
          alert(
`ВСЕ ДОКАЗАТЕЛЬСТВА СОБРАНЫ.

Система BCPD ожидает официального заключения детектива.

Перед подтверждением заключения убедитесь, что ваша версия подтверждается собранными доказательствами.`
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
  const confirmed = confirm(
    "Вы действительно хотите начать расследование заново? Весь игровой прогресс будет удалён."
  );

  if (!confirmed) return;

  localStorage.removeItem("bridgeCreekProgress");
  localStorage.removeItem("finalUnlocked");
  localStorage.removeItem("selectedSuspect");

  alert("Прогресс расследования сброшен.");

  location.reload();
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
    alert("Доступ запрещён. Сначала соберите все материалы дела.");
    return;
  }

  const selected = document.querySelector('input[name="killer"]:checked');

  const motive = document.getElementById("decisionMotive").value.trim();
  const accomplice = document.getElementById("decisionAccomplice").value.trim();
  const reason = document.getElementById("decisionReason").value.trim();

  if (!selected) {
    alert("Укажите предполагаемого виновного.");
    return;
  }

  if (!motive) {
    alert("Опишите предполагаемый мотив преступления.");
    return;
  }

  if (!accomplice) {
    alert("Заполните раздел о причастности других лиц.");
    return;
  }

  if (!reason) {
    alert("Укажите доказательства, подтверждающие вашу версию.");
    return;
  }

  if (selected.value === "ryan") {

    localStorage.setItem("finalUnlocked", "true");

    alert(
      "ЗАКЛЮЧЕНИЕ ПРИНЯТО.\n\n" +
      "Личность виновного установлена верно.\n\n" +
      "Вам предоставлен доступ к засекреченным материалам дела BC-2025-017.\n\n" +
      "Система BCPD."
    );

    location.href = "classified.html";

  } else {

    alert(
      "ЗАКЛЮЧЕНИЕ НЕ ПОДТВЕРЖДЕНО.\n\n" +
      "Ваша версия не соответствует материалам расследования.\n\n" +
      "Рекомендуется повторно изучить доказательства.\n\n" +
      "Система BCPD."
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
