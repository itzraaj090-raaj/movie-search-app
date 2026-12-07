import React, { useEffect, useState } from "react";
import axios from "axios";
import "./App.css";

const API_KEY = import.meta.env.VITE_OMDB_API_KEY;
const API_URL = "https://www.omdbapi.com/";

function App() {
  const [query, setQuery] = useState("Avengers");
  const [movies, setMovies] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [page, setPage] = useState(1);
  const [totalResults, setTotalResults] = useState(0);
  const [selectedMovie, setSelectedMovie] = useState(null);
  const [favorites, setFavorites] = useState(() => {
    try {
      return JSON.parse(localStorage.getItem("favorites")) || [];
    } catch {
      return [];
    }
  });
  const [showFavorites, setShowFavorites] = useState(false);

  // Save favorites
  useEffect(() => {
    localStorage.setItem("favorites", JSON.stringify(favorites));
  }, [favorites]);

  // Movie search with debouncing
  useEffect(() => {
    if (showFavorites || !query.trim()) {
      setMovies([]);
      setTotalResults(0);
      return;
    }

    const timer = setTimeout(() => {
      searchMovies(query, page);
    }, 500);

    return () => clearTimeout(timer);
  }, [query, page, showFavorites]);

  // Search movies
  const searchMovies = async (title, currentPage) => {
    setLoading(true);
    setError("");

    try {
      const response = await axios.get(API_URL, {
        params: {
          apikey: API_KEY,
          s: title,
          type: "movie",
          page: currentPage
        }
      });

      if (response.data.Response === "True") {
        setMovies(response.data.Search);
        setTotalResults(Number(response.data.totalResults));
      } else {
        setMovies([]);
        setTotalResults(0);
        setError(response.data.Error || "No movies found.");
      }
    } catch (err) {
      setMovies([]);
      setError("Unable to connect to the movie server.");
    } finally {
      setLoading(false);
    }
  };

  // Get movie details
  const getMovieDetails = async (id) => {
    try {
      const response = await axios.get(API_URL, {
        params: {
          apikey: API_KEY,
          i: id,
          plot: "full"
        }
      });

      if (response.data.Response === "True") {
        setSelectedMovie(response.data);
      } else {
        setError(response.data.Error);
      }
    } catch {
      setError("Unable to load movie details.");
    }
  };

  // Add or remove favorite
  const toggleFavorite = (movie) => {
    const exists = favorites.some(
      (item) => item.imdbID === movie.imdbID
    );

    if (exists) {
      setFavorites(
        favorites.filter(
          (item) => item.imdbID !== movie.imdbID
        )
      );
    } else {
      setFavorites([...favorites, movie]);
    }
  };

  const isFavorite = (id) =>
    favorites.some((movie) => movie.imdbID === id);

  const totalPages = Math.ceil(totalResults / 10);

  return (
    <div className="app">
      <header>
        <h1>🎬 Movie Explorer</h1>
        <p>Discover your favourite movies</p>
      </header>

      <div className="search-container">
        <input
          type="text"
          placeholder="Search movies..."
          value={query}
          onChange={(e) => {
            setQuery(e.target.value);
            setPage(1);
            setShowFavorites(false);
          }}
        />

        <button
          onClick={() => {
            setShowFavorites(false);
            setPage(1);
            searchMovies(query, 1);
          }}
        >
          Search
        </button>

        <button
          className="favorite-button"
          onClick={() => setShowFavorites(!showFavorites)}
        >
          ❤️ Favorites ({favorites.length})
        </button>
      </div>

      <h2>
        {showFavorites ? "My Favorite Movies" : "Movie Results"}
      </h2>

      {loading && <h3 className="message">Loading movies...</h3>}

      {error && !loading && !showFavorites && (
        <p className="error">{error}</p>
      )}

      {!loading && (
        <div className="movie-grid">
          {(showFavorites ? favorites : movies).map((movie) => (
            <div className="movie-card" key={movie.imdbID}>
              <img
                src={
                  movie.Poster && movie.Poster !== "N/A"
                    ? movie.Poster
                    : "https://placehold.co/300x450?text=No+Poster"
                }
                alt={movie.Title}
              />

              <div className="movie-info">
                <h3>{movie.Title}</h3>
                <p>Year: {movie.Year}</p>

                <button
                  onClick={() => getMovieDetails(movie.imdbID)}
                >
                  View Details
                </button>

                <button
                  className="heart-button"
                  onClick={() => toggleFavorite(movie)}
                >
                  {isFavorite(movie.imdbID)
                    ? "❤️ Remove Favorite"
                    : "🤍 Add Favorite"}
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      {!loading && !showFavorites && movies.length > 0 && (
        <div className="pagination">
          <button
            disabled={page <= 1}
            onClick={() => setPage(page - 1)}
          >
            Previous
          </button>

          <span>
            Page {page} of {totalPages}
          </span>

          <button
            disabled={page >= totalPages}
            onClick={() => setPage(page + 1)}
          >
            Next
          </button>
        </div>
      )}

      {showFavorites && favorites.length === 0 && (
        <p className="message">No favorite movies added yet.</p>
      )}

      {selectedMovie && (
        <div className="modal" onClick={() => setSelectedMovie(null)}>
          <div
            className="modal-content"
            onClick={(e) => e.stopPropagation()}
          >
            <button
              className="close-button"
              onClick={() => setSelectedMovie(null)}
            >
              ✕
            </button>

            <img
              src={
                selectedMovie.Poster !== "N/A"
                  ? selectedMovie.Poster
                  : "https://placehold.co/300x450?text=No+Poster"
              }
              alt={selectedMovie.Title}
            />

            <div>
              <h2>{selectedMovie.Title}</h2>
              <p><b>Year:</b> {selectedMovie.Year}</p>
              <p><b>Genre:</b> {selectedMovie.Genre}</p>
              <p><b>Director:</b> {selectedMovie.Director}</p>
              <p><b>Actors:</b> {selectedMovie.Actors}</p>
              <p><b>Runtime:</b> {selectedMovie.Runtime}</p>
              <p><b>IMDb Rating:</b> ⭐ {selectedMovie.imdbRating}</p>
              <p><b>Plot:</b> {selectedMovie.Plot}</p>
            </div>
          </div>
        </div>
      )}

      <footer>
        <p>Movie Explorer | Built with React JS and OMDb API</p>
      </footer>
    </div>
  );
}

export default App;