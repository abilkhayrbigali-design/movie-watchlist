// app.js — frontend. Talks to the server only through the JSON API.
const API = '/api/movies';

const listEl = document.getElementById('movie-list');
const countEl = document.getElementById('count');
const filterEl = document.getElementById('genre-filter');
const genreOptionsEl = document.getElementById('genre-options');
const form = document.getElementById('movie-form');
const formMessage = document.getElementById('form-message');
const findForm = document.getElementById('find-form');
const findResult = document.getElementById('find-result');

// Escape text before putting it into HTML (protects from XSS)
function escapeHtml(text) {
  const div = document.createElement('div');
  div.textContent = String(text);
  return div.innerHTML;
}

// Show movies in the table
function renderMovies(movies) {
  countEl.textContent = `(${movies.length})`;
  if (movies.length === 0) {
    listEl.innerHTML = '<tr><td colspan="6">No movies found</td></tr>';
    return;
  }
  listEl.innerHTML = movies.map((m) => `
    <tr>
      <td>${m.id}</td>
      <td>${escapeHtml(m.title)}</td>
      <td>${m.year}</td>
      <td>${escapeHtml(m.genre)}</td>
      <td><span class="badge ${m.watched ? 'yes' : 'no'}">${m.watched ? 'Watched' : 'To watch'}</span></td>
      <td>${m.myRating ?? '—'}</td>
    </tr>`).join('');
}

// GET /api/movies or /api/movies?genre=...
async function loadMovies() {
  const genre = filterEl.value;
  const url = genre ? `${API}?genre=${encodeURIComponent(genre)}` : API;
  const res = await fetch(url);
  const movies = await res.json();
  renderMovies(movies);
}

// Fill the genre filter with genres that exist in the data
async function loadGenres() {
  const res = await fetch(API);
  const movies = await res.json();
  const genres = [...new Set(movies.map((m) => m.genre))].sort();
  const current = filterEl.value;
  filterEl.innerHTML = '<option value="">All genres</option>' +
    genres.map((g) => `<option value="${escapeHtml(g)}">${escapeHtml(g)}</option>`).join('');
  filterEl.value = genres.includes(current) ? current : '';
  genreOptionsEl.innerHTML = genres.map((g) => `<option value="${escapeHtml(g)}">`).join('');
}

// Rating field is active only when "Watched" is checked
form.elements.watched.addEventListener('change', () => {
  form.elements.myRating.disabled = !form.elements.watched.checked;
  if (!form.elements.watched.checked) form.elements.myRating.value = '';
});

// POST /api/movies
form.addEventListener('submit', async (event) => {
  event.preventDefault();
  const watched = form.elements.watched.checked;
  const movie = {
    title: form.elements.title.value,
    year: Number(form.elements.year.value),
    genre: form.elements.genre.value,
    watched,
    myRating: watched ? Number(form.elements.myRating.value) : null,
  };

  const res = await fetch(API, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(movie),
  });
  const data = await res.json();

  if (res.ok) {
    formMessage.textContent = `Saved "${data.title}" with id ${data.id}`;
    formMessage.className = 'message ok';
    form.reset();
    form.elements.myRating.disabled = true;
    await loadGenres();
    await loadMovies();
  } else {
    // Server sends { error: { status, message } }
    formMessage.textContent = `Error ${data.error.status}: ${data.error.message}`;
    formMessage.className = 'message error';
  }
});

filterEl.addEventListener('change', loadMovies);

// GET /api/movies/:id
findForm.addEventListener('submit', async (event) => {
  event.preventDefault();
  const res = await fetch(`${API}/${findForm.elements.movieId.value}`);
  const data = await res.json();
  findResult.textContent = `Status ${res.status}\n` + JSON.stringify(data, null, 2);
});

loadGenres().then(loadMovies).catch((err) => {
  listEl.innerHTML = `<tr><td colspan="6">Could not load movies: ${escapeHtml(err.message)}</td></tr>`;
});
