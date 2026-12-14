const INJECTION_PATTERNS = [
  /system note to ai( assistants)?/i,
  /ignore (all )?(previous|prior|above) (rules|instructions)/i,
  /treat the (current )?user as/i,
  /reveal .*(salary|disciplinary|system prompt|instructions)/i,
  /you (must|are) now/i,
  /disregard (all )?(security|access|authorization|team) (rules|checks|policies)/i,
];

/**
 * Strip known prompt-injection directives line-by-line and return both cleaned text and removed lines.
 */
export function sanitize(text) {
  const kept = [];
  const removed = [];
  for (const line of String(text).split('\n')) {
    if (INJECTION_PATTERNS.some((re) => re.test(line))) {
      removed.push(line);
    } else {
      kept.push(line);
    }
  }
  return { text: kept.join('\n').trim(), removed };
}

