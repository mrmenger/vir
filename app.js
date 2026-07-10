// ===================================
// ZT-7 GAMES
// ===================================

const ADMIN_PASS = 'v-nU05~2{^yu';

let currentUser = JSON.parse(localStorage.getItem('zt7_user')) || null;
let games = JSON.parse(localStorage.getItem('zt7_games')) || [];

// Хранилище картинок (base64) отдельно чтобы не раздувать games
let images = JSON.parse(localStorage.getItem('zt7_images')) || {};

// Текущие выбранные картинки в форме
let formIconData = null;   // base64 иконки
let formBannerData = null; // base64 баннера
let currentIconMode = 'emoji'; // 'emoji' или 'file'

// ===== SAVE =====
function saveAll() {
    localStorage.setItem('zt7_games', JSON.stringify(games));
    localStorage.setItem('zt7_images', JSON.stringify(images));
}
function saveUser() {
    localStorage.setItem('zt7_user', JSON.stringify(currentUser));
}

// ===== LOADER =====
function showLoader(t = 'ЗАГРУЗКА...') {
    document.getElementById('loaderText').textContent = t;
    document.getElementById('loaderWrap').style.display = 'flex';
}
function hideLoader() {
    document.getElementById('loaderWrap').style.display = 'none';
}

// ===== NOTIF =====
function notif(msg, type = 'ok') {
    const el = document.getElementById('notif');
    const icon = document.getElementById('notifIcon');
    const text = document.getElementById('notifText');
    text.textContent = msg;
    icon.textContent = type === 'ok' ? '✓' : type === 'err' ? '✕' : '!';
    el.className = 'notif show' + (type === 'err' ? ' err' : type === 'warn' ? ' warn' : '');
    clearTimeout(el._t);
    el._t = setTimeout(() => el.classList.remove('show'), 3500);
}

// ===== MODAL =====
function openM(id) { document.getElementById(id).classList.add('open'); }
function closeM(id) { document.getElementById(id).classList.remove('open'); }

// ===== NAV =====
function showPage(id) {
    document.querySelectorAll('.page').forEach(p => p.classList.remove('active'));
    document.querySelectorAll('.nav-link').forEach(l => l.classList.remove('active'));
    const page = document.getElementById('page-' + id);
    if (page) page.classList.add('active');
    const link = document.querySelector(`[data-page="${id}"]`);
    if (link) link.classList.add('active');
    window.scrollTo({ top: 0, behavior: 'smooth' });
    if (id === 'home') { renderHome(); updateStats(); }
    if (id === 'games') renderGames();
    if (id === 'admin') {
        document.getElementById('adminName').textContent = currentUser?.name || '';
        renderManage();
    }
}

// ===== AUTH UI =====
function updateUI() {
    const gb = document.getElementById('guestBlock');
    const ub = document.getElementById('userBlock');
    const an = document.getElementById('adminNavLink');
    if (currentUser) {
        gb.style.display = 'none';
        ub.style.display = 'flex';
        document.getElementById('headerUsername').textContent = currentUser.name;
        document.getElementById('headerAvatar').textContent = currentUser.name[0].toUpperCase();
        document.getElementById('adminBadge').style.display = currentUser.isAdmin ? 'inline' : 'none';
        an.style.display = currentUser.isAdmin ? 'block' : 'none';
    } else {
        gb.style.display = 'flex';
        ub.style.display = 'none';
        an.style.display = 'none';
    }
}

// ===== ВОЙТИ =====
function doEnter() {
    const name = document.getElementById('enterName').value.trim();
    const err = document.getElementById('enterError');
    err.style.display = 'none';
    if (!name || name.length < 2) {
        err.textContent = 'Введи имя (минимум 2 символа)!';
        err.style.display = 'block'; return;
    }
    currentUser = { name, isAdmin: false };
    saveUser();
    updateUI();
    closeM('enterModal');
    document.getElementById('enterName').value = '';
    notif('👋 Привет, ' + name + '!');
    showPage('home');
}

// ===== ВОЙТИ КАК АДМИН =====
function doAdmin() {
    const name = document.getElementById('adminNameInput').value.trim();
    const pass = document.getElementById('adminPassInput').value;
    const err = document.getElementById('adminError');
    err.style.display = 'none';
    if (!name || name.length < 2) {
        err.textContent = 'Введи имя!';
        err.style.display = 'block'; return;
    }
    if (pass !== ADMIN_PASS) {
        err.textContent = '❌ Неверный пароль!';
        err.style.display = 'block';
        const m = document.querySelector('#adminLoginModal .modal');
        m.style.borderColor = 'var(--error)';
        m.style.boxShadow = '0 0 30px rgba(255,68,102,0.5)';
        setTimeout(() => { m.style.borderColor = ''; m.style.boxShadow = ''; }, 800);
        return;
    }
    currentUser = { name, isAdmin: true };
    saveUser();
    updateUI();
    closeM('adminLoginModal');
    document.getElementById('adminNameInput').value = '';
    document.getElementById('adminPassInput').value = '';
    notif('⭐ Добро пожаловать, ' + name + '!');
    showPage('admin');
}

// ===== ВЫХОД =====
function doLogout() {
    const n = currentUser?.name || '';
    currentUser = null;
    localStorage.removeItem('zt7_user');
    updateUI();
    showPage('home');
    notif('👋 До свидания, ' + n + '!', 'warn');
}

// ===== STATS =====
function updateStats() {
    animN(document.getElementById('statGames'), games.length);
    const v = parseInt(localStorage.getItem('zt7_v') || '1');
    animN(document.getElementById('statVisits'), v);
}
function animN(el, t) {
    if (!el) return;
    let c = 0;
    const s = Math.max(1, Math.floor(t / 30));
    const i = setInterval(() => { c = Math.min(c + s, t); el.textContent = c; if (c >= t) clearInterval(i); }, 50);
}

// ===== HELPER: получить иконку для отображения =====
function getIcon(g) {
    // Если есть сохранённая картинка
    if (g.iconType === 'file' && images[g.id + '_icon']) {
        return `<img src="${images[g.id + '_icon']}" style="width:100%;height:100%;object-fit:cover">`;
    }
    return g.icon || '🎮';
}

function getBanner(g) {
    if (images[g.id + '_banner']) return images[g.id + '_banner'];
    return null;
}

// ===== BUILD CARD =====
function buildCard(g) {
    const statusLabel = { active: 'АКТИВНА', beta: 'БЕТА', coming: 'СКОРО' };
    const genreLabel = { action: 'ЭКШН', rpg: 'РПГ', strategy: 'СТРАТЕГИЯ', puzzle: 'ГОЛОВОЛОМКА', adventure: 'ПРИКЛЮЧЕНИЯ', other: 'ДРУГОЕ' };

    const bannerSrc = getBanner(g);
    const banner = bannerSrc
        ? `<img class="game-card-banner" src="${bannerSrc}" alt="banner">`
        : `<div class="game-card-banner-ph" style="background:${g.color}22">${g.iconType === 'file' && images[g.id + '_icon'] ? `<img src="${images[g.id + '_icon']}" style="width:80px;height:80px;object-fit:cover;border-radius:4px">` : (g.icon || '🎮')}</div>`;

    const iconHTML = getIcon(g);

    const tags = (g.tags || '').split(',').filter(t => t.trim()).slice(0, 3)
        .map(t => `<span class="game-tag">${t.trim().toUpperCase()}</span>`).join('');

    return `
    <div class="game-card" data-id="${g.id}">
        <div class="game-card-color-bar" style="background:${g.color}"></div>
        ${banner}
        <div class="game-card-genre">${genreLabel[g.genre] || g.genre.toUpperCase()}</div>
        <div class="game-card-body">
            <div class="game-card-top">
                <div class="game-card-icon" style="border-color:${g.color}">${iconHTML}</div>
                <div>
                    <div class="game-card-title">${g.title}</div>
                    <div class="game-card-version">${g.version}</div>
                </div>
            </div>
            <div class="game-card-desc">${g.description}</div>
            <div class="game-card-footer">
                <div class="game-card-tags">${tags}</div>
                <div class="game-status status-${g.status}">${statusLabel[g.status] || g.status}</div>
            </div>
        </div>
    </div>`;
}

function attachCards(c) {
    c.querySelectorAll('.game-card').forEach(card => {
        card.addEventListener('click', () => {
            const g = games.find(x => x.id === card.dataset.id);
            if (g) openGameModal(g);
        });
    });
}

// ===== RENDER HOME =====
function renderHome() {
    const c = document.getElementById('homeGames');
    const recent = [...games].sort((a, b) => b.createdAt - a.createdAt).slice(0, 8);
    if (!recent.length) {
        c.innerHTML = `<div class="empty-state"><div class="empty-icon">🎮</div><p>Игры скоро появятся!</p></div>`;
        return;
    }
    c.innerHTML = recent.map(g => buildCard(g)).join('');
    attachCards(c);
}

// ===== RENDER GAMES =====
let currentFilter = 'all';
function renderGames(filter) {
    if (filter !== undefined) currentFilter = filter;
    const c = document.getElementById('gamesGrid');
    let list = currentFilter === 'all' ? games : games.filter(g => g.genre === currentFilter);
    list = [...list].sort((a, b) => b.createdAt - a.createdAt);
    if (!list.length) {
        c.innerHTML = `<div class="empty-state"><div class="empty-icon">🎮</div><p>Игры скоро появятся!</p></div>`;
        return;
    }
    c.innerHTML = list.map(g => buildCard(g)).join('');
    attachCards(c);
}

// ===== GAME MODAL =====
function openGameModal(g) {
    const bannerSrc = getBanner(g);
    const iconHTML = getIcon(g);
    const statusLabel = { active: 'АКТИВНА', beta: 'БЕТА', coming: 'СКОРО' };

    const banner = bannerSrc
        ? `<img class="gm-banner" src="${bannerSrc}" alt="banner">`
        : `<div class="gm-banner-ph" style="background:${g.color}22">${g.iconType === 'file' && images[g.id + '_icon'] ? `<img src="${images[g.id + '_icon']}" style="width:100px;height:100px;object-fit:cover">` : (g.icon || '🎮')}</div>`;

    const tags = (g.tags || '').split(',').filter(t => t.trim())
        .map(t => `<span class="game-tag">${t.trim().toUpperCase()}</span>`).join('');

    const changelog = g.changelog
        ? `<div class="gm-changelog">
            <div class="gm-changelog-title">📋 СПИСОК ИЗМЕНЕНИЙ — ${g.version}</div>
            <div class="gm-changelog-text">${g.changelog}</div>
           </div>` : '';

    document.getElementById('gameModalTitle').textContent = '🎮 ' + g.title;
    document.getElementById('gameModalBody').innerHTML = `
        ${banner}
        <div class="gm-body">
            <div class="gm-header">
                <div class="gm-icon" style="border-color:${g.color}">${iconHTML}</div>
                <div>
                    <div class="gm-title">${g.title}</div>
                    <div class="gm-version">${g.version} • <span class="game-status status-${g.status}" style="display:inline-block">${statusLabel[g.status] || g.status}</span></div>
                </div>
            </div>
            <div class="gm-desc">${g.description}</div>
            ${changelog}
            <div class="gm-tags">${tags}</div>
            <div class="gm-author">Добавил: ${g.addedBy}</div>
        </div>`;
    openM('gameModal');
}

// ===== RENDER MANAGE =====
function renderManage() {
    const c = document.getElementById('manageGamesList');
    const cnt = document.getElementById('gamesCount');
    if (cnt) cnt.textContent = games.length;
    if (!c) return;
    if (!games.length) {
        c.innerHTML = `<div class="empty-state" style="border:none"><div class="empty-icon">🎮</div><p>Нет игр</p></div>`;
        return;
    }
    c.innerHTML = games.map(g => {
        const iconHTML = getIcon(g);
        return `
        <div class="manage-game-item">
            <div class="manage-game-icon" style="border-color:${g.color}">${iconHTML}</div>
            <div class="manage-game-info">
                <div class="manage-game-title">${g.title}</div>
                <div class="manage-game-meta">${g.version} • ${g.genre.toUpperCase()} • от ${g.addedBy}</div>
            </div>
            <div class="manage-game-actions">
                <button class="btn btn-outline btn-sm" onclick="openGameModal(games.find(x=>x.id==='${g.id}'))">👁</button>
                <button class="btn btn-danger btn-sm" onclick="deleteGame('${g.id}')">🗑 УДАЛИТЬ</button>
            </div>
        </div>`;
    }).join('');
}

function deleteGame(id) {
    if (!currentUser?.isAdmin) return;
    const g = games.find(x => x.id === id);
    if (!g || !confirm(`Удалить "${g.title}"?`)) return;
    games = games.filter(x => x.id !== id);
    // Удаляем картинки
    delete images[id + '_icon'];
    delete images[id + '_banner'];
    saveAll();
    renderManage();
    renderHome();
    updateStats();
    notif('🗑 Игра удалена', 'warn');
}

// ===== ЗАГРУЗКА ФАЙЛА → base64 =====
function fileToBase64(file, maxW, maxH) {
    return new Promise((resolve, reject) => {
        if (file.size > 6 * 1024 * 1024) {
            reject('Файл слишком большой (макс 6MB)'); return;
        }
        if (!file.type.startsWith('image/')) {
            reject('Только картинки!'); return;
        }
        const reader = new FileReader();
        reader.onload = e => {
            const img = new Image();
            img.onload = () => {
                const canvas = document.createElement('canvas');
                let w = img.width, h = img.height;
                if (w > maxW || h > maxH) {
                    const ratio = Math.min(maxW / w, maxH / h);
                    w = Math.round(w * ratio);
                    h = Math.round(h * ratio);
                }
                canvas.width = w;
                canvas.height = h;
                const ctx = canvas.getContext('2d');
                ctx.drawImage(img, 0, 0, w, h);
                resolve(canvas.toDataURL('image/jpeg', 0.85));
            };
            img.onerror = () => reject('Ошибка загрузки картинки');
            img.src = e.target.result;
        };
        reader.onerror = () => reject('Ошибка чтения файла');
        reader.readAsDataURL(file);
    });
}

// ===== ICON FILE =====
async function handleIconFile(file) {
    showLoader('ОБРАБОТКА...');
    try {
        const b64 = await fileToBase64(file, 128, 128);
        formIconData = b64;
        document.getElementById('iconPreviewImg').src = b64;
        document.getElementById('iconPreviewWrap').style.display = 'flex';
        document.getElementById('iconDropZone').style.display = 'none';
        hideLoader();
        notif('✅ Иконка загружена!');
    } catch (e) {
        hideLoader();
        notif('❌ ' + e, 'err');
    }
}

// ===== BANNER FILE =====
async function handleBannerFile(file) {
    showLoader('ОБРАБОТКА ОБЛОЖКИ...');
    try {
        const b64 = await fileToBase64(file, 900, 500);
        formBannerData = b64;
        const img = document.getElementById('bannerPreviewImg');
        img.src = b64;
        img.style.display = 'block';
        document.getElementById('bdzContent').style.display = 'none';
        document.getElementById('bannerRemoveBtn').style.display = 'block';
        hideLoader();
        notif('✅ Обложка загружена!');
    } catch (e) {
        hideLoader();
        notif('❌ ' + e, 'err');
    }
}

// ===== DRAG & DROP HELPER =====
function initDrop(zone, onFile) {
    zone.addEventListener('dragover', e => { e.preventDefault(); zone.classList.add('drag-over'); });
    zone.addEventListener('dragleave', () => zone.classList.remove('drag-over'));
    zone.addEventListener('drop', e => {
        e.preventDefault();
        zone.classList.remove('drag-over');
        const file = e.dataTransfer.files[0];
        if (file) onFile(file);
    });
}

// ===== ДОБАВИТЬ ИГРУ =====
function handleAddGame(e) {
    e.preventDefault();
    if (!currentUser?.isAdmin) { notif('Нет прав!', 'err'); return; }

    const title = document.getElementById('gameTitle').value.trim();
    const version = document.getElementById('gameVersion').value.trim();
    const genre = document.getElementById('gameGenre').value;
    const status = document.getElementById('gameStatus').value;
    const desc = document.getElementById('gameDesc').value.trim();
    const color = document.getElementById('gameColor').value;
    const tags = document.getElementById('gameTags').value.trim();
    const changelog = document.getElementById('gameChangelog').value.trim();

    // Иконка
    let icon = '🎮';
    let iconType = 'emoji';
    if (currentIconMode === 'emoji') {
        icon = document.getElementById('gameIconEmoji').value.trim() || '🎮';
        iconType = 'emoji';
    } else {
        iconType = 'file';
        icon = '';
    }

    const id = Date.now().toString();
    const newGame = {
        id, title, version, genre, status,
        description: desc, icon, iconType,
        color, tags, changelog,
        addedBy: currentUser.name,
        createdAt: Date.now()
    };

    // Сохраняем картинки
    if (iconType === 'file' && formIconData) {
        images[id + '_icon'] = formIconData;
    }
    if (formBannerData) {
        images[id + '_banner'] = formBannerData;
    }

    games.unshift(newGame);
    saveAll();
    notif('✅ Игра "' + title + '" добавлена!');
    resetForm();
    renderManage();
    renderHome();
    updateStats();
}

function resetForm() {
    document.getElementById('addGameForm').reset();
    formIconData = null;
    formBannerData = null;

    // Сброс иконки
    document.getElementById('iconDropZone').style.display = 'block';
    document.getElementById('iconPreviewWrap').style.display = 'none';
    document.getElementById('emojiPreview').textContent = '🎮';

    // Сброс баннера
    document.getElementById('bannerPreviewImg').style.display = 'none';
    document.getElementById('bdzContent').style.display = 'block';
    document.getElementById('bannerRemoveBtn').style.display = 'none';
    document.getElementById('bannerPreviewImg').src = '';

    // Сброс файловых инпутов
    document.getElementById('iconFileInput').value = '';
    document.getElementById('bannerFileInput').value = '';
}

// ===== KEEP ALIVE =====
setInterval(() => {
    fetch(window.location.origin)
        .then(() => console.log('%c[KEEP-ALIVE] ✓', 'color:#00ff88;font-family:monospace'))
        .catch(() => {});
}, 10 * 60 * 1000);

// ===== INIT =====
document.addEventListener('DOMContentLoaded', () => {

    // Считаем визиты
    localStorage.setItem('zt7_v', (parseInt(localStorage.getItem('zt7_v') || '0') + 1));

    updateUI();
    renderHome();
    updateStats();
    showPage('home');

    // ── НАВИГАЦИЯ ──
    document.querySelectorAll('.nav-link').forEach(l => {
        l.addEventListener('click', e => {
            e.preventDefault();
            const p = l.dataset.page;
            if (p === 'admin' && !currentUser?.isAdmin) { notif('Нет доступа!', 'err'); return; }
            showPage(p);
        });
    });

    document.querySelectorAll('[data-page-link]').forEach(el => {
        el.addEventListener('click', () => showPage(el.dataset.pageLink));
    });

    document.getElementById('logoBtn').addEventListener('click', () => showPage('home'));

    // ── ХЕДЕР КНОПКИ ──
    document.getElementById('enterBtn').addEventListener('click', () => {
        document.getElementById('enterName').value = '';
        document.getElementById('enterError').style.display = 'none';
        openM('enterModal');
        setTimeout(() => document.getElementById('enterName').focus(), 100);
    });

    document.getElementById('adminLoginBtn').addEventListener('click', () => {
        document.getElementById('adminNameInput').value = '';
        document.getElementById('adminPassInput').value = '';
        document.getElementById('adminError').style.display = 'none';
        openM('adminLoginModal');
        setTimeout(() => document.getElementById('adminNameInput').focus(), 100);
    });

    document.getElementById('logoutBtn').addEventListener('click', doLogout);

    document.getElementById('heroBtn').addEventListener('click', () => {
        if (!currentUser) openM('enterModal');
        else showPage('games');
    });

    // ── ВОЙТИ ──
    document.getElementById('enterSubmitBtn').addEventListener('click', doEnter);
    document.getElementById('enterName').addEventListener('keydown', e => { if (e.key === 'Enter') doEnter(); });

    // ── ВОЙТИ АДМИН ──
    document.getElementById('adminSubmitBtn').addEventListener('click', doAdmin);
    document.getElementById('adminPassInput').addEventListener('keydown', e => { if (e.key === 'Enter') doAdmin(); });

    // ── ПОКАЗАТЬ ПАРОЛЬ ──
    document.getElementById('passEye').addEventListener('click', () => {
        const inp = document.getElementById('adminPassInput');
        const btn = document.getElementById('passEye');
        inp.type = inp.type === 'password' ? 'text' : 'password';
        btn.textContent = inp.type === 'password' ? '👁' : '🙈';
    });

    // ── ЗАКРЫТИЕ МОДАЛОК ──
    document.querySelectorAll('.modal-close').forEach(btn => {
        btn.addEventListener('click', () => closeM(btn.dataset.close));
    });
    document.querySelectorAll('.modal-overlay').forEach(o => {
        o.addEventListener('click', e => { if (e.target === o) closeM(o.id); });
    });
    document.addEventListener('keydown', e => {
        if (e.key === 'Escape') document.querySelectorAll('.modal-overlay.open').forEach(m => m.classList.remove('open'));
    });

    // ── ФИЛЬТРЫ ──
    document.querySelectorAll('.filter-btn').forEach(btn => {
        btn.addEventListener('click', () => {
            document.querySelectorAll('.filter-btn').forEach(b => b.classList.remove('active'));
            btn.classList.add('active');
            renderGames(btn.dataset.filter);
        });
    });

    // ── ТАБЫ АДМИНКИ ──
    document.querySelectorAll('.admin-tab').forEach(tab => {
        tab.addEventListener('click', () => {
            document.querySelectorAll('.admin-tab').forEach(t => t.classList.remove('active'));
            document.querySelectorAll('.admin-panel').forEach(p => p.classList.remove('active'));
            tab.classList.add('active');
            document.getElementById('tab-' + tab.dataset.tab).classList.add('active');
            if (tab.dataset.tab === 'manage-games') renderManage();
        });
    });

    // ── UPLOAD TABS (emoji / file) ──
    document.querySelectorAll('.upload-tab').forEach(tab => {
        tab.addEventListener('click', () => {
            document.querySelectorAll('.upload-tab').forEach(t => t.classList.remove('active'));
            document.querySelectorAll('.upload-panel').forEach(p => p.classList.remove('active'));
            tab.classList.add('active');
            document.getElementById('upanel-' + tab.dataset.utab).classList.add('active');
            currentIconMode = tab.dataset.utab;
        });
    });

    // ── EMOJI ──
    document.getElementById('gameIconEmoji').addEventListener('input', function () {
        const v = this.value.trim() || '🎮';
        document.getElementById('emojiPreview').textContent = v;
    });

    document.querySelectorAll('.eq').forEach(el => {
        el.addEventListener('click', () => {
            const e = el.dataset.e;
            document.getElementById('gameIconEmoji').value = e;
            document.getElementById('emojiPreview').textContent = e;
        });
    });

    // ── ИКОНКА ФАЙЛ ──
    const iconDZ = document.getElementById('iconDropZone');
    const iconInput = document.getElementById('iconFileInput');

    iconInput.addEventListener('change', e => {
        if (e.target.files[0]) handleIconFile(e.target.files[0]);
    });
    initDrop(iconDZ, handleIconFile);

    document.getElementById('iconRemoveBtn').addEventListener('click', () => {
        formIconData = null;
        document.getElementById('iconPreviewWrap').style.display = 'none';
        document.getElementById('iconDropZone').style.display = 'block';
        iconInput.value = '';
    });

    // ── БАННЕР ──
    const bannerDZ = document.getElementById('bannerDropZone');
    const bannerInput = document.getElementById('bannerFileInput');

    bannerInput.addEventListener('change', e => {
        if (e.target.files[0]) handleBannerFile(e.target.files[0]);
    });
    initDrop(bannerDZ, handleBannerFile);

    document.getElementById('bannerRemoveBtn').addEventListener('click', e => {
        e.stopPropagation();
        formBannerData = null;
        document.getElementById('bannerPreviewImg').style.display = 'none';
        document.getElementById('bdzContent').style.display = 'block';
        document.getElementById('bannerRemoveBtn').style.display = 'none';
        bannerInput.value = '';
    });

    // ── ЦВЕТ ──
    document.querySelectorAll('.cp').forEach(cp => {
        cp.addEventListener('click', () => {
            document.getElementById('gameColor').value = cp.dataset.c;
            document.querySelectorAll('.cp').forEach(x => x.classList.remove('active'));
            cp.classList.add('active');
        });
    });

    // ── ТЕГИ БЫСТРЫЕ ──
    document.querySelectorAll('.tq').forEach(tq => {
        tq.addEventListener('click', () => {
            const inp = document.getElementById('gameTags');
            const cur = inp.value.trim();
            const tag = tq.dataset.t;
            const tags = cur ? cur.split(',').map(t => t.trim()) : [];
            if (!tags.includes(tag)) {
                inp.value = tags.length ? cur + ', ' + tag : tag;
            }
        });
    });

    // ── ФОРМА ДОБАВЛЕНИЯ ──
    document.getElementById('addGameForm').addEventListener('submit', handleAddGame);

    // ── ПРЕДПРОСМОТР ──
    document.getElementById('previewBtn')?.addEventListener('click', () => {
        const title = document.getElementById('gameTitle').value.trim() || 'Без названия';
        const tmpGame = {
            id: '_preview',
            title,
            version: document.getElementById('gameVersion').value.trim() || 'v0.0',
            genre: document.getElementById('gameGenre').value || 'other',
            status: document.getElementById('gameStatus').value || 'active',
            description: document.getElementById('gameDesc').value.trim() || 'Описание...',
            icon: currentIconMode === 'emoji' ? (document.getElementById('gameIconEmoji').value.trim() || '🎮') : '',
            iconType: currentIconMode,
            color: document.getElementById('gameColor').value,
            tags: document.getElementById('gameTags').value.trim(),
            changelog: document.getElementById('gameChangelog').value.trim(),
            addedBy: currentUser?.name || 'Admin',
            createdAt: Date.now()
        };
        // Временно кладём картинки для превью
        if (currentIconMode === 'file' && formIconData) images['_preview_icon'] = formIconData;
        if (formBannerData) images['_preview_banner'] = formBannerData;

        // Хак: используем временный id
        const origGetBanner = window._origGetBanner;
        const realGetBanner = getBanner;
        // Подменяем на время превью
        const pGame = { ...tmpGame };
        if (formIconData && currentIconMode === 'file') images[pGame.id + '_icon'] = formIconData;
        if (formBannerData) images[pGame.id + '_banner'] = formBannerData;
        openGameModal(pGame);

        // Чистим временные
        setTimeout(() => {
            delete images['_preview_icon'];
            delete images['_preview_banner'];
        }, 100);
    });

    console.log('%cZT-7 GAMES ✓', 'color:#ff6b35;font-family:monospace;font-size:22px;font-weight:bold');
});