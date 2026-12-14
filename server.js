// server.js — entry point. Creates the HTTP server and starts listening.
import http from 'node:http';
import { PORT } from './src/config.js';
import { handleRequest } from './src/routes.js';
import { logRequest, logError } from './src/logger.js';
import { sendError } from './src/http-helpers.js';

const server = http.createServer(async (req, res) => {
  logRequest(req, res); // logs method, url, status and time when response ends

  try {
    await handleRequest(req, res);
  } catch (err) {
    // Errors made by the client (bad JSON etc.)
    if (err.status === 400) {
      return sendError(res, 400, err.message);
    }
    // Unexpected errors: full details only in the terminal, short message to client
    logError(err);
    if (!res.headersSent) {
      sendError(res, 500, 'Internal Server Error');
    } else {
      res.end();
    }
  }
});

server.listen(PORT, () => {
  console.log(`Movie Watchlist server is running at http://localhost:${PORT}`);
});
