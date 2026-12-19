# Lampa — Transmission

Кнопка **⬇ В Transmission** в карточке раздачи отправляет magnet-ссылку на ваш сервер. Плагин показывает, добавил ли сервер раздачу или она уже есть.

## Установка

1. После публикации плагина в GitHub Pages добавьте в **Lampa → Настройки → Расширения** ссылку `https://yaneche.github.io/lampa-qbit/transmission.js` и перезапустите Lampa.
2. Откройте **Настройки → Transmission**. Укажите адрес RPC, например `http://192.168.1.50:9091/transmission/rpc`, и логин с паролем, если включена авторизация RPC.
3. Нажмите **Проверить подключение**. Затем откройте раздачу с magnet-ссылкой и нажмите **⬇ В Transmission**.

Папку загрузок можно оставить пустой. В Docker указывайте путь внутри контейнера, например `/downloads/video`. Также можно задать метку для новых раздач.

## HTTPS и CORS

Если Lampa работает по HTTPS, используйте HTTPS для RPC. Прокси должен передавать `Authorization` и `X-Transmission-Session-Id` и возвращать ответ Transmission со статусом `409` и заголовком сессии.

Если Lampa и RPC находятся на разных origin, разрешите на прокси точный origin Lampa, методы `OPTIONS, POST` и заголовки запроса `Content-Type, Authorization, X-Transmission-Session-Id`. Добавьте `Access-Control-Expose-Headers: X-Transmission-Session-Id`. Заголовки CORS нужны и на ответе `409`. Сохраните авторизацию Transmission и ограничьте доступ к RPC вашей сетью или VPN.
