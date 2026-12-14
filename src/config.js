// config.js — one place for settings and file paths.
import path from 'node:path';
import { fileURLToPath } from 'node:url';

// In ES modules there is no __dirname, so we build it from import.meta.url
const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// Project root = one folder above /src
export const ROOT_DIR = path.join(__dirname, '..');

export const PORT = Number(process.env.PORT) || 3000;
export const DATA_FILE = path.join(ROOT_DIR, 'data', 'movies.json');
export const LOG_FILE = path.join(ROOT_DIR, 'logs', 'requests.log');
export const PUBLIC_DIR = path.join(ROOT_DIR, 'public');
