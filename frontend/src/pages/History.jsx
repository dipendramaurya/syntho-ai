import { useEffect, useState } from 'react';
import { exportGenerationHistory, favoriteGeneration, getGenerationHistory, getTemplates, shareGeneration } from '../services/aiService';
import { getGenerationFeedback } from '../services/feedbackService';
import GenerationFeedback from '../components/history/GenerationFeedback';
import GenerationTools from '../components/history/GenerationTools';

export default function History() {
  const [history, setHistory] = useState([]);
  const [page, setPage] = useState(1);
  const [limit] = useState(10);
  const [totalPages, setTotalPages] = useState(1);
  const [loading, setLoading] = useState(false);
  const [query, setQuery] = useState('');
  const [appliedQuery, setAppliedQuery] = useState('');
  const [category, setCategory] = useState('all');
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [templates, setTemplates] = useState([]);
  const [feedbackByGeneration, setFeedbackByGeneration] = useState({});

  const loadHistory = async (p = page, search = appliedQuery, selectedCategory = category) => {
    setLoading(true);
    setError('');
    try {
      const res = await getGenerationHistory({ page: p, limit, q: search, category: selectedCategory });
      const generations = res.data || [];
      setHistory(generations);
      setTotalPages(res.totalPages || 1);
      if (generations.length > 0) {
        const feedbackResponse = await getGenerationFeedback(generations.map((item) => item._id));
        setFeedbackByGeneration(feedbackResponse.data || {});
      } else {
        setFeedbackByGeneration({});
      }
    } catch (error) {
      setError(error.response?.data?.message || 'Unable to load generation history.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadHistory(page);
  }, [page, appliedQuery, category]);

  useEffect(() => {
    loadTemplates();
  }, []);

  const loadTemplates = async () => {
    try {
      const res = await getTemplates();
      setTemplates(res.data || []);
    } catch (requestError) {
      setError(requestError.response?.data?.message || 'Unable to load saved templates.');
    }
  };

  const applySearch = (event) => {
    event.preventDefault();
    setPage(1);
    setAppliedQuery(query.trim());
  };

  const exportCsv = async () => {
    try {
      const blob = await exportGenerationHistory();
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `generation_history_${Date.now()}.csv`;
      document.body.appendChild(a);
      a.click();
      a.remove();
      window.URL.revokeObjectURL(url);
      setNotice('Generation history exported.');
    } catch (requestError) {
      setError(requestError.response?.data?.message || 'Unable to export generation history.');
    }
  };

  return (
    <div>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <div style={{ minWidth: 320 }}>
          <h2 className="section-title">Generation history</h2>
          <p className="muted">Review your recent AI outputs and reuse winning prompts.</p>
          <form className="history-toolbar" onSubmit={applySearch}>
            <input value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Search prompts or outputs..." className="input-search" aria-label="Search prompts and outputs" />
            <select value={category} onChange={(e) => { setPage(1); setCategory(e.target.value); }} aria-label="Filter by category">
              <option value="all">All categories</option>
              <option value="general">General</option>
              <option value="marketing">Marketing</option>
              <option value="blog">Blog</option>
              <option value="product">Product</option>
            </select>
            <button type="submit" className="btn btn-primary">Search</button>
          </form>
        </div>
        <div>
          <button onClick={() => loadHistory(page)} className="btn btn-primary" disabled={loading} style={{ marginRight: 8 }}>{loading ? 'Refreshing...' : 'Refresh'}</button>
          <button onClick={exportCsv} className="btn btn-secondary">Export CSV</button>
        </div>
      </div>

      {error && <div className="favorites-message favorites-message-error" role="alert">{error}</div>}
      {notice && <div className="favorites-message" role="status">{notice}</div>}

      <div style={{ marginTop: 16 }}>
        <h4 className="section-title">Saved templates</h4>
        <div className="template-list">
          {templates.length === 0 ? <div className="muted">No templates saved yet.</div> : templates.map(t => (
            <div className="template-item" key={t._id}>
              <div style={{ flex: 1 }}>
                <strong style={{ display: 'block' }}>{t.name}</strong>
                <small className="muted">{t.category}</small>
              </div>
              <div style={{ display: 'flex', gap: 8 }}>
                <button className="btn-icon" onClick={() => { setQuery(t.prompt); setPage(1); setAppliedQuery(t.prompt); }} title="Search with template prompt">
                  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg"><path d="M9 12l2 2 4-4" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/></svg>
                </button>
                <button className="btn-icon" onClick={async () => {
                  const newName = prompt('New template name', t.name);
                  const newPrompt = prompt('Template prompt', t.prompt);
                  if (!newName || !newPrompt) return;
                  try {
                    await (await import('../services/aiService')).updateTemplate(t._id, { name: newName, prompt: newPrompt, category: t.category });
                    setNotice('Template updated.');
                    loadTemplates();
                  } catch (e) { setError(e.response?.data?.message || 'Unable to update this template.'); }
                }} title="Edit template">
                  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg"><path d="M3 17.25V21h3.75L17.81 9.94l-3.75-3.75L3 17.25z" stroke="currentColor" strokeWidth="0"/></svg>
                </button>
                <button className="btn-icon" onClick={async () => {
                  if (!confirm('Delete this template?')) return;
                  try {
                    await (await import('../services/aiService')).deleteTemplate(t._id);
                    setNotice('Template deleted.');
                    loadTemplates();
                  } catch (e) { setError(e.response?.data?.message || 'Unable to delete this template.'); }
                }} title="Delete template">
                  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg"><path d="M3 6h18" stroke="currentColor" strokeWidth="2" strokeLinecap="round"/><path d="M8 6v14a2 2 0 0 0 2 2h4a2 2 0 0 0 2-2V6" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/></svg>
                </button>
              </div>
            </div>
          ))}
        </div>
      </div>

      <div className="history-list" style={{ marginTop: 12 }}>
        {loading ? (
          <div className="card" role="status"><p className="muted">Loading generation history...</p></div>
        ) : history.length === 0 ? (
          <div className="card"><p className="muted">{appliedQuery || category !== 'all' ? 'No generations match these filters.' : 'No history yet.'}</p></div>
        ) : (
          history.map((item) => (
            <div key={item._id} className="card list-item">
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <h3 style={{ margin: 0 }}>{item.category || 'General'}</h3>
                <div style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
                  <small className="muted">{new Date(item.createdAt).toLocaleString()}</small>
                  <button onClick={async () => { try { const favorite = !item.favorite; await favoriteGeneration(item._id, favorite); setHistory((current) => current.map((entry) => entry._id === item._id ? { ...entry, favorite } : entry)); setNotice(favorite ? 'Added to saved outputs.' : 'Removed from saved outputs.'); } catch (e) { setError(e.response?.data?.message || 'Unable to update saved output.'); } }} className="btn-icon" aria-label={item.favorite ? 'Remove from saved outputs' : 'Save output'}>{item.favorite ? '★' : '☆'}</button>
                  <button onClick={async () => { try { const r = await shareGeneration(item._id); await navigator.clipboard.writeText(r.url); setNotice('Share link copied to clipboard.'); } catch (e) { setError(e.response?.data?.message || 'Unable to share this generation.'); } }} className="btn-icon" title="Share" aria-label="Share generation">
                    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg"><path d="M4 12v7a1 1 0 0 0 1 1h14a1 1 0 0 0 1-1v-7" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/><path d="M16 6l-4-4-4 4" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/><path d="M12 2v13" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/></svg>
                  </button>
                </div>
              </div>
              <p style={{ marginTop: 8 }}><strong>Prompt:</strong> {item.prompt}</p>
              <p style={{ whiteSpace: 'pre-wrap', marginTop: 8 }}>{item.content}</p>
              <GenerationTools
                generation={item}
                onContentChanged={(content) => setHistory((current) => current.map((entry) => (
                  entry._id === item._id ? { ...entry, content } : entry
                )))}
              />
              <GenerationFeedback
                generationId={item._id}
                feedback={feedbackByGeneration[item._id]}
                onSaved={(feedback) => setFeedbackByGeneration((current) => ({ ...current, [item._id]: feedback }))}
              />
            </div>
          ))
        )}
      </div>

      <div className="favorites-pagination" style={{ marginTop: 16 }}>
        <button onClick={() => setPage((p) => Math.max(1, p - 1))} disabled={page === 1} className="btn btn-secondary">Previous</button>
        <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
          <span className="muted">Page</span>
          <strong>{page}</strong>
          <span className="muted">of</span>
          <strong>{totalPages}</strong>
        </div>
        <button onClick={() => setPage((p) => Math.min(totalPages, p + 1))} disabled={page === totalPages} className="btn btn-secondary">Next</button>
      </div>
    </div>
  );
}
