(function () {
    'use strict';

    var component = 'transmission_direct';
    var sessionHeader = 'X-Transmission-Session-Id';
    var icon = '<svg viewBox="0 0 24 24" width="24" height="24"><path fill="currentColor" d="M11 3h2v10l4-4 1.4 1.4L12 17l-6.4-6.6L7 9l4 4V3zM4 19h16v2H4z"/></svg>';

    function setting(name) {
        return String(Lampa.Storage.get(component + '_' + name, '') || '');
    }

    function rpcUrl() {
        var address = setting('url').trim();
        if (!address) throw new Error('Укажите адрес RPC в настройках Transmission');
        var url;
        try {
            url = new URL(address);
        } catch (error) {
            throw new Error('Проверьте адрес RPC в настройках Transmission');
        }
        if (!/^https?:$/.test(url.protocol) || url.username || url.password || url.hash) {
            throw new Error('Укажите HTTP(S)-адрес RPC, а логин и пароль задайте отдельными полями');
        }
        if (url.pathname === '/') url.pathname = '/transmission/rpc';
        if (/\/web\/?$/.test(url.pathname)) url.pathname = url.pathname.replace(/\/web\/?$/, '/rpc');
        if (/\/transmission\/?$/.test(url.pathname)) url.pathname = url.pathname.replace(/\/?$/, '/rpc');
        return url.href;
    }

    function rpc(method, args, callback) {
        var url;
        var authorization;
        try {
            url = rpcUrl();
            var user = setting('user');
            var password = setting('password');
            if (user || password) {
                var credentials = encodeURIComponent(user + ':' + password).replace(/%([0-9A-F]{2})/g,
                    function (_, hex) { return String.fromCharCode(parseInt(hex, 16)); });
                authorization = 'Basic ' + btoa(credentials);
            }
        } catch (error) {
            callback(error.message);
            return;
        }
        var body = JSON.stringify({ method: method, arguments: args });

        function send(sessionId) {
            var xhr = new XMLHttpRequest();
            xhr.onload = function () {
                if (xhr.status === 409) {
                    var next = xhr.getResponseHeader(sessionHeader);
                    if (next && !sessionId) {
                        send(next);
                        return;
                    }
                    callback('Не удалось согласовать сессию RPC. Проверьте заголовок ' + sessionHeader);
                    return;
                }
                if (xhr.status === 401) {
                    callback('Проверьте логин и пароль RPC');
                    return;
                }
                if (xhr.status < 200 || xhr.status >= 300) {
                    callback('RPC вернул HTTP ' + xhr.status);
                    return;
                }
                var response;
                try {
                    response = JSON.parse(xhr.responseText);
                } catch (error) {
                    callback('Сервер вернул ответ в другом формате. Проверьте адрес RPC');
                    return;
                }
                if (!response || response.result !== 'success') {
                    callback(response && typeof response.result === 'string' ? response.result : 'Неожиданный ответ RPC');
                    return;
                }
                callback(null, response.arguments || {});
            };
            xhr.onerror = function () {
                callback('Нет ответа от RPC. Проверьте адрес, HTTPS и CORS');
            };
            xhr.ontimeout = function () {
                callback('Сервер RPC не ответил вовремя');
            };
            try {
                xhr.open('POST', url, true);
                xhr.timeout = 12000;
                xhr.setRequestHeader('Content-Type', 'application/json');
                if (authorization) xhr.setRequestHeader('Authorization', authorization);
                if (sessionId) xhr.setRequestHeader(sessionHeader, sessionId);
                xhr.send(body);
            } catch (error) {
                callback('Не удалось выполнить запрос к RPC');
            }
        }

        send('');
    }

    function notify(message) {
        Lampa.Noty.show('Transmission: ' + message);
    }

    function addTorrent(data, done) {
        var links = [data.MagnetUri, data.magnetUri, data.magnet, data.Link, data.link]
            .filter(function (link) { return typeof link === 'string'; })
            .map(function (link) { return link.trim(); });
        var source = links.find(function (link) { return /^magnet:\?/i.test(link); }) ||
            links.find(function (link) { return /^https?:\/\//i.test(link); });
        if (!source) {
            done('Ссылка на раздачу не найдена');
            return;
        }
        var args = { filename: source, paused: false };
        var path = setting('path').trim();
        var label = setting('label').trim();
        if (path) args['download-dir'] = path;
        if (label) args.labels = [label];
        rpc('torrent-add', args, function (error, result) {
            if (error) done(error);
            else if (result['torrent-duplicate']) done('Раздача уже есть');
            else if (result['torrent-added']) done('Раздача добавлена');
            else done('Сервер не подтвердил добавление');
        });
    }

    function initialize() {
        if (window.lampaTransmissionDirect || !window.Lampa || !Lampa.SettingsApi || !Lampa.Listener) return;
        window.lampaTransmissionDirect = true;
        Lampa.SettingsApi.addComponent({ component: component, name: 'Transmission', icon: icon });
        [
            ['url', 'Адрес RPC', 'Например http://192.168.1.50:9091/transmission/rpc'],
            ['user', 'Логин', 'Логин RPC Transmission'],
            ['password', 'Пароль', 'Пароль RPC Transmission'],
            ['path', 'Папка загрузок', 'Путь на сервере или внутри контейнера. Пусто = папка Transmission'],
            ['label', 'Метка', 'Метка для новых раздач. Можно оставить пустой']
        ].forEach(function (field) {
            Lampa.SettingsApi.addParam({
                component: component,
                param: { name: component + '_' + field[0], type: 'input', values: '', default: '' },
                field: { name: field[1], description: field[2] }
            });
        });
        Lampa.SettingsApi.addParam({
            component: component,
            param: { name: component + '_test', type: 'button' },
            field: { name: 'Проверить подключение', description: 'Показать версию Transmission' },
            onChange: function () {
                rpc('session-get', {}, function (error, result) {
                    notify(error || ('Подключение работает' + (result.version ? ' · ' + result.version : '')));
                });
            }
        });

        Lampa.Listener.follow('torrent', function (event) {
            if (!event || event.type !== 'onlong' || !Array.isArray(event.menu) || !event.element) return;
            var torrent = event.element;
            var pending = false;
            event.menu.push({
                title: '⬇ В Transmission',
                onSelect: function () {
                    if (pending) return;
                    pending = true;
                    addTorrent(torrent, function (message) {
                        pending = false;
                        notify(message);
                    });
                }
            });
        });
    }

    initialize();
    if (!window.lampaTransmissionDirect) document.addEventListener('appready', initialize);
})();
