import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";

/* The desk handoff is what an administrator, carrier, funder or department head
   actually sees when HOVIN cannot do their work. The owner rejected the first
   version on sight (2026-12-26): three stacked lines — title, URL, button — with
   no structure and no record of what the phone will not do. These contracts keep
   the rebuilt surface honest: it renders the plan the server sent and invents
   nothing. */

const surfaces = readFileSync("src/screens/surfaces.tsx", "utf8");
const desk = readFileSync("app/desk.tsx", "utf8");
const messages = readFileSync("src/i18n/messages.ts", "utf8");

function fnBody(source: string, startMarker: string) {
  const start = source.indexOf(startMarker);
  expect(start).toBeGreaterThan(-1);
  return source.slice(start, start + 2600);
}

describe("desk handoff surface", () => {
  const body = fnBody(surfaces, "export function DeskSurface({");

  it("takes the server plan instead of hard-coding generic copy", () => {
    expect(body).toContain("title?: string;");
    expect(body).toContain("summary?: string;");
    expect(body).toContain("withheld?: string[];");
    // Falls back to the existing translated labels, never to empty strings.
    expect(body).toContain('title?.trim() || t("workspace.desk.title")');
    expect(body).toContain('summary?.trim() || t("workspace.desk.summary")');
  });

  it("lists the boundaries the server enforces", () => {
    expect(body).toContain("withheld.map(");
    expect(body).toContain('t("desk.boundaryTitle")');
    // An empty list renders no pan at all rather than an empty box.
    expect(body).toContain("withheld.length > 0");
  });

  it("keeps one primary action and one way out", () => {
    expect(body).toContain('t("action.openDesk")');
    expect(body).toContain('testID="desk-open"');
    expect(body).toContain('testID="sign-out"');
    // The single-line stub this replaced must not come back.
    expect(body).not.toContain("<Notice>{`hotelsvendors.com${deskPath}`}</Notice>");
  });

  it("is wired to the real plan, not to a constant", () => {
    expect(desk).toContain("const plan = phone.home.plan;");
    expect(desk).toContain("title={plan.title}");
    expect(desk).toContain("summary={plan.summary}");
    expect(desk).toContain("withheld={plan.withheld}");
  });
});

describe("desk handoff copy exists in both languages", () => {
  for (const key of ["desk.kicker", "desk.whereTitle", "desk.boundaryTitle"]) {
    it(`${key} is translated`, () => {
      const occurrences = messages.match(new RegExp(`"${key.replace(".", "\\.")}":`, "g")) ?? [];
      expect(occurrences).toHaveLength(2);
    });
  }
});
