import { useEffect, useState, useRef } from 'react';
import { useLocation } from 'react-router-dom';
import Button from '../components/common/Button';
import Input from '../components/common/Input';
import { generateContent, generateContentStream, saveTemplate, getTemplates } from '../services/aiService';

export default function Generator() {
  const location = useLocation();
  const [form, setForm] = useState(() => ({
    prompt: location.state?.prompt || '',
    category: location.state?.category || 'general',
  }));
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState('');
  const [error, setError] = useState('');
  const [streaming, setStreaming] = useState(false);
  const streamRef = useRef('');

  useEffect(() => {
    if (!location.state?.prompt) return;
    setForm({ prompt: location.state.prompt, category: location.state.category || 'general' });
  }, [location.state]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setResult('');
    // Prefer streaming endpoint
    try {
      setStreaming(true);
      streamRef.current = '';
      await generateContentStream(form, (chunk) => {
        streamRef.current += chunk;
        setResult(streamRef.current);
      });
    } catch (err) {
      if (err.status) {
        setError(err.message || 'Generation failed');
        return;
      }

      // fallback to non-streaming
      try {
        setLoading(true);
        const response = await generateContent(form);
        if (response.success) setResult(response.data?.content || 'Your content is ready.');
        else setError(response.message || 'Generation failed');
      } catch (e) {
        setError(e.response?.data?.error || e.response?.data?.message || e.message || 'Unable to generate content.');
      } finally {
        setLoading(false);
      }
    } finally {
      setStreaming(false);
    }
  };

  const handleSaveTemplate = async () => {
    if (!form.prompt || !form.prompt.trim()) return alert('Prompt is empty');
    const name = prompt('Template name');
    if (!name) return;
    try {
      await saveTemplate({ name, prompt: form.prompt, category: form.category });
      alert('Template saved');
      loadTemplates();
    } catch (e) {
      alert('Failed to save template');
    }
  };

  const [templates, setTemplates] = useState([]);
  const loadTemplates = async () => {
    try {
      const res = await getTemplates();
      setTemplates(res.data || []);
    } catch (e) {
      setTemplates([]);
    }
  };

  useEffect(() => { loadTemplates(); }, []);

  const applyTemplate = (tpl) => {
    setForm({ prompt: tpl.prompt, category: tpl.category || 'general' });
  };

  return (
    <div>
      <h2 className="section-title">AI generator</h2>
      <p className="muted">Describe the content you want and let SynthoAI craft it for you.</p>

      <div className="card">
        <form onSubmit={handleSubmit}>
          <div className="input-group">
            <label htmlFor="category">Category</label>
            <select id="category" value={form.category} onChange={(e) => setForm({ ...form, category: e.target.value })}>
              <option value="general">General</option>
              <option value="marketing">Marketing</option>
              <option value="blog">Blog</option>
              <option value="product">Product</option>
            </select>
          </div>
          <Input label="Prompt" id="prompt" as="textarea" value={form.prompt} onChange={(e) => setForm({ ...form, prompt: e.target.value })} placeholder="Write a launch email for a new AI note-taking app..." />
          <div style={{ display: 'flex', gap: 8 }}>
            <Button type="submit" disabled={loading || streaming}>{loading || streaming ? 'Generating...' : 'Generate content'}</Button>
            <Button type="button" variant="secondary" onClick={handleSaveTemplate}>Save as template</Button>
          </div>
        </form>

        <div style={{ marginTop: 12 }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <h4 style={{ margin: 0 }}>Templates</h4>
            <Button type="button" variant="secondary" onClick={loadTemplates} className="btn-small">Refresh</Button>
          </div>
          <div className="template-list">
            {templates.length === 0 ? <div className="muted">No templates yet. Save one to reuse.</div> : templates.map((t) => (
              <div className="template-item" key={t._id}>
                <div style={{ flex: 1 }}>
                  <strong style={{ display: 'block' }}>{t.name}</strong>
                  <small className="muted">{t.category}</small>
                </div>
                <div style={{ display: 'flex', gap: 8 }}>
                  <button className="btn-icon" onClick={() => applyTemplate(t)} title="Apply template">
                    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg"><path d="M9 12l2 2 4-4" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/></svg>
                  </button>
                  <button className="btn-icon" onClick={async () => {
                    const newName = prompt('New template name', t.name);
                    const newPrompt = prompt('Template prompt', t.prompt);
                    if (!newName || !newPrompt) return;
                    try {
                      await (await import('../services/aiService')).updateTemplate(t._id, { name: newName, prompt: newPrompt, category: t.category });
                      alert('Template updated');
                      loadTemplates();
                    } catch (e) { alert('Update failed'); }
                  }} title="Edit template">
                    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg"><path d="M3 17.25V21h3.75L17.81 9.94l-3.75-3.75L3 17.25z" stroke="currentColor" strokeWidth="0"/></svg>
                  </button>
                  <button className="btn-icon" onClick={async () => {
                    if (!confirm('Delete this template?')) return;
                    try {
                      await (await import('../services/aiService')).deleteTemplate(t._id);
                      alert('Deleted');
                      loadTemplates();
                    } catch (e) { alert('Delete failed'); }
                  }} title="Delete template">
                    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg"><path d="M3 6h18" stroke="currentColor" strokeWidth="2" strokeLinecap="round"/><path d="M8 6v14a2 2 0 0 0 2 2h4a2 2 0 0 0 2-2V6" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/></svg>
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>

      {error ? <div className="card" style={{ marginTop: 16 }}><p>{error}</p></div> : null}
      {result ? (
        <div className="card" style={{ marginTop: 16 }}>
          <h3>Generated output</h3>
          <div style={{ minHeight: 120 }}>
            <p style={{ whiteSpace: 'pre-wrap' }}>{result}</p>
          </div>
          {streaming ? <small className="muted">Receiving...</small> : null}
        </div>
      ) : null}
    </div>
  );
}
