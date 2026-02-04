import type { AgentEvent, ChatMessage, ParsedSpec, Task } from "./types";
import { Agent } from "./agent";
import { chatCompletion } from "./groq";

const WORKER_NAMES = [
  "Atlas",
  "Nova",
  "Pixel",
  "Spark",
  "Echo",
  "Drift",
];

export async function runOrchestrator(
  spec: ParsedSpec,
  emit: (event: AgentEvent) => void
) {
  const orchestrator = new Agent("Archon", "orchestrator", emit);
  orchestrator.spawn();

  // Decompose spec into tasks
  const decomposeMessages: ChatMessage[] = [
    {
      role: "system",
      content: `You are an orchestrator AI. Given a project spec, decompose it into 2-6 independent subtasks that workers can execute concurrently. Return ONLY a JSON array of objects with "title" and "description" fields. No markdown, no explanation.`,
    },
    {
      role: "user",
      content: `Decompose this project spec into subtasks:\n\n${spec.raw}`,
    },
  ];

  emit({
    type: "thinking",
    agentId: orchestrator.id,
    agentName: orchestrator.name,
    role: "orchestrator",
    message: "Analyzing spec and decomposing into tasks...",
    timestamp: Date.now(),
  });

  const decomposition = await chatCompletion(decomposeMessages);

  let tasks: Task[];
  try {
    // Extract JSON from response (handle markdown code blocks)
    const jsonStr =
      decomposition.match(/\[[\s\S]*\]/)?.[0] ?? decomposition;
    const parsed = JSON.parse(jsonStr);
    tasks = parsed.map((t: any, i: number) => ({
      id: `task-${i + 1}`,
      title: t.title,
      description: t.description,
    }));
  } catch {
    orchestrator.error("Failed to parse task decomposition");
    return;
  }

  emit({
    type: "log",
    agentId: orchestrator.id,
    agentName: orchestrator.name,
    role: "orchestrator",
    message: `Decomposed into ${tasks.length} tasks: ${tasks.map((t) => t.title).join(", ")}`,
    timestamp: Date.now(),
  });

  // Spawn workers with stagger
  const workerPromises: Promise<void>[] = [];

  for (let i = 0; i < tasks.length; i++) {
    const task = tasks[i];
    const workerName = WORKER_NAMES[i % WORKER_NAMES.length];

    orchestrator.delegate(workerName, task.title);

    await Bun.sleep(1500); // Stagger for visual effect

    const worker = new Agent(workerName, "worker", emit);
    worker.spawn(task.title);

    const promise = (async () => {
      try {
        const messages: ChatMessage[] = [
          {
            role: "system",
            content: `You are a worker AI named ${workerName}. Complete the assigned task concisely. Describe what you would build/implement in 2-4 short paragraphs.`,
          },
          {
            role: "user",
            content: `Task: ${task.title}\n\nDetails: ${task.description}\n\nContext from project spec:\n${spec.title}`,
          },
        ];

        const result = await worker.think(messages, task.title);
        worker.complete(
          task.title,
          result.slice(0, 120) + (result.length > 120 ? "..." : "")
        );
      } catch (err: any) {
        worker.error(err.message ?? "Unknown error", task.title);
      }
    })();

    workerPromises.push(promise);
  }

  await Promise.all(workerPromises);

  orchestrator.complete(
    undefined,
    `All ${tasks.length} tasks completed successfully!`
  );
}
