// ================= ЧИТЫ РАЗРАБОТЧИКА (ЗАЩИЩЕННЫЙ КОНТЕНТ) =================

const chitsHTML = `
  <h1>🛠 Читы разработчика</h1>
  <p style="text-align:center; color:#aaa;">Сюда нельзя заходить детям!</p>

  <div class="card">
    <h3>👥 Управление игроками</h3>
    <p class="desc">Удаление профилей. Выберите, кого удалить, прогресс будет стерт безвозвратно.</p>
    <div id="cheat-profiles-list" style="display: flex; flex-direction: column; gap: 10px; margin-top: 10px;"></div>
  </div>

  <div class="card" style="border-color: #2563eb;">
    <h3 style="color: #60a5fa;">✏️ Редактирование профиля</h3>
    <p class="desc">Смена имени и PIN-кода для выбранного игрока.</p>
    <select id="edit-profile-select" onchange="loadProfileForEdit()" style="margin-bottom: 10px;">
      <option value="">-- Выберите игрока --</option>
    </select>
    <input type="text" id="edit-new-name" placeholder="Новое имя">
    <input type="text" id="edit-new-pin" placeholder="Новый PIN-код (4 цифры)" maxlength="4">
    <button onclick="saveProfileChanges()" class="btn-blue">Сохранить изменения</button>
  </div>

  <!-- УПРАВЛЕНИЕ МОНЕТАМИ -->
  <div class="card">
    <h3><img src="img/ruble.png" alt="" style="width:20px; height:20px; vertical-align:middle; filter: grayscale(1) brightness(1.15);"> Управление монетами</h3>
    
    <select id="stars-user-select" style="margin-bottom: 10px;">
      <option value="">-- Выберите игрока --</option>
    </select>
    
    <input type="number" id="stars-amount" placeholder="Количество монет" value="100" min="0">
    <div style="display: flex; gap: 10px; margin-top: 10px;">
      <button onclick="addCheatStars()" class="btn-green" style="margin: 0; flex: 1;">Начислить</button>
      <button onclick="setCheatStars()" class="btn-blue" style="margin: 0; flex: 1;">Установить</button>
      <button onclick="removeCheatStars()" class="btn-red" style="margin: 0; flex: 1; background: #ef4444;">Снять</button>
    </div>
  </div>

  <div class="card" style="border-color: #10b981;">
    <h3 style="color: #34d399;">📊 Статистика за 30 дней</h3>
    <p class="desc">Количество собранных монет и чистое время игры по дням (хранится 30 дней).</p>
    <select id="stats-user-select" onchange="renderDailyStats()" style="margin-bottom: 10px;">
      <option value="">-- Выберите игрока --</option>
    </select>
    <div id="cheat-daily-stats" style="display: flex; flex-direction: column; gap: 6px; max-height: 320px; overflow-y: auto;"></div>
    <button onclick="clearAllDailyStats()" class="btn-grey" style="margin-top: 10px;">🗑 Очистить всю статистику игрока</button>
  </div>

  <div class="card">
    <h3>💾 Сохранение / Загрузка</h3>
    <p class="desc">Быстрый переход на страницы переноса прогресса.</p>
    <button onclick="location.href='save.html'" class="btn-blue" style="margin-bottom: 5px;">Сохранить прогресс</button>
    <button onclick="location.href='load.html'" class="btn-grey">Загрузить прогресс</button>
  </div>

 <div class="card">
    <h3>🏆 Сбросить звания</h3>
    <p class="desc">Обнуляет прогресс званий (счетчик "всего заработано"), но оставляет золотые карточки и стрики.</p>
    <button onclick="resetRanks()" class="btn-grey">Сбросить звания</button>
  </div>

  <div class="card">
    <h3>☀️ Включить воскресенье</h3>
    <p class="desc">Открывает игру с URL-параметром <code>?debug=sunday</code>. Разрешает обмен и выплату в любой день.</p>
    <button onclick="location.href='index.html?debug=sunday'" class="btn-green">Открыть с обменником</button>
  </div>

  <div class="card">
    <h3>💥 Полный сброс</h3>
    <p class="desc">Удаляет ВСЁ: монеты, звания, коины, профили и достижения. Игра начнется с нуля.</p>
    <button onclick="hardReset()">Удалить базу и начать заново</button>
  </div>

  <button onclick="location.href='index.html'" style="background:#1f4e9c; margin-top:20px;">Вернуться в игру (обычный режим)</button>
`;

function initChitsUI() {
  document.getElementById('main-content').innerHTML = chitsHTML;
  renderCheatProfiles();
  renderEditProfiles();
  renderStarsUsers();
  renderStatsUsers();
}

// ================= УПРАВЛЕНИЕ ПРОФИЛЯМИ =================
function renderCheatProfiles() {
  const listEl = document.getElementById('cheat-profiles-list');
  const db = JSON.parse(localStorage.getItem('click_'));
  if (!db || !db.profiles || Object.keys(db.profiles).length === 0) {
    listEl.innerHTML = '<span style="color: #aaa;">Нет созданных профилей.</span>';
    return;
  }
  listEl.innerHTML = '';
  for (const name in db.profiles) {
    const row = document.createElement('div');
    row.style.cssText = 'display: flex; justify-content: space-between; align-items: center; background: #333; padding: 10px; border-radius: 5px;';
    row.innerHTML = `<span style="font-weight: bold; font-size: 18px;">${name}</span>
      <button onclick="deleteCheatProfile('${name}')" style="width: auto; padding: 8px 15px; margin: 0; background: #ff4444;">❌ Удалить</button>`;
    listEl.appendChild(row);
  }
}

function deleteCheatProfile(name) {
  if (!confirm(`Удалить профиль "${name}"? Весь прогресс сгорит!`)) return;
  const db = JSON.parse(localStorage.getItem('click_'));
  if (db && db.profiles && db.profiles[name]) {
    delete db.profiles[name];
    if (db.lastActive === name) db.lastActive = null;
    localStorage.setItem('click_', JSON.stringify(db));
    renderCheatProfiles();
    renderEditProfiles();
    renderStarsUsers(); 
	renderStatsUsers();
  }
}

function renderEditProfiles() {
  const select = document.getElementById('edit-profile-select');
  const db = JSON.parse(localStorage.getItem('click_'));
  select.innerHTML = '<option value="">-- Выберите игрока --</option>';
  if (!db || !db.profiles) return;
  for (const name in db.profiles) {
    const opt = document.createElement('option');
    opt.value = name;
    opt.innerText = name;
    select.appendChild(opt);
  }
  document.getElementById('edit-new-name').value = '';
  document.getElementById('edit-new-pin').value = '';
}

function loadProfileForEdit() {
  const name = document.getElementById('edit-profile-select').value;
  if (!name) {
    document.getElementById('edit-new-name').value = '';
    document.getElementById('edit-new-pin').value = '';
    return;
  }
  const db = JSON.parse(localStorage.getItem('click_'));
  if (db && db.profiles && db.profiles[name]) {
    document.getElementById('edit-new-name').value = name;
    document.getElementById('edit-new-pin').value = db.profiles[name].pin || '';
  }
}

function saveProfileChanges() {
  const oldName = document.getElementById('edit-profile-select').value;
  const newName = document.getElementById('edit-new-name').value.trim();
  const newPin = document.getElementById('edit-new-pin').value.trim();

  if (!oldName) { alert("Сначала выберите игрока!"); return; }
  if (!newName) { alert("Имя не может быть пустым!"); return; }
  if (newPin.length !== 4 || isNaN(newPin)) { alert("ПИН-код должен быть из 4 цифр!"); return; }

  let db = JSON.parse(localStorage.getItem('click_'));
  if (newName !== oldName && db.profiles[newName]) {
    alert(`Ошибка! Игрок с именем "${newName}" уже существует.`); return;
  }

  const profileData = db.profiles[oldName];
  profileData.petName = newName;
  profileData.pin = newPin;

  if (newName !== oldName) {
    delete db.profiles[oldName];
    db.profiles[newName] = profileData;
    if (db.lastActive === oldName) db.lastActive = newName;
  } else {
    db.profiles[oldName] = profileData;
  }

  localStorage.setItem('click_', JSON.stringify(db));
  alert(`✅ Данные обновлены!\nНовое имя: ${newName}\nНовый ПИН: ${newPin}`);
  renderCheatProfiles();
  renderEditProfiles();
  renderStarsUsers();
  renderStatsUsers();
}

// ================= УПРАВЛЕНИЕ МОНЕТАМИ =================
function addCheatStars() {
  const name = document.getElementById('stars-user-select').value;
  if (!name) { alert("Сначала выберите игрока в списке!"); return; }

  let db = JSON.parse(localStorage.getItem('click_'));
  if (!db.profiles[name]) return;

  const amount = parseInt(document.getElementById('stars-amount').value);
  if (isNaN(amount) || amount <= 0) { alert("Введите положительное число!"); return; }

  const profile = db.profiles[name];
  profile.stars = (profile.stars || 0) + amount;
  profile.totalStarsEarned = (profile.totalStarsEarned || 0) + amount;
  
  const currentDaily = profile.dailyEarned || 0;
  profile.dailyEarned = Math.min(2500, currentDaily + amount);
  profile.dailyEarnedDate = new Date().toDateString();

  if (profile.dailyEarned >= 2500) {
      profile.capBannerShownDate = null; 
  }
  
  localStorage.setItem('click_', JSON.stringify(db));
  alert(`✅ Игроку "${name}" начислено ${amount}`);
}

function setCheatStars() {
  const name = document.getElementById('stars-user-select').value;
  if (!name) { alert("Сначала выберите игрока в списке!"); return; }

  let db = JSON.parse(localStorage.getItem('click_'));
  if (!db.profiles[name]) return;

  const amount = parseInt(document.getElementById('stars-amount').value);
  if (isNaN(amount) || amount < 0) { alert("Введите число 0 или больше!"); return; }

  const profile = db.profiles[name];
  profile.stars = amount;
  profile.totalStarsEarned = amount;
  profile.dailyEarned = Math.min(2500, amount);
  profile.dailyEarnedDate = new Date().toDateString();
  profile.capBannerShownDate = null;

  localStorage.setItem('click_', JSON.stringify(db));
  alert(`✅ Игроку "${name}" установлено ${amount} монет`);
}

function removeCheatStars() {
  const name = document.getElementById('stars-user-select').value;
  if (!name) { alert("Сначала выберите игрока в списке!"); return; }

  let db = JSON.parse(localStorage.getItem('click_'));
  if (!db.profiles[name]) return;

  const amount = parseInt(document.getElementById('stars-amount').value);
  if (isNaN(amount) || amount <= 0) { alert("Введите положительное число!"); return; }

  const profile = db.profiles[name];
  profile.stars = Math.max(0, (profile.stars || 0) - amount);
  profile.totalStarsEarned = Math.max(0, (profile.totalStarsEarned || 0) - amount);
  profile.dailyEarned = Math.max(0, (profile.dailyEarned || 0) - amount);
  
  localStorage.setItem('click_', JSON.stringify(db));
  alert(`✅ У игрока "${name}" снято ${amount} ⭐`);
}

// ================= ОСТАЛЬНЫЕ ЧИТЫ =================
function getState() {
  const db = JSON.parse(localStorage.getItem('click_'));
  if (!db || !db.lastActive) { alert("Сначала зайди в профиль в игре!"); return null; }
  return { db: db, profile: db.profiles[db.lastActive] };
}

function saveState(db) {
  localStorage.setItem('click_', JSON.stringify(db));
  alert("Готово! Можешь возвращаться в игру.");
}

function resetRanks() {
  if (!confirm("Сбросить все звания?")) return;
  const data = getState();
  if (!data) return;
  data.profile.stars = 0;
  data.profile.totalStarsEarned = 0;
  data.profile.dailyEarned = 0;
  if (data.profile.achievements) {
    data.profile.achievements = data.profile.achievements.filter(id => !id.startsWith('lvl_'));
  }
  saveState(data.db);
  location.href = 'index.html';
}

function hardReset() {
  if (!confirm("ВНИМАНИЕ! Это удалит ВСЕХ игроков и весь прогресс. Вы уверены?")) return;
  localStorage.removeItem('click_');
  sessionStorage.clear();
  location.href = 'index.html';
}
// ================= НАЧИСЛЕНИЕ И СНЯТИЕ МОНЕТ =================
function renderStarsUsers() {
  const select = document.getElementById('stars-user-select');
  const db = JSON.parse(localStorage.getItem('click_'));
  if (!select) return;
  
  select.innerHTML = '<option value="">-- Выберите игрока --</option>';
  if (!db || !db.profiles) return;

  for (const name in db.profiles) {
    const opt = document.createElement('option');
    opt.value = name;
    opt.innerText = name;
    select.appendChild(opt);
  }

  // Автовыбор последнего активного игрока
  if (db.lastActive && db.profiles[db.lastActive]) {
    select.value = db.lastActive;
  }
}

function saveNeptuneTestMode() {
  const data = getState();
  if (!data) return;
  data.profile.neptuneTestMode = document.getElementById('neptune-test-mode').checked;
  saveState(data.db);
}

// ================= СТАТИСТИКА ЗА 30 ДНЕЙ =================
function formatDuration(ms) {
  const totalSec = Math.floor((ms || 0) / 1000);
  const hours = Math.floor(totalSec / 3600);
  const mins = Math.floor((totalSec % 3600) / 60);
  const secs = totalSec % 60;

  if (hours > 0) return `${hours} ч ${mins} мин ${secs} сек`;
  if (mins > 0) return `${mins} мин ${secs} сек`;
  return `${secs} сек`;
}

function formatDateRu(isoKey) {
  const [y, m, d] = isoKey.split('-');
  return `${d}.${m}.${y}`;
}

function renderStatsUsers() {
  const select = document.getElementById('stats-user-select');
  const db = JSON.parse(localStorage.getItem('click_'));
  if (!select) return;

  select.innerHTML = '<option value="">-- Выберите игрока --</option>';
  if (!db || !db.profiles) return;

  for (const name in db.profiles) {
    const opt = document.createElement('option');
    opt.value = name;
    opt.innerText = name;
    select.appendChild(opt);
  }

  if (db.lastActive && db.profiles[db.lastActive]) {
    select.value = db.lastActive;
  }
  renderDailyStats();
}

function renderDailyStats() {
  const container = document.getElementById('cheat-daily-stats');
  const name = document.getElementById('stats-user-select')?.value;
  if (!container) return;

  if (!name) {
    container.innerHTML = '<span style="color: #aaa;">Выберите игрока из списка.</span>';
    return;
  }

  const db = JSON.parse(localStorage.getItem('click_'));
  const profile = db?.profiles?.[name];
  const stats = profile?.dailyStats || {};

  const cutoff = new Date();
  cutoff.setHours(0, 0, 0, 0);
  cutoff.setDate(cutoff.getDate() - 30);

  const keys = Object.keys(stats)
    .filter(k => new Date(k + 'T00:00:00') >= cutoff)
    .sort((a, b) => b.localeCompare(a));

  if (keys.length === 0) {
    container.innerHTML = '<span style="color: #aaa;">За последние 30 дней записей пока нет.</span>';
    return;
  }

  container.innerHTML = keys.map(dateKey => {
    const row = stats[dateKey];
    const isFull = (row.earned || 0) >= 2500;
    return `
      <div style="display: flex; justify-content: space-between; align-items: center; gap: 8px; background: #333; padding: 8px 12px; border-radius: 6px; font-size: 14px; border-left: 3px solid ${isFull ? '#10b981' : '#3b82f6'};">
        <span style="color: #ddd; font-weight: bold;">${formatDateRu(dateKey)}</span>
        <span><b>${row.earned || 0}</b> монет</span>
        <span style="color: #94a3b8;">⏱ ${formatDuration(row.activeMs)}</span>
        <button onclick="deleteDailyStatEntry('${dateKey}')" style="width: auto; padding: 4px 8px; margin: 0; font-size: 12px; background: #ef4444;" title="Удалить запись за этот день">✕</button>
      </div>
    `;
  }).join('');
}

function deleteDailyStatEntry(dateKey) {
  const name = document.getElementById('stats-user-select')?.value;
  if (!name) return;
  if (!confirm(`Удалить статистику игрока "${name}" за ${formatDateRu(dateKey)}?`)) return;

  const db = JSON.parse(localStorage.getItem('click_'));
  if (db?.profiles?.[name]?.dailyStats?.[dateKey]) {
    delete db.profiles[name].dailyStats[dateKey];
    localStorage.setItem('click_', JSON.stringify(db));
    renderDailyStats();
  }
}

function clearAllDailyStats() {
  const name = document.getElementById('stats-user-select')?.value;
  if (!name) { alert("Сначала выберите игрока!"); return; }

  const db = JSON.parse(localStorage.getItem('click_'));
  const stats = db?.profiles?.[name]?.dailyStats;
  if (!stats || Object.keys(stats).length === 0) {
    alert("У этого игрока статистика уже пуста.");
    return;
  }

  if (!confirm(`Удалить ВСЮ статистику за 30 дней у игрока "${name}"?`)) return;

  db.profiles[name].dailyStats = {};
  localStorage.setItem('click_', JSON.stringify(db));
  renderDailyStats();
}
