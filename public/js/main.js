import { CanvasEngine } from "./canvas.js";
import { World } from "./world.js";
import { AgentView } from "./agent-view.js";
import { WSClient } from "./ws-client.js";
import { MessageOrb } from "./message-orb.js";

// DOM elements
const canvas = document.getElementById("crew-canvas");
const startBtn = document.getElementById("start-btn");
const specSelect = document.getElementById("spec-select");
const statusDot = document.getElementById("status-dot");
const logEntries = document.getElementById("log-entries");
const detailPanel = document.getElementById("agent-detail");
const detailName = document.getElementById("detail-name");
const detailTask = document.getElementById("detail-task");
const detailStatus = document.getElementById("detail-status");
const detailFiles = document.getElementById("detail-files");
const detailLogs = document.getElementById("detail-logs");
const detailClose = document.getElementById("detail-close");

// State
const engine = new CanvasEngine(canvas);
const world = new World();
const agents = new Map(); // agentId → AgentView
let workerSlots = 0;
let selectedAgentId = null;
let orchestratorId = null;
const pendingDelegations = new Map(); // workerName → taskTitle (queued until worker spawns)

engine.add(world);
engine.start();

// Detail panel
function openDetailPanel(av) {
  selectedAgentId = av.agentId;
  detailPanel.classList.add("open");

  detailName.textContent = av.agentName;
  detailName.style.color = av.role === "orchestrator" ? "#6c5ce7" : "#00e676";
  detailTask.textContent = av.taskTitle || "—";

  // Status
  const statusMap = {
    spawning: ["Spawning", "#ffd740"],
    active: ["Active", "#40c4ff"],
    thinking: ["Working...", "#ffd740"],
    done: ["Completed", "#00e676"],
  };
  const [label, color] = statusMap[av.state] || ["Unknown", "#6a6a80"];
  detailStatus.textContent = label;
  detailStatus.style.color = color;

  // Files
  detailFiles.innerHTML = "";
  if (av.files.size > 0) {
    for (const f of av.files) {
      const el = document.createElement("div");
      el.className = "detail-file";
      el.textContent = f;
      detailFiles.appendChild(el);
    }
  } else {
    detailFiles.innerHTML = '<span class="dim">No files detected</span>';
  }

  // Logs
  refreshDetailLogs(av);
}

function refreshDetailLogs(av) {
  detailLogs.innerHTML = "";
  if (av.logs.length === 0) {
    detailLogs.innerHTML = '<span class="dim">No output yet...</span>';
    return;
  }
  for (const log of av.logs) {
    const el = document.createElement("div");
    el.className = "detail-log-line";
    el.textContent = log;
    detailLogs.appendChild(el);
  }
  detailLogs.scrollTop = detailLogs.scrollHeight;
}

function closeDetailPanel() {
  detailPanel.classList.remove("open");
  selectedAgentId = null;
}

detailClose.addEventListener("click", closeDetailPanel);

// Live-update detail panel if open
function updateDetailIfOpen(agentId) {
  if (selectedAgentId !== agentId) return;
  const av = agents.get(agentId);
  if (!av) return;
  openDetailPanel(av);
}

// Click on canvas to open detail panel
canvas.addEventListener("click", (e) => {
  const rect = canvas.getBoundingClientRect();
  const px = e.clientX - rect.left;
  const py = e.clientY - rect.top;

  for (const [, av] of agents) {
    if (av.hitTest(px, py)) {
      openDetailPanel(av);
      return;
    }
  }
});

canvas.style.cursor = "default";
canvas.addEventListener("mousemove", (e) => {
  const rect = canvas.getBoundingClientRect();
  const px = e.clientX - rect.left;
  const py = e.clientY - rect.top;

  let hovering = false;
  for (const [, av] of agents) {
    if (av.hitTest(px, py)) {
      hovering = true;
      break;
    }
  }
  canvas.style.cursor = hovering ? "pointer" : "default";
});

// Position helpers
function orchestratorPos() {
  return { x: engine.width / 2, y: engine.height * 0.22 };
}

function workerPos(index) {
  const total = Math.max(workerSlots, 1);
  const spacing = Math.min(240, (engine.width - 160) / total);
  const startX = engine.width / 2 - ((total - 1) * spacing) / 2;
  const yOffset = index % 2 === 0 ? 0 : 40;
  return { x: startX + index * spacing, y: engine.height * 0.58 + yOffset };
}

function repositionWorkers() {
  let i = 0;
  for (const [, av] of agents) {
    if (av.role === "worker") {
      const pos = workerPos(i);
      av.targetX = pos.x;
      av.targetY = pos.y;
      i++;
    }
  }
}

// Greeting messages for personality
const GREETINGS = [
  "Hey! I'll take care of",
  "On it! I'm handling",
  "Hi there! I'll work on",
  "Roger that! Tackling",
  "Let's go! I've got",
  "Hi! Leave it to me —",
];

function randomGreeting() {
  return GREETINGS[Math.floor(Math.random() * GREETINGS.length)];
}

// Event handler
function handleEvent(event) {
  addLogEntry(event);

  switch (event.type) {
    case "spawn": {
      const av = new AgentView(
        event.agentId,
        event.agentName,
        event.role,
        event.taskTitle
      );

      if (event.role === "orchestrator") {
        orchestratorId = event.agentId;
        const pos = orchestratorPos();
        av.setPosition(pos.x, pos.y);
        av.showBubble("Alright team, let me analyze this spec...", "speech");
      } else {
        workerSlots++;
        const pos = workerPos(workerSlots - 1);
        av.setPosition(pos.x, pos.y);
        repositionWorkers();
        // Friendly greeting with task name
        const greeting = randomGreeting();
        const task = event.taskTitle || "this task";
        av.showBubble(`${greeting} "${task}"`, "speech");

        // Fire queued delegation orb from orchestrator → this worker
        if (pendingDelegations.has(event.agentName)) {
          pendingDelegations.delete(event.agentName);
          const orch = orchestratorId ? agents.get(orchestratorId) : null;
          if (orch) {
            const orb = new MessageOrb(
              orch.x, orch.y,
              pos.x, pos.y,
              "delegate",
              () => { engine.remove(orb); }
            );
            engine.add(orb);
          }
        }
      }

      av.spawnEffect();
      agents.set(event.agentId, av);
      engine.add(av);
      break;
    }

    case "thinking": {
      const av = agents.get(event.agentId);
      if (av) {
        av.state = "thinking";
        if (event.message) {
          av.addLog(event.message);
          av.showBubble(event.message, "thought");
        }
        updateDetailIfOpen(event.agentId);
      }
      break;
    }

    case "log": {
      const av = agents.get(event.agentId);
      if (av && event.message) {
        av.addLog(event.message);
        av.showBubble(event.message, "speech");
        updateDetailIfOpen(event.agentId);
      }
      break;
    }

    case "delegate": {
      const av = agents.get(event.agentId);
      if (av && event.taskTitle) {
        const msg = `Assigning "${event.taskTitle}" to ${event.delegatedTo}`;
        av.addLog(msg);
        av.showBubble(msg, "speech");
        updateDetailIfOpen(event.agentId);

        // Queue delegation — orb fires when the worker actually spawns
        if (event.delegatedTo) {
          pendingDelegations.set(event.delegatedTo, event.taskTitle);
        }
      }
      break;
    }

    case "complete": {
      const av = agents.get(event.agentId);
      if (av) {
        av.celebrate();
        const msg = event.message || "All done!";
        av.addLog(msg);
        // Friendly completion message
        if (av.role === "worker") {
          av.showBubble(`Done! ${av.taskTitle || "Task"} is ready.`, "speech");
          // Fire return orb from worker → orchestrator
          const orch = orchestratorId ? agents.get(orchestratorId) : null;
          if (orch) {
            const orb = new MessageOrb(
              av.x, av.y,
              orch.x, orch.y,
              "report",
              () => { engine.remove(orb); }
            );
            engine.add(orb);
          }
        } else {
          av.showBubble(msg, "speech");
        }
        updateDetailIfOpen(event.agentId);
      }
      break;
    }

    case "error": {
      const av = agents.get(event.agentId);
      if (av && event.message) {
        av.addLog(`ERROR: ${event.message}`);
        av.showBubble(`Oops! ${event.message}`, "speech");
        updateDetailIfOpen(event.agentId);
      }
      break;
    }
  }
}

// Log panel
function addLogEntry(event) {
  const el = document.createElement("div");
  el.className = `log-entry ${event.type}`;

  const time = new Date(event.timestamp).toLocaleTimeString("en", {
    hour12: false,
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
  });

  let text = "";
  switch (event.type) {
    case "spawn":
      text = `spawned${event.taskTitle ? ` [${event.taskTitle}]` : ""}`;
      break;
    case "thinking":
      text = event.message || "thinking...";
      break;
    case "log":
      text = event.message || "";
      break;
    case "delegate":
      text = `&rarr; ${event.delegatedTo}: ${event.taskTitle}`;
      break;
    case "complete":
      text = event.message || "done";
      break;
    case "error":
      text = event.message || "error";
      break;
  }

  // Make log entries clickable to focus agent
  el.innerHTML = `<span class="time">${time}</span><span class="agent-name">${event.agentName}</span>${text}`;
  el.addEventListener("click", () => {
    const av = agents.get(event.agentId);
    if (av) openDetailPanel(av);
  });
  el.style.cursor = "pointer";
  logEntries.appendChild(el);
  logEntries.scrollTop = logEntries.scrollHeight;
}

// WebSocket
const ws = new WSClient(handleEvent, (connected) => {
  statusDot.classList.toggle("connected", connected);
});

// Load specs
async function loadSpecs() {
  try {
    const res = await fetch("/api/specs");
    const data = await res.json();
    specSelect.innerHTML = "";
    for (const spec of data.specs) {
      const opt = document.createElement("option");
      opt.value = spec;
      opt.textContent = spec;
      specSelect.appendChild(opt);
    }
    startBtn.disabled = data.specs.length === 0;
  } catch {
    specSelect.innerHTML = '<option value="">No specs found</option>';
  }
}

loadSpecs();

// Start button
startBtn.addEventListener("click", async () => {
  startBtn.disabled = true;
  closeDetailPanel();

  // Clear previous
  for (const [, av] of agents) {
    engine.remove(av);
  }
  agents.clear();
  workerSlots = 0;
  orchestratorId = null;
  pendingDelegations.clear();
  AgentView.resetWorkerCount();
  logEntries.innerHTML = "";

  try {
    const res = await fetch("/api/start", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ spec: specSelect.value }),
    });
    const data = await res.json();
    if (data.error) {
      alert(data.error);
      startBtn.disabled = false;
    }
    setTimeout(() => {
      startBtn.disabled = false;
    }, 5000);
  } catch (err) {
    alert("Failed to start: " + err.message);
    startBtn.disabled = false;
  }
});
