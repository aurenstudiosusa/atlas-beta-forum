import { createServer } from 'node:http';
import { readFileSync } from 'node:fs';
import { openDatabase } from './database.js';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { randomUUID } from 'node:crypto';

const root = dirname(fileURLToPath(import.meta.url));
const databasePath = process.env.ATLAS_FORUM_DB || join(root, 'data', 'forum.sqlite');
const query = await openDatabase(databasePath);
const categories = ['Bug report', 'Feature idea', 'General feedback'];
const files = new Map([
  ['/', ['index.html', 'text/html; charset=utf-8']],
  ['/index.html', ['index.html', 'text/html; charset=utf-8']],
  ['/styles.css', ['styles.css', 'text/css; charset=utf-8']],
  ['/site.js', ['site.js', 'text/javascript; charset=utf-8']]
]);
function json(res, status, value) {
  res.writeHead(status, { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' });
  res.end(JSON.stringify(value));
}
function readBody(req) {
  return new Promise((resolve, reject) => {
    let size = 0;
    const chunks = [];
    req.on('data', chunk => {
      size += chunk.length;
      if (size > 24000) { reject(new Error('Request is too large.')); return; }
      chunks.push(chunk);
    });
    req.on('end', () => {
      if (size > 24000) return;
      try { resolve(JSON.parse(Buffer.concat(chunks).toString('utf8'))); }
      catch { reject(new Error('Invalid JSON.')); }
    });
    req.on('error', reject);
  });
}
function field(value, max) {
  return typeof value === 'string' ? value.trim().slice(0, max) : '';
}
async function allPosts() {
  const posts = await query('SELECT * FROM posts ORDER BY created_at DESC LIMIT 500');
  const replies = await query('SELECT * FROM replies ORDER BY created_at ASC');
  const byPost = new Map();
  for (const reply of replies) {
    if (!byPost.has(reply.post_id)) byPost.set(reply.post_id, []);
    byPost.get(reply.post_id).push(reply);
  }
  return posts.map(post => ({ ...post, replies: byPost.get(post.id) || [] }));
}
const server = createServer(async (req, res) => {
  try {
    const path = new URL(req.url, 'http://localhost').pathname;
    if (req.method === 'GET' && files.has(path)) {
      const [name, type] = files.get(path);
      res.writeHead(200, { 'Content-Type': type });
      res.end(readFileSync(join(root, name)));
      return;
    }
    if (req.method === 'GET' && path === '/api/posts') return json(res, 200, await allPosts());
    if (req.method === 'POST' && path === '/api/posts') {
      const data = await readBody(req);
      const author = field(data.author, 40) || 'Anonymous';
      const title = field(data.title, 120);
      const body = field(data.body, 5000);
      const rating = data.rating == null || data.rating === '' ? null : Number(data.rating);
      if (!title || !body || !categories.includes(data.category) ||
          (rating !== null && (!Number.isInteger(rating) || rating < 1 || rating > 5))) {
        return json(res, 400, { error: 'Enter a title, details and category. Ratings must be 1–5.' });
      }
      const id = randomUUID();
      await query('INSERT INTO posts VALUES (?, ?, ?, ?, ?, ?, ?)',
        [id, author, data.category, title, body, rating, new Date().toISOString()]);
      return json(res, 201, { id });
    }
    const match = path.match(/^\/api\/posts\/([a-f0-9-]+)\/replies$/);
    if (req.method === 'POST' && match) {
      if (!(await query('SELECT id FROM posts WHERE id = ?', [match[1]])).length) return json(res, 404, { error: 'Discussion not found.' });
      const data = await readBody(req);
      const body = field(data.body, 5000);
      if (!body) return json(res, 400, { error: 'Write a reply first.' });
      const id = randomUUID();
      await query('INSERT INTO replies VALUES (?, ?, ?, ?, ?)',
        [id, match[1], field(data.author, 40) || 'Anonymous', body, new Date().toISOString()]);
      return json(res, 201, { id });
    }
    return json(res, 404, { error: 'Not found.' });
  } catch (error) {
    return json(res, 400, { error: error.message || 'Could not complete the request.' });
  }
});
const port = Number(process.env.PORT || 4173);
server.listen(port, process.env.HOST || '127.0.0.1', () => {
  console.log(`Atlas Beta Forum listening on port ${port}`);
});
