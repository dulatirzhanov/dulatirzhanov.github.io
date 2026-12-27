/* Самопроверка «Готова ли школа к аккредитации»: 10 вопросов, баллы, три уровня готовности.
   Устроена как анкета школы (express-audit.js): сайт ничего не отправляет сам, результат уходит
   только через WhatsApp или почту посетителя. Черновик лежит в localStorage этого браузера
   и общий для трех языковых версий (ответы хранятся по номеру вопроса). */
(function () {
  const lang = window.CHECK_LANG || "ru";
  const t = window.CHECK_COPY[lang];
  const homes = { ru: "/ru/", kk: "/kz/", en: "/" };
  const routes = { ru: "../ru/readiness-check.html", kk: "../kz/readiness-check.html", en: "../en/readiness-check.html" };
  const locale = { ru: "ru-RU", kk: "kk-KZ", en: "en-GB" }[lang];
  const app = document.getElementById("checkApp");
  const AUTHOR_EMAIL = "d@dulatedu.com";
  const AUTHOR_WHATSAPP = "77761070090";
  const CALENDLY = "https://calendly.com/dulat/consultations";
  const DRAFT_KEY = "dulatedu.readinessCheck.v1";
  const LINK_LIMIT = 3500;
  const questions = t.questions;
  const total = questions.length;
  const MAX = total * 2;
  // Порядок показа: первым идет спокойный вопрос о плане развития, вопросы о лицензии и защите детей после него.
  // Ответы, баллы, черновик и печать по-прежнему считаются по номеру вопроса в readiness-copy.js.
  const ORDER = [4, 0, 1, 2, 3, 5, 6, 7, 8, 9];

  // Казахские названия месяцев есть не во всех браузерах: дата собирается вручную.
  const KK_MONTHS = ["қаңтар", "ақпан", "наурыз", "сәуір", "мамыр", "маусым", "шілде", "тамыз", "қыркүйек", "қазан", "қараша", "желтоқсан"];
  const formatDate = date => lang === "kk"
    ? `${date.getFullYear()} жылғы ${date.getDate()} ${KK_MONTHS[date.getMonth()]}`
    : new Intl.DateTimeFormat(locale, { day: "numeric", month: "long", year: "numeric" }).format(date);

  function escapeHtml(value) {
    return String(value == null ? "" : value).replaceAll("&", "&amp;").replaceAll("<", "&lt;").replaceAll(">", "&gt;").replaceAll('"', "&quot;");
  }

  function questionBlock(index) {
    const q = questions[index];
    const name = `q${index + 1}`;
    const mark = q.stop ? `<span class="check-stop">${t.stopMark}</span>` : "";
    const options = (q.options || t.options).map(([label, value]) => `<label class="check-option"><input type="radio" name="${name}" value="${value}"><span>${escapeHtml(label)}</span></label>`).join("");
    return `<fieldset class="check-q${q.stop ? " is-stop" : ""}" id="${q.id}" tabindex="-1" hidden><legend>${escapeHtml(q.title)}${mark}</legend><p class="check-text">${escapeHtml(q.text)}</p><div class="check-options">${options}</div><details class="audit-example"><summary>${t.whyLabel}</summary><p>${escapeHtml(q.why)}</p></details></fieldset>`;
  }

  app.innerHTML = `<div class="tool-view audit-view check-view">
    <nav class="tool-nav"><a href="${homes[lang]}">dulatedu.com</a><span class="language-switch"><a href="${routes.kk}"${lang === "kk" ? ' aria-current="page"' : ""}>KZ</a><a href="${routes.en}"${lang === "en" ? ' aria-current="page"' : ""}>EN</a><a href="${routes.ru}"${lang === "ru" ? ' aria-current="page"' : ""}>RU</a></span></nav>
    <main><header class="tool-hero"><div class="tool-eyebrow">${t.eyebrow}</div><h1>${t.title}</h1><p class="tool-lede" id="checkShort">${t.short}</p></header>
    <form id="checkForm" novalidate>
    <section class="check-resume" id="checkResume" hidden><h2 id="resumeTitle"></h2><p>${t.resumeText}</p>
      <div class="audit-actions"><button type="button" class="button primary" id="resumeMain"></button><button type="button" class="button" id="resumeOther"></button></div>
    </section>
    <section class="check-runner" id="checkRunner">
      <p class="check-count"><span id="progressText" aria-live="polite"></span> <span class="check-hint" id="stepHint">${t.hint}</span></p><div class="completion-bar"><span id="progressBar"></span></div>
      <div class="check-list">${ORDER.map(questionBlock).join("")}</div>
      <div class="check-nav"><button type="button" class="button quiet" id="stepBack">${t.back}</button><button type="button" class="button quiet" id="stepResult">${t.toResult}</button><button type="button" class="button primary" id="stepNext">${t.next}</button></div>
    </section>
    <section class="check-about" id="checkAbout"><p>${t.lede} ${t.metrics[1][1]}.</p><p class="privacy-note">${t.privacy}</p></section>
    <section class="check-result" id="checkResult" tabindex="-1" hidden aria-live="polite">
      <p class="check-rubric">${t.resultRubric}</p>
      <div class="check-score"><strong id="levelName"></strong><span id="scoreLine"></span></div>
      <div class="check-meter" aria-hidden="true"><span id="scoreBar"></span><i style="left:${8.5 / MAX * 100}%"></i><i style="left:${15.5 / MAX * 100}%"></i></div>
      <p class="check-level-text" id="levelText"></p>
      <p class="check-warning" id="stopWarning" hidden>${t.stopWarning}</p>
      <h2>${t.firstSteps}</h2>
      <ol class="check-steps" id="stepsList"></ol>
      <p class="check-method">${t.method}</p>
      <p class="check-method">${t.disclaimer}</p>
      <div class="audit-actions"><button type="button" class="button quiet" id="editAnswers">${t.edit}</button><button type="button" class="button quiet" id="clearCheck">${t.again}</button></div>
    </section>
    <section class="audit-complete check-talk" id="checkTalk" hidden><div><h2>${t.talkTitle}</h2><p>${t.talkText}</p></div>
      <div class="audit-actions"><a class="button primary" id="bookCall" href="${CALENDLY}" target="_blank" rel="noopener noreferrer">${t.book}</a></div>
      <label class="audit-field check-contact"><span>${t.contactLabel}</span><span class="audit-hint">${t.contactHint}</span><input name="contact" autocomplete="off"></label>
      <div class="audit-actions"><button type="button" class="button" id="sendWhatsApp">${t.sendWhatsApp}</button><button type="button" class="button" id="sendEmail">${t.sendEmail}</button></div>
      <p class="audit-status" id="checkStatus" role="status" aria-live="polite" hidden></p>
      <div class="audit-actions audit-actions-secondary"><button type="button" class="button" id="copyResult">${t.copy}</button><button type="button" class="button" id="printResult">${t.print}</button></div>
    </section></form>
    <section class="audit-print check-print print-only" id="checkPrint"></section>
    </main><footer class="tool-footer"><span>© 2026 Dulat Irzhanov</span><a href="${homes[lang]}">dulatedu.com</a></footer></div>`;

  const form = document.getElementById("checkForm");
  const contact = form.querySelector('input[name="contact"]');
  const status = document.getElementById("checkStatus");
  const resultBox = document.getElementById("checkResult");
  const talkBox = document.getElementById("checkTalk");

  function track(name, params) {
    if (typeof window.gtag === "function") window.gtag("event", name, params || {});
  }

  // Ответы по порядку вопросов: число 0, 1, 2 или null, если вопрос пропущен.
  function answers() {
    return questions.map((q, index) => {
      const checked = form.querySelector(`input[name="q${index + 1}"]:checked`);
      return checked ? Number(checked.value) : null;
    });
  }

  // Уровень: 0 рано, 1 основа есть, 2 близко к готовности.
  // «Нет» на вопросе, где процесс может остановиться, ограничивает уровень (решение заложено в тексте method).
  function evaluate(values) {
    const score = values.reduce((sum, value) => sum + (value || 0), 0);
    const stopZeros = questions.filter((q, index) => q.stop && values[index] === 0).length;
    let level = score >= 16 ? 2 : score >= 9 ? 1 : 0;
    if (stopZeros >= 2) level = 0;
    else if (stopZeros === 1) level = Math.min(level, 1);
    return { score, level, stopZeros };
  }

  // Первые шаги: сначала «нет» на отмеченных вопросах, потом остальные «нет», потом «частично».
  function gaps(values) {
    return questions.map((q, index) => ({ q, index, value: values[index] }))
      .filter(item => item.value !== null && item.value < 2)
      .sort((a, b) => (a.value - b.value) || (Number(b.q.stop) - Number(a.q.stop)) || (a.index - b.index));
  }

  function renderResult() {
    const values = answers();
    const { score, level, stopZeros } = evaluate(values);
    const info = t.levels[level];
    document.getElementById("levelName").textContent = info.name;
    document.getElementById("scoreLine").textContent = t.scoreLine(score, MAX);
    document.getElementById("scoreBar").style.width = `${score / MAX * 100}%`;
    document.getElementById("levelText").textContent = info.text;
    document.getElementById("stopWarning").hidden = stopZeros === 0;
    resultBox.dataset.level = String(level);
    const items = gaps(values);
    document.getElementById("stepsList").innerHTML = items.length
      ? items.map(item => `<li${item.q.stop && item.value === 0 ? ' class="is-stop"' : ""}><b>${escapeHtml(item.q.title)}</b> <span class="check-answer">(${(item.q.short || t.answerShort)[item.value]})</span><span>${escapeHtml(item.q.step)}</span></li>`).join("")
      : `<li class="is-clear"><span>${escapeHtml(t.allClear)}</span></li>`;
    renderPrint(values, score, level);
    return { score, level };
  }

  function renderPrint(values, score, level) {
    const rows = questions.map((q, index) => `<tr><th scope="row">${index + 1}. ${escapeHtml(q.title)}</th><td>${values[index] === null ? "" : (q.short || t.answerShort)[values[index]]}</td></tr>`).join("");
    const steps = gaps(values).map(item => `<li><b>${escapeHtml(item.q.title)}.</b> ${escapeHtml(item.q.step)}</li>`).join("");
    const who = contact.value.trim();
    document.getElementById("checkPrint").innerHTML = `<header class="cp-head"><p class="cp-side">dulatedu.com · ${escapeHtml(formatDate(new Date()))}</p><p class="cp-title">${t.title}</p><p class="cp-sub">${t.eyebrow}${who ? " · " + escapeHtml(who) : ""}</p></header>
      <div class="cp-result"><strong>${escapeHtml(t.levels[level].name)}</strong><span>${escapeHtml(t.scoreLine(score, MAX))}</span></div>
      <p class="cp-text">${escapeHtml(t.levels[level].text)}</p>
      <table class="cp-table"><tbody>${rows}</tbody></table>
      ${steps ? `<h2>${t.firstSteps}</h2><ol class="cp-steps">${steps}</ol>` : ""}
      <p class="cp-note">${escapeHtml(t.method)}</p><p class="cp-note">${escapeHtml(t.printNote)}</p>`;
  }

  const runner = document.getElementById("checkRunner");
  const about = document.getElementById("checkAbout");
  const back = document.getElementById("stepBack");
  const next = document.getElementById("stepNext");
  const toResult = document.getElementById("stepResult");
  const resume = document.getElementById("checkResume");
  const short = document.getElementById("checkShort");
  let position = 0;

  const isAnswered = place => answers()[ORDER[place]] !== null;
  const firstEmpty = () => ORDER.findIndex((question, place) => !isAnswered(place));

  // На странице всегда видно одно из трех: предложение продолжить, вопрос или результат.
  function showOnly(view) {
    resume.hidden = view !== "resume";
    runner.hidden = view !== "question";
    about.hidden = view !== "question" || position !== 0;
    resultBox.hidden = view !== "result";
    talkBox.hidden = view !== "result";
    short.hidden = view !== "question";
    if (view !== "result") status.hidden = true;
  }

  // Кнопка «назад» в браузере и жест на телефоне ведут к предыдущему вопросу, а не прочь со страницы.
  function remember(state, replace) {
    history[replace ? "replaceState" : "pushState"](state, "");
  }

  // Один вопрос на экране. focus нужен после ответа: экранный диктор читает следующий вопрос.
  function showStep(place, focus) {
    position = place;
    showOnly("question");
    const active = questions[ORDER[place]].id;
    form.querySelectorAll(".check-q").forEach(box => { box.hidden = box.id !== active; });
    document.getElementById("progressText").textContent = t.step(place + 1, total);
    document.getElementById("progressBar").style.width = `${(place + (isAnswered(place) ? 1 : 0)) / total * 100}%`;
    back.hidden = place === 0;
    document.getElementById("stepHint").hidden = place !== 0;
    updateNext();
    if (focus) {
      document.getElementById(active).focus({ preventScroll: true });
      if (runner.getBoundingClientRect().top < 0) runner.scrollIntoView({ block: "start" });
    }
  }

  function updateNext() {
    next.hidden = !isAnswered(position);
    next.textContent = position === total - 1 ? t.showResult : t.next;
    toResult.hidden = position === total - 1 || firstEmpty() !== -1;
  }

  function goNext() {
    if (!isAnswered(position)) return;
    if (position < total - 1) { openStep(position + 1); return; }
    const missing = firstEmpty();
    if (missing !== -1) openStep(missing);
    else openResult();
  }

  function openStep(place, replace) {
    remember({ view: "question", place }, replace);
    showStep(place, true);
  }

  function openResult() {
    remember({ view: "result" });
    showResult(true);
  }

  function saveDraft() {
    try {
      const values = answers();
      if (values.some(value => value !== null) || contact.value.trim()) localStorage.setItem(DRAFT_KEY, JSON.stringify({ answers: values, contact: contact.value }));
      else localStorage.removeItem(DRAFT_KEY);
    } catch (error) { /* хранилище недоступно: самопроверка работает без черновика */ }
  }

  function restoreDraft() {
    try {
      const data = JSON.parse(localStorage.getItem(DRAFT_KEY) || "null");
      if (!data || !Array.isArray(data.answers) || data.answers.length !== total) return false;
      data.answers.forEach((value, index) => {
        const input = form.querySelector(`input[name="q${index + 1}"][value="${value}"]`);
        if (input) input.checked = true;
      });
      if (typeof data.contact === "string") contact.value = data.contact;
      return data.answers.some(value => value !== null);
    } catch (error) { return false; }
  }

  // fresh: результат получен сейчас. При восстановлении черновика событие в счетчик не уходит.
  function showResult(fresh) {
    const { score, level } = renderResult();
    showOnly("result");
    resultBox.scrollIntoView({ block: "start" });
    resultBox.focus({ preventScroll: true });
    if (fresh) track("readiness_check_result", { level, score });
  }

  // Человек вернулся с сохраненными ответами: сначала выбор, старый результат сам не открывается.
  function showResume() {
    const place = firstEmpty();
    const done = place === -1;
    const main = document.getElementById("resumeMain");
    const other = document.getElementById("resumeOther");
    showOnly("resume");
    document.getElementById("resumeTitle").textContent = done ? t.resumeDone : t.resumePart(place + 1, total);
    main.textContent = done ? t.again : t.goOn;
    other.textContent = done ? t.seeResult : t.again;
    const restart = () => { track("readiness_check_resume", { choice: "restart" }); clearAnswers(); openStep(0); };
    const proceed = () => {
      track("readiness_check_resume", { choice: done ? "result" : "continue" });
      if (!done) { openStep(place); return; }
      remember({ view: "result" });
      showResult(false);
    };
    main.onclick = done ? restart : proceed;
    other.onclick = done ? proceed : restart;
  }

  function clearAnswers() {
    form.reset();
    try { localStorage.removeItem(DRAFT_KEY); } catch (error) { /* нечего удалять */ }
  }

  function showStatus(message, link) {
    status.textContent = message;
    if (link) {
      const a = document.createElement("a");
      a.href = link.href; a.target = "_blank"; a.rel = "noopener noreferrer"; a.textContent = link.text;
      status.append(" ", a);
    }
    status.hidden = false;
  }

  function reportText() {
    const values = answers();
    const { score, level } = evaluate(values);
    const lines = questions.map((q, index) => `${index + 1}. ${q.title}: ${values[index] === null ? "" : (q.short || t.answerShort)[values[index]]}`);
    return [t.reportTitle, formatDate(new Date()), "", `${t.reportResult}: ${t.levels[level].name}, ${t.scoreLine(score, MAX)}`, "", ...lines, "", `${t.reportContact}: ${contact.value.trim()}`, "", t.source].join("\n");
  }

  function contactReady() {
    if (contact.value.trim()) return true;
    showStatus(t.needContact);
    contact.focus();
    return false;
  }

  async function copyReport() {
    try { await navigator.clipboard.writeText(reportText()); return true; } catch (error) { return false; }
  }

  // Отчет короткий (десять строк), поэтому всегда помещается в ссылку; копирование оставлено на случай длинного контакта.
  async function sendWhatsApp() {
    if (!contactReady()) return;
    const text = encodeURIComponent(reportText());
    if (text.length > LINK_LIMIT) { showStatus((await copyReport()) ? t.copiedOnly : t.copyFailed); return; }
    const href = `https://wa.me/${AUTHOR_WHATSAPP}?text=${text}`;
    showStatus(t.openedWa, { href, text: t.openChat });
    window.open(href, "_blank", "noopener");
    track("readiness_check_send", { method: "whatsapp" });
  }

  function sendEmail() {
    if (!contactReady()) return;
    showStatus(t.openedMail);
    window.location.href = `mailto:${AUTHOR_EMAIL}?subject=${encodeURIComponent(t.emailSubject)}&body=${encodeURIComponent(reportText())}`;
    track("readiness_check_send", { method: "email" });
  }

  function printWhenReady() {
    renderResult();
    const faces = ['300 21pt "Source Serif 4"', '400 11pt "Source Serif 4"', '400 10pt "PT Sans"', '700 8pt "PT Sans"'];
    const sample = document.getElementById("checkPrint").textContent.slice(0, 400) + " Аәғқңөүұһі";
    Promise.all(faces.map(face => document.fonts.load(face, sample))).catch(() => {}).then(() => document.fonts.ready).then(() => window.print());
  }

  let started = false;
  const counted = new Set();
  form.addEventListener("change", event => {
    if (event.target.type !== "radio") return;
    if (!started) { started = true; track("readiness_check_start"); }
    if (!counted.has(position)) { counted.add(position); track("readiness_check_step", { step: position + 1, question: questions[ORDER[position]].id }); }
    saveDraft();
    updateNext();
  });
  // Касание или клик сразу ведет к следующему вопросу. С клавиатуры стрелки меняют ответ, дальше ведет кнопка.
  let pointed = false;
  form.addEventListener("pointerdown", event => { pointed = Boolean(event.target.closest(".check-option")); });
  form.addEventListener("keydown", () => { pointed = false; });
  let moving = 0;
  form.addEventListener("click", event => {
    if (event.target.type !== "radio" || !pointed) return;
    pointed = false;
    clearTimeout(moving);
    moving = setTimeout(goNext, 220);
  });
  form.addEventListener("submit", event => { event.preventDefault(); if (!runner.hidden) goNext(); });
  next.addEventListener("click", () => { clearTimeout(moving); goNext(); });
  back.addEventListener("click", () => { clearTimeout(moving); openStep(Math.max(position - 1, 0)); });
  toResult.addEventListener("click", () => { clearTimeout(moving); remember({ view: "result" }); showResult(false); });
  document.getElementById("editAnswers").addEventListener("click", () => openStep(0));
  contact.addEventListener("input", saveDraft);
  document.getElementById("sendWhatsApp").addEventListener("click", sendWhatsApp);
  document.getElementById("sendEmail").addEventListener("click", sendEmail);
  document.getElementById("bookCall").addEventListener("click", () => track("readiness_check_book"));
  document.getElementById("copyResult").addEventListener("click", async () => {
    showStatus((await copyReport()) ? t.copiedOnly : t.copyFailed);
    track("readiness_check_send", { method: "copy" });
  });
  document.getElementById("printResult").addEventListener("click", () => { printWhenReady(); track("readiness_check_send", { method: "print" }); });
  document.getElementById("clearCheck").addEventListener("click", () => {
    if (!window.confirm(t.confirmClear)) return;
    clearAnswers();
    openStep(0, true);
    window.scrollTo({ top: 0, behavior: "smooth" });
  });
  document.querySelectorAll(".audit-example").forEach(item => item.addEventListener("toggle", () => { if (item.open) track("readiness_check_why", { question: item.closest("fieldset").id }); }));

  function showState(state) {
    clearTimeout(moving);
    const hasAnswers = answers().some(value => value !== null);
    if (state && state.view === "result" && firstEmpty() === -1) showResult(false);
    else if (state && state.view === "question" && Number.isInteger(state.place)) showStep(hasAnswers ? state.place : 0, true);
    else if (hasAnswers) showResume();
    else showStep(0);
  }
  window.addEventListener("popstate", event => showState(event.state));

  // Смена языка посреди самопроверки продолжает с того же места без вопроса.
  const fromOtherLanguage = /\/tools\/(ru|kz|en)\/readiness-check\.html/.test(document.referrer) && document.referrer.startsWith(location.origin);
  const restored = restoreDraft();
  if (restored && fromOtherLanguage) {
    const place = firstEmpty();
    const state = place === -1 ? { view: "result" } : { view: "question", place };
    remember(state, true);
    showState(state);
  } else {
    remember({ view: "start" }, true);
    showState(null);
  }
})();
