import { useCallback, useEffect, useState } from 'react';
import { BookmarkCheck, Copy, Search, Star } from 'lucide-react';
import { favoriteGeneration } from '../services/aiService';
import { getFavorites } from '../services/favoriteService';

const categories = ['all', 'general', 'marketing', 'blog', 'product'];

export default function Favorites() {
  const [favorites, setFavorites] = useState([]);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [total, setTotal] = useState(0);
  const [searchInput, setSearchInput] = useState('');
  const [query, setQuery] = useState('');
  const [category, setCategory] = useState('all');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [feedback, setFeedback] = useState('');
  const [copiedId, setCopiedId] = useState('');

  const loadFavorites = useCallback(async () => {
    setLoading(true);
    setError('');

    try {
      const response = await getFavorites({ page, q: query, category });
      setFavorites(response.data || []);
      setTotal(response.total || 0);
      setTotalPages(response.totalPages || 1);
    } catch (requestError) {
      setError(requestError.response?.data?.message || 'Unable to load your saved outputs.');
    } finally {
      setLoading(false);
    }
  }, [page, query, category]);

  useEffect(() => {
    loadFavorites();
  }, [loadFavorites]);

  const applySearch = (event) => {
    event.preventDefault();
    setPage(1);
    setQuery(searchInput.trim());
  };

  const removeFavorite = async (item) => {
    setError('');
    setFeedback('');

    try {
      await favoriteGeneration(item._id, false);
      setFavorites((current) => current.filter((favorite) => favorite._id !== item._id));
      setTotal((current) => Math.max(0, current - 1));
      setFeedback('Removed from your saved outputs.');

      if (favorites.length === 1 && page > 1) {
        setPage((current) => current - 1);
      }
    } catch (requestError) {
      setError(requestError.response?.data?.message || 'Unable to remove this saved output.');
    }
  };

  const copyContent = async (item) => {
    try {
      await navigator.clipboard.writeText(item.content || '');
      setCopiedId(item._id);
      setFeedback('Output copied to clipboard.');
    } catch {
      setError('Could not access the clipboard. Please copy the output manually.');
    }
  };

  return (
    <section className="favorites-page">
      <header className="favorites-header">
        <div>
          <span className="favorites-eyebrow"><BookmarkCheck size={16} /> YOUR LIBRARY</span>
          <h2 className="section-title">Saved outputs</h2>
          <p className="muted">Keep your best AI generations close. Search, filter, and copy them whenever you need.</p>
        </div>
        <div className="favorites-count">
          <strong>{total}</strong>
          <span>saved</span>
        </div>
      </header>

      <form className="favorites-toolbar" onSubmit={applySearch}>
        <label className="favorites-search">
          <Search size={18} aria-hidden="true" />
          <input
            type="search"
            value={searchInput}
            onChange={(event) => setSearchInput(event.target.value)}
            placeholder="Search prompts and outputs..."
            aria-label="Search saved outputs"
          />
        </label>
        <select
          value={category}
          onChange={(event) => {
            setPage(1);
            setCategory(event.target.value);
          }}
          aria-label="Filter by category"
        >
          {categories.map((option) => (
            <option key={option} value={option}>
              {option === 'all' ? 'All categories' : option[0].toUpperCase() + option.slice(1)}
            </option>
          ))}
        </select>
        <button className="btn btn-primary" type="submit">Search</button>
      </form>

      {error && <div className="favorites-message favorites-message-error" role="alert">{error}</div>}
      {feedback && !error && <div className="favorites-message" role="status">{feedback}</div>}

      {loading ? (
        <div className="card favorites-empty" role="status">Loading your saved outputs...</div>
      ) : favorites.length === 0 ? (
        <div className="card favorites-empty">
          <BookmarkCheck size={34} />
          <h3>No saved outputs found</h3>
          <p className="muted">
            {query || category !== 'all'
              ? 'Try another search or category.'
              : 'Save a generation from History by selecting its star.'}
          </p>
        </div>
      ) : (
        <div className="favorites-list">
          {favorites.map((item) => (
            <article className="card favorite-card" key={item._id}>
              <div className="favorite-card-heading">
                <div>
                  <span className="favorite-category">{item.category || 'General'}</span>
                  <time className="muted" dateTime={item.createdAt}>
                    {new Date(item.createdAt).toLocaleDateString()}
                  </time>
                </div>
                <div className="favorite-actions">
                  <button
                    className="btn-icon"
                    type="button"
                    onClick={() => copyContent(item)}
                    aria-label={`Copy ${item.category || 'saved'} output`}
                    title={copiedId === item._id ? 'Copied' : 'Copy output'}
                  >
                    <Copy size={17} />
                  </button>
                  <button
                    className="btn-icon favorite-remove"
                    type="button"
                    onClick={() => removeFavorite(item)}
                    aria-label="Remove from saved outputs"
                    title="Remove from saved outputs"
                  >
                    <Star size={18} fill="currentColor" />
                  </button>
                </div>
              </div>
              <p className="favorite-prompt"><strong>Prompt</strong>{item.prompt}</p>
              <p className="favorite-content">{item.content}</p>
            </article>
          ))}
        </div>
      )}

      {!loading && totalPages > 1 && (
        <nav className="favorites-pagination" aria-label="Saved outputs pages">
          <button
            className="btn btn-secondary"
            type="button"
            onClick={() => setPage((current) => Math.max(1, current - 1))}
            disabled={page === 1}
          >
            Previous
          </button>
          <span className="muted">Page {page} of {totalPages}</span>
          <button
            className="btn btn-secondary"
            type="button"
            onClick={() => setPage((current) => Math.min(totalPages, current + 1))}
            disabled={page === totalPages}
          >
            Next
          </button>
        </nav>
      )}
    </section>
  );
}
