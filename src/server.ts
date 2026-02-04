import { readdir } from "node:fs/promises";
import { join } from "node:path";
import type { AgentEvent } from "./types";
import { parseSpec } from "./spec-parser";
import { runOrchestrator } from "./orchestrator";

const PORT = 3009;
const PUBLIC_DIR = join(import.meta.dir, "..", "public");
const SPECS_DIR = join(import.meta.dir, "..", "specs");

const wsClients = new Set<any>();

function broadcast(event: AgentEvent) {
  const data = JSON.stringify(event);
  for (const ws of wsClients) {
    try {
      ws.send(data);
    } catch {
      wsClients.delete(ws);
    }
  }
}

const MIME: Record<string, string> = {
  ".html": "text/html",
  ".css": "text/css",
  ".js": "application/javascript",
  ".json": "application/json",
  ".png": "image/png",
  ".svg": "image/svg+xml",
};

let running = false;

const server = Bun.serve({
  port: PORT,
  async fetch(req, server) {
    const url = new URL(req.url);

    // WebSocket upgrade
    if (url.pathname === "/ws") {
      if (server.upgrade(req)) return undefined as any;
      return new Response("WebSocket upgrade failed", { status: 400 });
    }

    // API: list specs
    if (url.pathname === "/api/specs" && req.method === "GET") {
      try {
        const files = await readdir(SPECS_DIR);
        const specs = files.filter((f) => f.endsWith(".md"));
        return Response.json({ specs });
      } catch {
        return Response.json({ specs: [] });
      }
    }

    // API: start orchestration
    if (url.pathname === "/api/start" && req.method === "POST") {
      if (running) {
        return Response.json(
          { error: "Already running" },
          { status: 409 }
        );
      }

      const body = await req.json().catch(() => ({}));
      const specFile = (body as any).spec ?? "example.md";
      const specPath = join(SPECS_DIR, specFile);

      try {
        const raw = await Bun.file(specPath).text();
        const parsed = parseSpec(raw);

        running = true;
        // Run async — don't await
        runOrchestrator(parsed, broadcast).finally(() => {
          running = false;
        });

        return Response.json({ ok: true, title: parsed.title });
      } catch (err: any) {
        return Response.json(
          { error: `Failed to read spec: ${err.message}` },
          { status: 500 }
        );
      }
    }

    // Static files
    let filePath = url.pathname === "/" ? "/index.html" : url.pathname;
    const fullPath = join(PUBLIC_DIR, filePath);

    const file = Bun.file(fullPath);
    if (await file.exists()) {
      const ext = filePath.substring(filePath.lastIndexOf("."));
      return new Response(file, {
        headers: {
          "Content-Type": MIME[ext] ?? "application/octet-stream",
        },
      });
    }

    return new Response("Not Found", { status: 404 });
  },

  websocket: {
    open(ws) {
      wsClients.add(ws);
      console.log(`WS client connected (${wsClients.size} total)`);
    },
    close(ws) {
      wsClients.delete(ws);
      console.log(`WS client disconnected (${wsClients.size} total)`);
    },
    message() {
      // No client→server messages needed
    },
  },
});

console.log(`Crew server running at http://localhost:${PORT}`);
