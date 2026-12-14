// logger.js — logs every request to the terminal AND to logs/requests.log.
import { appendFile, mkdir } from 'node:fs/promises';
import path from 'node:path';
import { LOG_FILE } from './config.js';

async function writeLine(line) {
  console.log(line);
  try {
    await mkdir(path.dirname(LOG_FILE), { recursive: true });
    await appendFile(LOG_FILE, line + '\n', 'utf-8');
  } catch (err) {
    // Logging must never crash the server
    console.error('Could not write to log file:', err.message);
  }
}

// Call at the start of a request. When the response is finished,
// we know the status code and how long it took, so we log then.
export function logRequest(req, res) {
  const start = Date.now();
  res.on('finish', () => {
    const ms = Date.now() - start;
    const time = new Date().toISOString();
    writeLine(`[${time}] ${req.method} ${req.url} ${res.statusCode} ${ms}ms`);
  });
}

// Server-side errors: full details are printed only in the terminal, never sent to the client.
export function logError(err) {
  const time = new Date().toISOString();
  console.error(`[${time}] ERROR`, err.stack || err.message);
}
