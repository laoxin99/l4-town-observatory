"use strict";

const chinese = new URLSearchParams(location.search).get("lang") === "zh";
const player = document.getElementById("player");
const views = [document.getElementById("overview"), document.getElementById("street")];
const previous = document.getElementById("previous");
const next = document.getElementById("next");
const error = document.getElementById("error");

if (chinese) {
  document.documentElement.lang = "zh-CN";
  document.title = "智脑小镇｜七人主线回放";
  const labels = {
    research: "智脑小镇科研主页",
    home: "返回主页",
    language: "English",
    title: "七人全生态小镇回放",
    description: "用 24 秒回看科研主线的 48 帧连续记录，第 16,693 至 16,740 帧。",
    overview: "全镇视角",
    street: "街道视角",
    previous: "上一帧",
    next: "下一帧",
    instructions: "使用播放器暂停或拖动进度条。两种视角对应同一段记录。",
    "source-note": "三维画面依据居民记录中的位置和行动渲染。",
    archive: "打开早期六人交互回放"
  };
  for (const [id, label] of Object.entries(labels)) {
    document.getElementById(id).textContent = label;
  }
  const language = document.getElementById("language");
  language.href = "replay.html";
  language.lang = "en";
  language.hreflang = "en";
  document.getElementById("research").href = "zh.html";
  document.getElementById("home").href = "https://laoxin99.github.io/index-zh.html";
  document.getElementById("archive").href = "../?lang=zh";
  document.getElementById("views").setAttribute("aria-label", "回放控制");
  player.setAttribute("aria-label", "七人全生态小镇回放");
}

let pendingSwitch;
const frameLength = .5;
const lastFrame = 47;

function currentFrame() {
  return Math.min(lastFrame, Math.floor(player.currentTime / frameLength));
}

function updateFrameButtons() {
  const unavailable = player.readyState < 1 || Boolean(pendingSwitch);
  previous.disabled = unavailable || currentFrame() === 0;
  next.disabled = unavailable || currentFrame() === lastFrame;
}

function step(direction) {
  player.pause();
  player.currentTime = (currentFrame() + direction) * frameLength + .04;
  updateFrameButtons();
}

previous.addEventListener("click", () => step(-1));
next.addEventListener("click", () => step(1));
for (const event of ["loadedmetadata", "timeupdate", "emptied", "seeked"]) {
  player.addEventListener(event, updateFrameButtons);
}

function enableViews() {
  for (const button of views) button.disabled = false;
}

for (const button of views) {
  button.addEventListener("click", () => {
    if (button.getAttribute("aria-pressed") === "true") return;
    pendingSwitch = { time: player.currentTime, resume: !player.paused && !player.ended };
    for (const item of views) {
      item.setAttribute("aria-pressed", String(item === button));
      item.disabled = true;
    }
    error.hidden = true;
    updateFrameButtons();
    player.src = "ecology-replay-" + button.id + ".mp4";
  });
}

player.addEventListener("loadedmetadata", () => {
  if (!pendingSwitch) return;
  const { time, resume } = pendingSwitch;
  pendingSwitch = undefined;
  enableViews();
  player.currentTime = Math.min(time, player.duration);
  if (resume) player.play().catch(() => {});
});

player.addEventListener("error", () => {
  pendingSwitch = undefined;
  enableViews();
  updateFrameButtons();
  error.textContent = chinese
    ? "画面暂时无法加载，可切换视角后再试。"
    : "This view could not load. Try switching camera views.";
  error.hidden = false;
});
