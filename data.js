// ===================================
// PIXELVERSE - DEMO DATA LOADER
// ===================================
// Запустите эту функцию в консоли браузера
// для загрузки демо-данных:
// loadDemoData()

function loadDemoData() {
    // Demo Users
    const demoUsers = [
        {
            id: '1000',
            username: 'Admin',
            email: 'admin@pixelverse.ru',
            password: btoa('admin123'),
            isAdmin: true,
            joinedAt: '01.01.2024',
            createdAt: 1000
        },
        {
            id: '1001',
            username: 'PixelKing',
            email: 'pixelking@mail.ru',
            password: btoa('player123'),
            isAdmin: false,
            joinedAt: '15.01.2024',
            createdAt: 1001
        },
        {
            id: '1002',
            username: 'RetroGamer',
            email: 'retro@game.ru',
            password: btoa('gamer123'),
            isAdmin: false,
            joinedAt: '20.01.2024',
            createdAt: 1002
        }
    ];

    // Demo Games
    const demoGames = [
        {
            id: '2001',
            title: 'Pixel Dungeon X',
            version: 'v2.4.1',
            genre: 'rpg',
            status: 'active',
            description: 'Эпическое ретро-приключение в мире пикселей! Исследуй подземелья, сражайся с монстрами и собирай легендарное снаряжение.',
            icon: '⚔️',
            color: '#ff6b35',
            banner: '',
            tags: 'мультиплеер,ретро,РПГ',
            changelog: '• Добавлен новый класс — Маг\n• Исправлены критические баги\n• Новое подземелье "Тёмная Цитадель"\n• Улучшен баланс боёв',
            createdAt: 2001,
            addedBy: 'Admin'
        },
        {
            id: '2002',
            title: 'StarBlaster 3000',
            version: 'v1.0.0',
            genre: 'action',
            status: 'beta',
            description: 'Космический шутер в стиле аркад 80-х! Уничтожай вражеские корабли и спасай галактику от нашествия пришельцев.',
            icon: '🚀',
            color: '#00ff88',
            banner: '',
            tags: 'одиночная,космос,аркада',
            changelog: '• Первый публичный релиз\n• Базовый геймплей\n• 5 уровней\n• Таблица рекордов',
            createdAt: 2002,
            addedBy: 'Admin'
        },
        {
            id: '2003',
            title: 'RetroCity Builder',
            version: 'v0.8.5',
            genre: 'strategy',
            status: 'beta',
            description: 'Строй свой ретро-город! Управляй ресурсами, развивай инфраструктуру и создай процветающую метрополию в пиксельном стиле.',
            icon: '🏙️',
            color: '#ffd700',
            banner: '',
            tags: 'строительство,стратегия,2D',
            changelog: '• Новые здания: заводы и парки\n• Улучшена система транспорта\n• Исправлены баги с сохранением',
            createdAt: 2003,
            addedBy: 'Admin'
        },
        {
            id: '2004',
            title: 'Neon Puzzle Quest',
            version: 'v3.1.0',
            genre: 'puzzle',
            status: 'active',
            description: 'Захватывающие головоломки в неоновом стиле! Сотни уровней возрастающей сложности бросят вызов твоему разуму.',
            icon: '🧩',
            color: '#ff00aa',
            banner: '',
            tags: 'головоломка,неон,одиночная',
            changelog: '• 50 новых уровней\n• Режим "Вызов дня"\n• Новые механики: телепортация и зеркала',
            createdAt: 2004,
            addedBy: 'Admin'
        },
        {
            id: '2005',
            title: 'Shadow Realms',
            version: 'v0.1.0',
            genre: 'adventure',
            status: 'coming',
            description: 'Таинственное приключение в мире теней. Раскрой древние секреты и победи тьму! Скоро в раннем доступе.',
            icon: '🌑',
            color: '#9966ff',
            banner: '',
            tags: 'приключения,тёмная,история',
            changelog: '• Анонс игры\n• Первые скриншоты\n• Регистрация в раннем доступе открыта',
            createdAt: 2005,
            addedBy: 'Admin'
        }
    ];

    // Check if already has data
    const existingUsers = JSON.parse(localStorage.getItem('pv_users')) || [];
    const existingGames = JSON.parse(localStorage.getItem('pv_games')) || [];

    // Merge without duplicates
    const mergedUsers = [...existingUsers];
    demoUsers.forEach(du => {
        if (!mergedUsers.find(u => u.id === du.id)) mergedUsers.push(du);
    });

    const mergedGames = [...existingGames];
    demoGames.forEach(dg => {
        if (!mergedGames.find(g => g.id === dg.id)) mergedGames.push(dg);
    });

    localStorage.setItem('pv_users', JSON.stringify(mergedUsers));
    localStorage.setItem('pv_games', JSON.stringify(mergedGames));

    console.log('%c✅ Демо-данные загружены!', 'color: #00ff88; font-size: 16px; font-family: monospace;');
    console.log('%cАдмин: логин "Admin", пароль "admin123"', 'color: #ffd700; font-family: monospace;');
    console.log('%cОбновите страницу (F5)', 'color: #ff6b35; font-family: monospace;');

    return {
        users: mergedUsers.length,
        games: mergedGames.length
    };
}

// Auto-hint in console
console.log('%c💡 Хотите демо-данные? Введите: loadDemoData()', 'color: #9999cc; font-family: monospace;');