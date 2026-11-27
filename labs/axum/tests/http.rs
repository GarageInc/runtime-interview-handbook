use axum::{
    Router,
    body::{Body, to_bytes},
    http::{Request, StatusCode},
};
use serde_json::{Value, json};
use tower::ServiceExt;

async fn request(app: Router, method: &str, path: &str, body: &str) -> (StatusCode, Vec<u8>) {
    let request = Request::builder()
        .method(method)
        .uri(path)
        .header("Content-Type", "application/json")
        .body(Body::from(body.to_owned()))
        .unwrap();
    let response = app.oneshot(request).await.unwrap();
    let status = response.status();
    let bytes = to_bytes(response.into_body(), 4096).await.unwrap();
    (status, bytes.to_vec())
}

#[tokio::test]
async fn creates_then_reads_back_from_the_database() {
    let app = reading_queue::application().await.unwrap();
    let (created, bytes) = request(app.clone(), "POST", "/books", r#"{"title":"  Tokio  "}"#).await;
    assert_eq!(created, StatusCode::CREATED);
    let book = serde_json::from_slice::<Value>(&bytes).unwrap();
    assert_eq!(book, json!({"id": 1, "title": "Tokio"}));
    let (found, bytes) = request(app, "GET", "/books/1", "").await;
    assert_eq!(found, StatusCode::OK);
    assert_eq!(serde_json::from_slice::<Value>(&bytes).unwrap(), book);
}

#[tokio::test]
async fn rejects_empty_title_and_keeps_database_empty() {
    let app = reading_queue::application().await.unwrap();
    let (invalid, _) = request(app.clone(), "POST", "/books", r#"{"title":"  "}"#).await;
    assert_eq!(invalid, StatusCode::UNPROCESSABLE_ENTITY);
    let (missing, _) = request(app, "GET", "/books/1", "").await;
    assert_eq!(missing, StatusCode::NOT_FOUND);
}
