// app.js — frontend. Talks to the server only through the JSON API.
const API = '/api/movies';

const listEl = document.getElementById('movie-list');
const countEl = document.getElementById('count');
const filterEl = document.getElementById('genre-filter');
const genreOptionsEl = document.getElementById('genre-options');
const statEls = {
  total: document.getElementById('stat-total'),
  watched: document.getElementById('stat-watched'),
  toWatch: document.getElementById('stat-to-watch'),
  avg: document.getElementById('stat-avg'),
};
const form = document.getElementById('movie-form');
const formMessage = document.getElementById('form-message');
const ratingField = document.getElementById('rating-field');
const ratingHint = document.getElementById('rating-hint');
const findForm = document.getElementById('find-form');
const findResult = document.getElementById('find-result');
const findId = document.getElementById('find-id');
const findStatus = document.getElementById('find-status');
const findBody = document.getElementById('find-body');

let currentGenre = '';   // '' means "All genres"
let totalMovies = 0;     // how many movies there are without a filter
let lastListRequest = 0; // lets us ignore an old answer if the user clicks filters quickly

// Small icons drawn with SVG, so no image files are needed
function icon(shapes, size) {
  return `<svg aria-hidden="true" width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round">${shapes}</svg>`;
}
const CHECK = '<path d="M5 12.5l4.5 4.5L19 7.5" />';
const ALERT = '<circle cx="12" cy="12" r="9" /><path d="M12 7.5v5.5M12 16.5v.01" />';

// Escape text before putting it into HTML (protects from XSS).
// Quotes are escaped too, so the result is also safe inside attributes.
function escapeHtml(text) {
  const map = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' };
  return String(text).replace(/[&<>"']/g, (char) => map[char]);
}

// One movie = one ticket
function ticketHtml(m) {
  const number = String(m.id).padStart(2, '0');

  const status = m.watched
    ? `<span class="tag tag-watched">${icon(CHECK, 13)}<span>Watched</span></span>`
    : '<span class="tag tag-to-watch">To watch</span>';

  const score = m.watched
    ? `<span class="score-value">${escapeHtml(m.myRating)}</span><span class="score-max">/10</span>`
    : '<span class="score-value score-empty">—</span>';

  // Ten small marks, the filled ones show the rating
  let pips = '';
  for (let i = 1; i <= 10; i++) {
    pips += `<span class="pip${m.watched && i <= m.myRating ? ' on' : ''}"></span>`;
  }

  // On phones the "Watched" tag is replaced by a small check mark next to the genre
  const watchedMark = m.watched
    ? `<span class="meta-watched"><span class="dot" aria-hidden="true"></span>${icon(CHECK, 13)}</span>`
    : '';

  return `
    <li class="ticket ${m.watched ? 'is-watched' : 'is-to-watch'}">
      <div class="ticket-stub">
        <span class="ticket-no-label">No.</span>
        <span class="ticket-no">${escapeHtml(number)}</span>
      </div>
      <div class="ticket-body">
        <div class="ticket-main">
          <h3 class="ticket-title">${escapeHtml(m.title)}</h3>
          <p class="ticket-meta">
            <span class="mono">${escapeHtml(m.year)}</span>
            <span class="dot" aria-hidden="true"></span>
            <span class="ticket-genre">${escapeHtml(m.genre)}</span>
            ${watchedMark}
          </p>
        </div>
        <div class="ticket-side">
          ${status}
          <div class="score">
            <div class="score-number">${score}</div>
            <div class="pips" aria-hidden="true">${pips}</div>
          </div>
        </div>
      </div>
    </li>`;
}

// Show movies as a list of tickets
function renderMovies(movies) {
  countEl.textContent = currentGenre
    ? `${movies.length} of ${totalMovies}`
    : `${movies.length} ${movies.length === 1 ? 'film' : 'films'}`;

  if (movies.length === 0) {
    listEl.innerHTML = '<li class="empty">No movies found</li>';
    return;
  }
  listEl.innerHTML = movies.map(ticketHtml).join('');
}

// Numbers in the header
function renderStats(movies) {
  const watched = movies.filter((m) => m.watched);
  const sum = watched.reduce((total, m) => total + m.myRating, 0);
  statEls.total.textContent = movies.length;
  statEls.watched.textContent = watched.length;
  statEls.toWatch.textContent = movies.length - watched.length;
  statEls.avg.textContent = watched.length > 0 ? (sum / watched.length).toFixed(1) : '—';
}

// Genre buttons above the list + suggestions for the "Genre" field
function renderGenres(genres) {
  if (!genres.includes(currentGenre)) currentGenre = '';
  const options = [{ value: '', label: 'All genres' }, ...genres.map((g) => ({ value: g, label: g }))];

  filterEl.innerHTML = options.map((o) => `
    <li><button type="button" class="chip" data-genre="${escapeHtml(o.value)}" aria-pressed="${o.value === currentGenre}">${escapeHtml(o.label)}</button></li>`).join('');
  genreOptionsEl.innerHTML = genres.map((g) => `<option value="${escapeHtml(g)}">`).join('');
}

// GET /api/movies or /api/movies?genre=...
async function loadMovies() {
  const requestNumber = ++lastListRequest;
  const url = currentGenre ? `${API}?genre=${encodeURIComponent(currentGenre)}` : API;
  const res = await fetch(url);
  const movies = await res.json();
  if (requestNumber !== lastListRequest) return; // a newer request was started meanwhile
  renderMovies(movies);
}

// GET /api/movies (everything): fills the header numbers and the genres that exist in the data
async function loadSummary() {
  const res = await fetch(API);
  const movies = await res.json();
  totalMovies = movies.length;
  renderStats(movies);
  renderGenres([...new Set(movies.map((m) => m.genre))].sort());
}

// Click on a genre button -> show only that genre
filterEl.addEventListener('click', (event) => {
  const chip = event.target.closest('.chip');
  if (!chip) return;
  currentGenre = chip.dataset.genre;
  for (const other of filterEl.querySelectorAll('.chip')) {
    other.setAttribute('aria-pressed', String(other === chip));
  }
  loadMovies();
});

// Rating is active only when "Watched" is switched on
function updateRating() {
  const watched = form.elements.watched.checked;
  ratingField.disabled = !watched;
  if (!watched) {
    for (const radio of ratingField.querySelectorAll('input')) radio.checked = false;
  }
  const rating = form.elements.myRating.value; // '' when nothing is picked
  if (!watched) ratingHint.textContent = '—';
  else ratingHint.textContent = rating ? `${rating} / 10` : 'Pick 1–10';
}
form.elements.watched.addEventListener('change', updateRating);
ratingField.addEventListener('change', updateRating);

// Message under the form: kind is 'ok' or 'error'
function showMessage(kind, text) {
  formMessage.className = `message ${kind}`;
  formMessage.innerHTML = `${icon(kind === 'ok' ? CHECK : ALERT, 18)}<span>${escapeHtml(text)}</span>`;
}

// POST /api/movies
form.addEventListener('submit', async (event) => {
  event.preventDefault();
  const watched = form.elements.watched.checked;
  const rating = form.elements.myRating.value;
  const movie = {
    title: form.elements.title.value,
    year: Number(form.elements.year.value),
    genre: form.elements.genre.value,
    watched,
    myRating: watched && rating ? Number(rating) : null,
  };

  const res = await fetch(API, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(movie),
  });
  const data = await res.json();

  if (res.ok) {
    showMessage('ok', `Saved "${data.title}" with id ${data.id}`);
    form.reset();
    updateRating();
    await loadSummary();
    await loadMovies();
  } else {
    // Server sends { error: { status, message } }
    showMessage('error', `Error ${data.error.status}: ${data.error.message}`);
  }
});

// Pretty JSON with colors: strings are light, numbers / true / false / null are amber
function highlightJson(data) {
  return JSON.stringify(data, null, 2).split('\n').map((line) => {
    // line = spaces + optional "key": + value + optional comma
    const [, indent, key = '', value, comma] = line.match(/^(\s*)("[^"]*": )?(.*?)(,?)$/);
    let kind = 'value';
    if (value.startsWith('"')) kind = 'string';
    if (/^[{}[\]]/.test(value)) kind = 'brace';
    return `${indent}${escapeHtml(key)}<span class="json-${kind}">${escapeHtml(value)}</span>${comma}`;
  }).join('\n');
}

// GET /api/movies/:id
findForm.addEventListener('submit', async (event) => {
  event.preventDefault();
  const id = findForm.elements.movieId.value;
  const res = await fetch(`${API}/${encodeURIComponent(id)}`);
  const data = await res.json();

  findId.textContent = id;
  findStatus.textContent = `${res.status} ${res.statusText}`.trim();
  findStatus.className = `status-badge ${res.ok ? 'ok' : 'bad'}`;
  findBody.innerHTML = highlightJson(data);
  findResult.hidden = false;
});

loadSummary().then(loadMovies).catch((err) => {
  listEl.innerHTML = `<li class="empty">Could not load movies: ${escapeHtml(err.message)}</li>`;
});
