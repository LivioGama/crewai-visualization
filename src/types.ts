export type AgentEventType =
  | "spawn"
  | "thinking"
  | "log"
  | "delegate"
  | "complete"
  | "error";

export interface AgentEvent {
  type: AgentEventType;
  agentId: string;
  agentName: string;
  role: "orchestrator" | "worker";
  message?: string;
  delegatedTo?: string;
  taskTitle?: string;
  timestamp: number;
}

export interface SpecSection {
  heading: string;
  level: number;
  content: string;
}

export interface ParsedSpec {
  title: string;
  raw: string;
  sections: SpecSection[];
}

export interface Task {
  id: string;
  title: string;
  description: string;
  assignedTo?: string;
}

export interface ChatMessage {
  role: "system" | "user" | "assistant";
  content: string;
}
