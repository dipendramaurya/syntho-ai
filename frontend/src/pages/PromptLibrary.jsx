import { useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Search, Tag } from 'lucide-react';
import Button from '../components/common/Button';
import Input from '../components/common/Input';
import { deleteTemplate, getTemplates, saveTemplate, updateTemplate } from '../services/aiService';

export default function PromptLibrary() {
  const navigate = useNavigate();
  const [templates, setTemplates] = useState([]);
  const [search, setSearch] = useState('');
  const [folder, setFolder] = useState('all');
  const [tag, setTag] = useState('all');
  const [form, setForm] = useState({ name: '', prompt: '', category: 'general', folder: 'My prompts', tags: '' });
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');

  const loadTemplates = async () => {
    try {
      const response = await getTemplates({
        q: search,
        folder: folder === 'all' ? undefined : folder,
        tag: tag === 'all' ? undefined : tag,
      });
      setTemplates(response.data || []);
      setError('');
    } catch (requestError) {
      setError(requestError.response?.data?.message || 'Unable to load saved prompts.');
    }
  };

  useEffect(() => {
    loadTemplates();
  }, [search, folder, tag]);

  const folders = useMemo(() => ['all', ...new Set(templates.map((template) => template.folder || 'My prompts'))], [templates]);
  const tags = useMemo(() => ['all', ...new Set(templates.flatMap((template) => template.tags || []))], [templates]);

  const save = async (event) => {
    event.preventDefault();
    setError('');
    try {
      await saveTemplate({
        ...form,
        tags: form.tags.split(',').map((tag) => tag.trim()).filter(Boolean),
      });
      setForm({ name: '', prompt: '', category: 'general', folder: 'My prompts', tags: '' });
      setNotice('Prompt saved to your library.');
      await loadTemplates();
    } catch (requestError) {
      setError(requestError.response?.data?.message || 'Unable to save this prompt.');
    }
  };

  const moveTemplate = async (template) => {
    const nextFolder = window.prompt('Move prompt to folder', template.folder || 'My prompts');
    if (nextFolder === null) return;
    const tagsInput = window.prompt('Comma-separated tags', (template.tags || []).join(', '));
    if (tagsInput === null) return;
    try {
      await updateTemplate(template._id, {
        folder: nextFolder,
        tags: tagsInput.split(',').map((tag) => tag.trim()).filter(Boolean),
      });
      setNotice('Prompt folder and tags updated.');
      await loadTemplates();
    } catch (requestError) {
      setError(requestError.response?.data?.message || 'Unable to update this prompt.');
    }
  };

  const remove = async (id) => {
    try {
      await deleteTemplate(id);
      setTemplates((current) => current.filter((template) => template._id !== id));
      setNotice('Prompt deleted.');
    } catch (requestError) {
      setError(requestError.response?.data?.message || 'Unable to delete this prompt.');
    }
  };

  return (
    <section className="workspace-page">
      <header className="favorites-header">
        <div>
          <span className="favorites-eyebrow"><Tag size={15} /> PROMPT LIBRARY</span>
          <h2 className="section-title">Saved prompts</h2>
          <p className="muted">Organize prompts into folders, tag them, and reuse them in your workflows.</p>
        </div>
      </header>
      {error && <div className="favorites-message favorites-message-error" role="alert">{error}</div>}
      {notice && <div className="favorites-message" role="status">{notice}</div>}
      <form className="card workspace-create" onSubmit={save}>
        <h3>Save a prompt</h3>
        <Input label="Name" id="prompt-name" required maxLength={80} value={form.name} onChange={(event) => setForm({ ...form, name: event.target.value })} />
        <Input label="Prompt" id="prompt-body" as="textarea" required value={form.prompt} onChange={(event) => setForm({ ...form, prompt: event.target.value })} />
        <div className="form-row">
          <Input label="Folder" id="prompt-folder" maxLength={60} value={form.folder} onChange={(event) => setForm({ ...form, folder: event.target.value })} />
          <Input label="Tags (comma-separated)" id="prompt-tags" placeholder="launch, email, product" value={form.tags} onChange={(event) => setForm({ ...form, tags: event.target.value })} />
        </div>
        <Button type="submit">Save prompt</Button>
      </form>
      <div className="workspace-toolbar">
        <label className="favorites-search"><Search size={17} /><input value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Search prompts..." aria-label="Search prompts" /></label>
        <select value={folder} onChange={(event) => setFolder(event.target.value)} aria-label="Filter prompt folder">
          {folders.map((option) => <option value={option} key={option}>{option === 'all' ? 'All folders' : option}</option>)}
        </select>
        <select value={tag} onChange={(event) => setTag(event.target.value)} aria-label="Filter prompt tag">
          {tags.map((option) => <option value={option} key={option}>{option === 'all' ? 'All tags' : `#${option}`}</option>)}
        </select>
      </div>
      <div className="workspace-team-list">
        {templates.map((template) => (
          <article className="card workspace-team" key={template._id}>
            <div className="workspace-template-heading"><h3>{template.name}</h3><span className="favorite-category">{template.folder || 'My prompts'}</span></div>
            <p className="muted">{template.category}</p>
            <p className="workspace-template-prompt">{template.prompt}</p>
            <div className="workspace-tags">{(template.tags || []).map((tag) => <span key={tag}>#{tag}</span>)}</div>
            <div className="workspace-template-actions">
              <Button
                type="button"
                onClick={() => navigate('/generator', { state: { prompt: template.prompt, category: template.category } })}
              >
                Use prompt
              </Button>
              <Button type="button" variant="secondary" onClick={() => moveTemplate(template)}>Edit folder & tags</Button>
              <button type="button" className="btn btn-secondary" onClick={() => remove(template._id)}>Delete</button>
            </div>
          </article>
        ))}
        {templates.length === 0 && <div className="card"><p className="muted">No prompts match this search and folder.</p></div>}
      </div>
    </section>
  );
}
