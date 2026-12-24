/**
 * Split a PostgreSQL migration script into individual statements.
 * Dollar-quoted bodies ($$ ... $$ or $tag$ ... $tag$) are kept intact so
 * PL/pgSQL functions are not broken at inner semicolons.
 */
export function splitStatements(sql) {
  const statements = [];
  let current = "";
  let inDollar = null;
  let inLineComment = false;
  let inBlockComment = false;
  for (let i = 0; i < sql.length; i += 1) {
    const char = sql[i];
    const next = sql[i + 1];
    if (inDollar) {
      current += char;
      if (char === "$" && sql.startsWith(inDollar, i)) {
        current += sql.slice(i + 1, i + inDollar.length);
        i += inDollar.length - 1;
        inDollar = null;
      }
      continue;
    }
    if (inLineComment) {
      current += char;
      if (char === "\n") inLineComment = false;
      continue;
    }
    if (inBlockComment) {
      current += char;
      if (char === "*" && next === "/") {
        current += next;
        i += 1;
        inBlockComment = false;
      }
      continue;
    }
    if (char === "-" && next === "-") {
      inLineComment = true;
      current += "--";
      i += 1;
      continue;
    }
    if (char === "/" && next === "*") {
      inBlockComment = true;
      current += "/*";
      i += 1;
      continue;
    }
    if (char === "$") {
      const match = sql.slice(i).match(/^\$[A-Za-z0-9_]*\$/);
      if (match) {
        inDollar = match[0];
        current += match[0];
        i += match[0].length - 1;
        continue;
      }
    }
    if (char === ";") {
      if (current.trim()) statements.push(current.trim());
      current = "";
      continue;
    }
    current += char;
  }
  if (current.trim()) statements.push(current.trim());
  // Drop statements that contain only comments/whitespace after splitting.
  return statements.filter((statement) => stripLeadingComments(statement).length > 0);
}

/** Remove leading SQL line comments so a statement can be classified. */
export function stripLeadingComments(statement) {
  return statement.replace(/^\s*(?:--[^\n]*\n\s*)*/, "").trim();
}
