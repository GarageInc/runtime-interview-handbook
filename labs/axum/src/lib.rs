use axum::{
    Json, Router,
    extract::{Path, State},
    http::StatusCode,
    routing::{get, post},
};
use serde::{Deserialize, Serialize};
use sqlx::{SqlitePool, sqlite::SqlitePoolOptions};

#[derive(Deserialize)]
struct Draft {
    title: String,
}

#[derive(Serialize)]
struct Book {
    id: i64,
    title: String,
}

fn database_error(error: sqlx::Error) -> StatusCode {
    eprintln!("SQLite: {error}");
    StatusCode::INTERNAL_SERVER_ERROR
}

async fn add(
    State(pool): State<SqlitePool>,
    Json(draft): Json<Draft>,
) -> Result<(StatusCode, Json<Book>), StatusCode> {
    let title = draft.title.trim();
    if title.is_empty() {
        return Err(StatusCode::UNPROCESSABLE_ENTITY);
    }
    let id = sqlx::query_scalar("INSERT INTO book (title) VALUES (?) RETURNING id")
        .bind(title)
        .fetch_one(&pool)
        .await
        .map_err(database_error)?;
    Ok((
        StatusCode::CREATED,
        Json(Book {
            id,
            title: title.into(),
        }),
    ))
}

async fn find(
    State(pool): State<SqlitePool>,
    Path(id): Path<i64>,
) -> Result<Json<Book>, StatusCode> {
    let title = sqlx::query_scalar("SELECT title FROM book WHERE id = ?")
        .bind(id)
        .fetch_optional(&pool)
        .await
        .map_err(database_error)?
        .ok_or(StatusCode::NOT_FOUND)?;
    Ok(Json(Book { id, title }))
}

pub async fn application() -> Result<Router, sqlx::Error> {
    let pool = SqlitePoolOptions::new()
        .max_connections(1)
        .min_connections(1)
        .idle_timeout(None)
        .max_lifetime(None)
        .connect("sqlite::memory:")
        .await?;
    sqlx::query("CREATE TABLE book (id INTEGER PRIMARY KEY, title TEXT NOT NULL)")
        .execute(&pool)
        .await?;
    Ok(Router::new()
        .route("/books", post(add))
        .route("/books/{id}", get(find))
        .with_state(pool))
}
