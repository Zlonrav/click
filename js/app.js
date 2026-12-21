// ================= БАЗА ДАННЫХ ПРОФИЛЕЙ =================
let db = JSON.parse(localStorage.getItem('click_')) || { profiles: {}, lastActive: null };
let state = {};

function saveDb() {
  localStorage.setItem('click_', JSON.stringify(db));
}

function saveState() {
  if (state.petName) {
    db.profiles[state.petName] = state;
    db.lastActive = state.petName;
    saveDb();
  }
  updateUI();
}

function ensureStateDefaults() {
  if (state.totalStarsEarned === undefined) state.totalStarsEarned = state.stars || 0;
  if (state.coins === undefined) state.coins = 0;
  if (state.totalPaidRubles === undefined) state.totalPaidRubles = 0;
  if (state.dailyEarned === undefined) state.dailyEarned = 0;
  if (!state.dailyEarnedDate) state.dailyEarnedDate = new Date().toDateString();
  if (!state.cycleStartDate) state.cycleStartDate = getMondayOfWeek(new Date()).toISOString();
  if (state.lastExchangeDate === undefined) state.lastExchangeDate = null;
  if (!state.streakCountedDate && state.lastDate) state.streakCountedDate = state.lastDate;
  if (!state.achievements) state.achievements = [];
  if (!state.dailyStats) state.dailyStats = {}; // { "2026-12-21": { earned: 0, activeMs: 0 } }
  cleanupOldDailyStats();
  saveState();
}

function getTodayKey() {
  const d = new Date();
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

function cleanupOldDailyStats() {
  if (!state.dailyStats) return;
  const cutoff = new Date();
  cutoff.setHours(0, 0, 0, 0);
  cutoff.setDate(cutoff.getDate() - 30);

  for (const dateKey in state.dailyStats) {
    const entryDate = new Date(dateKey + 'T00:00:00');
    if (isNaN(entryDate.getTime()) || entryDate < cutoff) {
      delete state.dailyStats[dateKey];
    }
  }
}

function resetDailyIfNeeded() {
  const today = new Date().toDateString();
  if (state.dailyEarnedDate !== today) {
    state.dailyEarned = 0;
    state.dailyEarnedDate = today;
    saveState();
  }
}

// ================= ЛОГИКА УРОВНЕЙ =================

const levelList = [
  { name: "Малыш", stars: 0 }, { name: "Новичок", stars: 1000 }, { name: "Стажёр", stars: 2500 },
  { name: "Кликер", stars: 5000 }, { name: "Искатель", stars: 8000 }, { name: "Добытчик", stars: 12000 },
  { name: "Старатель", stars: 17000 }, { name: "Ловкач", stars: 23000 }, { name: "Мастер", stars: 30000 },
  { name: "Профи", stars: 40000 }, { name: "Мастер клика", stars: 55000 }, { name: "Хранитель монет", stars: 75000 },
  { name: "Богач", stars: 100000 }, { name: "Легенда", stars: 130000 }, { name: "Магнат", stars: 170000 },
  { name: "Миллионер", stars: 220000 }, { name: "Олигарх", stars: 280000 }, { name: "Властелин монет", stars: 350000 },
  { name: "Бог кликера", stars: 450000 }, { name: "Космос", stars: 600000 }
];

function updateLevel() {
  const lvlBox = document.getElementById('level-container');
  if (!lvlBox) return;
  
  // Магия центрирования: делаем контейнер флексом
  lvlBox.style.display = 'flex';
  lvlBox.style.flexDirection = 'column';
  lvlBox.style.alignItems = 'center';
  lvlBox.style.width = '100%';
  
  const total = state.totalStarsEarned || 0;
  let currentLevel = levelList[0];
  let nextLevel = levelList[1];

  for (let i = 0; i < levelList.length; i++) {
    if (total >= levelList[i].stars) {
      currentLevel = levelList[i];
      nextLevel = levelList[i + 1] || levelList[i]; 
    } else {
      break; 
    }
  }

  let progress = 100;
  let starsLeft = 0;

  if (nextLevel.name !== currentLevel.name) {
    const range = nextLevel.stars - currentLevel.stars;
    const currentProgress = total - currentLevel.stars;
    progress = Math.min(100, (currentProgress / range) * 100);
    starsLeft = nextLevel.stars - total;
  }
  
  lvlBox.innerHTML = `
    <div style="font-size:14px; font-weight:bold; color:#555; margin-top:10px; text-align: center;">
      Звание: <span style="color:var(--main-color); font-size:16px;">${currentLevel.name}</span>
    </div>
    <!-- Полоске задаем ширину 80% и максимальную 250px, чтобы она была аккуратной и центрировалась -->
    <div class="level-bar-container" style="margin-top: 5px; width: 80%; max-width: 250px;">
      <div class="level-bar" style="width: ${progress}%;"></div>
    </div>
    <div class="level-text" style="font-size: 13px; color: var(--text-muted); margin-top: 7px; opacity: 0.5; font-weight: normal; text-align: center;">
      ${nextLevel.name !== currentLevel.name ? `До звания "${nextLevel.name}": ${starsLeft} <img src="img/ruble.png" alt="" style="width:14px; height:14px; vertical-align:middle; filter: grayscale(1) brightness(1.15);">` : `Максимальное звание достигнуто!`}
    </div>
  `;
}

// ================= ДОСТИЖЕНИЯ =================
let allAchievements = levelList.slice(1).map((lvl, index) => ({
  id: 'lvl_' + index,
  icon: '<img src="img/ruble.png" alt="" style="width:32px; height:32px; vertical-align:middle; filter: grayscale(1) brightness(1.15);">',
  title: `Звание: ${lvl.name}`,
  desc: `Накликай ${lvl.stars} монет`,
  check: (s) => (s.totalStarsEarned || 0) >= lvl.stars
}));

allAchievements = allAchievements.concat([
  { id: 'streak_7', icon: '🧭', title: 'Юный следопыт', desc: 'Кликай 7 дней подряд', check: (s) => s.streak >= 7 },
  { id: 'streak_14', icon: '🏹', title: 'Меткий стрелок', desc: 'Кликай 14 дней подряд', check: (s) => s.streak >= 14 },
  { id: 'streak_21', icon: '🗺️', title: 'Искатель сокровищ', desc: 'Кликай 21 день подряд', check: (s) => s.streak >= 21 },
  { id: 'streak_28', icon: '🌙', title: 'Лунный рыцарь', desc: 'Кликай 28 дней подряд', check: (s) => s.streak >= 28 },
  { id: 'streak_35', icon: '🥉', title: 'Бронзовый страж', desc: 'Кликай 35 дней подряд', check: (s) => s.streak >= 35 },
  { id: 'streak_42', icon: '🥈', title: 'Серебряный страж', desc: 'Кликай 42 дня подряд', check: (s) => s.streak >= 42 },
  { id: 'streak_49', icon: '🥇', title: 'Золотой страж', desc: 'Кликай 49 дней подряд', check: (s) => s.streak >= 49 },
  { id: 'streak_56', icon: '🔥', title: 'Огненный дракон', desc: 'Кликай 56 дней подряд', check: (s) => s.streak >= 56 },
  { id: 'streak_70', icon: '🚀', title: 'Космический рейнджер', desc: 'Кликай 70 дней подряд', check: (s) => s.streak >= 70 },
  { id: 'streak_84', icon: '⏳', title: 'Повелитель времени', desc: 'Кликай 84 дня подряд', check: (s) => s.streak >= 84 },
  { id: 'streak_105', icon: '⚡', title: 'Громовержец', desc: 'Кликай 105 дней подряд', check: (s) => s.streak >= 105 },
  { id: 'streak_126', icon: '🏆', title: 'Гранд-мастер', desc: 'Кликай 126 дней подряд', check: (s) => s.streak >= 126 },
  { id: 'streak_150', icon: '🎯', title: 'Снайпер клика', desc: 'Кликай 150 дней подряд', check: (s) => s.streak >= 150 },
  { id: 'streak_182', icon: '🦸', title: 'Супергерой', desc: 'Кликай 182 дня подряд', check: (s) => s.streak >= 182 },
  { id: 'streak_210', icon: '🐉', title: 'Укротитель драконов', desc: 'Кликай 210 дней подряд', check: (s) => s.streak >= 210 },
  { id: 'streak_240', icon: '🧙‍♂️', title: 'Архимаг', desc: 'Кликай 240 дней подряд', check: (s) => s.streak >= 240 },
  { id: 'streak_270', icon: '🔮', title: 'Верховный маг', desc: 'Кликай 270 дней подряд', check: (s) => s.streak >= 270 },
  { id: 'streak_300', icon: '👑', title: 'Король кликера', desc: 'Кликай 300 дней подряд', check: (s) => s.streak >= 300 },
  { id: 'streak_330', icon: '🌌', title: 'Космический император', desc: 'Кликай 330 дней подряд', check: (s) => s.streak >= 330 },
  { id: 'streak_365', icon: '🎆', title: 'Легенда года', desc: 'Кликай 365 дней подряд!', check: (s) => s.streak >= 365 },
]);

function openAchievements() {
  if (!checkAuth()) return;
  hideAllViews();
  document.getElementById('achievements-view').style.display = 'flex';
  renderAchievements();
  renderCoinsBlock();
  startExchangeTimer();
}

function renderAchievements() {
  const container = document.getElementById('achievements-list');
  const userAchievements = state.achievements || []; 

  container.innerHTML = allAchievements.map(ach => {
    const isUnlocked = userAchievements.includes(ach.id);
    return `
      <div class="ach-item ${isUnlocked ? 'unlocked' : 'locked'}">
        <div class="ach-icon">${ach.icon}</div>
        <div class="ach-info">
          <h4>${ach.title}</h4>
          <p>${ach.desc}</p>
        </div>
      </div>
    `;
  }).join('');
}

function checkNewAchievements() {
  if (!state.achievements) state.achievements = []; 
  allAchievements.forEach(ach => {
    if (!state.achievements.includes(ach.id) && ach.check(state)) {
      state.achievements.push(ach.id);
      saveState();
      showToast(`🏆 Новое достижение: ${ach.title}!`, 'top');
    }
  });
}

// ================= КЛИКЕР МОНЕТ =================
const EARN_COOLDOWN_MS = 250; // 0 = без задержки; задать мс для включения кулдауна
let earnCooldown = false;

let escapeTimer = null;

let isRedCoin = false;
let redCoinTimer = null;
let iceHitsLeft = 0;
let iceSlideAnimId = null;
let iceVx = 0;
let iceVy = 0;

function stopIceSlide() {
  if (iceSlideAnimId) {
    cancelAnimationFrame(iceSlideAnimId);
    iceSlideAnimId = null;
  }
  iceVx = 0;
  iceVy = 0;
}

let fiveCoinsAnimId = null;

function stopFiveCoinsPhysics() {
  if (fiveCoinsAnimId) {
    cancelAnimationFrame(fiveCoinsAnimId);
    fiveCoinsAnimId = null;
  }
}

function startFiveCoinsPhysics(parent, mainBtn) {
  stopFiveCoinsPhysics();
  const fakeBtns = Array.from(document.querySelectorAll('#fake-coins-layer .fake-coin-btn'));
  const allBtns = [mainBtn, ...fakeBtns];
  const pad = 15;

  // Создаём физические тела для каждой монеты
  const bodies = allBtns.map(el => {
    const angle = Math.random() * Math.PI * 2;
    const speed = 2.2 + Math.random() * 1.2; // Скорость 2.2 - 3.4 px/кадр
    return {
      el,
      x: parseFloat(el.style.left) || pad,
      y: parseFloat(el.style.top) || pad,
      vx: Math.cos(angle) * speed,
      vy: Math.sin(angle) * speed
    };
  });

  function step() {
    // Оставляем только те монеты, которые ещё есть на экране
    const active = bodies.filter(b => document.body.contains(b.el));
    if (active.length <= 1) {
      fiveCoinsAnimId = null;
      return;
    }

    const size = active[0].el.offsetWidth || 60;
    const radius = size / 2;
    const maxX = Math.max(pad, parent.clientWidth - size - pad);
    const maxY = Math.max(pad, parent.clientHeight - size - pad);

    // 1. Движение и отскок от стен
    for (const b of active) {
      b.x += b.vx;
      b.y += b.vy;

      if (b.x <= pad) { b.x = pad; b.vx = Math.abs(b.vx); }
      if (b.x >= maxX) { b.x = maxX; b.vx = -Math.abs(b.vx); }
      if (b.y <= pad) { b.y = pad; b.vy = Math.abs(b.vy); }
      if (b.y >= maxY) { b.y = maxY; b.vy = -Math.abs(b.vy); }
    }

    // 2. Упругие столкновения монет друг с другом
    for (let i = 0; i < active.length; i++) {
      for (let j = i + 1; j < active.length; j++) {
        const a = active[i];
        const b = active[j];
        const dx = (b.x + radius) - (a.x + radius);
        const dy = (b.y + radius) - (a.y + radius);
        const dist = Math.hypot(dx, dy);
        const minDist = radius * 2;

        if (dist > 0 && dist < minDist) {
          const nx = dx / dist;
          const ny = dy / dist;

          // Раздвигаем монеты, чтобы они не слипались
          const overlap = (minDist - dist) / 2;
          a.x -= nx * overlap;
          a.y -= ny * overlap;
          b.x += nx * overlap;
          b.y += ny * overlap;

          // Обмен скоростями вдоль нормали столкновения
          const p = (a.vx - b.vx) * nx + (a.vy - b.vy) * ny;
          if (p > 0) {
            a.vx -= p * nx;
            a.vy -= p * ny;
            b.vx += p * nx;
            b.vy += p * ny;
          }
        }
      }
    }

    // 3. Применяем новые координаты в DOM
    for (const b of active) {
      b.el.style.left = b.x + 'px';
      b.el.style.top = b.y + 'px';
    }

    fiveCoinsAnimId = requestAnimationFrame(step);
  }

  fiveCoinsAnimId = requestAnimationFrame(step);
}

function startIceSlide() {
  stopIceSlide();
  const btn = document.getElementById('earn-star-btn');
  const parent = document.getElementById('dashboard-view');
  if (!btn || !parent) return;

  const pad = 15;
  const size = btn.offsetWidth || 120;
  const startPos = getRandomCoords(parent, size);
  let x = startPos.x;
  let y = startPos.y;

  btn.style.position = 'absolute';
  btn.style.left = x + 'px';
  btn.style.top = y + 'px';

  // Случайное направление скольжения (начальная скорость 1.8 px/кадр)
  const angle = Math.random() * Math.PI * 2;
  const speed = 1.8;
  iceVx = Math.cos(angle) * speed;
  iceVy = Math.sin(angle) * speed;

  function step() {
    if (iceHitsLeft <= 0) {
      iceSlideAnimId = null;
      return;
    }
    const maxX = Math.max(pad, parent.clientWidth - btn.offsetWidth - pad);
    const maxY = Math.max(pad, parent.clientHeight - btn.offsetHeight - pad);

    x += iceVx;
    y += iceVy;

    if (x <= pad) { x = pad; iceVx = Math.abs(iceVx); }
    if (x >= maxX) { x = maxX; iceVx = -Math.abs(iceVx); }
    if (y <= pad) { y = pad; iceVy = Math.abs(iceVy); }
    if (y >= maxY) { y = maxY; iceVy = -Math.abs(iceVy); }

    btn.style.left = x + 'px';
    btn.style.top = y + 'px';

    iceSlideAnimId = requestAnimationFrame(step);
  }

  iceSlideAnimId = requestAnimationFrame(step);
}

function clearIceCoin() {
  stopIceSlide();
  iceHitsLeft = 0;
  const btn = document.getElementById('earn-star-btn');
  if (btn) btn.classList.remove('ice-coin-3', 'ice-coin-2', 'ice-coin-1');
}

let gravityHitsLeft = 0;
let gravityAnimId = null;

function stopGravityCoin() {
  if (gravityAnimId) {
    cancelAnimationFrame(gravityAnimId);
    gravityAnimId = null;
  }
}

function clearGravityCoin() {
  stopGravityCoin();
  gravityHitsLeft = 0;
  const btn = document.getElementById('earn-star-btn');
  if (btn) btn.classList.remove('gravity-coin');
}

function startGravityCoin() {
  clearGravityCoin();
  const btn = document.getElementById('earn-star-btn');
  const parent = document.getElementById('dashboard-view');
  if (!btn || !parent) return;

  gravityHitsLeft = 3;
  btn.classList.add('gravity-coin');

  const pad = 15;
  const size = btn.offsetWidth || 120;
  const maxX = Math.max(pad, parent.clientWidth - size - pad);
  const maxY = Math.max(pad, parent.clientHeight - size - pad);

  const dirs = ['down', 'up', 'left', 'right'];
  const dir = dirs[Math.floor(Math.random() * dirs.length)];

  const g = 0.45;      // Ускорение гравитации
  const bounce = 0.80; // Затухание отскока
  const tangentSpeed = (Math.random() < 0.5 ? -1 : 1) * (2.5 + Math.random() * 1.5);

  let x = pad;
  let y = pad;
  let vx = 0;
  let vy = 0;
  let gx = 0;
  let gy = 0;

  if (dir === 'down') {
    x = Math.floor(pad + Math.random() * (maxX - pad));
    y = pad + 10;
    vx = tangentSpeed;
    gy = g;
  } else if (dir === 'up') {
    x = Math.floor(pad + Math.random() * (maxX - pad));
    y = Math.max(pad, maxY - 10);
    vx = tangentSpeed;
    gy = -g;
  } else if (dir === 'left') {
    x = Math.max(pad, maxX - 10);
    y = Math.floor(pad + Math.random() * (maxY - pad));
    vy = tangentSpeed;
    gx = -g;
  } else if (dir === 'right') {
    x = pad + 10;
    y = Math.floor(pad + Math.random() * (maxY - pad));
    vy = tangentSpeed;
    gx = g;
  }

  btn.style.position = 'absolute';
  btn.style.left = x + 'px';
  btn.style.top = y + 'px';

  function step() {
    if (gravityHitsLeft <= 0) {
      gravityAnimId = null;
      return;
    }

    const curMaxX = Math.max(pad, parent.clientWidth - btn.offsetWidth - pad);
    const curMaxY = Math.max(pad, parent.clientHeight - btn.offsetHeight - pad);

    vx += gx;
    vy += gy;
    x += vx;
    y += vy;

    // Вертикальная гравитация (вниз или вверх)
    if (dir === 'down' || dir === 'up') {
      if (x <= pad) { x = pad; vx = Math.abs(vx); }
      if (x >= curMaxX) { x = curMaxX; vx = -Math.abs(vx); }

      const hitFloor = dir === 'down' && y >= curMaxY;
      const hitCeiling = dir === 'up' && y <= pad;

      if (hitFloor || hitCeiling) {
        y = hitFloor ? curMaxY : pad;
        vy = -vy * bounce;
        vx *= 0.94;

        if (Math.abs(vy) < 1.5) {
          btn.style.left = x + 'px';
          btn.style.top = y + 'px';
          gravityAnimId = null;
          return;
        }
      }
    }

    // Горизонтальная гравитация (влево или вправо)
    if (dir === 'left' || dir === 'right') {
      if (y <= pad) { y = pad; vy = Math.abs(vy); }
      if (y >= curMaxY) { y = curMaxY; vy = -Math.abs(vy); }

      const hitLeft = dir === 'left' && x <= pad;
      const hitRight = dir === 'right' && x >= curMaxX;

      if (hitLeft || hitRight) {
        x = hitLeft ? pad : curMaxX;
        vx = -vx * bounce;
        vy *= 0.94;

        if (Math.abs(vx) < 1.5) {
          btn.style.left = x + 'px';
          btn.style.top = y + 'px';
          gravityAnimId = null;
          return;
        }
      }
    }

    btn.style.left = x + 'px';
    btn.style.top = y + 'px';

    gravityAnimId = requestAnimationFrame(step);
  }

  gravityAnimId = requestAnimationFrame(step);
}

function setIceCoin(hits) {
  const wasSliding = iceSlideAnimId !== null;
  iceHitsLeft = hits;
  const btn = document.getElementById('earn-star-btn');
  if (btn) {
    btn.classList.remove('ice-coin-3', 'ice-coin-2', 'ice-coin-1');
    if (hits > 0) btn.classList.add(`ice-coin-${hits}`);
  }
  if (hits > 0 && !wasSliding) {
    startIceSlide();
  }
}

function clearRedCoin() {
  isRedCoin = false;
  if (redCoinTimer) {
    clearTimeout(redCoinTimer);
    redCoinTimer = null;
  }
  const btn = document.getElementById('earn-star-btn');
  if (btn) btn.classList.remove('red-coin');
}

function activateRedCoin() {
  clearRedCoin();
  isRedCoin = true;
  const btn = document.getElementById('earn-star-btn');
  if (btn) btn.classList.add('red-coin');
  redCoinTimer = setTimeout(() => {
    clearRedCoin();
  }, 1500);
}

let lastClickTimestamp = 0;
const MAX_IDLE_GAP_MS = 15000;

function recordDailyActivity(earnedDelta = 0) {
  if (!state.petName) return;
  if (!state.dailyStats) state.dailyStats = {};

  const key = getTodayKey();
  if (!state.dailyStats[key]) {
    cleanupOldDailyStats();
    state.dailyStats[key] = { earned: 0, activeMs: 0 };
  }

  const now = Date.now();
  if (lastClickTimestamp > 0) {
    const gap = now - lastClickTimestamp;
    if (gap > 0 && gap <= MAX_IDLE_GAP_MS) {
      state.dailyStats[key].activeMs += gap;
    }
  }
  lastClickTimestamp = now;

  if (earnedDelta !== 0) {
    state.dailyStats[key].earned = Math.max(0, (state.dailyStats[key].earned || 0) + earnedDelta);
  }
}

function applyPenalty(amount) {
  const actualLoss = Math.min(amount, state.dailyEarned || 0, state.stars || 0);
  if (actualLoss > 0) {
    state.dailyEarned = Math.max(0, (state.dailyEarned || 0) - actualLoss);
    state.stars = Math.max(0, (state.stars || 0) - actualLoss);
    state.totalStarsEarned = Math.max(0, (state.totalStarsEarned || 0) - actualLoss);
    recordDailyActivity(-actualLoss);
    saveState();
  }
  showToast(`💥 Бум! Красная! −${amount} монет.`, 'top');
}

function getRandomCoords(parent, btnSize, occupied = []) {
  const pad = 15;
  const maxX = Math.max(pad, parent.clientWidth - btnSize - pad);
  const maxY = Math.max(pad, parent.clientHeight - btnSize - pad);

  let x = pad, y = pad;
  for (let i = 0; i < 30; i++) {
    x = Math.floor(pad + Math.random() * (maxX - pad));
    y = Math.floor(pad + Math.random() * (maxY - pad));
    const overlaps = occupied.some(p => Math.hypot(x - p.x, y - p.y) < btnSize * 1.15);
    if (!overlaps) break;
  }
  return { x, y };
}

function clearFakeCoins() {
  stopFiveCoinsPhysics();
  const layer = document.getElementById('fake-coins-layer');
  if (layer) layer.innerHTML = '';
}

function resetMainCoinStyle(btn) {
  btn.classList.remove('mini-coin', 'half-coin', 'red-coin', 'blue-coin', 'green-coin');
  btn.style.position = '';
  btn.style.left = '';
  btn.style.top = '';
}

function renderFakeCoins(count, parent, size, occupied, vanishOnly, isHalfSize = false) {
  const layer = document.getElementById('fake-coins-layer');
  if (!layer) return;
  layer.innerHTML = '';

  for (let i = 0; i < count; i++) {
    const pos = getRandomCoords(parent, size, occupied);
    occupied.push(pos);

    const fake = document.createElement('button');
    fake.className = isHalfSize ? 'fake-coin-btn half-coin' : 'fake-coin-btn';
    fake.setAttribute('aria-label', 'Фальшивая монета');
    fake.style.position = 'absolute';
    fake.style.left = pos.x + 'px';
    fake.style.top = pos.y + 'px';

    fake.onclick = () => {
      if (earnCooldown) return;
      if (vanishOnly) {
        addStars(1);
        fake.remove();
      } else {
        updateEarnButtonPosition();
      }
      triggerCooldown();
    };

    layer.appendChild(fake);
  }
}

function updateEarnButtonPosition() {
  const btn = document.getElementById('earn-star-btn');
  const parent = document.getElementById('dashboard-view');
  if (!btn || !parent) return;

  const daily = state.dailyEarned || 0;
  clearFakeCoins();
  clearRedCoin();
  clearIceCoin();

  // 1. Диапазон 0 - 499: с шансом 10% появляется 5 монет (в 50% случаев они меньше на 50% и двигаются)
  if (daily > 0 && daily <= 499) {
    if (Math.random() < 0.10) {
      resetMainCoinStyle(btn);
      const isMoving = Math.random() < 0.50;
      if (isMoving) btn.classList.add('half-coin');

      const size = btn.offsetWidth || (isMoving ? 60 : 120);
      const pos1 = getRandomCoords(parent, size);
      btn.style.position = 'absolute';
      btn.style.left = pos1.x + 'px';
      btn.style.top = pos1.y + 'px';

      renderFakeCoins(4, parent, size, [pos1], true, isMoving);

      if (isMoving) {
        startFiveCoinsPhysics(parent, btn);
      }
    } else {
      resetMainCoinStyle(btn);
    }
    return;
  }

  // 1.5. Диапазон 500 - 999: с шансом 10% появляются 3 цветные монеты («Кликай на» или «Не кликай на»)
  if (daily >= 500 && daily <= 999) {
    if (Math.random() >= 0.10) {
      resetMainCoinStyle(btn);
      return;
    }
    resetMainCoinStyle(btn);

    const colors = [
      { cls: 'red-coin',   word: 'красную',  cap: 'Красную!',  syllables: 'Кра-сну-ю!' },
      { cls: 'blue-coin',  word: 'синюю',    cap: 'Синюю!',    syllables: 'Си-ню-ю!' },
      { cls: 'green-coin', word: 'зелёную',  cap: 'Зелёную!',  syllables: 'Зе-лё-ну-ю!' }
    ];
    colors.sort(() => Math.random() - 0.5);

    const isNegative = Math.random() < 0.5; // 50% шанс на режим «Не кликай на...»
    let wrongCount = 0;

    const size = btn.offsetWidth || 120;
    const pos1 = getRandomCoords(parent, size);
    const occupied = [pos1];

    // Функция, превращающая дополнительную монету в выигрышную
    const makeWinningFake = (fakeBtn) => {
      fakeBtn.onclick = () => {
        if (earnCooldown) return;
        addStars(1);
        updateEarnButtonPosition();
        triggerCooldown();
      };
    };

    // Функция, превращающая монету в проигрышную (с подсказкой)
    const makeLosingFake = (fakeBtn, err1, err2) => {
      fakeBtn.onclick = () => {
        if (earnCooldown) return;
        wrongCount++;
        showToast(wrongCount === 1 ? err1 : err2, 'top');
        triggerCooldown();
      };
    };

    const layer = document.getElementById('fake-coins-layer');

    if (!isNegative) {
      // Обычный режим: colors[0] — целевая (основная кнопка), [1] и [2] — ложные
      const target = colors[0];
      btn.classList.add(target.cls);
      btn.style.position = 'absolute';
      btn.style.left = pos1.x + 'px';
      btn.style.top = pos1.y + 'px';

      if (layer) {
        [colors[1], colors[2]].forEach(c => {
          const pos = getRandomCoords(parent, size, occupied);
          occupied.push(pos);
          const fake = document.createElement('button');
          fake.className = `fake-coin-btn ${c.cls}`;
          fake.style.position = 'absolute';
          fake.style.left = pos.x + 'px';
          fake.style.top = pos.y + 'px';
          makeLosingFake(fake, target.cap, target.syllables);
          layer.appendChild(fake);
        });
      }
      showToast(`Кликай на ${target.word}!`, 'top');
    } else {
      // Инвертированный режим: colors[0] — запрещённая, [1] (основная кнопка) и [2] — выигрышные
      const forbidden = colors[0];
      btn.classList.add(colors[1].cls);
      btn.style.position = 'absolute';
      btn.style.left = pos1.x + 'px';
      btn.style.top = pos1.y + 'px';

      if (layer) {
        // Вторая подходящая монета
        const pos2 = getRandomCoords(parent, size, occupied);
        occupied.push(pos2);
        const goodFake = document.createElement('button');
        goodFake.className = `fake-coin-btn ${colors[2].cls}`;
        goodFake.style.position = 'absolute';
        goodFake.style.left = pos2.x + 'px';
        goodFake.style.top = pos2.y + 'px';
        makeWinningFake(goodFake);
        layer.appendChild(goodFake);

        // Запрещённая монета
        const pos3 = getRandomCoords(parent, size, occupied);
        occupied.push(pos3);
        const badFake = document.createElement('button');
        badFake.className = `fake-coin-btn ${forbidden.cls}`;
        badFake.style.position = 'absolute';
        badFake.style.left = pos3.x + 'px';
        badFake.style.top = pos3.y + 'px';
        makeLosingFake(badFake, `Не ${forbidden.word}!`, `Не ${forbidden.syllables.toLowerCase()}`);
        layer.appendChild(badFake);
      }
      showToast(`Не кликай на ${forbidden.word}!`, 'top');
    }

    return;
  }

  // 2. Диапазон 1000 - 1499: 10% мини-монета, 10% монеты по 4 углам
  if (daily >= 1000 && daily < 1500) {
    const roll = Math.random();

    // Вариант А (10%): Мини-монета
    if (roll < 0.10) {
      btn.classList.add('mini-coin');
      const size = btn.offsetWidth || Math.max(18, Math.round(parent.clientWidth * 0.05));
      const pos = getRandomCoords(parent, size);
      btn.style.position = 'absolute';
      btn.style.left = pos.x + 'px';
      btn.style.top = pos.y + 'px';
      return;
    }

    // Вариант Б (10%): 4 угла
    if (roll < 0.20) {
      resetMainCoinStyle(btn);
      const pad = 15;
      const size = btn.offsetWidth || 120;
      const maxX = Math.max(pad, parent.clientWidth - size - pad);
      const maxY = Math.max(pad, parent.clientHeight - size - pad);

      const corners = [
        { x: pad,  y: pad,  start: 'Кликай на левый верхний!',  err: 'Левый верхний!' },
        { x: maxX, y: pad,  start: 'Кликай на правый верхний!', err: 'Правый верхний!' },
        { x: pad,  y: maxY, start: 'Кликай на левый нижний!',   err: 'Левый нижний!' },
        { x: maxX, y: maxY, start: 'Кликай на правый нижний!',  err: 'Правый нижний!' }
      ];

      // Перемешиваем: [0] — целевой угол, остальные 3 — ложные
      corners.sort(() => Math.random() - 0.5);
      const target = corners[0];

      btn.style.position = 'absolute';
      btn.style.left = target.x + 'px';
      btn.style.top = target.y + 'px';

      const layer = document.getElementById('fake-coins-layer');
      if (layer) {
        corners.slice(1).forEach(c => {
          const fake = document.createElement('button');
          fake.className = 'fake-coin-btn';
          fake.setAttribute('aria-label', 'Монета в углу');
          fake.style.position = 'absolute';
          fake.style.left = c.x + 'px';
          fake.style.top = c.y + 'px';

          fake.onclick = () => {
            if (earnCooldown) return;
            showToast(target.err, 'top');
            triggerCooldown();
          };

          layer.appendChild(fake);
        });
      }

      showToast(target.start, 'top');
      return;
    }

    resetMainCoinStyle(btn);
    return;
  }

  // 2.5. Диапазон 1500 - 1999: 10% «Ледяная монета», 10% «Гравитация» (прыгающий мячик)
  if (daily >= 1500 && daily < 2000) {
    resetMainCoinStyle(btn);
    const roll = Math.random();
    if (roll < 0.10) {
      setIceCoin(3);
    } else if (roll < 0.20) {
      startGravityCoin();
    }
    return;
  }

  // 3. Диапазон 2000 - 2399: убегание + шанс 10% стать красной на 1.5 сек
  if (daily >= 2000 && daily < 2400) {
    btn.classList.remove('mini-coin');
    const size = btn.offsetWidth || 120;
    const pos = getRandomCoords(parent, size);
    btn.style.position = 'absolute';
    btn.style.left = pos.x + 'px';
    btn.style.top = pos.y + 'px';

    if (Math.random() < 0.10) {
      activateRedCoin();
    }
    return;
  }

  // 4. Диапазон 2400 - 2499: 50% «Двойник» (2 монеты), 50% «Тройник» (3 монеты, настоящая только 1)
  if (daily >= 2400 && daily < 2500) {
    btn.classList.remove('mini-coin', 'half-coin');
    const size = btn.offsetWidth || 120;
    const pos1 = getRandomCoords(parent, size);
    btn.style.position = 'absolute';
    btn.style.left = pos1.x + 'px';
    btn.style.top = pos1.y + 'px';

    const fakeCount = Math.random() < 0.50 ? 1 : 2; // 1 фейк = Двойник, 2 фейка = Тройник
    renderFakeCoins(fakeCount, parent, size, [pos1], false);
    return;
  }

  // Обычный режим (центр экрана)
  resetMainCoinStyle(btn);
}

function triggerCooldown() {
  recordDailyActivity(0);
  if (EARN_COOLDOWN_MS <= 0) return;
  earnCooldown = true;
  const btn = document.getElementById('earn-star-btn');
  const fakes = document.querySelectorAll('.fake-coin-btn');
  if (btn) btn.classList.add('cooldown');
  fakes.forEach(f => f.classList.add('cooldown'));
  setTimeout(() => {
    earnCooldown = false;
    if (btn) btn.classList.remove('cooldown');
    fakes.forEach(f => f.classList.remove('cooldown'));
  }, EARN_COOLDOWN_MS);
}

function handleEarnClick() {
  if (earnCooldown) return;

  if (iceHitsLeft > 1) {
    addStars(1);
    iceVx *= 2;
    iceVy *= 2;
    setIceCoin(iceHitsLeft - 1);
    triggerCooldown();
    return;
  }

  if (iceHitsLeft === 1) {
    clearIceCoin();
  }

  if (gravityHitsLeft > 1) {
    addStars(1);
    gravityHitsLeft -= 1;
    triggerCooldown();
    return;
  }

  if (gravityHitsLeft === 1) {
    clearGravityCoin();
  }

  if (isRedCoin) {
    clearRedCoin();
    applyPenalty(5);
    updateEarnButtonPosition();
    triggerCooldown();
    return;
  }

  addStars(1);
  updateEarnButtonPosition();
  triggerCooldown();
}

// ================= УТИЛИТЫ =================
function updateUI() {
  document.getElementById('ui-stars').innerText = state.stars || 0;
  document.getElementById('ui-streak').innerText = state.streak || 0;
  const petModal = document.getElementById('pet-info-modal');
  if (petModal && petModal.style.display === 'flex') {
    updatePet();
    updateLevel();
  }
  updateCycleBanner();
}

function addStars(amount) {
  resetDailyIfNeeded();

  const dailyCap = 2500;
  const today = new Date().toDateString();
  const dailyEarned = state.dailyEarned || 0;

  if (dailyEarned >= dailyCap) {
    if (state.capBannerShownDate !== today) {
      state.capBannerShownDate = today;
      saveState();
      showToast("🌟 Дневной лимит монет достигнут, молодец! Приходи завтра.", 'top');
    }
    return;
  }

  const actualAmount = Math.min(amount, dailyCap - dailyEarned);
  state.dailyEarned = dailyEarned + actualAmount;
  state.totalStarsEarned = (state.totalStarsEarned || 0) + actualAmount;
  state.stars = Math.min(60000, (state.stars || 0) + actualAmount);
  recordDailyActivity(actualAmount);

  checkDailyProgress();
  saveState();
  checkNewAchievements();

  // Запускаем анимацию для монеточки в шапке
  const starEl = document.getElementById('ui-stars');
  if (starEl) {
    starEl.classList.remove('animate-star');
    void starEl.offsetWidth; // Хак для перезапуска анимации
    starEl.classList.add('animate-star');
  }

  if (state.dailyEarned >= dailyCap && state.capBannerShownDate !== today) {
    state.capBannerShownDate = today;
    saveState();
    showToast("🌟 Дневной лимит монет достигнут, молодец! Можешь продолжать обучаться.", 'top');
  }
}

function showToast(text, position = 'top') {
  const container = document.getElementById(position === 'bottom' ? 'toast-bottom-container' : 'toast-top-container');
  const t = document.createElement('div');
  t.className = 'toast-item';
  t.innerText = text;
  container.appendChild(t);
  setTimeout(() => {
    t.style.opacity = '0';
    t.style.transform = 'scale(0.8)';
    setTimeout(() => t.remove(), 300);
  }, 2500);
}

function getDaysWord(number) {
  const n = Math.abs(number) % 100;
  const n1 = n % 10;
  if (n > 10 && n < 20) return 'дней';
  if (n1 > 1 && n1 < 5) return 'дня';
  if (n1 === 1) return 'день';
  return 'дней';
}

function checkDailyProgress() {
  const today = new Date().toDateString();
  if ((state.dailyEarned || 0) >= 500 && state.streakCountedDate !== today) {
    state.streakCountedDate = today;
    state.streak = (state.streak || 0) + 1;
    showToast(`🔥 Огонь! Ты кликаешь ${state.streak} ${getDaysWord(state.streak)} подряд!`, 'top');
  }
}

// ================= НАВИГАЦИЯ =================
function hideAllViews() {
  document.querySelectorAll('.view').forEach(v => v.style.display = 'none');
}

// Проверка авторизации
function checkAuth() {
  if (!state || !state.petName) {
    renderAuthScreen(); 
    return false;
  }
  return true;
}

function goHome() {
  if (!checkAuth()) return;
  hideAllViews();
  document.getElementById('dashboard-view').style.display = 'flex';
  checkForcedReset();
  updateUI();
  updateEarnButtonPosition();
}

// ================= АВТОРИЗАЦИЯ =================
let tempPin = "";
let tempProfileName = "";
let isCreating = false;

function renderAuthScreen() {
  document.querySelector('.top-bar').style.display = 'none';
  hideAllViews();
  document.getElementById('auth-view').style.display = 'flex';
  
  document.getElementById('pin-pad-container').style.display = 'none';
  document.getElementById('create-profile-container').style.display = 'none';
    document.getElementById('auth-title').innerHTML = `Кто играет? 
    <span onclick="location.href='load.html'" style="cursor: pointer; font-size: 18px; transition: transform 0.2s; margin-left: 5px;" onmouseover="this.style.transform='scale(1.2)'" onmouseout="this.style.transform='scale(1)'" title="Загрузить профиль">💾</span>`;

  const list = document.getElementById('profiles-list');
  list.style.display = 'grid'; 
  list.innerHTML = '';

  const profileNames = Object.keys(db.profiles);

  if (profileNames.length > 0) {
    const name = profileNames[0];
    let hash = 0;
    for (let i = 0; i < name.length; i++) hash += name.charCodeAt(i);
    const petEmoji = db.profiles[name].pet || pets[hash % pets.length];

    const div = document.createElement('div');
    div.className = 'profile-btn';
    div.onclick = () => selectProfile(name);
    div.innerHTML = `
      <div class="profile-avatar">${petEmoji}</div>
      <div class="profile-name">${name}</div>
    `;
    list.appendChild(div);
  } else {
    const addDiv = document.createElement('div');
    addDiv.className = 'profile-btn';
    addDiv.onclick = () => showCreateProfile();
    addDiv.innerHTML = `
      <div class="profile-avatar" style="color: var(--main-color); font-weight: 900;">+</div>
      <div class="profile-name">Новый</div>
    `;
    list.appendChild(addDiv);
  }
}

function deleteProfile(name) {
  if(confirm(`Удалить профиль "${name}"? Весь прогресс сгорит!`)) {
    delete db.profiles[name];
    saveDb();
    renderAuthScreen();
  }
}

function showCreateProfile() {
  // Защита от создания больше 1 игрока
  if (Object.keys(db.profiles).length >= 1) {
    alert("На устройстве уже есть профиль игрока. Удалите его в настройках, чтобы создать нового.");
    return;
  }

  isCreating = true;
  document.getElementById('auth-title').innerText = "Новый игрок";
  document.getElementById('profiles-list').style.display = 'none';
  document.getElementById('pin-pad-container').style.display = 'none'; 
  document.getElementById('create-profile-container').style.display = 'flex';
}

function previewNewPet() {
  const name = document.getElementById('new-profile-name').value.trim();
  if (!name) { document.getElementById('new-pet-preview').innerText = '👻'; return; }
  let hash = 0;
  for (let i = 0; i < name.length; i++) hash += name.charCodeAt(i);
  document.getElementById('new-pet-preview').innerText = pets[hash % pets.length];
}

function cancelCreate() {
  isCreating = false;
    document.getElementById('auth-title').innerHTML = `Кто играет? 
    <span onclick="location.href='load.html'" style="cursor: pointer; font-size: 18px; transition: transform 0.2s; margin-left: 5px;" onmouseover="this.style.transform='scale(1.2)'" onmouseout="this.style.transform='scale(1)'" title="Загрузить профиль">💾</span>`;
  document.getElementById('create-profile-container').style.display = 'none';
  
  // ВМЕСТО ПРОСТОГО ПОКАЗА, ПЕРЕРИСОВЫВАЕМ ЭКРАН ЦЕЛИКОМ
  renderAuthScreen(); 
}

function startPinCreation() {
  tempProfileName = document.getElementById('new-profile-name').value.trim();
  if (!tempProfileName) { alert("Введи имя!"); return; }
  if (db.profiles[tempProfileName]) { alert("Такое имя уже занято!"); return; }
  
  isCreating = true;
  tempPin = "";
  setupPinPad();
  document.getElementById('create-profile-container').style.display = 'none';
  document.getElementById('pin-pad-container').style.display = 'block';
  document.getElementById('pin-pet-name').innerText = "Введи PIN-код";
}

function selectProfile(name) {
  isCreating = false;
  tempProfileName = name;
  tempPin = "";
  setupPinPad();
  document.getElementById('profiles-list').style.display = 'none';
  document.getElementById('pin-pad-container').style.display = 'flex';
  document.getElementById('pin-pet-name').innerText = "Введи PIN-код";
  document.getElementById('auth-title').innerText = "Вход";
}

function setupPinPad() {
  const grid = document.getElementById('pin-grid');
  grid.innerHTML = '';
  for (let i = 1; i <= 9; i++) {
    let btn = document.createElement('button');
    btn.className = 'pin-btn';
    btn.innerText = i;
    btn.onclick = () => enterPin(i);
    grid.appendChild(btn);
  }
  let btn0 = document.createElement('button');
  btn0.className = 'pin-btn btn-zero';
  btn0.innerText = '0';
  btn0.onclick = () => enterPin(0);
  grid.appendChild(btn0);
  let btnDel = document.createElement('button');
  btnDel.className = 'pin-btn';
  btnDel.innerText = '⌫';
  btnDel.onclick = () => deletePin();
  grid.appendChild(btnDel);
  updatePinDots();
}

function enterPin(num) {
  if (tempPin.length < 4) {
    tempPin += num;
    updatePinDots();
    if (tempPin.length === 4) setTimeout(checkPin, 200);
  }
}

function deletePin() {
  if (tempPin.length > 0) {
    tempPin = tempPin.slice(0, -1);
    updatePinDots();
  }
}

function updatePinDots() {
  let dots = '';
  for (let i = 0; i < 4; i++) {
    dots += i < tempPin.length ? '🔵' : '⚪';
  }
  document.getElementById('pin-dots').innerText = dots;
}

function checkPin() {
  if (isCreating) {
    db.profiles[tempProfileName] = {
      petName: tempProfileName, pin: tempPin,
      stars: 0, streak: 0, dailyCount: 0, lastDate: '',
      achievements: [],
      totalStarsEarned: 0, coins: 0, totalPaidRubles: 0,
      dailyEarned: 0, dailyEarnedDate: new Date().toDateString(),
      cycleStartDate: getMondayOfWeek(new Date()).toISOString(),
      lastExchangeDate: null, streakCountedDate: null,
      pendingNewCycleToast: false
    };
    saveDb();
    loginSuccess(tempProfileName);
  } else {
    if (db.profiles[tempProfileName].pin === tempPin) {
      loginSuccess(tempProfileName);
    } else {
      alert("Неверный ПИН-код!");
      tempPin = "";
      updatePinDots();
    }
  }
}

function cancelPin() {
  tempPin = "";
  // Принудительно скрываем все вложенные контейнеры
  const pinPad = document.getElementById('pin-pad-container');
  if (pinPad) pinPad.style.display = 'none';
  
  const createProfile = document.getElementById('create-profile-container');
  if (createProfile) createProfile.style.display = 'none';

  if (isCreating) {
    showCreateProfile();
  } else {
    renderAuthScreen();
  }
}

function loginSuccess(name) {
  state = db.profiles[name];
  document.querySelector('.top-bar').style.display = 'flex';
  ensureStateDefaults();
  resetDailyIfNeeded();
  checkForcedReset();
  checkStreakReset();
  checkPendingNewCycleToast();
  saveDb();
  goHome();
}

function logout() {
  state = {}; 
  renderAuthScreen();
}

function showSwVersion() {
  const el = document.getElementById('app-version');
  if (!el) return;

  if ('serviceWorker' in navigator) {
    navigator.serviceWorker.addEventListener('message', event => {
      if (event.data && event.data.type === 'VERSION') {
        el.innerText = event.data.version;
      }
    });

    navigator.serviceWorker.ready.then(reg => {
      if (reg.active) {
        reg.active.postMessage({ type: 'GET_VERSION' });
      }
    });
  }

  if ('caches' in window) {
    caches.keys().then(keys => {
      if (keys.length && !el.innerText) {
        el.innerText = keys[keys.length - 1];
      }
    });
  }
}

// ================= ИНИЦИАЛИЗАЦИЯ =================
window.onload = () => {
  checkStreakReset();
  renderAuthScreen();
  showSwVersion();
};

function checkStreakReset() {
  if (!state.streakCountedDate) return;
  const last = new Date(state.streakCountedDate);
  last.setHours(0, 0, 0, 0);
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const diffDays = Math.round((today - last) / 86400000);
  if (diffDays > 1) {
    state.streak = 0;
    saveState();
  }
}
