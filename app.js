// ===========================
// ZT-7 GAMES — Firebase Auth
// ===========================

firebase.initializeApp({
    apiKey: "AIzaSyCG97tAE9KmU8spfIrVgy5kMxjqRQzHb5E",
    authDomain: "zt7-games.firebaseapp.com",
    databaseURL: "https://zt7-games-default-rtdb.firebaseio.com",
    projectId: "zt7-games",
    storageBucket: "zt7-games.firebasestorage.app",
    messagingSenderId: "235882731223",
    appId: "1:235882731223:web:f12065f9f7b9851ea04292"
});

const auth = firebase.auth();
const db   = firebase.database();
const gamesRef = db.ref("games");
const usersRef = db.ref("users");

const ADMIN_PASS = "v-nU05~2{^yu"; // для отдельного доступа к панели

let currentUser  = null;  // объект Firebase user
let currentProfile = null; // данные из /users/uid
let allGames = [];
let allUsersData = [];
let currentFilter = "all";
let bannerDataUrl = null;

// ========== HELPERS ==========
const $ = id => document.getElementById(id);

function showLoader(t="ЗАГРУЗКА...") { $("loaderText").textContent = t; $("loaderWrap").style.display = "flex"; }
function hideLoader() { $("loaderWrap").style.display = "none"; }

function showNotif(msg, type="ok") {
    const n = $("notif");
    $("notifTxt").textContent = msg;
    $("notifIco").textContent = type==="ok" ? "✓" : type==="err" ? "✕" : "!";
    n.className = "notif show" + (type==="err"?" err":type==="warn"?" warn":"");
    clearTimeout(n._t);
    n._t = setTimeout(()=>n.classList.remove("show"), 3500);
}

function openModal(id) { $(id).classList.add("open"); }
function closeModal(id) { $(id).classList.remove("open"); }

function showErr(elId, msg) {
    const el = $(elId);
    el.textContent = msg;
    el.classList.add("show");
}
function hideErr(elId) { $(elId).classList.remove("show"); }

// ========== NAVIGATION ==========
function showPage(id) {
    document.querySelectorAll(".page").forEach(p=>p.classList.remove("active"));
    document.querySelectorAll(".nav-link").forEach(a=>a.classList.remove("active"));
    const page = $("page-"+id);
    if (page) page.classList.add("active");
    const link = document.querySelector(`[data-page="${id}"]`);
    if (link) link.classList.add("active");
    window.scrollTo({top:0});
    if (id==="home")    renderHome();
    if (id==="games")   renderGames();
    if (id==="profile") renderProfile();
    if (id==="admin")   { $("adminNameEl").textContent = currentProfile?.name || ""; renderManage(); }
}

// ========== AUTH STATE ==========
auth.onAuthStateChanged(async user => {
    currentUser = user;
    if (user) {
        // Загружаем профиль из БД
        const snap = await db.ref("users/"+user.uid).get();
        currentProfile = snap.val();
        updateUI();
    } else {
        currentProfile = null;
        updateUI();
    }
});

function updateUI() {
    const gb = $("guestBlock");
    const ub = $("userBlock");
    const an = $("adminNav");
    const pNav = document.querySelector(`[data-page="profile"]`);

    if (currentUser && currentProfile) {
        gb.style.display = "none";
        ub.style.display = "flex";
        $("headerAvatar").textContent = (currentProfile.name||"?")[0].toUpperCase();
        $("headerUsername").textContent = currentProfile.name || "Player";
        $("headerEmail").textContent = currentUser.email;
        $("adminBadge").style.display = currentProfile.isAdmin ? "inline" : "none";
        an.style.display = currentProfile.isAdmin ? "block" : "none";
        if (pNav) pNav.style.display = "block";
    } else {
        gb.style.display = "flex";
        ub.style.display = "none";
        an.style.display = "none";
        if (pNav) pNav.style.display = "none";
    }

    updateStats();
}

// ========== REGISTER ==========
async function doRegister() {
    const name  = $("regName").value.trim();
    const email = $("regEmail").value.trim();
    const pass  = $("regPass").value;
    const pass2 = $("regPass2").value;

    hideErr("regError");

    if (!name || name.length < 3 || name.length > 20) {
        showErr("regError","Имя: от 3 до 20 символов!"); return;
    }
    if (!/^[a-zA-Zа-яА-Я0-9_]+$/.test(name)) {
        showErr("regError","Имя: только буквы, цифры, _"); return;
    }
    if (!email) { showErr("regError","Введи email!"); return; }
    if (pass.length < 6) { showErr("regError","Пароль: минимум 6 символов!"); return; }
    if (pass !== pass2) { showErr("regError","Пароли не совпадают!"); return; }

    showLoader("СОЗДАЁМ АККАУНТ...");
    try {
        const cred = await auth.createUserWithEmailAndPassword(email, pass);
        const uid  = cred.user.uid;

        // Считаем пользователей, первый = автоматически админ
        const usersSnap = await usersRef.get();
        const isFirst   = !usersSnap.exists() || Object.keys(usersSnap.val()||{}).length === 0;

        const profile = {
            name,
            email,
            isAdmin: isFirst,
            createdAt: Date.now(),
            joinedAt: new Date().toLocaleDateString("ru-RU")
        };

        await usersRef.child(uid).set(profile);
        currentProfile = profile;

        hideLoader();
        closeModal("regModal");
        $("regName").value = "";
        $("regEmail").value = "";
        $("regPass").value = "";
        $("regPass2").value = "";

        if (isFirst) {
            showNotif("🎉 Добро пожаловать, Администратор "+name+"!");
        } else {
            showNotif("✅ Добро пожаловать, "+name+"!");
        }
        showPage("home");
    } catch(e) {
        hideLoader();
        const msgs = {
            "auth/email-already-in-use":"Email уже используется!",
            "auth/invalid-email":"Неверный формат email!",
            "auth/weak-password":"Пароль слишком простой!"
        };
        showErr("regError", msgs[e.code] || e.message);
    }
}

// ========== LOGIN ==========
async function doLogin() {
    const email = $("loginEmail").value.trim();
    const pass  = $("loginPass").value;
    hideErr("loginError");

    if (!email || !pass) { showErr("loginError","Заполни все поля!"); return; }

    showLoader("ВХОД...");
    try {
        await auth.signInWithEmailAndPassword(email, pass);
        hideLoader();
        closeModal("loginModal");
        $("loginEmail").value = "";
        $("loginPass").value = "";
        showNotif("👋 С возвращением!");
        showPage("home");
    } catch(e) {
        hideLoader();
        const msgs = {
            "auth/user-not-found":"Пользователь не найден!",
            "auth/wrong-password":"Неверный пароль!",
            "auth/invalid-email":"Неверный email!",
            "auth/invalid-credential":"Неверный email или пароль!"
        };
        showErr("loginError", msgs[e.code] || "Ошибка входа!");
    }
}

// ========== LOGOUT ==========
async function doLogout() {
    await auth.signOut();
    showPage("home");
    showNotif("👋 До свидания!", "warn");
}

// ========== PROFILE ==========
function renderProfile() {
    if (!currentUser || !currentProfile) return;
    $("profileAvatar").textContent = (currentProfile.name||"?")[0].toUpperCase();
    $("profileName").textContent   = currentProfile.name || "Player";
    $("profileEmailTxt").textContent = currentUser.email;
    $("profileRole").textContent   = currentProfile.isAdmin ? "⭐ АДМИНИСТРАТОР" : "🎮 ИГРОК";
    $("profileSince").textContent  = "С нами с: " + (currentProfile.joinedAt || "—");
}

// ========== GAMES FROM FIREBASE (realtime) ==========
gamesRef.on("value", snap => {
    allGames = [];
    snap.forEach(child => allGames.push({id:child.key, ...child.val()}));
    allGames.sort((a,b)=>(b.createdAt||0)-(a.createdAt||0));
    renderHome();
    updateStats();
    const gcEl = $("gameCount");
    if (gcEl) gcEl.textContent = allGames.length;
});

usersRef.on("value", snap => {
    allUsersData = [];
    snap.forEach(child => allUsersData.push({uid:child.key, ...child.val()}));
    updateStats();
});

function updateStats() {
    const gs = $("statGames"); if(gs) gs.textContent = allGames.length;
    const us = $("statUsers"); if(us) us.textContent = allUsersData.length;
}

// ========== RENDER HOME ==========
function renderHome() {
    const c = $("homeGames");
    if (!c) return;
    const recent = allGames.slice(0, 8);
    if (!recent.length) {
        c.innerHTML = `<div class="empty-state"><div class="empty-icon">🎮</div><p>Игры скоро появятся!</p></div>`;
        return;
    }
    c.innerHTML = recent.map(buildCard).join("");
    attachCards(c);
}

// ========== RENDER GAMES ==========
function renderGames(filter) {
    if (filter !== undefined) currentFilter = filter;
    const c = $("gamesGrid");
    if (!c) return;
    let list = currentFilter==="all" ? allGames : allGames.filter(g=>g.genre===currentFilter);
    if (!list.length) {
        c.innerHTML = `<div class="empty-state"><div class="empty-icon">🎮</div><p>Нет игр в этом жанре</p></div>`;
        return;
    }
    c.innerHTML = list.map(buildCard).join("");
    attachCards(c);
}

// ========== BUILD CARD ==========
function buildCard(g) {
    const GL = {action:"ЭКШН",rpg:"РПГ",strategy:"СТРАТЕГИЯ",puzzle:"ГОЛОВОЛОМКА",adventure:"ПРИКЛЮЧЕНИЯ",other:"ДРУГОЕ"};
    const SL = {active:"АКТИВНА",beta:"БЕТА",coming:"СКОРО"};
    const tags = (g.tags||"").split(",").map(t=>t.trim()).filter(Boolean).slice(0,3)
        .map(t=>`<span class="tag">${t.toUpperCase()}</span>`).join("");

    return `
    <div class="game-card" data-id="${g.id}">
        <div class="gc-bar" style="background:${g.color||"#ff6b35"}"></div>
        ${g.bannerURL
            ? `<img class="gc-banner" src="${g.bannerURL}" alt="banner">`
            : `<div class="gc-ph" style="background:${(g.color||"#ff6b35")}22">${g.icon||"🎮"}</div>`}
        <div class="gc-genre">${GL[g.genre]||g.genre}</div>
        <div class="gc-body">
            <div class="gc-top">
                <div class="gc-icon" style="border-color:${g.color||"#ff6b35"}">${g.icon||"🎮"}</div>
                <div><div class="gc-name">${g.title}</div><div class="gc-ver">${g.version||"v1.0"}</div></div>
            </div>
            <div class="gc-desc">${g.description||""}</div>
            <div class="gc-footer">
                <div class="gc-tags">${tags}</div>
                <span class="status s-${g.status||"active"}">${SL[g.status]||"АКТИВНА"}</span>
            </div>
            ${g.downloadURL?`
            <div class="dl-bar">
                <span style="font-family:var(--font-px);font-size:8px;color:var(--txt2)">СКАЧАТЬ:</span>
                <a class="btn-dl" href="${g.downloadURL}" target="_blank" onclick="event.stopPropagation()">⬇️ ОТКРЫТЬ</a>
            </div>`:""}
        </div>
    </div>`;
}

function attachCards(c) {
    c.querySelectorAll(".game-card").forEach(card=>{
        card.onclick = ()=>openGameModal(allGames.find(g=>g.id===card.dataset.id));
    });
}

// ========== GAME MODAL ==========
function openGameModal(g) {
    if (!g) return;
    const SL = {active:"АКТИВНА",beta:"БЕТА",coming:"СКОРО"};
    const tags = (g.tags||"").split(",").map(t=>t.trim()).filter(Boolean)
        .map(t=>`<span class="tag">${t.toUpperCase()}</span>`).join("");

    $("gmTitle").textContent = "🎮 "+g.title;
    $("gmBody").innerHTML = `
        ${g.bannerURL
            ? `<img src="${g.bannerURL}" style="width:100%;max-height:240px;object-fit:cover">`
            : `<div style="height:180px;display:flex;align-items:center;justify-content:center;font-size:84px;background:${(g.color||"#ff6b35")}22">${g.icon||"🎮"}</div>`}
        <div style="padding:22px">
            <div style="display:flex;align-items:center;gap:14px;margin-bottom:18px">
                <div style="width:60px;height:60px;border:2px solid ${g.color||"#ff6b35"};display:flex;align-items:center;justify-content:center;font-size:30px;flex-shrink:0">${g.icon||"🎮"}</div>
                <div>
                    <div style="font-family:var(--font-px);font-size:13px;margin-bottom:6px">${g.title}</div>
                    <div style="font-size:17px;color:var(--pri)">${g.version||"v1.0"} • <span class="status s-${g.status||"active"}" style="display:inline-block">${SL[g.status]||"АКТИВНА"}</span></div>
                </div>
            </div>
            <div style="font-size:19px;color:var(--txt2);line-height:1.7;margin-bottom:18px">${g.description||""}</div>
            ${g.changelog?`<div style="background:var(--bg2);padding:14px;border-left:3px solid var(--sec);margin-bottom:18px"><div style="font-family:var(--font-px);font-size:8px;color:var(--sec);margin-bottom:8px">📋 ИЗМЕНЕНИЯ — ${g.version||""}</div><div style="font-size:17px;white-space:pre-line;line-height:1.5;color:var(--txt2)">${g.changelog}</div></div>`:""}
            <div style="display:flex;flex-wrap:wrap;gap:6px;margin-bottom:14px">${tags}</div>
            <div style="font-size:15px;color:var(--txt3)">Добавил: ${g.addedBy||"Admin"}</div>
            ${g.downloadURL?`
            <div style="margin-top:20px;padding-top:16px;border-top:2px solid var(--border)">
                <div style="font-family:var(--font-px);font-size:10px;color:var(--ok);margin-bottom:12px">⬇️ СКАЧАТЬ ИГРУ</div>
                <a href="${g.downloadURL}" target="_blank" class="btn btn-primary" style="width:100%;font-size:11px;padding:14px;justify-content:center;display:flex">⬇️ СКАЧАТЬ / ОТКРЫТЬ</a>
            </div>`:""}
        </div>`;
    openModal("gameModal");
}

// ========== ADD GAME ==========
$("addForm").addEventListener("submit", async e => {
    e.preventDefault();
    if (!currentProfile?.isAdmin) return showNotif("Нет прав!", "err");

    const title = $("gTitle").value.trim();
    const genre = $("gGenre").value;
    const desc  = $("gDesc").value.trim();
    if (!title || !genre || !desc) return showNotif("Заполни обязательные поля!", "err");

    showLoader("ДОБАВЛЯЕМ ИГРУ...");
    try {
        await gamesRef.push({
            title,
            version:     $("gVersion").value.trim() || "v1.0",
            genre,
            status:      $("gStatus").value,
            description: desc,
            icon:        $("gIcon").value.trim() || "🎮",
            color:       $("gColor").value,
            bannerURL:   bannerDataUrl || "",
            downloadURL: $("gDownload").value.trim(),
            tags:        $("gTags").value.trim(),
            changelog:   $("gChangelog").value.trim(),
            addedBy:     currentProfile.name,
            createdAt:   Date.now()
        });

        hideLoader();
        showNotif(`✅ Игра "${title}" добавлена!`);
        $("addForm").reset();
        $("gIcon").value = "🎮";
        $("emojiPrev").textContent = "🎮";
        bannerDataUrl = null;
        $("bannerPreview").style.display = "none";
        $("bannerPreview").src = "";
        $("bannerRemove").style.display = "none";
        $("bannerDrop").querySelector(".dz-inner").style.display = "";
        $("gColor").value = "#ff6b35";
    } catch(err) {
        hideLoader();
        showNotif("Ошибка при добавлении!", "err");
        console.error(err);
    }
});

// ========== DELETE GAME ==========
window.deleteGame = async function(id) {
    if (!currentProfile?.isAdmin) return;
    if (!confirm("Удалить игру?")) return;
    showLoader("УДАЛЕНИЕ...");
    try {
        await gamesRef.child(id).remove();
        hideLoader();
        showNotif("🗑 Игра удалена", "warn");
    } catch(e) { hideLoader(); showNotif("Ошибка!", "err"); }
};

// ========== MANAGE GAMES ==========
function renderManage() {
    const list = $("manageList");
    if (!list) return;
    $("gameCount").textContent = allGames.length;
    if (!allGames.length) {
        list.innerHTML = `<div class="empty-state" style="border:none"><div class="empty-icon">🎮</div><p>Нет игр</p></div>`;
        return;
    }
    list.innerHTML = allGames.map(g => `
        <div class="mg-item">
            <div class="mg-icon" style="border-color:${g.color||"#ff6b35"}">${g.icon||"🎮"}</div>
            <div class="mg-info">
                <div class="mg-name">${g.title}</div>
                <div class="mg-meta">${g.genre?.toUpperCase()||""} • ${g.version||""} ${g.downloadURL?"| 📥":""}</div>
            </div>
            <div class="mg-actions">
                <button class="btn btn-outline btn-sm" onclick='openGameModal(${JSON.stringify(g)})'>👁</button>
                <button class="btn btn-danger btn-sm" onclick="deleteGame('${g.id}')">🗑</button>
            </div>
        </div>`).join("");
}

// ========== USERS ==========
let usersSearchQuery = "";

function renderUsers() {
    const list = $("usersList");
    if (!list) return;

    const admins  = allUsersData.filter(u=>u.isAdmin);
    const players = allUsersData.filter(u=>!u.isAdmin);

    $("usersCount").textContent = allUsersData.length;
    $("ustatAll").textContent   = allUsersData.length;
    $("ustatAdmins").textContent = admins.length;
    $("ustatPlayers").textContent = players.length;

    let filtered = allUsersData;
    if (usersSearchQuery) {
        const q = usersSearchQuery.toLowerCase();
        filtered = filtered.filter(u =>
            (u.name||"").toLowerCase().includes(q) || (u.email||"").toLowerCase().includes(q)
        );
    }

    if (!filtered.length) {
        list.innerHTML = `<div class="empty-state" style="border:none"><div class="empty-icon">🔍</div><p>Не найдено</p></div>`;
        return;
    }

    list.innerHTML = filtered.map(u => {
        const isMe    = u.uid === currentUser?.uid;
        const isAdmin = u.isAdmin;
        return `
        <div class="user-item ${isAdmin?"is-admin":""}">
            <div class="ui-avatar">${(u.name||"?")[0].toUpperCase()}</div>
            <div class="ui-info">
                <div class="ui-name">${u.name||"?"} ${isMe?`<span class="ui-you">ВЫ</span>`:""}</div>
                <div class="ui-email">${u.email||""}</div>
                <div class="ui-since">С ${u.joinedAt||"—"}</div>
            </div>
            <div class="ui-role ${isAdmin?"role-admin":"role-user"}">${isAdmin?"⭐ АДМИН":"🎮 ИГРОК"}</div>
            ${!isMe ? `
            <div class="ui-actions">
                ${isAdmin
                    ? `<button class="btn btn-danger btn-sm" onclick="setAdmin('${u.uid}',false)">❌ СНЯТЬ</button>`
                    : `<button class="btn btn-success btn-sm" onclick="setAdmin('${u.uid}',true)">⭐ ДАТЬ</button>`}
                <button class="btn btn-danger btn-sm" onclick="deleteUser('${u.uid}')">🗑</button>
            </div>` : ""}
        </div>`;
    }).join("");
}

window.setAdmin = async function(uid, makeAdmin) {
    if (!currentProfile?.isAdmin) return;
    showLoader(makeAdmin?"ВЫДАЁМ ПРАВА...":"СНИМАЕМ ПРАВА...");
    try {
        await usersRef.child(uid).update({isAdmin: makeAdmin});
        hideLoader();
        showNotif(makeAdmin?"⭐ Права администратора выданы!":"❌ Права сняты", makeAdmin?"ok":"warn");
    } catch(e) { hideLoader(); showNotif("Ошибка!", "err"); }
};

window.deleteUser = async function(uid) {
    if (!currentProfile?.isAdmin) return;
    if (!confirm("Удалить пользователя из базы?")) return;
    showLoader("УДАЛЕНИЕ...");
    try {
        await usersRef.child(uid).remove();
        hideLoader();
        showNotif("🗑 Пользователь удалён", "warn");
    } catch(e) { hideLoader(); showNotif("Ошибка!", "err"); }
};

usersRef.on("value", snap => {
    allUsersData = [];
    snap.forEach(c => allUsersData.push({uid:c.key, ...c.val()}));
    updateStats();
    const ul = $("usersList");
    if (ul) renderUsers();
});

// ========== BANNER UPLOAD ==========
$("bannerFile").addEventListener("change", function() {
    const file = this.files[0];
    if (!file) return;
    if (file.size > 500*1024) { showNotif("Макс 400KB для обложки!", "err"); this.value=""; return; }
    const reader = new FileReader();
    reader.onload = ev => {
        bannerDataUrl = ev.target.result;
        $("bannerPreview").src = bannerDataUrl;
        $("bannerPreview").style.display = "block";
        $("bannerRemove").style.display = "block";
        $("bannerDrop").querySelector(".dz-inner").style.display = "none";
    };
    reader.readAsDataURL(file);
});

$("bannerRemove").onclick = e => {
    e.stopPropagation();
    bannerDataUrl = null;
    $("bannerPreview").style.display = "none";
    $("bannerPreview").src = "";
    $("bannerRemove").style.display = "none";
    $("bannerDrop").querySelector(".dz-inner").style.display = "";
    $("bannerFile").value = "";
};

// drag & drop banner
const bdz = $("bannerDrop");
bdz.addEventListener("dragover", e=>{e.preventDefault();bdz.classList.add("over");});
bdz.addEventListener("dragleave", ()=>bdz.classList.remove("over"));
bdz.addEventListener("drop", e=>{
    e.preventDefault(); bdz.classList.remove("over");
    const f = e.dataTransfer.files[0];
    if (f) { $("bannerFile")._file = f; const ev = new Event("change"); Object.defineProperty(ev,"target",{value:{files:[f]}}); $("bannerFile").dispatchEvent(ev); }
});

// ========== EVENT LISTENERS ==========
document.addEventListener("DOMContentLoaded", () => {
    // Nav
    document.querySelectorAll(".nav-link").forEach(a=>{
        a.addEventListener("click", e=>{
            e.preventDefault();
            const p = a.dataset.page;
            if (p==="profile" && !currentUser) { openModal("loginModal"); return; }
            if (p==="admin" && !currentProfile?.isAdmin) { showNotif("Нет доступа!", "err"); return; }
            showPage(p);
        });
    });

    document.querySelectorAll("[data-page-link]").forEach(el=>{
        el.addEventListener("click", ()=>showPage(el.dataset.pageLink));
    });

    $("logoBtn").onclick = ()=>showPage("home");

    // Header auth
    $("loginBtn").onclick  = ()=>{ hideErr("loginError"); openModal("loginModal"); };
    $("regBtn").onclick    = ()=>{ hideErr("regError");   openModal("regModal"); };
    $("logoutBtn").onclick = doLogout;
    $("heroPlay").onclick  = ()=>{ if (!currentUser) openModal("regModal"); else showPage("games"); };

    // Modals close
    document.querySelectorAll(".m-close").forEach(b=>{
        b.onclick = ()=>closeModal(b.dataset.m);
    });
    document.querySelectorAll(".modal-overlay").forEach(o=>{
        o.onclick = e=>{ if(e.target===o) closeModal(o.id); };
    });
    document.addEventListener("keydown", e=>{
        if (e.key==="Escape") document.querySelectorAll(".modal-overlay.open").forEach(m=>m.classList.remove("open"));
    });

    // Auth forms
    $("regSubmit").onclick  = doRegister;
    $("loginSubmit").onclick = doLogin;
    $("regPass2").onkeydown = e=>{ if(e.key==="Enter") doRegister(); };
    $("loginPass").onkeydown = e=>{ if(e.key==="Enter") doLogin(); };

    // Switch modals
    $("toReg").onclick   = e=>{ e.preventDefault(); closeModal("loginModal"); openModal("regModal"); };
    $("toLogin").onclick = e=>{ e.preventDefault(); closeModal("regModal");  openModal("loginModal"); };

    // Pass eyes
    $("loginEye").onclick = ()=>{ const i=$("loginPass"); i.type=i.type==="password"?"text":"password"; $("loginEye").textContent=i.type==="password"?"👁":"🙈"; };
    $("regEye").onclick   = ()=>{ const i=$("regPass");   i.type=i.type==="password"?"text":"password"; $("regEye").textContent=i.type==="password"?"👁":"🙈"; };

    // Filters
    document.querySelectorAll(".filter-btn").forEach(b=>{
        b.onclick = ()=>{
            document.querySelectorAll(".filter-btn").forEach(x=>x.classList.remove("active"));
            b.classList.add("active");
            renderGames(b.dataset.filter);
        };
    });

    // Admin tabs
    document.querySelectorAll(".admin-tab").forEach(tab=>{
        tab.onclick = ()=>{
            document.querySelectorAll(".admin-tab").forEach(t=>t.classList.remove("active"));
            document.querySelectorAll(".panel").forEach(p=>p.classList.remove("active"));
            tab.classList.add("active");
            $("tab-"+tab.dataset.tab).classList.add("active");
            if (tab.dataset.tab==="users") renderUsers();
            if (tab.dataset.tab==="manage") renderManage();
        };
    });

    // Emoji
    $("gIcon").addEventListener("input", function(){ $("emojiPrev").textContent = this.value.trim()||"🎮"; });
    document.querySelectorAll(".eq").forEach(el=>{
        el.onclick = ()=>{ $("gIcon").value=el.dataset.e; $("emojiPrev").textContent=el.dataset.e; };
    });

    // Color presets
    document.querySelectorAll(".cp").forEach(cp=>{
        cp.onclick = ()=>{
            document.querySelectorAll(".cp").forEach(x=>x.classList.remove("act"));
            cp.classList.add("act");
            $("gColor").value = cp.dataset.c;
        };
    });

    // Users search
    $("usersSearch").addEventListener("input", function(){
        usersSearchQuery = this.value.trim();
        renderUsers();
    });

    // Keep alive
    setInterval(()=>fetch(location.origin+"?ping="+Date.now()).catch(()=>{}), 600000);

    showPage("home");

    console.log("%cZT-7 GAMES + Firebase Auth ✅", "color:#ff6b35;font-family:monospace;font-size:20px");
    console.log("%cТеперь регистрация настоящая!", "color:#00ff88;font-family:monospace");
});
