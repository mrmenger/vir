// ===================================
// ZT-7 GAMES (localStorage + downloadUrl)
// ===================================

const ADMIN_PASS = "v-nU05~2{^yu"; // пароль админа (как ты просил)
const LS = {
  user: "zt7_user",
  games: "zt7_games",
  images: "zt7_images",
  visits: "zt7_visits",
  visitsOnce: "zt7_visits_once"
};

let currentUser = JSON.parse(localStorage.getItem(LS.user)) || null;

let games = JSON.parse(localStorage.getItem(LS.games)) || [];
let images = JSON.parse(localStorage.getItem(LS.images)) || {}; // base64 для иконки/баннера

// форма
let formIconData = null;   // base64 иконки (файл)
let formBannerData = null; // base64 баннера (файл)
let currentIconMode = "emoji"; // "emoji" | "file"

// ===== utils =====
function $(id){ return document.getElementById(id); }

function showLoader(text="ЗАГРУЗКА..."){
  $("loaderText").textContent = text;
  $("loaderWrap").style.display = "flex";
}
function hideLoader(){
  $("loaderWrap").style.display = "none";
}

function notif(msg, type="ok"){
  const el = $("notif");
  const icon = $("notifIcon");
  const text = $("notifText");
  text.textContent = msg;

  el.classList.remove("show","err","warn");
  icon.textContent = (type==="ok") ? "✓" : (type==="err") ? "✕" : "!";
  if(type==="err") el.classList.add("err");
  if(type==="warn") el.classList.add("warn");

  el.classList.add("show");
  clearTimeout(el._t);
  el._t = setTimeout(()=>el.classList.remove("show"), 3500);
}

function openModal(id){ $(id).classList.add("open"); }
function closeModal(id){ $(id).classList.remove("open"); }

function saveAll(){
  localStorage.setItem(LS.games, JSON.stringify(games));
  localStorage.setItem(LS.images, JSON.stringify(images));
  localStorage.setItem(LS.user, JSON.stringify(currentUser));
}

// ===== keep alive (anti-sleep) =====
setInterval(() => {
  // пингим главную страницу, чтобы сервер не засыпал
  fetch(window.location.origin + window.location.pathname + "?ping=" + Date.now()).catch(()=>{});
}, 10 * 60 * 1000);

// ===== UI auth =====
function updateUI(){
  const guest = $("guestBlock");
  const user = $("userBlock");
  const adminNav = $("adminNavLink");

  if(currentUser){
    guest.style.display = "none";
    user.style.display = "flex";
    $("headerUsername").textContent = currentUser.name;
    $("headerAvatar").textContent = currentUser.name?.[0]?.toUpperCase?.() || "?";
    $("adminBadge").style.display = currentUser.isAdmin ? "inline" : "none";
    adminNav.style.display = currentUser.isAdmin ? "block" : "none";
  }else{
    guest.style.display = "flex";
    user.style.display = "none";
    adminNav.style.display = "none";
  }
}

// ===== navigation =====
function showPage(page){
  document.querySelectorAll(".page").forEach(p => p.classList.remove("active"));
  document.querySelectorAll(".nav-link").forEach(a => a.classList.remove("active"));

  const el = $("page-" + page);
  if(el) el.classList.add("active");

  const link = document.querySelector(`.nav-link[data-page="${page}"]`);
  if(link) link.classList.add("active");

  if(page === "home") renderHome();
  if(page === "games") renderGames(currentFilter || "all");
  if(page === "admin") {
    $("adminName").textContent = currentUser?.name || "";
    renderManage();
  }
}

let currentFilter = "all";

// ===== actions: enter / admin =====
function doEnter(){
  const name = $("enterName").value.trim();
  const err = $("enterError");
  err.style.display = "none";

  if(!name || name.length < 2){
    err.textContent = "Введи имя (минимум 2 символа)!";
    err.style.display = "block";
    return;
  }
  currentUser = { name, isAdmin: false };
  saveAll();
  updateUI();
  closeModal("enterModal");
  $("enterName").value = "";
  notif("👋 Привет, " + name + "!", "ok");
  showPage("home");
}

function doAdmin(){
  const name = $("adminNameInput").value.trim();
  const pass = $("adminPassInput").value;
  const err = $("adminError");
  err.style.display = "none";

  if(!name || name.length < 2){
    err.textContent = "Введи имя!";
    err.style.display = "block";
    return;
  }
  if(pass !== ADMIN_PASS){
    err.textContent = "❌ Неверный пароль!";
    err.style.display = "block";
    notif("Неверный пароль", "err");
    return;
  }
  currentUser = { name, isAdmin: true };
  saveAll();
  updateUI();
  closeModal("adminLoginModal");
  $("adminNameInput").value = "";
  $("adminPassInput").value = "";
  notif("⭐ Админ: " + name, "ok");
  showPage("admin");
}

function doLogout(){
  const n = currentUser?.name || "";
  currentUser = null;
  localStorage.removeItem(LS.user);
  saveAll();
  updateUI();
  notif("👋 До свидания, " + n + "!", "warn");
  showPage("home");
}

// ===== visit counter =====
function countVisit(){
  // чтобы не накручивать при каждом ререндере — увеличим 1 раз на загрузку новой вкладки
  const once = localStorage.getItem(LS.visitsOnce);
  if(once !== "1"){
    localStorage.setItem(LS.visitsOnce, "1");
    const v = parseInt(localStorage.getItem(LS.visits) || "0", 10) + 1;
    localStorage.setItem(LS.visits, String(v));
  }
  $("statVisits").textContent = localStorage.getItem(LS.visits) || "0";
}

// ===== render: cards =====
function isEmoji(str){
  if(!str) return false;
  return /\p{Emoji}/u.test(str) && str.length <= 4;
}
function getIconHTML(game){
  // если иконка файлом — лежит в images
  if(game.iconType === "file" && images[game.id + "_icon"]) {
    return `<img src="${images[game.id + "_icon"]}" alt="icon">`;
  }
  // иначе emoji
  return (game.icon || "🎮");
}

function getBannerSrc(game){
  return images[game.id + "_banner"] || null;
}

function buildGameCard(game){
  const genreLabel = {
    action: "ЭКШН",
    rpg: "РПГ",
    strategy: "СТРАТЕГИЯ",
    puzzle: "ГОЛОВОЛОМКА",
    adventure: "ПРИКЛЮЧЕНИЯ",
    other: "ДРУГОЕ"
  };
  const statusLabel = { active: "АКТИВНА", beta: "БЕТА", coming: "СКОРО" };

  const bannerSrc = getBannerSrc(game);
  const banner = bannerSrc
    ? `<img class="game-card-banner" src="${bannerSrc}" alt="banner">`
    : `<div class="game-card-banner-ph" style="background:${game.color}22">${game.icon || "🎮"}</div>`;

  const tags = (game.tags || "")
    .split(",")
    .map(t => t.trim())
    .filter(Boolean)
    .slice(0, 3)
    .map(t => `<span class="game-tag">${t.toUpperCase()}</span>`)
    .join("");

  const downloadUrl = (game.downloadUrl || "").trim();
  const hasDownload = downloadUrl.length > 0;

  return `
    <div class="game-card" data-id="${game.id}">
      <div class="game-card-color-bar" style="background:${game.color}"></div>
      ${banner}
      <div class="game-card-genre">${genreLabel[game.genre] || game.genre}</div>

      <div class="game-card-body">
        <div class="game-card-top">
          <div class="game-card-icon" style="border-color:${game.color}">
            ${getIconHTML(game)}
          </div>
          <div>
            <div class="game-card-title">${game.title}</div>
            <div class="game-card-version">${game.version}</div>
          </div>
        </div>

        <div class="game-card-desc">${game.description}</div>

        <div class="game-card-footer">
          <div class="game-card-tags">${tags}</div>
          <div class="game-status status-${game.status}">${(statusLabel[game.status] || game.status)}</div>
        </div>

        ${
          hasDownload
            ? `
              <div class="card-download-row">
                <div style="font-family:var(--font-pixel);font-size:7px;color:var(--text2);letter-spacing:1px">СКАЧАТЬ</div>
                <a class="btn-download" href="${downloadUrl}" target="_blank" rel="noopener" onclick="event.stopPropagation()">
                  ⬇️ ОТКРЫТЬ
                </a>
              </div>
            `
            : ""
        }
      </div>
    </div>
  `;
}

function attachCardEvents(container){
  container.querySelectorAll(".game-card").forEach(card => {
    card.addEventListener("click", () => {
      const id = card.dataset.id;
      const game = games.find(g => g.id === id);
      if(game) openGameModal(game);
    });
  });
}

function renderHome(){
  const c = $("homeGames");
  const recent = [...games].sort((a,b)=>b.createdAt-a.createdAt).slice(0, 8);

  if(recent.length === 0){
    c.innerHTML = `
      <div class="empty-state">
        <div class="empty-icon">🎮</div>
        <p>Игры скоро появятся!</p>
      </div>`;
    return;
  }

  c.innerHTML = recent.map(buildGameCard).join("");
  attachCardEvents(c);
}

function renderGames(filter){
  currentFilter = filter || "all";
  const c = $("gamesGrid");
  const list = (currentFilter === "all")
    ? [...games]
    : games.filter(g => g.genre === currentFilter);

  const sorted = list.sort((a,b)=>b.createdAt-a.createdAt);

  if(sorted.length === 0){
    c.innerHTML = `
      <div class="empty-state">
        <div class="empty-icon">🎮</div>
        <p>Игры скоро появятся!</p>
      </div>`;
    return;
  }

  c.innerHTML = sorted.map(buildGameCard).join("");
  attachCardEvents(c);
}

// ===== modal view =====
function openGameModal(game){
  const genreLabel = {
    action: "ЭКШН",
    rpg: "РПГ",
    strategy: "СТРАТЕГИЯ",
    puzzle: "ГОЛОВОЛОМКА",
    adventure: "ПРИКЛЮЧЕНИЯ",
    other: "ДРУГОЕ"
  };
  const statusLabel = { active: "АКТИВНА", beta: "БЕТА", coming: "СКОРО" };

  const bannerSrc = getBannerSrc(game);
  const banner = bannerSrc
    ? `<img class="gm-banner" src="${bannerSrc}" alt="banner">`
    : `<div class="gm-banner-ph" style="background:${game.color}22">${game.icon || "🎮"}</div>`;

  const tags = (game.tags || "")
    .split(",")
    .map(t => t.trim())
    .filter(Boolean)
    .map(t => `<span class="game-tag">${t.toUpperCase()}</span>`)
    .join("");

  const changelog = (game.changelog || "").trim()
    ? `
      <div class="gm-changelog">
        <div class="gm-changelog-title">📋 ИЗМЕНЕНИЯ (${game.version})</div>
        <div class="gm-changelog-text">${escapeHTML(game.changelog)}</div>
      </div>
    `
    : "";

  const downloadUrl = (game.downloadUrl || "").trim();
  const hasDownload = downloadUrl.length > 0;

  const downloadBlock = hasDownload
    ? `
      <div class="gm-download-block">
        <div class="gm-files-title">⬇️ СКАЧАТЬ</div>
        <div style="display:flex;gap:10px;flex-wrap:wrap;margin-top:8px">
          <a class="btn btn-primary" href="${downloadUrl}" target="_blank" rel="noopener">
            ➜ ОТКРЫТЬ ССЫЛКУ
          </a>
        </div>
      </div>
    `
    : "";

  $("gameModalTitle").textContent = "🎮 " + game.title;
  $("gameModalBody").innerHTML = `
    ${banner}
    <div class="gm-body">
      <div class="gm-header">
        <div class="gm-icon" style="border-color:${game.color}">${getIconHTML(game)}</div>
        <div>
          <div class="gm-title">${game.title}</div>
          <div class="gm-version">
            ${game.version} • <span class="game-status status-${game.status}">${statusLabel[game.status] || game.status}</span>
          </div>
          <div style="font-family:var(--font-pixel);font-size:8px;color:var(--text2);letter-spacing:1px;margin-top:8px">
            ЖАНР: ${genreLabel[game.genre] || game.genre.toUpperCase()}
          </div>
        </div>
      </div>

      <div class="gm-desc">${escapeHTML(game.description)}</div>

      ${changelog}
      <div class="gm-tags">${tags}</div>
      <div style="font-family:var(--font-retro);font-size:16px;color:var(--text3);margin-top:10px">
        Добавил: <b style="color:var(--text2)">${game.addedBy || "Admin"}</b>
      </div>

      ${downloadBlock}
    </div>
  `;

  openModal("gameModal");
}

function escapeHTML(str){
  return String(str)
    .replaceAll("&","&amp;")
    .replaceAll("<","&lt;")
    .replaceAll(">","&gt;")
    .replaceAll('"',"&quot;")
    .replaceAll("'","&#039;");
}

// ===== admin: manage =====
function renderManage(){
  $("gamesCount").textContent = games.length;
  const list = $("manageGamesList");
  if(!list) return;

  if(games.length === 0){
    list.innerHTML = `<div class="empty-state" style="border:none"><div class="empty-icon">🎮</div><p>Нет игр</p></div>`;
    return;
  }

  const items = [...games].sort((a,b)=>b.createdAt-a.createdAt).map(g=>{
    const downloadOk = (g.downloadUrl||"").trim() ? "✅" : "—";
    return `
      <div class="manage-game-item">
        <div class="manage-game-icon" style="border-color:${g.color}">${getIconHTML(g)}</div>
        <div class="manage-game-info">
          <div class="manage-game-title">${g.title}</div>
          <div class="manage-game-meta">${g.version} • ${g.genre.toUpperCase()} • СКАЧАТЬ: ${downloadOk}</div>
        </div>
        <div class="manage-game-actions">
          <button class="btn btn-outline btn-sm" onclick="openGameModalById('${g.id}')">👁</button>
          <button class="btn btn-danger btn-sm" onclick="deleteGame('${g.id}')">🗑</button>
        </div>
      </div>
    `;
  }).join("");

  list.innerHTML = items;
}

window.openGameModalById = function(id){
  const g = games.find(x=>x.id===id);
  if(g) openGameModal(g);
};

window.deleteGame = function(id){
  if(!currentUser?.isAdmin) return;
  const g = games.find(x=>x.id===id);
  if(!g) return;
  if(!confirm(`Удалить игру "${g.title}"?`)) return;

  games = games.filter(x=>x.id!==id);
  delete images[id + "_icon"];
  delete images[id + "_banner"];
  saveAll();

  renderManage();
  renderHome();
  renderGames(currentFilter);
  updateStats();
  notif("🗑 Игра удалена", "warn");
};

// ===== add game =====
function fileToBase64(file, maxW, maxH, maxMB){
  return new Promise((resolve, reject) => {
    if(!file.type.startsWith("image/")){
      reject("Только картинки!");
      return;
    }
    if(file.size > maxMB * 1024 * 1024){
      reject(`Файл слишком большой (макс ${maxMB}MB)`);
      return;
    }
    const reader = new FileReader();
    reader.onerror = () => reject("Ошибка чтения файла");
    reader.onload = () => {
      const img = new Image();
      img.onerror = () => reject("Ошибка загрузки картинки");
      img.onload = () => {
        let w = img.width, h = img.height;
        if(w > maxW || h > maxH){
          const ratio = Math.min(maxW / w, maxH / h);
          w = Math.round(w * ratio);
          h = Math.round(h * ratio);
        }
        const canvas = document.createElement("canvas");
        canvas.width = w;
        canvas.height = h;
        canvas.getContext("2d").drawImage(img, 0, 0, w, h);
        resolve(canvas.toDataURL("image/jpeg", 0.85));
      };
      img.src = reader.result;
    };
    reader.readAsDataURL(file);
  });
}

async function handleIconFile(file){
  showLoader("ОБРАБОТКА ИКОНКИ...");
  try{
    formIconData = await fileToBase64(file, 128, 128, 2);
    $("iconPreviewImg").src = formIconData;
    $("iconPreviewWrap").style.display = "flex";
    $("iconDropZone").style.display = "none";
    notif("✅ Иконка загружена", "ok");
  }catch(e){
    notif("❌ " + e, "err");
  }finally{
    hideLoader();
  }
}

async function handleBannerFile(file){
  showLoader("ОБРАБОТКА ОБЛОЖКИ...");
  try{
    formBannerData = await fileToBase64(file, 900, 500, 5);
    $("bannerPreviewImg").src = formBannerData;
    $("bannerPreviewImg").style.display = "block";
    $("bdzContent").style.display = "none";
    $("bannerRemoveBtn").style.display = "block";
    notif("✅ Обложка загружена", "ok");
  }catch(e){
    notif("❌ " + e, "err");
  }finally{
    hideLoader();
  }
}

function resetAddForm(){
  $("addGameForm").reset();

  formIconData = null;
  formBannerData = null;
  currentIconMode = "emoji";

  // emoji defaults
  $("gameIconEmoji").value = "🎮";
  $("emojiPreview").textContent = "🎮";

  // icon file reset UI
  $("iconPreviewWrap").style.display = "none";
  $("iconDropZone").style.display = "block";
  $("iconFileInput").value = "";

  // banner reset UI
  $("bannerPreviewImg").style.display = "none";
  $("bannerPreviewImg").src = "";
  $("bannerRemoveBtn").style.display = "none";
  $("bdzContent").style.display = "block";
  $("bannerFileInput").value = "";
}

function getFormDownloadUrl(){
  return $("gameDownloadUrl").value.trim();
}

function handleAddGame(e){
  e.preventDefault();
  if(!currentUser?.isAdmin){
    notif("Нет прав!", "err");
    return;
  }

  const title = $("gameTitle").value.trim();
  const version = $("gameVersion").value.trim();
  const genre = $("gameGenre").value;
  const status = $("gameStatus").value;
  const description = $("gameDesc").value.trim();
  const color = $("gameColor").value;

  const tags = $("gameTags").value.trim();
  const changelog = $("gameChangelog").value.trim();
  const downloadUrl = getFormDownloadUrl(); // <--- NEW FIELD

  // icon
  let icon = "🎮";
  let iconType = "emoji";

  if(currentIconMode === "emoji"){
    icon = $("gameIconEmoji").value.trim() || "🎮";
    iconType = "emoji";
  }else{
    iconType = "file";
    if(!formIconData){
      notif("Загрузи иконку файлом или переключись на emoji.", "err");
      return;
    }
    icon = ""; // не нужно, берём из images
  }

  // banner is required
  if(!formBannerData){
    notif("Загрузи обложку (баннер).", "err");
    return;
  }

  const id = Date.now().toString();

  if(iconType === "file"){
    images[id + "_icon"] = formIconData;
  }
  images[id + "_banner"] = formBannerData;

  const newGame = {
    id,
    title,
    version,
    genre,
    status,
    description,
    color,
    tags,
    changelog,
    icon,
    iconType,
    downloadUrl,        // <--- хранится тут
    addedBy: currentUser.name,
    createdAt: Date.now()
  };

  games.unshift(newGame);
  saveAll();

  notif(`✅ Добавлено: ${title}`, "ok");
  resetAddForm();
  renderManage();
  renderHome();
  renderGames(currentFilter);
  updateStats();
}

// ===== stats =====
function updateStats(){
  $("statGames").textContent = games.length;
  $("statVisits").textContent = localStorage.getItem(LS.visits) || "0";
}

// ===== expose for inline onclick (manage) =====
window.openGameModalById = (id) => {
  const g = games.find(x => x.id === id);
  if(g) openGameModal(g);
};

// ===== init =====
document.addEventListener("DOMContentLoaded", () => {
  countVisit();
  updateStats();
  updateUI();

  renderHome();

  // navigation
  document.querySelectorAll(".nav-link").forEach(a=>{
    a.addEventListener("click",(ev)=>{
      ev.preventDefault();
      const page = a.dataset.page;

      if(page === "admin" && !currentUser?.isAdmin){
        notif("Нет доступа!", "err");
        return;
      }
      showPage(page);
    });
  });

  // header buttons
  $("enterBtn").addEventListener("click", ()=>{
    $("enterError").style.display = "none";
    $("enterName").value = "";
    openModal("enterModal");
  });
  $("adminLoginBtn").addEventListener("click", ()=>{
    $("adminError").style.display = "none";
    $("adminNameInput").value = "";
    $("adminPassInput").value = "";
    openModal("adminLoginModal");
    setTimeout(()=> $("adminNameInput").focus(), 100);
  });
  $("logoutBtn").addEventListener("click", doLogout);
  $("heroBtn").addEventListener("click", ()=>{
    if(!currentUser) openModal("enterModal");
    else showPage("games");
  });

  document.querySelectorAll("[data-page-link]").forEach(el=>{
    el.addEventListener("click", ()=> showPage(el.dataset.pageLink));
  });

  // modals close
  document.querySelectorAll(".modal-close").forEach(btn=>{
    btn.addEventListener("click", ()=> closeModal(btn.dataset.close));
  });
  document.querySelectorAll(".modal-overlay").forEach(ov=>{
    ov.addEventListener("click", (e)=>{
      if(e.target === ov) closeModal(ov.id);
    });
  });
  document.addEventListener("keydown", (e)=>{
    if(e.key === "Escape"){
      document.querySelectorAll(".modal-overlay.open").forEach(m=>m.classList.remove("open"));
    }
  });

  // enter / admin submit
  $("enterSubmitBtn").addEventListener("click", doEnter);
  $("enterName").addEventListener("keydown", (e)=>{ if(e.key==="Enter") doEnter(); });

  $("adminSubmitBtn").addEventListener("click", doAdmin);
  $("adminPassInput").addEventListener("keydown", (e)=>{ if(e.key==="Enter") doAdmin(); });

  // pass show/hide
  $("passEye").addEventListener("click", ()=>{
    const inp = $("adminPassInput");
    inp.type = (inp.type === "password") ? "text" : "password";
    $("passEye").textContent = (inp.type === "password") ? "👁" : "🙈";
  });

  // filters
  document.querySelectorAll(".filter-btn").forEach(btn=>{
    btn.addEventListener("click", ()=>{
      document.querySelectorAll(".filter-btn").forEach(b=>b.classList.remove("active"));
      btn.classList.add("active");
      renderGames(btn.dataset.filter);
    });
  });

  // admin tabs
  document.querySelectorAll(".admin-tab").forEach(tab=>{
    tab.addEventListener("click", ()=>{
      document.querySelectorAll(".admin-tab").forEach(t=>t.classList.remove("active"));
      document.querySelectorAll(".admin-panel").forEach(p=>p.classList.remove("active"));
      tab.classList.add("active");
      $("tab-" + tab.dataset.tab).classList.add("active");
      if(tab.dataset.tab === "manage-games") renderManage();
    });
  });

  // icon upload tabs
  document.querySelectorAll(".upload-tab").forEach(tab=>{
    tab.addEventListener("click", ()=>{
      document.querySelectorAll(".upload-tab").forEach(t=>t.classList.remove("active"));
      document.querySelectorAll(".upload-panel").forEach(p=>p.classList.remove("active"));
      tab.classList.add("active");

      const utab = tab.dataset.utab;
      $("upanel-" + utab).classList.add("active");
      currentIconMode = utab;
    });
  });

  // emoji
  $("gameIconEmoji").addEventListener("input", function(){
    const v = this.value.trim() || "🎮";
    $("emojiPreview").textContent = v;
  });
  document.querySelectorAll(".eq").forEach(el=>{
    el.addEventListener("click", ()=>{
      const e = el.dataset.e;
      $("gameIconEmoji").value = e;
      $("emojiPreview").textContent = e;
    });
  });

  // icon file drop
  const iconDZ = $("iconDropZone");
  const iconInput = $("iconFileInput");
  iconDZ.addEventListener("dragover",(e)=>{ e.preventDefault(); iconDZ.classList.add("drag-over"); });
  iconDZ.addEventListener("dragleave",()=> iconDZ.classList.remove("drag-over"));
  iconDZ.addEventListener("drop",(e)=>{
    e.preventDefault();
    iconDZ.classList.remove("drag-over");
    const f = e.dataTransfer.files[0];
    if(f) handleIconFile(f);
  });
  iconInput.addEventListener("change",(e)=>{
    if(e.target.files[0]) handleIconFile(e.target.files[0]);
  });

  $("iconRemoveBtn").addEventListener("click", ()=>{
    formIconData = null;
    $("iconPreviewWrap").style.display = "none";
    $("iconDropZone").style.display = "block";
    iconInput.value = "";
  });

  // banner drop
  const bannerDZ = $("bannerDropZone");
  const bannerInput = $("bannerFileInput");
  bannerDZ.addEventListener("dragover",(e)=>{ e.preventDefault(); bannerDZ.classList.add("drag-over"); });
  bannerDZ.addEventListener("dragleave",()=> bannerDZ.classList.remove("drag-over"));
  bannerDZ.addEventListener("drop",(e)=>{
    e.preventDefault();
    bannerDZ.classList.remove("drag-over");
    const f = e.dataTransfer.files[0];
    if(f) handleBannerFile(f);
  });
  bannerInput.addEventListener("change",(e)=>{
    if(e.target.files[0]) handleBannerFile(e.target.files[0]);
  });

  $("bannerRemoveBtn").addEventListener("click", ()=>{
    formBannerData = null;
    $("bannerPreviewImg").style.display = "none";
    $("bannerPreviewImg").src = "";
    $("bannerRemoveBtn").style.display = "none";
    $("bdzContent").style.display = "block";
    bannerInput.value = "";
  });

  // presets color
  document.querySelectorAll(".cp").forEach(cp=>{
    cp.addEventListener("click", ()=>{
      document.querySelectorAll(".cp").forEach(x=>x.classList.remove("active"));
      cp.classList.add("active");
      $("gameColor").value = cp.dataset.c;
    });
  });

  // add game
  $("addGameForm").addEventListener("submit", handleAddGame);

  // first render games page
  renderGames("all");
});
