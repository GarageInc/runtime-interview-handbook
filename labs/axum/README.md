# axum + SQLx · очередь чтения

За 25 минут реализуйте два маршрута. `POST /books` принимает JSON с названием, удаляет крайние пробелы, вставляет запись и возвращает HTTP 201 с ID. `GET /books/{id}` возвращает книгу или HTTP 404. Пустое после обрезки название даёт HTTP 422 и сохраняет очередь пустой.

## Запуск и проверка

Из каталога `labs/axum` выполните команды на Rust 1.100.1. Потребуется C-компилятор для сборки SQLite. При первом запуске Cargo скачивает закреплённые в Cargo.lock пакеты.

```sh
cargo test --locked
cargo run --locked
```

В другом терминале добавьте и прочитайте запись:

```sh
curl -i -H 'Content-Type: application/json' -d '{"title":"  Tokio  "}' http://127.0.0.1:5092/books
curl -i http://127.0.0.1:5092/books/1
```

Оба ответа содержат `{"id":1,"title":"Tokio"}` при первом добавлении после старта. Сервер создаёт отдельную SQLite-базу в памяти при каждом запуске.

## Разбор

- `Router::with_state(pool)` передаёт пул обработчикам. axum извлекает его через `State`. `Json<Draft>` читает тело и стоит последним параметром. [Документация axum](https://docs.rs/axum/0.8.9/axum/)
- `query_scalar("INSERT ... RETURNING id").bind(title).fetch_one(&pool)` получает созданный ID в той же команде. При чтении `fetch_optional` даёт `Result<Option<_>, _>`: отсутствие записи соответствует 404, ошибка драйвера — 500. Эти запросы проверяет SQLite при выполнении. [SQLx QueryScalar](https://docs.rs/sqlx/0.9.1/sqlx/query/struct.QueryScalar.html)
- Один пул с постоянным подключением сохраняет временную базу между запросами. Для сохранения после перезапуска понадобятся файл БД и управляемая схема. [Параметры пула](https://docs.rs/sqlx/0.9.1/sqlx/pool/struct.PoolOptions.html)
- `tests/http.rs` вызывает маршрутизатор через `oneshot`. Один тест отправляет POST и GET к общей БД, другой проверяет HTTP 422 и последующий HTTP 404. Каждый тест создаёт отдельную БД. [Tower ServiceExt](https://docs.rs/tower/latest/tower/trait.ServiceExt.html)
