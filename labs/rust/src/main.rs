use serde::{Deserialize, Serialize};
use std::{collections::BTreeMap, io, path::PathBuf, process::ExitCode};
use thiserror::Error;

#[derive(Deserialize)]
struct Event {
    route: String,
    status: u16,
    latency_ms: u32,
}

#[derive(Default, Serialize)]
struct Summary {
    count: usize,
    max_ms: u32,
}

#[derive(Debug, Error)]
enum ReportError {
    #[error("чтение {path:?}: {source}")]
    Read { path: PathBuf, source: io::Error },
    #[error("разбор JSON: {0}")]
    Input(#[from] serde_json::Error),
    #[error("запись JSON: {0}")]
    Output(serde_json::Error),
}

fn summarize(events: &[Event]) -> BTreeMap<&str, Summary> {
    let mut totals = BTreeMap::<&str, Summary>::new();
    for event in events.iter().filter(|e| (200..300).contains(&e.status)) {
        let summary = totals.entry(&event.route).or_default();
        summary.count += 1;
        summary.max_ms = summary.max_ms.max(event.latency_ms);
    }
    totals
}

async fn run(path: PathBuf) -> Result<(), ReportError> {
    let bytes = tokio::fs::read(&path)
        .await
        .map_err(|source| ReportError::Read { path, source })?;
    let events: Vec<Event> = serde_json::from_slice(&bytes)?;
    let report = serde_json::to_string(&summarize(&events)).map_err(ReportError::Output)?;
    println!("{report}");
    Ok(())
}

#[tokio::main(flavor = "current_thread")]
async fn main() -> ExitCode {
    let path = std::env::args_os()
        .nth(1)
        .map_or_else(|| PathBuf::from("events.json"), PathBuf::from);
    match run(path).await {
        Ok(()) => ExitCode::SUCCESS,
        Err(error) => {
            eprintln!("{error}");
            ExitCode::FAILURE
        }
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn groups_successes_and_skips_failures() {
        let events = serde_json::from_str::<Vec<Event>>(include_str!("../events.json")).unwrap();
        let totals = summarize(&events);
        assert_eq!(totals.len(), 2);
        assert_eq!(totals["/orders"].count, 2);
        assert_eq!(totals["/orders"].max_ms, 22);
    }

    #[test]
    fn empty_input_produces_empty_report() {
        assert!(summarize(&[]).is_empty());
    }

    #[test]
    fn malformed_event_returns_an_error() {
        assert!(serde_json::from_str::<Vec<Event>>(r#"[{"route":"/"}]"#).is_err());
    }
}
