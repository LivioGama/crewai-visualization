# Crew — AI Agent Orchestration

![Crew in action](img.webp)

A visual AI agent orchestration system. A Bun + TypeScript backend reads a markdown spec, uses Groq (llama-3.3-70b-versatile) to decompose it into tasks via an orchestrator agent, spawns worker agents for each subtask, and streams all events via WebSocket to an HTML Canvas frontend that renders agents as pixel-art sprites with speech bubbles, particle effects, and animations.

## Features

- Orchestrator decomposes specs into 2-6 concurrent tasks
- Pixel-art sprites with unique color palettes per agent
- Spinning ring animation while agents work
- Message orbs traveling between agents on delegation and completion
- Speech/thought bubbles with multiline text wrapping
- Confetti particles on task completion
- Click any agent to see their full output, files, and status
- Real-time event log panel

## Quick Start

```bash
# Install dependencies
bun install

# Set your Groq API key
echo "GROQ_API_KEY=your_key_here" > .env

# Start the server
bun run dev
```

Open `http://localhost:3009`, select a spec, and click **Start**.

## Tech Stack

- **Backend**: Bun + TypeScript, native WebSocket
- **Frontend**: HTML Canvas, vanilla JS (ES modules)
- **LLM**: Groq API (`llama-3.3-70b-versatile`)
- **Realtime**: WebSocket for agent event streaming
- **Assets**: Zero external images — all sprites generated programmatically
