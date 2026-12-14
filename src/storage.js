// storage.js — reads and writes data/movies.json asynchronously.
import { readFile, writeFile, mkdir } from 'node:fs/promises';
import path from 'node:path';
import { DATA_FILE } from './config.js';

// Read all movies from the JSON file.
export async function readMovies() {
  try {
    const text = await readFile(DATA_FILE, 'utf-8');
    return JSON.parse(text);
  } catch (err) {
    // File does not exist yet -> create it and start with an empty list
    if (err.code === 'ENOENT') {
      await writeMovies([]);
      return [];
    }
    // Any other problem (broken JSON, no permission) goes up to the server -> 500
    throw new Error(`Cannot read data file: ${err.message}`);
  }
}

// Save the whole list back to the file (pretty-printed with 2 spaces).
export async function writeMovies(movies) {
  try {
    await mkdir(path.dirname(DATA_FILE), { recursive: true });
    await writeFile(DATA_FILE, JSON.stringify(movies, null, 2), 'utf-8');
  } catch (err) {
    throw new Error(`Cannot write data file: ${err.message}`);
  }
}

// Find one movie by id. Returns undefined if not found.
export async function getMovieById(id) {
  const movies = await readMovies();
  return movies.find((movie) => movie.id === id);
}

// Add a new movie: give it the next id, save, and return it.
export async function addMovie(data) {
  const movies = await readMovies();
  const nextId = movies.length === 0 ? 1 : Math.max(...movies.map((m) => m.id)) + 1;
  const movie = { id: nextId, ...data };
  movies.push(movie);
  await writeMovies(movies);
  return movie;
}
