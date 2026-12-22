const stateKey = "golden-drop-save";

const upgrades = [
  { id: "finger", name: "Крепкий палец", description: "+1 за клик", icon: "☝", accent: "#f8c75a", baseCost: 15, type: "click", value: 1 },
  { id: "worker", name: "Помощник", description: "+1 монета / сек", icon: "☺", accent: "#91b9a0", baseCost: 30, type: "auto", value: 1 },
  { id: "drill", name: "Золотая дрель", description: "+5 за клик", icon: "◆", accent: "#e79a79", baseCost: 250, type: "click", value: 5 },
  { id: "machine", name: "Автоматы", description: "+12 монет / сек", icon: "⚙", accent: "#9daaca", baseCost: 500, type: "auto", value: 12 },
  { id: "yashyaldoman", name: "Яшялудоман", description: "Сбросить всё", icon: "★", accent: "#ee6d8b", baseCost: 5000, type: "reset", value: 0 },
];

const defaultState = {
  coins: 0,
  clickPower: 1,
  perSecond: 0,
  bought: {},
};

let state = load();

const coinsEl = document.querySelector("#coins");
const perSecondEl = document.querySelector("#per-second");
const perClickEl = document.querySelector("#per-click");
const orbValueEl = document.querySelector("#orb-value");
const orbEl = document.querySelector("#orb");
const upgradesEl = document.querySelector("#upgrades");
const countEl = document.querySelector("#shop-count");
const toastEl = document.querySelector("#toast");
const resetBannerEl = document.querySelector("#reset-banner");
const closeResetBannerEl = document.querySelector("#close-reset-banner");
let toastTimer;

function load() {
  try {
    return { ...defaultState, ...JSON.parse(localStorage.getItem(stateKey) || "{}") };
  } catch {
    return { ...defaultState };
  }
}

function save() {
  localStorage.setItem(stateKey, JSON.stringify(state));
}

function format(number) {
  if (number < 1000) return Math.floor(number).toString();
  const units = ["K", "M", "B", "T"];
  let unit = -1;
  do {
    number /= 1000;
    unit++;
  } while (number >= 1000 && unit < units.length - 1);
  return `${number >= 100 ? number.toFixed(0) : number.toFixed(1)}${units[unit]}`;
}

function cost(upgrade) {
  const owned = state.bought[upgrade.id] || 0;
  return Math.floor(upgrade.baseCost * Math.pow(1.55, owned));
}

function render() {
  coinsEl.textContent = format(state.coins);
  perSecondEl.textContent = format(state.perSecond);
  perClickEl.textContent = format(state.clickPower);
  orbValueEl.textContent = `+${format(state.clickPower)}`;

  const totalBought = Object.values(state.bought).reduce((sum, count) => sum + count, 0);
  countEl.textContent = `${totalBought} ${totalBought === 1 ? "покупка" : "покупок"}`;

  upgradesEl.innerHTML = upgrades.map((upgrade) => {
    const owned = state.bought[upgrade.id] || 0;
    const price = cost(upgrade);
    return `
      <button class="upgrade" data-id="${upgrade.id}" ${state.coins < price ? "disabled" : ""}
        style="--accent:${upgrade.accent}">
        <span class="upgrade-icon">${upgrade.icon}</span>
        <span class="upgrade-info">
          <strong>${upgrade.name} <span>×${owned}</span></strong>
          <small>${upgrade.description}</small>
        </span>
        <span class="price">${format(price)}</span>
      </button>`;
  }).join("");
}

function showToast(message) {
  toastEl.textContent = message;
  toastEl.classList.add("visible");
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => toastEl.classList.remove("visible"), 1200);
}

function showResetBanner() {
  resetBannerEl.classList.add("visible");
  closeResetBannerEl.focus();
}

closeResetBannerEl.addEventListener("click", () => {
  resetBannerEl.classList.remove("visible");
});

function addClick(event) {
  state.coins += state.clickPower;
  orbEl.classList.add("pressed");
  setTimeout(() => orbEl.classList.remove("pressed"), 70);

  const rect = orbEl.getBoundingClientRect();
  const x = event.clientX || rect.left + rect.width / 2;
  const y = event.clientY || rect.top + rect.height / 2;
  const pop = document.createElement("span");
  pop.className = "coin-pop";
  pop.textContent = `+${format(state.clickPower)}`;
  pop.style.left = `${x}px`;
  pop.style.top = `${y}px`;
  document.body.append(pop);
  pop.addEventListener("animationend", () => pop.remove());

  save();
  render();
}

orbEl.addEventListener("pointerdown", (event) => {
  event.preventDefault();
  addClick(event);
});
orbEl.addEventListener("keydown", (event) => {
  if (event.key === "Enter" || event.key === " ") {
    event.preventDefault();
    addClick({});
  }
});

upgradesEl.addEventListener("click", (event) => {
  const button = event.target.closest(".upgrade");
  if (!button) return;

  const upgrade = upgrades.find((item) => item.id === button.dataset.id);
  const price = cost(upgrade);
  if (state.coins < price) {
    showToast("Недостаточно монет");
    return;
  }

  state.coins -= price;
  state.bought[upgrade.id] = (state.bought[upgrade.id] || 0) + 1;
  if (upgrade.type === "click") state.clickPower += upgrade.value;
  if (upgrade.type === "auto") state.perSecond += upgrade.value;
  if (upgrade.type === "reset") {
    state = { ...defaultState, bought: {} };
    save();
    render();
    showResetBanner();
    return;
  }

  showToast(`${upgrade.name} улучшен`);
  save();
  render();
});

document.querySelector("#reset").addEventListener("click", () => {
  if (!confirm("Начать с нуля? Весь прогресс будет удалён.")) return;
  state = { ...defaultState, bought: {} };
  save();
  render();
  showToast("Прогресс сброшен");
});

setInterval(() => {
  if (state.perSecond <= 0) return;
  state.coins += state.perSecond / 10;
  save();
  render();
}, 100);

render();
