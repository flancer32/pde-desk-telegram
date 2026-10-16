# Интеграции архитектуры

- Path: `ctx/docs/architecture/integration.skin.ru.md`
- Changed: `20261016`

## Назначение и границы

Telegram Desk соединяет общие контракты PDE с выбранным ресурсом Telegram и техническим адаптером. Он исполняет разрешённую операцию, но не является Runtime, сервером авторизации или протоколом для внешнего Client.

## Цепочка доверия

`@flancer32/pde-sdk` задаёт нейтральные к транспорту контракты операций, Capability/Resource, доверенный контекст Client и селектор Owner Resource Connection. Отдельный `@flancer32/pde-runtime` отвечает за Owner authentication/Session, Client identity, OAuth, Delegation и authorization. Runtime проверяет доступ до передачи вызова; Desk получает только безопасный результат авторизации и не работает с OAuth token или Owner Session.

## Telegram как внешняя система

TDLib владеет протоколом Telegram, синхронизацией, авторизацией и всей внутренней persistent state. Bot API подключается через доверенную конфигурацию. Desk отвечает за конфигурацию, выбор профиля, жизненный цикл адаптера, проверку входа и безопасный результат, но не должен читать или интерпретировать внутреннее хранилище TDLib.

## Хранилище TDLib

Один доверенный корень `PDE_DESK_TELEGRAM__TDLIB_DIRECTORY` разворачивается в раздельные профили `test-dc` и `production`, каждый с каталогами `database` и `files`. `USE_TEST_DC` выбирает ровно один профиль. Эти пути — непрозрачное состояние TDLib, а не прикладная база данных. PostgreSQL и другие RDBMS могут независимо хранить метаданные, аудит или реестр ресурсов, но не заменяют каталоги TDLib.

## Ключевое ограничение

Telegram credentials, authorization keys, storage paths и reusable session material не входят в публичные operation contracts и обычные логи. Прямой вызов в trusted test host подтверждает только композицию DI и поведение операций, но не совместимость с Runtime authorization или OAuth.

## Веб-настройка Owner

Runtime защищает `/desk/**` и `/api/v1/desk/**` Owner Session и CSRF. Desk
владеет только QR/2FA orchestration: единственный активный flow, TTL, замена
QR с монотонной opaque revision, safe SSE snapshots, cancellation и cleanup.
QR link/token и 2FA password остаются серверными секретами; браузер получает
только safe state, identity и изображение, сгенерированное на сервере. Время
жизни QR не гарантируется до acceptance measurement.

Обработчик Telegram выполняется после Runtime Owner guard и получает только
opaque `ownerSessionKey`. Он не создаёт и не запрашивает собственный guard;
Runtime также не знает имени Telegram handler. Это позволяет будущим Desk
использовать ту же защищённую web-границу.

## Страница истории

Desk собирает историю до запрошенного лимита либо до пустого ответа TDLib. Короткий промежуточный ответ не означает конец истории. Курсор исключает опорное сообщение; повторы и отсутствие продвижения не должны приводить к зацикливанию или ложному успешному результату.
