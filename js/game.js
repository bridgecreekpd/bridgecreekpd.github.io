// ==========================================
// BCPD — СИСТЕМА РАССЛЕДОВАНИЯ
// ==========================================

const BCPD_READ_KEY = "bridgeCreekReadDocuments";
const BCPD_ROOT = new URL("../", document.currentScript.src);

const BCPD_STAGE_NAMES = [
  "",
  "Пролог",
  "Тело",
  "Её жизнь",
  "Конфликт",
  "Стрельба",
  "Велосипед",
  "Священник",
  "Синий фургон",
  "Новые обстоятельства",
  "Финал"
];

// ==========================================
// ПРОСМОТРЕННЫЕ МАТЕРИАЛЫ
// ==========================================

function bcpdReadDocuments() {
  try {
    const values = JSON.parse(
      localStorage.getItem(BCPD_READ_KEY) || "[]"
    );

    return new Set(Array.isArray(values) ? values : []);
  } catch (error) {
    return new Set();
  }
}

function bcpdDocumentKey(path) {
  return new URL(path, location.href).pathname;
}

function bcpdEscape(value) {
  return String(value ?? "").replace(/[&<>"']/g, char => ({
    "&": "&amp;",
    "<": "&lt;",
    ">": "&gt;",
    '"': "&quot;",
    "'": "&#39;"
  })[char]);
}

async function bcpdLoadData(name) {
  const response = await fetch(
    new URL("data/" + name + ".json?v=" + Date.now(), BCPD_ROOT)
  );

  if (!response.ok) {
    throw new Error("Не удалось загрузить " + name);
  }

  return response.json();
}

function bcpdVisibleItems(items) {
  return items.filter(item =>
    Number(item.level) <= getProgress() &&
    Number(item.level) < 99
  );
}

// ==========================================
// ОФОРМЛЕНИЕ АРХИВА
// ==========================================

function bcpdInstallArchiveStyles() {
  if (document.getElementById("bcpdArchiveStyles")) return;

  const style = document.createElement("style");
  style.id = "bcpdArchiveStyles";

  style.textContent = `
    .bcpd-stage {
      min-width: 0;
      border: 1px solid #334155;
      background: #0f172a;
      margin-bottom: 12px;
    }

    .bcpd-stage[open] {
      border-color: #315fae;
    }

    .bcpd-stage > summary {
      cursor: pointer;
      list-style: none;
      display: flex;
      align-items: center;
      gap: 12px;
      padding: 15px;
      color: #e2e8f0;
    }

    .bcpd-stage > summary::-webkit-details-marker {
      display: none;
    }

    .bcpd-stage > summary::after {
      content: '▸';
      color: #60a5fa;
      font-size: 20px;
    }

    .bcpd-stage[open] > summary::after {
      content: '▾';
    }

    .bcpd-stage > summary:focus-visible {
      outline: 2px solid #60a5fa;
      outline-offset: -2px;
    }

    .bcpd-stage-title {
      flex: 1;
      min-width: 0;
    }

    .bcpd-stage-title small {
      display: block;
      color: #60a5fa;
      font-size: 11px;
      letter-spacing: 1px;
      margin-bottom: 4px;
    }

    .bcpd-stage-count {
      color: #94a3b8;
      font-size: 12px;
      text-align: right;
    }

    .bcpd-stage-count.has-unread {
      color: #93c5fd;
      font-weight: bold;
    }

    .bcpd-stage-body {
      padding: 0 12px 12px;
      min-width: 0;
    }

    .bcpd-stage-body .evidence-item {
      margin: 10px 0 0;
    }

    .bcpd-stage-body .evidence-item.bcpd-unread {
      border-left: 4px solid #60a5fa;
    }

    .bcpd-stage-body .journal-item:last-child {
      border-bottom: 0;
    }

    .bcpd-read-label {
      display: inline-block;
      font-size: 11px;
      font-weight: bold;
      color: #94a3b8;
      margin: 0 0 6px;
    }

    .bcpd-unread .bcpd-read-label {
      color: #93c5fd;
    }

    .bcpd-archive-total {
      color: #93c5fd;
      font-size: 13px;
      margin: 0 0 12px;
    }

    .bcpd-desktop-count {
      color: #93c5fd;
      font-size: 12px;
      font-weight: bold;
    }

    @media (max-width: 480px) {
      .bcpd-stage > summary {
        padding: 12px 10px;
        gap: 8px;
      }

      .bcpd-stage-body {
        padding: 0 7px 7px;
      }

      .bcpd-stage-count {
        font-size: 11px;
      }
    }
  `;

  document.head.appendChild(style);
}

// ==========================================
// СВОРАЧИВАЕМЫЕ ЭТАПЫ
// ==========================================

function bcpdStage(level, isLatest) {
  const group = document.createElement("details");

  group.className = "bcpd-stage";
  group.dataset.level = level;
  group.open = isLatest;

  group.innerHTML = `
    <summary>
      <span class="bcpd-stage-title">
        <small>ЭТАП ${level}</small>
        <strong>
          ${bcpdEscape(BCPD_STAGE_NAMES[level] || "Материалы")}
        </strong>
      </span>

      <span class="bcpd-stage-count"></span>
    </summary>

    <div class="bcpd-stage-body"></div>
  `;

  return group;
}

function bcpdLevels(items) {
  return [...new Set(
    items.map(item => Number(item.level))
  )].sort((a, b) => b - a);
}

function bcpdUpdateArchiveReadStatus() {
  const list = document.getElementById("evidenceList");

  if (!list) return;

  const read = bcpdReadDocuments();
  let total = 0;

  list.querySelectorAll(".bcpd-stage").forEach(group => {
    const cards = [
      ...group.querySelectorAll("[data-document-key]")
    ];

    let unread = 0;

    cards.forEach(card => {
      const isUnread = !read.has(card.dataset.documentKey);

      if (isUnread) unread++;

      card.classList.toggle("bcpd-unread", isUnread);

      card.querySelector(".bcpd-read-label").textContent =
        isUnread ? "● НЕПРОСМОТРЕНО" : "✓ Просмотрено";
    });

    total += unread;

    const count = group.querySelector(".bcpd-stage-count");

    count.textContent = unread
      ? `Новых: ${unread} / ${cards.length}`
      : `Материалов: ${cards.length}`;

    count.classList.toggle("has-unread", unread > 0);
  });

  const totalBox = list.querySelector(".bcpd-archive-total");

  if (totalBox) {
    totalBox.textContent =
      `Непросмотренных документов: ${total}`;
  }
}

function bcpdMarkDocumentRead(path) {
  const read = bcpdReadDocuments();

  read.add(bcpdDocumentKey(path));

  localStorage.setItem(
    BCPD_READ_KEY,
    JSON.stringify([...read])
  );

  bcpdUpdateArchiveReadStatus();
  bcpdUpdateDesktopEvidenceCount();
}

// ==========================================
// СЧЁТЧИК НА РАБОЧЕМ СТОЛЕ
// ==========================================

async function bcpdUpdateDesktopEvidenceCount() {
  const card = [...document.querySelectorAll(".app-card")]
    .find(card =>
      card.querySelector("h2")?.textContent.trim() === "Архив улик"
    );

  if (!card) return;

  try {
    const items = bcpdVisibleItems(
      await bcpdLoadData("evidence")
    );

    const read = bcpdReadDocuments();

    const unread = items.filter(item =>
      !read.has(
        bcpdDocumentKey(new URL(item.file, BCPD_ROOT))
      )
    ).length;

    let label = card.querySelector(".bcpd-desktop-count");

    if (!label) {
      bcpdInstallArchiveStyles();

      label = document.createElement("p");
      label.className = "bcpd-desktop-count";

      card.insertBefore(
        label,
        card.querySelector("button")
      );
    }

    label.textContent = unread
      ? `Непросмотренных: ${unread}`
      : "Все документы просмотрены";

  } catch (error) {
    console.error(error);
  }
}

// ==========================================
// ПРОГРЕСС РАССЛЕДОВАНИЯ
// ==========================================

function getProgress() {
  return Number(
    localStorage.getItem("bridgeCreekProgress")
  ) || 1;
}

function saveProgress(level) {
  const current = getProgress();

  if (level > current) {
    localStorage.setItem("bridgeCreekProgress", level);
  }
}

// ==========================================
// ТЕРМИНАЛ ДОСТУПА
// ==========================================

async function checkAccessCode() {
  const input = document.getElementById("accessCode");
  const result = document.getElementById("accessResult");

  const code = input.value.trim().toUpperCase();

  if (!code) {
    result.innerHTML = `
      <div class="error-box">
        Введите код доступа.
      </div>
    `;

    return;
  }

  try {
    const response = await fetch(
      "../data/envelopes.json?v=" + Date.now()
    );

    if (!response.ok) {
      throw new Error("Файл envelopes.json не найден");
    }

    const envelopes = await response.json();

    const found = envelopes.find(
      item => item.code.toUpperCase() === code
    );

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

          <p>
            Прогресс расследования: ${found.progress}%
          </p>

          <ul class="unlock-list">
            ${found.unlocks.map(item =>
              `<li>✓ ${item}</li>`
            ).join("")}
          </ul>

          <button onclick="location.href='desktop.html'">
            Перейти к расследованию
          </button>

        </div>
      `;

    } else {

      result.innerHTML = `
        <div class="error-box">
          Код доступа не найден.
          Проверьте конверт и попробуйте снова.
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

// ==========================================
// БАЗА ПОДОЗРЕВАЕМЫХ
// ==========================================

async function loadSuspects() {
  const grid = document.getElementById("suspectsGrid");
  const progress = getProgress();

  const response = await fetch("data/suspects.json");
  const suspects = await response.json();

  grid.innerHTML = "";

  suspects.forEach(person => {
    if (person.unlockLevel <= progress) {

      grid.innerHTML += `
       <div class="card" style="${bcpdProfileBorder(person)}">

          <img
            src="assets/images/${person.photo}"
            alt="${person.name}"
          >

          <div class="info">
          ${bcpdProfileBadge(person)}

            <span class="tag blue">
              ${person.role}
            </span>

            <h2>${person.name}</h2>

            <p>
              <strong>Возраст:</strong> ${person.age}
            </p>

            <p>${person.description}</p>

            <button onclick="openSuspect('${person.id}')">
              Открыть досье
            </button>

          </div>
        </div>
      `;

    } else {

      grid.innerHTML += `
        <div class="card locked-card suspect-locked">

          <div class="locked-silhouette">?</div>

          <div class="info">

            <span class="tag gray">
              ЗАБЛОКИРОВАНО
            </span>

            <h2>Личность не установлена</h2>

            <p>
              Досье скрыто.
              Требуется новый код доступа.
            </p>

          </div>
        </div>
      `;
    }
  });
}

// ==========================================
// РАБОЧИЙ СТОЛ
// ==========================================

function updateDesktopProgress() {

  const progressText =
    document.getElementById("progressText");

  const level = getProgress();
  const percent = level * 10;

  if (progressText) {

    progressText.textContent = percent + "%";

    bcpdUpdateDesktopEvidenceCount();
    bcpdUpdateDesktopProfileCount();
    bcpdUpdateDesktopNewsCount();
    bcpdUpdateDesktopPhoneCount();

  }
}

// ==========================================
// СБРОС РАССЛЕДОВАНИЯ
// ==========================================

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

      <p style="
        color: #94a3b8;
        letter-spacing: 2px;
      ">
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

        <button
          id="confirmReset"
          style="background: #991b1b;"
        >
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
    localStorage.removeItem(BCPD_READ_KEY);
    localStorage.removeItem(BCPD_PROFILE_KEY);
    localStorage.removeItem(BCPD_NEWS_KEY);
    localStorage.removeItem(BCPD_PHONE_KEY);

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

// ==========================================
// БЛОКИРОВКА РАЗДЕЛОВ
// ==========================================

function updateLockedSections() {
  const level = getProgress();

  const sections = document.querySelectorAll(
    ".locked-section"
  );

  sections.forEach(section => {
    const unlockLevel = Number(section.dataset.unlock);

    const tag = section.querySelector(".tag");

    const button = section.querySelector(
      ".section-button"
    );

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

// ==========================================
// ЖУРНАЛ РАССЛЕДОВАНИЯ
// ==========================================

async function loadTimeline() {
  const list = document.getElementById("timelineList");

  if (!list) return;

  bcpdInstallArchiveStyles();

  try {
    const timeline = bcpdVisibleItems(
      await bcpdLoadData("timeline")
    );

    list.innerHTML = "";

    bcpdLevels(timeline).forEach((level, index) => {

      const group = bcpdStage(level, index === 0);

      const items = timeline.filter(
        item => Number(item.level) === level
      );

      group.querySelector(
        ".bcpd-stage-count"
      ).textContent = `Записей: ${items.length}`;

      group.querySelector(
        ".bcpd-stage-body"
      ).innerHTML = items.map(item => `

        <div class="journal-item">

          <div class="journal-time">
            ${bcpdEscape(item.time)}
          </div>

          <div>
            <h3>${bcpdEscape(item.title)}</h3>
            <p>${bcpdEscape(item.text)}</p>
          </div>

        </div>

      `).join("");

      list.appendChild(group);
    });

    if (!timeline.length) {
      list.textContent = "Записей пока нет.";
    }

  } catch (error) {
    list.textContent =
      "Не удалось загрузить журнал. Обновите страницу.";

    console.error(error);
  }
}

// ==========================================
// АРХИВ УЛИК
// ==========================================

async function loadEvidence() {
  const list = document.getElementById("evidenceList");

  if (!list) return;

  bcpdInstallArchiveStyles();

  try {
    const evidence = bcpdVisibleItems(
      await bcpdLoadData("evidence")
    );

    const read = bcpdReadDocuments();

    list.innerHTML = `
      <p
        class="bcpd-archive-total"
        aria-live="polite"
      ></p>
    `;

    bcpdLevels(evidence).forEach((level, index) => {

      const group = bcpdStage(level, index === 0);

      const items = evidence.filter(
        item => Number(item.level) === level
      );

      const key = item =>
        bcpdDocumentKey(
          new URL(item.file, BCPD_ROOT)
        );

      items.sort((a, b) =>
        Number(read.has(key(a))) -
        Number(read.has(key(b)))
      );

      items.forEach(item => {

        const card = document.createElement("div");

        card.className = "evidence-item";
        card.dataset.documentKey = key(item);

        card.innerHTML = `

          <div class="evidence-type">
            ${bcpdEscape(item.type)}
          </div>

          <div>

            <div class="bcpd-read-label"></div>

            <h2>${bcpdEscape(item.title)}</h2>

            <p>${bcpdEscape(item.description)}</p>

            <span>${bcpdEscape(item.status)}</span>

            <button type="button">
              Открыть документ
            </button>

          </div>

        `;

        card.querySelector("button").onclick = () => {

          openDocument(
            new URL(item.file, BCPD_ROOT).href,
            item.title
          );
        };

        group.querySelector(
          ".bcpd-stage-body"
        ).appendChild(card);

      });

      list.appendChild(group);

    });

    bcpdUpdateArchiveReadStatus();

  } catch (error) {

    list.textContent =
      "Не удалось загрузить архив. Обновите страницу.";

    console.error(error);
  }
}

// ==========================================
// ГАЗЕТНЫЙ АРХИВ
// ==========================================

const BCPD_NEWS_KEY = "bridgeCreekReadNews";

function bcpdReadNews() {
  try {
    return new Set(
      JSON.parse(
        localStorage.getItem(BCPD_NEWS_KEY) || "[]"
      )
    );
  } catch (error) {
    return new Set();
  }
}

function bcpdNewsKey(item) {
  return item.date + "|" + item.title;
}

async function loadNews() {

  const list = document.getElementById("newsList");

  if (!list) return;

  try {

    const news = await bcpdLoadData("news");

    const read = bcpdReadNews();

    const visibleNews = bcpdVisibleItems(news)
      .reverse()
      .sort((a, b) => b.level - a.level);

    list.innerHTML = "";

    visibleNews.forEach(item => {

      const key = bcpdNewsKey(item);

      const isUnread = !read.has(key);

      const article = document.createElement("article");

      article.className = "news-card";

      if (isUnread) {
        article.style.borderLeft = "5px solid #2563eb";
      }

      article.innerHTML = `

        <div class="news-read-status" style="
          font-family:Arial,sans-serif;
          font-size:11px;
          font-weight:bold;
          color:${isUnread ? "#2563eb" : "#64748b"};
          margin-bottom:12px;
        ">
          ${isUnread
            ? "● НОВАЯ ПУБЛИКАЦИЯ"
            : "✓ Прочитано"}
        </div>

        <div class="news-date">
          ${bcpdEscape(item.date)}
        </div>

        <h2>${bcpdEscape(item.title)}</h2>

        <p class="news-source">
          ${bcpdEscape(item.source)}
        </p>

        <p>${bcpdEscape(item.text)}</p>

        <button
          type="button"
          style="
            margin-top:18px;
            font-family:Arial,sans-serif;
            display:${isUnread ? "inline-block" : "none"};
          "
        >
          Отметить прочитанным
        </button>

      `;

      const button = article.querySelector("button");

      button.onclick = () => {

        const currentRead = bcpdReadNews();

        currentRead.add(key);

        localStorage.setItem(
          BCPD_NEWS_KEY,
          JSON.stringify([...currentRead])
        );

        article.style.borderLeft = "";

        const status = article.querySelector(
          ".news-read-status"
        );

        status.textContent = "✓ Прочитано";

        status.style.color = "#64748b";

        button.style.display = "none";

        bcpdUpdateDesktopNewsCount();

      };

      list.appendChild(article);

    });

  } catch (error) {

    list.textContent =
      "Не удалось загрузить газетный архив.";

    console.error(error);

  }
}

async function bcpdUpdateDesktopNewsCount() {

  const card = [...document.querySelectorAll(".app-card")]
    .find(item =>
      item.querySelector("h2")?.textContent.trim() ===
      "Газетный архив"
    );

  if (!card) return;

  try {

    const news = bcpdVisibleItems(
      await bcpdLoadData("news")
    );

    const read = bcpdReadNews();

    const unread = news.filter(
      item => !read.has(bcpdNewsKey(item))
    ).length;

    let label = card.querySelector(".bcpd-news-count");

    if (!label) {

      label = document.createElement("p");

      label.className = "bcpd-news-count";

      label.style.cssText = `
        color:#93c5fd;
        font-size:12px;
        font-weight:bold;
      `;

      card.insertBefore(
        label,
        card.querySelector("button")
      );

    }

    label.textContent = unread
      ? `Непрочитанных публикаций: ${unread}`
      : "Все публикации прочитаны";

  } catch (error) {

    console.error(error);

  }
}
// ==========================================
// ОТКРЫТИЕ ДОСЬЕ
// ==========================================

function openSuspect(id) {
  localStorage.setItem("selectedSuspect", id);

  location.href = "pages/suspect-profile.html";
}

async function loadSuspectProfile() {
  const box = document.getElementById("suspectProfile");

  if (!box) return;

  const id = localStorage.getItem("selectedSuspect");
  const progress = getProgress();

  const response = await fetch(
    "../data/suspects.json?v=" + Date.now()
  );

  const suspects = await response.json();

  const person = suspects.find(
    item => item.id === id
  );

  if (!person) {
    box.innerHTML = "<p>Досье не найдено.</p>";
    return;
  }

  if (person.unlockLevel > progress) {
    box.innerHTML = "<p>Доступ к досье запрещён.</p>";
    return;
  }

  const visibleConnections = (person.connections || [])
    .filter(name => {

      const relatedPerson = suspects.find(
        item => item.name === name
      );

      return relatedPerson &&
        relatedPerson.unlockLevel <= progress;
    });

  const visibleUpdates = (person.updates || []).filter(
    item => item.level <= progress
  );

  box.innerHTML = `
    <div class="profile-card">

      <img
        src="../assets/images/${person.photo}"
        alt="${person.name}"
      >

      <div>

        <span class="tag blue">
          ${person.role}
        </span>

        <h1>${person.name}</h1>

        <p>
          <strong>Возраст:</strong> ${person.age}
        </p>

        <p>${person.description}</p>

        ${visibleUpdates.length ? `

          <div class="case-section">

            <h2>Новые сведения</h2>

            <ul>
             ${visibleUpdates.map(item => {
  const seenLevel = bcpdReadProfiles()[person.id] ?? 0;
  const isNew = item.level > seenLevel;

  return `
    <li style="margin-bottom:8px;">
      ${isNew ? `
        <span style="
          color:#fbbf24;
          font-size:11px;
          font-weight:bold;
        ">
          НОВОЕ •
        </span>
      ` : ""}
      ${item.text}
    </li>
  `;
}).join("")}
            </ul>

          </div>

        ` : ""}

        ${person.alibi && person.role !== "Жертва" ? `

          <div class="case-section">

            <h2>Алиби</h2>

            <p>${person.alibi}</p>

          </div>

        ` : ""}

        ${person.fingerprint &&
          progress >= Number(person.fingerprintLevel || 6) ? `

          <div class="case-section">

            <h2>Отпечатки пальцев</h2>

            <p>
              Образцы доступны для сравнительного анализа.
            </p>

            <button
              type="button"
              onclick="showFingerprint('${person.fingerprint}', '${person.name}')"
            >
              Посмотреть отпечатки пальцев
            </button>

          </div>

        ` : ""}

        <div class="case-section">

          <h2>Установленные связи</h2>

          ${visibleConnections.length ? `

            <ul>
              ${visibleConnections.map(item =>
                `<li>${item}</li>`
              ).join("")}
            </ul>

          ` : `
            <p>
              На данном этапе связи не установлены.
            </p>
          `}

        </div>

        <button onclick="location.href='../suspects.html'">
          Назад к базе лиц
        </button>

      </div>

    </div>
  `;
  bcpdMarkProfileRead(person.id);
}

// ==========================================
// ПРОСМОТР ДОКУМЕНТОВ И ВИДЕО
// ==========================================

function openDocument(filePath, title) {

  const modal = document.getElementById("documentModal");

  const viewer = document.getElementById("documentViewer");

  const titleBox = document.getElementById("documentTitle");

  if (!modal || !viewer || !titleBox) return;

  titleBox.textContent = title;

  viewer.innerHTML = "";

  const isVideo = new URL(
    filePath,
    location.href
  ).pathname.toLowerCase().endsWith(".mp4");

  const media = document.createElement(
    isVideo ? "video" : "img"
  );

  media.className = isVideo
    ? "document-video"
    : "document-image";

  if (isVideo) {

    media.controls = true;
    media.autoplay = true;
    media.playsInline = true;

  } else {

    media.alt = title;
  }

  media.addEventListener(
    isVideo ? "loadeddata" : "load",
    () => {

      if (viewer.contains(media)) {
        bcpdMarkDocumentRead(filePath);
      }

    },
    { once: true }
  );

  media.addEventListener(
    "error",
    () => {

      if (viewer.contains(media)) {

        viewer.textContent =
          "Документ не загрузился. Закройте окно и попробуйте снова.";

      }

    },
    { once: true }
  );

  viewer.appendChild(media);

  modal.style.display = "flex";
  // ==========================================
  // BCPD — МАСШТАБИРОВАНИЕ ДОКУМЕНТОВ
  // ==========================================

  const oldZoomToolbar =
    document.getElementById("bcpdZoomToolbar");

  if (oldZoomToolbar) {
    oldZoomToolbar.remove();
  }

  viewer.style.display = "";
  viewer.style.minHeight = "0";

  if (!isVideo) {

    let zoom = 100;

    const toolbar = document.createElement("div");

    toolbar.id = "bcpdZoomToolbar";

    toolbar.style.cssText = `
      display:flex;
      align-items:center;
      justify-content:center;
      flex-wrap:wrap;
      flex-shrink:0;
      gap:12px;
      padding:10px;
      background:#111827;
      border-bottom:1px solid #334155;
      color:#e2e8f0;
    `;

    toolbar.innerHTML = `
      <button type="button" id="bcpdZoomOut">
        −
      </button>

      <strong id="bcpdZoomValue">
        100%
      </strong>

      <button type="button" id="bcpdZoomIn">
        +
      </button>

      <button type="button" id="bcpdZoomReset">
        Вписать
      </button>
    `;

    toolbar.querySelectorAll("button").forEach(button => {

      button.style.cssText = `
        margin:0;
        padding:10px 16px;
        width:auto;
        min-width:42px;
        font-size:14px;
        flex:0 0 auto;
      `;

    });

    viewer.before(toolbar);

    viewer.style.display = "block";
    viewer.scrollTop = 0;
    viewer.scrollLeft = 0;

    media.style.display = "block";
    media.style.maxWidth = "none";
    media.style.maxHeight = "none";
    media.style.height = "auto";
    media.style.margin = "0 auto";
    media.style.cursor = "zoom-in";

    const zoomValue =
      toolbar.querySelector("#bcpdZoomValue");

    const zoomIn =
      toolbar.querySelector("#bcpdZoomIn");

    const zoomOut =
      toolbar.querySelector("#bcpdZoomOut");

    const zoomReset =
      toolbar.querySelector("#bcpdZoomReset");

    function applyZoom() {

      if (!media.naturalWidth) return;

      const style = getComputedStyle(viewer);

      const availableWidth = Math.max(
        1,
        viewer.clientWidth -
        parseFloat(style.paddingLeft) -
        parseFloat(style.paddingRight)
      );

      const availableHeight = Math.max(
        1,
        viewer.clientHeight -
        parseFloat(style.paddingTop) -
        parseFloat(style.paddingBottom)
      );

      const ratio =
        media.naturalWidth / media.naturalHeight;

      const fitWidth = window.matchMedia(
        "(max-width: 768px)"
      ).matches
        ? availableWidth
        : Math.min(
            availableWidth,
            availableHeight * ratio
          );

      media.style.width =
        (fitWidth * zoom / 100) + "px";

      zoomValue.textContent = zoom + "%";

      zoomOut.disabled = zoom <= 100;
      zoomIn.disabled = zoom >= 400;

      media.style.cursor =
        zoom === 100 ? "zoom-in" : "zoom-out";

      if (zoom === 100) {

        viewer.scrollTop = 0;
        viewer.scrollLeft = 0;

      }

    }

    zoomIn.onclick = () => {

      zoom = Math.min(400, zoom + 50);
      applyZoom();

    };

    zoomOut.onclick = () => {

      zoom = Math.max(100, zoom - 50);
      applyZoom();

    };

    zoomReset.onclick = () => {

      zoom = 100;
      applyZoom();

    };

    media.onclick = () => {

      zoom = zoom === 100 ? 200 : 100;
      applyZoom();

    };

    media.addEventListener("load", applyZoom, {
      once: true
    });

  }
  media.src = filePath;
}

function closeDocument() {
  const modal = document.getElementById("documentModal");

  const viewer = document.getElementById("documentViewer");

  viewer.innerHTML = "";

  modal.style.display = "none";
}

// ==========================================
// ФИНАЛЬНОЕ ЗАКЛЮЧЕНИЕ
// ==========================================

function submitDecision() {

  if (getProgress() < 10) {

    showBCPDAlert(
      "ДОСТУП ЗАПРЕЩЁН",
      "Сначала соберите все материалы дела.",
      "warning"
    );

    return;
  }

  const selected = document.querySelector(
    'input[name="killer"]:checked'
  );

  const motive = document.getElementById(
    "decisionMotive"
  ).value.trim();

  const accomplice = document.getElementById(
    "decisionAccomplice"
  ).value.trim();

  const reason = document.getElementById(
    "decisionReason"
  ).value.trim();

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
      "Личность виновного установлена верно.\n\nВам предоставлен доступ к засекреченным материалам дела # 25-1047.",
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

// ==========================================
// СИСТЕМНОЕ ПРЕДУПРЕЖДЕНИЕ
// ==========================================

function updateSystemAlert() {

  const alertBox = document.getElementById("systemAlert");

  if (!alertBox) return;

  const progress = getProgress();

  if (progress >= 9) {

    alertBox.innerHTML = `
      ⚠ СИСТЕМА ОБНАРУЖИЛА ПРОТИВОРЕЧИЯ В РАССЛЕДОВАНИИ.

      <br><br>

      Повторно изучите материалы дела перед
      вынесением окончательного заключения.
    `;
  }
}

updateSystemAlert();

// ==========================================
// ОТПЕЧАТКИ ПАЛЬЦЕВ
// ==========================================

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

          <strong id="documentTitle">
            Документ
          </strong>

          <button
            class="close-doc"
            onclick="closeDocument()"
          >
            Закрыть
          </button>

        </div>

        <div
          id="documentViewer"
          class="document-frame"
        ></div>

      </div>
    `;

    document.body.appendChild(modal);
  }

  openDocument(
    "../assets/documents/fingerprints/" + filename,
    "Отпечатки пальцев — " + name
  );
}

// ==========================================
// УВЕДОМЛЕНИЯ BCPD
// ==========================================

function showBCPDAlert(
  title,
  message,
  type = "info",
  callback = null
) {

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

  document.getElementById(
    "bcpdAlertTitle"
  ).textContent = title;

  document.getElementById(
    "bcpdAlertMessage"
  ).textContent = message;

  const button = document.getElementById(
    "bcpdAlertButton"
  );

  button.onclick = function () {

    overlay.remove();

    if (typeof callback === "function") {
      callback();
    }
  };

  button.focus();
}
// ==========================================
// BCPD — СТАТУСЫ ПРОСМОТРА ДОСЬЕ
// ==========================================

const BCPD_PROFILE_KEY = "bridgeCreekReadProfiles";

function bcpdReadProfiles() {
  try {
    return JSON.parse(
      localStorage.getItem(BCPD_PROFILE_KEY) || "{}"
    ) || {};
  } catch (error) {
    return {};
  }
}

function bcpdProfileStatus(person) {
  const progress = getProgress();
  const profiles = bcpdReadProfiles();
  const seenLevel = profiles[person.id];

  if (person.unlockLevel > progress) {
    return "locked";
  }

  if (seenLevel === undefined) {
    return "new";
  }

  const hasNewUpdates = (person.updates || []).some(
    item => item.level <= progress &&
            item.level > seenLevel
  );

  const fingerprintLevel = Number(
    person.fingerprintLevel || 6
  );

  const hasNewFingerprint =
    person.fingerprint &&
    fingerprintLevel <= progress &&
    fingerprintLevel > seenLevel;

  if (hasNewUpdates || hasNewFingerprint) {
    return "updated";
  }

  return "read";
}

function bcpdMarkProfileRead(id) {
  const profiles = bcpdReadProfiles();

  profiles[id] = getProgress();

  localStorage.setItem(
    BCPD_PROFILE_KEY,
    JSON.stringify(profiles)
  );
}

function bcpdProfileBadge(person) {
  const status = bcpdProfileStatus(person);

  if (status === "new") {
    return `
      <span style="
        color:#60a5fa;
        font-size:11px;
        font-weight:bold;
      ">
        ● НОВОЕ ДОСЬЕ
      </span>
    `;
  }

  if (status === "updated") {
    return `
      <span style="
        color:#fbbf24;
        font-size:11px;
        font-weight:bold;
      ">
        ● ДОСЬЕ ОБНОВЛЕНО
      </span>
    `;
  }

  return `
    <span style="
      color:#94a3b8;
      font-size:11px;
    ">
      ✓ Просмотрено
    </span>
  `;
}

function bcpdProfileBorder(person) {
  const status = bcpdProfileStatus(person);

  if (status === "new") {
    return "border-color:#60a5fa;";
  }

  if (status === "updated") {
    return "border-color:#fbbf24;";
  }

  return "";
}

async function bcpdUpdateDesktopProfileCount() {
  const card = [...document.querySelectorAll(".app-card")]
    .find(item =>
      item.querySelector("h2")?.textContent.trim() ===
      "Подозреваемые"
    );

  if (!card) return;

  try {
    const suspects = await bcpdLoadData("suspects");

    const newCount = suspects.filter(
      person => bcpdProfileStatus(person) === "new"
    ).length;

    const updatedCount = suspects.filter(
      person => bcpdProfileStatus(person) === "updated"
    ).length;

    let label = card.querySelector(".bcpd-profile-count");

    if (!label) {
      label = document.createElement("p");
      label.className = "bcpd-profile-count";

      label.style.cssText = `
        color:#93c5fd;
        font-size:12px;
        font-weight:bold;
      `;

      card.insertBefore(
        label,
        card.querySelector("button")
      );
    }

    label.textContent = newCount || updatedCount
      ? `Новых: ${newCount} • Обновлённых: ${updatedCount}`
      : "Все досье просмотрены";

  } catch (error) {
    console.error(error);
  }
}// ==========================================
// BCPD — НЕПРОЧИТАННЫЕ ПЕРЕПИСКИ
// ==========================================

const BCPD_PHONE_KEY = "bridgeCreekReadPhone";

function bcpdReadPhone() {

  try {

    return new Set(
      JSON.parse(
        localStorage.getItem(BCPD_PHONE_KEY) || "[]"
      )
    );

  } catch (error) {

    return new Set();

  }
}

async function bcpdUpdateDesktopPhoneCount() {

  if (getProgress() < 3) return;

  const card = [...document.querySelectorAll(".app-card")]
    .find(item =>
      item.querySelector("h2")?.textContent.trim() ===
      "Телефон Лины"
    );

  if (!card) return;

  try {

    const dialogs = bcpdVisibleItems(
      await bcpdLoadData("phone")
    );

    const read = bcpdReadPhone();

    const unread = dialogs.filter(
      item => !read.has(item.id)
    ).length;

    let label = card.querySelector(".bcpd-phone-count");

    if (!label) {

      label = document.createElement("p");

      label.className = "bcpd-phone-count";

      label.style.cssText = `
        color:#93c5fd;
        font-size:12px;
        font-weight:bold;
      `;

      const button = card.querySelector("button");

      if (button && button.parentElement === card) {
        card.insertBefore(label, button);
      } else {
        card.appendChild(label);
      }
    }

    label.textContent = unread
      ? `Непрочитанных диалогов: ${unread}`
      : "Все переписки прочитаны";

  } catch (error) {

    console.error(error);

  }
}