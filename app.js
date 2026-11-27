const byId = (id) => document.getElementById(id);
function element(tag, text, css) {
  const node = document.createElement(tag);
  if (text !== undefined) node.textContent = text;
  if (css) node.className = css;
  return node;
}
function button(label, action, css) {
  const node = element("button", label, css);
  node.addEventListener("click", action);
  return node;
}
function read(key, fallback) {
  try {
    return JSON.parse(localStorage.getItem(key)) ?? fallback;
  } catch {
    return fallback;
  }
}
let storageAvailable = true;
function save(key, value) {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch {
    storageAvailable = false;
  }
}
const tracks = { dotnet: ".NET", rust: "Rust" };
const versions = {
  dotnet: "C# 15 · .NET 11",
  rust: "Rust 1.100.1 · Edition 2024",
};
const data = {};
const marks = read("handbook-marks-v1", {});
let track = read("handbook-track-v1", "dotnet");
if (!Object.hasOwn(tracks, track)) track = "dotnet";
let topic = "";
let round;
const labs = {
  dotnet: { name: "Рейтинг покупателей", source: "Program.cs" },
  rust: { name: "Отчёт о задержках", source: "src/main.rs" },
  ef: { name: "Запросы в EF Core", source: "Program.cs" },
  axum: { name: "HTTP API с Axum и SQLx", source: "src/lib.rs" },
};
const dbLab = () => (track === "dotnet" ? "ef" : "axum");

const interviewTopic = "Пробное интервью для опытного разработчика";
function matchingCards() {
  const query = byId("search").value.trim().toLocaleLowerCase("ru");
  const cards =
    topic === interviewTopic
      ? data[track]
          .filter((c) => c.interviewOrder)
          .sort((a, b) => a.interviewOrder - b.interviewOrder)
      : data[track];
  return cards.filter(
    (c) =>
      (!topic || topic === interviewTopic || c.topic === topic) &&
      (!byId("level").value || c.level === byId("level").value) &&
      (!byId("status").value ||
        (marks[c.id] || "new") === byId("status").value) &&
      [c.q, c.a, ...c.steps, c.follow, c.topic, c.code]
        .join(" ")
        .toLocaleLowerCase("ru")
        .includes(query),
  );
}
function answer(c) {
  const block = element("div", undefined, "answer");
  const shortAnswer = element("p");
  inline(shortAnswer, c.a);
  block.append(shortAnswer);
  if (c.code) {
    const sample = element("pre");
    sample.append(element("code", c.code));
    block.append(sample);
  }
  const steps = element("ol", undefined, "steps");
  for (const explanation of c.steps) {
    const step = element("li");
    inline(step, explanation);
    steps.append(step);
  }
  const follow = element("p");
  inline(follow, c.follow);
  block.append(
    element("h4", "По шагам"),
    steps,
    element("h4", "Уточнение на интервью"),
    follow,
  );
  const link = element("a", "Документация ↗");
  link.href = c.source;
  link.target = "_blank";
  link.rel = "noopener noreferrer";
  block.append(link);
  return block;
}
function mark(id, value) {
  marks[id] = value;
  save("handbook-marks-v1", marks);
  renderProgress();
}
function renderProgress() {
  const known = data[track].filter((c) => marks[c.id] === "ok").length;
  byId("progressText").textContent =
    "Изучено " +
    known +
    " из " +
    data[track].length +
    (storageAvailable ? "" : " · только в этой сессии");
  byId("meter").max = data[track].length;
  byId("meter").value = known;
}
function meta(c) {
  const label = { again: "Повторить", ok: "Знаю" }[marks[c.id]];
  return [c.topic, c.level, label].filter(Boolean).join("  /  ");
}
function list() {
  const cards = matchingCards();
  byId("found").textContent = "Найдено вопросов: " + cards.length;
  byId("train").disabled = !cards.length;
  const container = byId("questions");
  container.replaceChildren();
  if (!cards.length) {
    container.append(
      element("p", "По этим условиям вопросов нет."),
      button("Сбросить фильтры", reset),
    );
  }
  for (const c of cards) {
    const item = element("details");
    const title = element("summary");
    title.append(
      element("span", meta(c), "meta"),
      document.createTextNode(c.q),
    );
    item.append(title);
    item.addEventListener("toggle", () => {
      if (!item.open || item.children.length > 1) return;
      const detail = answer(c);
      const actions = element("div", undefined, "actions");
      for (const [value, label] of [
        ["again", "Повторить"],
        ["ok", "Знаю"],
      ]) {
        const choice = button(label, () => {
          mark(c.id, value);
          if (byId("status").value && byId("status").value !== value) {
            byId("status").focus();
            list();
            return;
          }
          title.firstChild.textContent = meta(c);
          for (const b of actions.children)
            b.setAttribute("aria-pressed", String(b === choice));
        });
        choice.setAttribute("aria-pressed", String(marks[c.id] === value));
        actions.append(choice);
      }
      detail.append(actions);
      item.append(detail);
    });
    container.append(item);
  }
}
function topics() {
  const counts = new Map([
    ["", data[track].length],
    [interviewTopic, data[track].filter((c) => c.interviewOrder).length],
  ]);
  for (const c of data[track])
    counts.set(c.topic, (counts.get(c.topic) || 0) + 1);
  byId("topic").replaceChildren();
  byId("topics").replaceChildren();
  for (const [name, count] of counts) {
    const label = name || "Все темы";
    byId("topic").add(new Option(label + " (" + count + ")", name));
    const b = button(
      label,
      () => chooseTopic(name),
      name === topic ? "active" : "",
    );
    b.dataset.topic = name;
    b.setAttribute("aria-pressed", String(name === topic));
    b.append(element("span", String(count)));
    byId("topics").append(b);
  }
}
function chooseTopic(name) {
  topic = name;
  byId("topic").value = name;
  for (const b of byId("topics").children) {
    const active = b.dataset.topic === topic;
    b.classList.toggle("active", active);
    b.setAttribute("aria-pressed", String(active));
  }
  list();
}
function reset() {
  for (const id of ["search", "level", "status"]) byId(id).value = "";
  chooseTopic("");
}
function switchTrack(name) {
  track = name;
  save("handbook-track-v1", name);
  for (const b of document.querySelectorAll("[data-track]")) {
    b.setAttribute("aria-pressed", String(b.dataset.track === track));
  }
  byId("series").textContent = versions[name];
  byId("lab").textContent = labs[name].name + " ↗";
  byId("dbLab").textContent = labs[dbLab()].name + " ↗";
  topics();
  reset();
  renderProgress();
}
function start() {
  const cards = matchingCards();
  if (!cards.length) return;
  for (let i = cards.length - 1; i > 0; --i) {
    const j = Math.floor(Math.random() * (i + 1));
    [cards[i], cards[j]] = [cards[j], cards[i]];
  }
  round = { cards: cards.slice(0, 10), index: 0, missed: [] };
  byId("dialogTitle").textContent = "Тренировка · " + tracks[track];
  next();
  byId("session").showModal();
}
function next() {
  const { cards, index, missed } = round;
  const body = byId("sessionBody");
  body.replaceChildren();
  if (index === cards.length) {
    body.append(
      element("h3", "Раунд завершён"),
      element(
        "p",
        "Ответили уверенно: " + (index - missed.length) + " из " + index + ".",
      ),
    );
    if (missed.length) {
      body.append(
        button(
          "Повторить сложные (" + missed.length + ")",
          () => {
            round = { cards: missed, index: 0, missed: [] };
            next();
          },
          "accent",
        ),
      );
    } else
      body.append(
        button("К вопросам", () => byId("session").close(), "accent"),
      );
    return;
  }
  const c = cards[index];
  const heading = element("h3", c.q);
  heading.tabIndex = -1;
  body.append(
    element("p", index + 1 + " / " + cards.length + " · " + c.topic, "meta"),
    heading,
    element("p", "Ответьте вслух, затем сверьтесь с разбором."),
  );
  const show = button(
    "Показать ответ",
    () => {
      show.remove();
      const actions = element("div", undefined, "actions");
      for (const [value, label] of [
        ["again", "Нужно повторить"],
        ["ok", "Знаю →"],
      ]) {
        actions.append(
          button(
            label,
            () => {
              mark(c.id, value);
              if (value === "again") missed.push(c);
              round.index++;
              next();
            },
            value === "ok" ? "accent" : "",
          ),
        );
      }
      body.append(answer(c), actions);
      actions.firstChild.focus({ preventScroll: true });
    },
    "accent",
  );
  body.append(show);
  byId("session").scrollTop = 0;
  if (byId("session").open) heading.focus();
}
async function lab(name) {
  const body = byId("sessionBody");
  const base = "labs/" + name + "/";
  const title = labs[name].name;
  byId("dialogTitle").textContent = title;
  body.replaceChildren(element("p", "Загружаем задание…"));
  byId("session").showModal();
  try {
    const [guide, source] = await Promise.all(
      ["README.md", labs[name].source].map(async (file) => {
        const response = await fetch(base + file);
        if (!response.ok) throw Error();
        return response.text();
      }),
    );
    if (byId("dialogTitle").textContent !== title) return;
    renderGuide(body, guide);
    const solution = element("details");
    solution.append(
      element("summary", "Эталонное решение · " + labs[name].source),
      element("pre", source),
    );
    body.append(solution);
  } catch {
    if (byId("dialogTitle").textContent === title)
      body.textContent =
        "Откройте файл " + base + "README.md в каталоге проекта.";
  }
}
function inline(node, content) {
  const tokens = content.split(/(\[[^\]]+\]\(https?:\/\/[^)]+\)|`[^`]+`)/g);
  for (const token of tokens) {
    const match = /^\[([^\]]+)\]\((https?:\/\/[^)]+)\)$/.exec(token);
    if (match) {
      const link = element("a", match[1]);
      link.href = match[2];
      link.target = "_blank";
      link.rel = "noopener";
      node.append(link);
    } else if (token.startsWith("`") && token.endsWith("`")) {
      node.append(element("code", token.slice(1, -1)));
    } else node.append(document.createTextNode(token));
  }
}
function renderGuide(body, markdown) {
  body.replaceChildren();
  let block = null;
  let table = null;
  for (const line of markdown.split(/\r?\n/)) {
    if (line.startsWith("```")) {
      if (block) {
        body.append(block);
        block = null;
      } else block = element("pre", "");
    } else if (block) block.textContent += line + "\n";
    else if (line.startsWith("|")) {
      if (/^[| :\-]+$/.test(line)) continue;
      const cellType = table ? "td" : "th";
      if (!table) {
        table = element("table");
        body.append(table);
      }
      const row = table.insertRow();
      for (const col of line.slice(1, -1).split("|")) {
        const cell = element(cellType);
        inline(cell, col.trim());
        row.append(cell);
      }
    } else {
      table = null;
      if (!line.trim()) continue;
      const heading = /^#{1,6}\s+/.exec(line);
      const node = element(
        heading ? (heading[0].length === 2 ? "h3" : "h4") : "p",
      );
      inline(node, line.replace(/^#{1,6}\s+/, ""));
      body.append(node);
    }
  }
}
for (const b of document.querySelectorAll("[data-track]")) {
  b.disabled = true;
  b.onclick = () => switchTrack(b.dataset.track);
}
byId("topic").onchange = (e) => chooseTopic(e.target.value);
for (const id of ["search", "level", "status"]) byId(id).oninput = list;
byId("train").onclick = start;
byId("lab").onclick = () => lab(track);
byId("dbLab").onclick = () => lab(dbLab());
byId("close").onclick = () => byId("session").close();
byId("session").onclose = list;
try {
  await Promise.all(
    Object.keys(tracks).map(async (name) => {
      const res = await fetch("data/" + name + ".json");
      if (!res.ok) throw Error();
      data[name] = await res.json();
    }),
  );
  switchTrack(track);
  byId("loading").hidden = true;
  byId("workspace").hidden = false;
  for (const b of document.querySelectorAll("[data-track]")) b.disabled = false;
} catch {
  byId("loading").textContent =
    "Не удалось загрузить вопросы. Запустите npm start из каталога проекта и обновите страницу.";
}
