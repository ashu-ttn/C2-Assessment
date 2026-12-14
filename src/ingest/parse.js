import matter from 'gray-matter';
import { TEAMS } from '../config/index.js';

const KEYS = ['title', 'doc_id', 'team', 'date', 'version', 'status'];
const REQUIRED = ['title', 'doc_id', 'team', 'date', 'version'];

export function isSupersededStatus(status) {
  return /^superseded\b/i.test(String(status || '').trim());
}

export function parseDoc(raw) {
  const text = raw
    .replace(/\0/g, '')
    .replace(/\\([_.\-#*])/g, '$1');

  let data = {};
  let content = text;

  try {
    ({ data, content } = matter(text));
  } catch {
    data = {};
  }

  if (!data.doc_id) {
    const [head] = text.split(/\n#\s/);
    const flat = head.replace(/^---/, '').replace(/^\s*##\s*/, '');
    const re = new RegExp(`(${KEYS.join('|')}):\\s*(.*?)(?=\\s+(?:${KEYS.join('|')}):|$)`, 'gs');
    data = Object.fromEntries([...flat.matchAll(re)].map((m) => [m[1], m[2].trim()]));
    content = text.slice(head.length);
  }

  for (const k of REQUIRED) {
    if (!data[k]) throw new Error(`missing front matter: ${k}`);
  }
  if (!TEAMS.has(data.team)) {
    throw new Error(`invalid team: ${data.team}`);
  }

  const status = String(data.status ?? 'current').trim();
  const date = new Date(data.date);
  if (Number.isNaN(date.getTime())) {
    throw new Error(`invalid date: ${data.date}`);
  }

  return {
    meta: {
      title: String(data.title).trim(),
      doc_id: String(data.doc_id).trim(),
      team: String(data.team).trim(),
      version: Number(data.version),
      status,
      is_superseded: isSupersededStatus(status),
      date,
      ...(data.confidentiality ? { confidentiality: String(data.confidentiality).trim() } : {}),
    },
    body: content,
  };
}
