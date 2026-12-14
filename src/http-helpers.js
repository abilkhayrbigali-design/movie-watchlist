// http-helpers.js — small helpers for responses, request body and static files.
import { readFile } from 'node:fs/promises';
import path from 'node:path';
import { PUBLIC_DIR } from './config.js';

// Send any JS value as JSON with the right status and Content-Type.
export function sendJson(res, status, data) {
  res.writeHead(status, { 'Content-Type': 'application/json; charset=utf-8' });
  res.end(JSON.stringify(data));
}

// All JSON errors have the same shape: { "error": "message" }
export function sendError(res, status, message, extraHeaders = {}) {
  res.writeHead(status, { 'Content-Type': 'application/json; charset=utf-8', ...extraHeaders });
  res.end(JSON.stringify({ error: message }));
}

// Unknown page (not an API route): a simple HTML "Not Found" page with status 404.
export async function sendNotFoundPage(res) {
  let html = '<h1>404 Not Found</h1>';
  try {
    html = await readFile(path.join(PUBLIC_DIR, '404.html'), 'utf-8');
  } catch {
    // 404.html is missing: the short text above is sent instead
  }
  res.writeHead(404, { 'Content-Type': 'text/html; charset=utf-8' });
  res.end(html);
}

// Error class for "the client sent something wrong" (-> 400)
export class BadRequestError extends Error {
  constructor(message, details) {
    super(message);
    this.status = 400;
    this.details = details;
  }
}

// The body arrives in chunks (a stream). Collect them, then parse JSON.
export function readJsonBody(req, maxBytes = 1_000_000) {
  return new Promise((resolve, reject) => {
    const contentType = req.headers['content-type'] || '';
    if (!contentType.includes('application/json')) {
      return reject(new BadRequestError('Content-Type must be application/json'));
    }

    let body = '';
    req.on('data', (chunk) => {
      body += chunk;
      if (body.length > maxBytes) {
        reject(new BadRequestError('Request body is too large'));
        req.destroy();
      }
    });
    req.on('end', () => {
      if (!body) return reject(new BadRequestError('Request body is empty'));
      try {
        resolve(JSON.parse(body));
      } catch {
        reject(new BadRequestError('Request body is not valid JSON'));
      }
    });
    req.on('error', reject);
  });
}

const MIME_TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.ico': 'image/x-icon',
  '.png': 'image/png',
};

// Serve a file from /public. Returns false if the file is not there.
export async function serveStatic(res, urlPath) {
  const fileName = urlPath === '/' ? 'index.html' : urlPath;
  const filePath = path.join(PUBLIC_DIR, fileName);

  // Security: block "../" tricks that try to leave the public folder
  if (!filePath.startsWith(PUBLIC_DIR + path.sep)) return false;

  try {
    const content = await readFile(filePath);
    const type = MIME_TYPES[path.extname(filePath)] || 'application/octet-stream';
    res.writeHead(200, { 'Content-Type': type });
    res.end(content);
    return true;
  } catch (err) {
    if (err.code === 'ENOENT' || err.code === 'EISDIR') return false;
    throw err;
  }
}
