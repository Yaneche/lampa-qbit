# Lampa — Transmission

Пункт **⬇ В Transmission** в меню действий раздачи отправляет magnet-ссылку на ваш сервер. Плагин показывает, добавил ли сервер раздачу или она уже есть.

## Установка

1. Добавьте URL файла `transmission.js` в **Настройки → Расширения** и перезапустите Lampa. После публикации в GitHub Pages репозитория `Yaneche/lampa-qbit` адрес файла будет `https://yaneche.github.io/lampa-qbit/transmission.js`.
2. Откройте **Настройки → Transmission**. Укажите адрес RPC, например `http://192.168.1.50:9091/transmission/rpc`, и логин с паролем, если включена авторизация RPC.
3. Нажмите **Проверить подключение**. После этого выделите раздачу с magnet-ссылкой, удерживайте OK на пульте и выберите **⬇ В Transmission**.

Папку загрузок можно оставить пустой, чтобы использовать настройку сервера. Для Docker указывайте путь внутри контейнера, например `/downloads/video`. В поле **Метка** можно задать метку для новых раздач. Пароль хранится в настройках Lampa на устройстве.

## Доступ из браузера

Если Lampa работает по HTTPS, используйте HTTPS для RPC. При размещении Lampa на своём сервере проще всего проксировать RPC под тем же origin, например по пути `/transmission/rpc`. Прокси должен передавать заголовки `Authorization` и `X-Transmission-Session-Id` и возвращать ответ Transmission со статусом `409` и заголовком сессии.

Если Lampa и RPC находятся на разных origin, настройте CORS на обратном прокси. Разрешите точный origin Lampa, методы `OPTIONS, POST` и заголовки запроса `Content-Type, Authorization, X-Transmission-Session-Id`. Добавьте `Access-Control-Expose-Headers: X-Transmission-Session-Id`. CORS-заголовки нужны и на ответе `409`. Сохраните авторизацию Transmission и ограничьте доступ к RPC вашей сетью или VPN.
