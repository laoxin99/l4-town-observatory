"use strict";
const get = id => document.getElementById(id);
const make = (tag, text, className) => {
  const node = document.createElement(tag);
  if (text !== undefined) node.textContent = text;
  if (className) node.className = className;
  return node;
};
const places = ["住家", "公司", "饭店", "公园", "广场"];
const views = ["全镇", ..."ABCDEF"];
const tokens = new Map();
const viewButtons = new Map();
let replay = [];
let current = 0;
let selected = "全镇";
let interval = null;

for (const place of places) {
  const tile = make("div", undefined, "place");
  tile.dataset.place = place;
  const group = make("div", undefined, "tokens");
  tile.append(make("strong", place), group);
  get("map").append(tile);
  tokens.set(place, group);
}
for (const view of views) {
  const button = make("button", view);
  button.disabled = true;
  button.addEventListener("click", () => {
    selected = view;
    render();
  });
  viewButtons.set(view, button);
  get("views").append(button);
}

function metric(label, value, isMood) {
  const item = make("div", undefined, "metric");
  const display = isMood && value > 0 ? "+" + value : String(value);
  const track = make("span", undefined, isMood ? "track mood" : "track");
  const fill = make("i");
  fill.style.width = (isMood ? (value + 100) / 2 : value) + "%";
  track.setAttribute("aria-hidden", "true");
  track.append(fill);
  item.append(make("span", label + " " + display), track);
  return item;
}

function render() {
  const frame = replay[current];
  for (const [view, button] of viewButtons) button.setAttribute("aria-pressed", view === selected);
  for (const group of tokens.values()) group.replaceChildren();
  for (const person of frame.people) {
    const button = make("button", person.name, selected === person.name ? "chosen" : "");
    button.setAttribute("aria-label", "查看居民 " + person.name);
    button.onclick = () => {
      selected = person.name;
      render();
      viewButtons.get(person.name).focus();
    };
    tokens.get(person.place).append(button);
  }
  const panel = get("people");
  panel.replaceChildren();
  for (const person of frame.people) {
    if (selected !== "全镇" && selected !== person.name) continue;
    const card = make("article", undefined, "person");
    const meters = make("div", undefined, "meters");
    meters.append(metric("健康", person.health, false), metric("情绪", person.mood, true));
    card.append(make("b", "居民 " + person.name), make("p", person.place + " · " + person.action), meters);
    panel.append(card);
  }
  const time = [Math.floor(frame.minute / 60), frame.minute % 60].map(n => String(n).padStart(2, "0")).join(":");
  get("time").textContent = (frame.day === replay[0].day ? "" : "次日 ") + time;
  get("status").textContent = "第 " + (current + 1) + " / " + replay.length + " 帧 · 档案帧号 " + frame.frame;
  get("seek").value = current;
  get("back").disabled = current === 0;
  get("next").disabled = current === replay.length - 1;
}
function pause() {
  clearInterval(interval);
  interval = null;
  get("play").textContent = "播放";
}
function play() {
  pause();
  get("play").textContent = "暂停";
  interval = setInterval(() => {
    if (current === replay.length - 1) return pause();
    current += 1;
    render();
    if (current === replay.length - 1) pause();
  }, Number(get("speed").value));
}
get("play").onclick = () => {
  if (interval !== null) return pause();
  if (current === replay.length - 1) {
    current = 0;
    render();
  }
  play();
};
get("back").onclick = () => { pause(); current -= 1; render(); };
get("next").onclick = () => { pause(); current += 1; render(); };
get("seek").oninput = event => { pause(); current = Number(event.target.value); render(); };
get("speed").onchange = () => { if (interval !== null) play(); };

fetch("./replay.json")
  .then(response => {
    if (!response.ok) throw new Error("Replay unavailable");
    return response.json();
  })
  .then(data => {
    replay = data;
    render();
    get("play").disabled = false;
    get("seek").disabled = false;
    for (const button of viewButtons.values()) button.disabled = false;
  })
  .catch(() => {
    get("time").textContent = "载入失败";
    get("status").textContent = "回放暂时无法载入，请刷新重试。";
    get("status").classList.add("error");
  });
