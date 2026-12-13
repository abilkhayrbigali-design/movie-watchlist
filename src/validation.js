// validation.js — checks data for a new movie before we save it.
const MAX_YEAR = new Date().getFullYear() + 5;

// Returns { errors, movie }. If errors is empty, movie is clean data to save.
export function validateMovie(input) {
  const errors = [];

  if (typeof input !== 'object' || input === null || Array.isArray(input)) {
    return { errors: ['Body must be a JSON object'], movie: null };
  }

  const { title, year, genre, myRating, watched } = input;

  if (typeof title !== 'string' || title.trim() === '') {
    errors.push('title is required and must be a non-empty string');
  } else if (title.trim().length > 100) {
    errors.push('title must be at most 100 characters');
  }

  if (!Number.isInteger(year) || year < 1888 || year > MAX_YEAR) {
    errors.push(`year must be a whole number between 1888 and ${MAX_YEAR}`);
  }

  if (typeof genre !== 'string' || genre.trim() === '') {
    errors.push('genre is required and must be a non-empty string');
  }

  if (typeof watched !== 'boolean') {
    errors.push('watched must be true or false');
  }

  // Business rule: you can only rate a movie you have watched.
  const hasRating = myRating !== undefined && myRating !== null;
  if (watched === true) {
    if (!Number.isInteger(myRating) || myRating < 1 || myRating > 10) {
      errors.push('myRating must be a whole number from 1 to 10 for a watched movie');
    }
  } else if (watched === false && hasRating) {
    errors.push('myRating must be empty (null) if the movie is not watched yet');
  }

  if (errors.length > 0) return { errors, movie: null };

  // Keep only known fields (ignore anything extra the client sent)
  const movie = {
    title: title.trim(),
    year,
    genre: genre.trim(),
    myRating: watched ? myRating : null,
    watched,
  };
  return { errors, movie };
}
