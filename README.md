# Movie Watchlist — WT2 Assignment 1

Team (SE-2507): Bigali Abilkhayr, Nursultan Tashkenbayev, Sultankul Shyngys, Lopatkin Artem
Project idea: #7 Movie Watchlist — keep a list of films to watch and rate the ones you have seen.

A small web server built with **Node.js built-in modules only** (`node:http`, `node:fs/promises`, `node:path`, `node:url`). No Express, no npm dependencies.

## Run

```bash
npm start        # http://localhost:3000
npm run dev      # same, but restarts on file changes (node --watch)
```

Requires Node.js 18 or newer. `npm install` is not needed (no dependencies).

## Folder structure

```
movie-watchlist/
├── server.js             entry point: creates the HTTP server, catches errors (500)
├── package.json          npm scripts, "type": "module"
├── src/
│   ├── config.js         port and file paths
│   ├── routes.js         routing: method + URL -> handler
│   ├── storage.js        async read/write of data/movies.json
│   ├── validation.js     checks data for POST
│   ├── http-helpers.js   sendJson, sendError, sendNotFoundPage, readJsonBody, serveStatic
│   └── logger.js         logs every request to terminal + logs/requests.log
├── data/movies.json      the data (12 realistic records)
├── logs/requests.log     created automatically
├── public/               frontend: index.html, style.css, app.js, 404.html
└── postman_collection.json
```

## Resource: movie

| field    | type    | rules |
|----------|---------|-------|
| id       | number  | given by the server |
| title    | string  | required, 1–100 chars |
| year     | number  | whole number, 1888 … current year + 5 |
| genre    | string  | required (filter field) |
| watched  | boolean | required |
| myRating | number  | 1–10 if watched, `null` if not watched |

## Routes

| Method | URL | Result |
|--------|-----|--------|
| GET  | `/` | HTML page (text/html) |
| GET  | `/api/movies` | 200, all movies |
| GET  | `/api/movies?genre=Drama` | 200, movies of that genre (case-insensitive) |
| GET  | `/api/movies/:id` | 200 one movie · 404 not found (also for a non-number id) |
| POST | `/api/movies` | 201 created (+ `Location` header) · 400 invalid data / bad JSON |
| other method on `/api/movies...` | | 405 with `Allow` header |
| unknown `/api/...` URL | | 404, JSON error |
| any other unknown URL | | 404, simple HTML "Not Found" page |
| unexpected error | | 500 `Internal Server Error` (details only in the terminal) |

All JSON errors have one format:

```json
{ "error": "Movie with id 99 not found" }
```

## Example

```bash
curl -X POST http://localhost:3000/api/movies \
  -H "Content-Type: application/json" \
  -d '{"title":"The Matrix","year":1999,"genre":"Sci-Fi","watched":true,"myRating":9}'
```
