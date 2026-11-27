#[tokio::main(flavor = "current_thread")]
async fn main() -> Result<(), Box<dyn std::error::Error>> {
    let app = reading_queue::application().await?;
    let listener = tokio::net::TcpListener::bind("127.0.0.1:5092").await?;
    println!("http://127.0.0.1:5092");
    axum::serve(listener, app).await?;
    Ok(())
}
