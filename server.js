import http from "node:http";
import { readFile } from "node:fs/promises";

const routes = new Map([
  ["/", ["index.html", "text/html"]],
  ["/index.html", ["index.html", "text/html"]],
  ["/app.js", ["app.js", "text/javascript"]],
  ["/style.css", ["style.css", "text/css"]],
]);
for (const track of ["dotnet", "rust"]) {
  const file = "data/" + track + ".json";
  routes.set("/" + file, [file, "application/json"]);
}
for (const [lab, source] of Object.entries({
  dotnet: "Program.cs",
  rust: "src/main.rs",
  ef: "Program.cs",
  axum: "src/lib.rs",
})) {
  for (const file of [source, "README.md"]) {
    const path = "labs/" + lab + "/" + file;
    routes.set("/" + path, [path, "text/plain"]);
  }
}
const port = Number(process.env.PORT ?? 4173);
const server = http.createServer(async (request, response) => {
  const route = routes.get(request.url.split("?")[0]);
  if (!route || !["HEAD", "GET"].includes(request.method)) {
    response.writeHead(404).end();
    return;
  }
  try {
    const bytes = await readFile(new URL(route[0], import.meta.url));
    response.writeHead(200, {
      "Content-Type": route[1] + "; charset=utf-8",
      "Cache-Control": "no-cache",
    });
    response.end(request.method === "HEAD" ? undefined : bytes);
  } catch {
    response.writeHead(500).end("Не удалось прочитать файл проекта.");
  }
});
server.on("error", (err) => {
  console.error(
    err.code === "EADDRINUSE"
      ? "Порт занят. Задайте другой порт через переменную PORT."
      : err.message,
  );
  process.exitCode = 1;
});
server.listen(port, "127.0.0.1", () =>
  console.log("Практикум: http://127.0.0.1:" + server.address().port),
);
