import type { AgentEvent, AgentEventType, ChatMessage } from "./types";
import { streamChatCompletion } from "./groq";

let agentCounter = 0;

export class Agent {
  id: string;
  name: string;
  role: "orchestrator" | "worker";
  private emit: (event: AgentEvent) => void;

  constructor(
    name: string,
    role: "orchestrator" | "worker",
    emit: (event: AgentEvent) => void
  ) {
    this.id = `agent-${++agentCounter}`;
    this.name = name;
    this.role = role;
    this.emit = emit;
  }

  private event(
    type: AgentEventType,
    extra?: Partial<AgentEvent>
  ): AgentEvent {
    return {
      type,
      agentId: this.id,
      agentName: this.name,
      role: this.role,
      timestamp: Date.now(),
      ...extra,
    };
  }

  spawn(taskTitle?: string) {
    this.emit(this.event("spawn", { taskTitle }));
  }

  async think(messages: ChatMessage[], taskTitle?: string): Promise<string> {
    this.emit(this.event("thinking", { taskTitle }));

    let buffer = "";
    let full = "";

    for await (const chunk of streamChatCompletion(messages)) {
      full += chunk;
      buffer += chunk;

      if (buffer.length >= 80) {
        this.emit(this.event("log", { message: buffer, taskTitle }));
        buffer = "";
      }
    }

    if (buffer.length > 0) {
      this.emit(this.event("log", { message: buffer, taskTitle }));
    }

    return full;
  }

  complete(taskTitle?: string, message?: string) {
    this.emit(this.event("complete", { taskTitle, message }));
  }

  error(message: string, taskTitle?: string) {
    this.emit(this.event("error", { message, taskTitle }));
  }

  delegate(delegatedTo: string, taskTitle: string) {
    this.emit(this.event("delegate", { delegatedTo, taskTitle }));
  }
}
