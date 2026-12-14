// routes.js — decides which code handles each method + URL.
import { readMovies, getMovieById, addMovie } from './storage.js';
import { validateMovie } from './validation.js';
import { sendJson, sendError, sendNotFoundPage, readJsonBody, serveStatic } from './http-helpers.js';

// GET /api/movies and GET /api/movies?genre=Drama
async function listMovies(res, searchParams) {
  const movies = await readMovies();
  const genre = searchParams.get('genre');

  if (genre === null || genre.trim() === '') {
    return sendJson(res, 200, movies);
  }
  // Case-insensitive: ?genre=drama finds "Drama"
  const wanted = genre.trim().toLowerCase();
  const filtered = movies.filter((m) => m.genre.toLowerCase() === wanted);
  return sendJson(res, 200, filtered);
}

// GET /api/movies/:id
async function getOneMovie(res, idText) {
  // Our ids are numbers. "abc" can never match a movie, so it is also 404 (as the brief's table says).
  const id = Number(idText);
  const movie = Number.isInteger(id) ? await getMovieById(id) : undefined;
  if (!movie) {
    return sendError(res, 404, `Movie with id ${idText} not found`);
  }
  return sendJson(res, 200, movie);
}

// POST /api/movies
async function createMovie(req, res) {
  const body = await readJsonBody(req); // throws BadRequestError -> 400
  const { errors, movie } = validateMovie(body);
  if (errors.length > 0) {
    return sendError(res, 400, errors.join('; '));
  }
  const saved = await addMovie(movie);
  res.setHeader('Location', `/api/movies/${saved.id}`);
  return sendJson(res, 201, saved);
}

// Main router: called by server.js for every request.
export async function handleRequest(req, res) {
  // new URL() splits "/api/movies?genre=Drama" into pathname + searchParams
  const url = new URL(req.url, `http://${req.headers.host || 'localhost'}`);
  const pathname = url.pathname.replace(/\/+$/, '') || '/'; // "/api/movies/" -> "/api/movies"
  const { method } = req;

  // /api/movies
  if (pathname === '/api/movies') {
    if (method === 'GET') return listMovies(res, url.searchParams);
    if (method === 'POST') return createMovie(req, res);
    return sendError(res, 405, `Method ${method} is not allowed on ${pathname}`, { Allow: 'GET, POST' });
  }

  // /api/movies/:id
  const match = pathname.match(/^\/api\/movies\/([^/]+)$/);
  if (match) {
    if (method === 'GET') return getOneMovie(res, match[1]);
    return sendError(res, 405, `Method ${method} is not allowed on ${pathname}`, { Allow: 'GET' });
  }

  // Unknown API route
  if (pathname === '/api' || pathname.startsWith('/api/')) {
    return sendError(res, 404, `Route ${method} ${pathname} not found`);
  }

  // Everything else: try to serve a page/file from /public
  if (method === 'GET') {
    const served = await serveStatic(res, pathname);
    if (served) return;
  }
  // Any other path that is not an API route: simple HTML "Not Found" page
  return sendNotFoundPage(res);
}
