import { Document } from '@langchain/core/documents';
import { RecursiveCharacterTextSplitter } from '@langchain/textsplitters';

const sizeSplitter = RecursiveCharacterTextSplitter.fromLanguage('markdown', {
  chunkSize: 2800,
  chunkOverlap: 300,
});

function splitBySection(body, meta, splitLevel) {
  const stack = [];
  const sections = [];
  let cur = null;
  let inFence = false;

  const flush = () => {
    if (cur && cur.lines.join('\n').trim()) sections.push(cur);
  };

  for (const line of body.split('\n')) {
    if (line.startsWith('```')) inFence = !inFence;
    const m = !inFence && line.match(/^(#{1,4})\s+(.*)/);
    if (m) {
      const level = m[1].length;
      stack.length = level - 1;
      stack[level - 1] = m[2].trim();
      if (level <= splitLevel && level >= 2) {
        flush();
        cur = { path: [...stack], lines: [] };
        continue;
      }
    }
    (cur ??= { path: [...stack], lines: [] }).lines.push(line);
  }
  flush();

  return sections.map((s) => {
    const cleanPath = s.path.filter(Boolean);
    const sectionParts = cleanPath.slice(1);
    const heading = [meta.title, ...sectionParts].join(' > ');
    const sectionTitle = sectionParts[sectionParts.length - 1] || meta.title;
    return new Document({
      pageContent: `${heading}\n${s.lines.join('\n').trim()}`,
      metadata: {
        section_path: cleanPath,
        section_title: sectionTitle,
      },
    });
  });
}

export async function splitDocument(body, meta, { handbookSplitLevel = 3 } = {}) {
  const level = meta.doc_id.includes('handbook') ? handbookSplitLevel : 2;
  const sections = splitBySection(body, meta, level);
  return sizeSplitter.splitDocuments(sections);
}
