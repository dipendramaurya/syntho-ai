import { useState } from 'react';
import { Star } from 'lucide-react';
import { saveGenerationFeedback } from '../../services/feedbackService';

export default function GenerationFeedback({ generationId, feedback, onSaved }) {
  const [comment, setComment] = useState('');
  const [savingRating, setSavingRating] = useState(0);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');

  const submitRating = async (rating) => {
    setSavingRating(rating);
    setError('');
    setNotice('');

    try {
      const response = await saveGenerationFeedback(generationId, { rating, comment });
      onSaved(response.data);
      setComment('');
      setNotice('Thanks for your feedback.');
    } catch (requestError) {
      setError(requestError.response?.data?.message || 'Unable to save your feedback.');
    } finally {
      setSavingRating(0);
    }
  };

  return (
    <div className="generation-feedback">
      <div className="generation-feedback-summary">
        <strong>Rate this output</strong>
        <span className="muted">
          {feedback?.ratingCount
            ? `${feedback.averageRating.toFixed(1)} average · ${feedback.ratingCount} ${feedback.ratingCount === 1 ? 'rating' : 'ratings'}`
            : 'No ratings yet'}
        </span>
      </div>
      <div className="generation-feedback-stars" role="group" aria-label="Rate this output from 1 to 5 stars">
        {[1, 2, 3, 4, 5].map((rating) => (
          <button
            key={rating}
            className="btn-icon"
            type="button"
            disabled={savingRating !== 0}
            onClick={() => submitRating(rating)}
            aria-label={`Rate ${rating} out of 5`}
            aria-pressed={feedback?.myRating === rating}
            title={`Rate ${rating} out of 5`}
          >
            <Star
              size={18}
              fill={feedback?.myRating >= rating ? 'currentColor' : 'none'}
              className={feedback?.myRating >= rating ? 'feedback-star-selected' : ''}
            />
          </button>
        ))}
      </div>
      <form className="generation-feedback-form" onSubmit={(event) => {
        event.preventDefault();
        if (feedback?.myRating) submitRating(feedback.myRating);
      }}>
        <input
          value={comment}
          onChange={(event) => setComment(event.target.value)}
          maxLength={500}
          placeholder="Optional feedback (500 characters max)"
          aria-label="Optional feedback"
        />
        <button className="btn btn-secondary btn-small" type="submit" disabled={!feedback?.myRating || savingRating !== 0}>
          {savingRating ? 'Saving...' : 'Send'}
        </button>
      </form>
      {error && <p className="auth-error" role="alert">{error}</p>}
      {notice && <p className="settings-success" role="status">{notice}</p>}
    </div>
  );
}
