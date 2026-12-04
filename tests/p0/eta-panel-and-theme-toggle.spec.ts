import { describe, expect, it } from "vitest";
import { readFileSync } from "node:fs";
import { join } from "node:path";

const read = (file: string) => readFileSync(join(process.cwd(), file), "utf8");

describe("ETA connect panel loads its imports", () => {
  const source = read("components/v2/eta-connect-panel.tsx");

  it("calls load on mount so the loading state ends", () => {
    expect(source).toContain("import { useEffect, useState } from 'react';");
    expect(source).toMatch(/useEffect\(\(\) => \{\s*void load\(\);\s*\}, \[\]\);/);
  });

  it("always clears the loading flag after the request", () => {
    expect(source).toMatch(/finally \{\s*setLoading\(false\);/);
  });
});

describe("unfinished dark theme is not reachable", () => {
  it("the dashboard header does not render the theme toggle", () => {
    const source = read("components/layout/dashboard-header.tsx");
    expect(source).not.toContain("<ThemeModeToggle");
    expect(source).not.toContain("components/theme/mode-toggle");
  });

  it("no page or layout component renders the theme toggle", () => {
    const files = ["components/layout/dashboard-header.tsx", "components/layout/dashboard-shell.tsx", "app/layout.tsx", "components/v2/app-header.tsx"];
    for (const file of files) expect(read(file)).not.toContain("<ThemeModeToggle");
  });
});
