const http = require("http");
const fs = require("fs");
const path = require("path");
const { URL } = require("url");
const { rankItems, readWasteGuide } = require("./api/_lib/wasteSearch");

const PORT = process.env.PORT || 3000;
const ROOT = __dirname;

const MIME_TYPES = {
  ".css": "text/css; charset=utf-8",
  ".html": "text/html; charset=utf-8",
  ".js": "application/javascript; charset=utf-8",
  ".json": "application/json; charset=utf-8",
  ".svg": "image/svg+xml; charset=utf-8"
};

const sendJson = (response, statusCode, payload) => {
  response.writeHead(statusCode, { "Content-Type": MIME_TYPES[".json"] });
  response.end(JSON.stringify(payload));
};

const sendFile = (response, filePath) => {
  const extension = path.extname(filePath).toLowerCase();
  const contentType = MIME_TYPES[extension] || "application/octet-stream";

  fs.readFile(filePath, (error, content) => {
    if (error) {
      sendJson(response, 404, { error: "File not found." });
      return;
    }

    response.writeHead(200, { "Content-Type": contentType });
    response.end(content);
  });
};

const server = http.createServer((request, response) => {
  const requestUrl = new URL(request.url, `http://${request.headers.host}`);

  if (requestUrl.pathname === "/api/waste-guide") {
    sendJson(response, 200, readWasteGuide());
    return;
  }

  if (requestUrl.pathname === "/api/search") {
    const query = requestUrl.searchParams.get("q") || "";
    sendJson(response, 200, rankItems(readWasteGuide(), query));
    return;
  }

  const normalizedPath = requestUrl.pathname === "/" ? "/index.html" : requestUrl.pathname;
  const resolvedPath = path.normalize(path.join(ROOT, normalizedPath));

  if (!resolvedPath.startsWith(ROOT)) {
    sendJson(response, 403, { error: "Access denied." });
    return;
  }

  sendFile(response, resolvedPath);
});

server.listen(PORT, () => {
  console.log(`WasteWise is running at http://localhost:${PORT}`);
});
