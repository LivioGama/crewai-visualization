import type { ParsedSpec, SpecSection } from "./types";

export function parseSpec(raw: string): ParsedSpec {
  const lines = raw.split("\n");
  const sections: SpecSection[] = [];
  let title = "Untitled Spec";

  let currentSection: SpecSection | null = null;

  for (const line of lines) {
    const headingMatch = line.match(/^(#{1,6})\s+(.+)$/);
    if (headingMatch) {
      if (currentSection) sections.push(currentSection);
      const level = headingMatch[1].length;
      const heading = headingMatch[2].trim();
      if (level === 1 && title === "Untitled Spec") title = heading;
      currentSection = { heading, level, content: "" };
    } else if (currentSection) {
      currentSection.content += line + "\n";
    }
  }

  if (currentSection) sections.push(currentSection);

  return { title, raw, sections };
}
