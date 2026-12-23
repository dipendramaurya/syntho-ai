import { useEffect, useState } from 'react';
import { Download, History, Save } from 'lucide-react';
import {
  exportGeneration,
  listGenerationVersions,
  restoreGenerationVersion,
  saveGenerationVersion,
} from '../../services/versionService';

export default function GenerationTools({ generation, onContentChanged }) {
  const [versions, setVersions] = useState([]);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [busy, setBusy] = useState(false);

  const loadVersions = async () => {
    try {
      setVersions(await listGenerationVersions(generation._id));
      setError('');
    } catch (requestError) {
      setError(requestError.response?.data?.message || 'Unable to load output versions.');
    }
  };

  useEffect(() => {
    loadVersions();
  }, [generation._id]);

  const saveVersion = async () => {
    const label = window.prompt('Name this version (optional)', '');
    if (label === null) return;
    setBusy(true);
    setError('');
    try {
      await saveGenerationVersion(generation._id, label);
      setNotice('Output version saved.');
      await loadVersions();
    } catch (requestError) {
      setError(requestError.response?.data?.message || 'Unable to save this version.');
    } finally {
      setBusy(false);
    }
  };

  const restoreVersion = async (version) => {
    if (!window.confirm(`Restore version ${version.version}${version.label ? ` (${version.label})` : ''}? The current output will also be saved as a version.`)) return;
    setBusy(true);
    setError('');
    try {
      const result = await restoreGenerationVersion(generation._id, version._id);
      onContentChanged(result.content);
      setNotice(`Version ${version.version} restored.`);
      await loadVersions();
    } catch (requestError) {
      setError(requestError.response?.data?.message || 'Unable to restore this version.');
    } finally {
      setBusy(false);
    }
  };

  const download = async (format) => {
    try {
      const blob = await exportGeneration(generation._id, format);
      const url = URL.createObjectURL(blob);
      const anchor = document.createElement('a');
      anchor.href = url;
      anchor.download = `synthoai-${generation._id}.${format}`;
      anchor.click();
      URL.revokeObjectURL(url);
    } catch (requestError) {
      setError(requestError.response?.data?.message || 'Unable to export this output.');
    }
  };

  return (
    <div className="generation-tools">
      <div className="generation-tools-actions">
        <button type="button" className="btn btn-secondary btn-small" onClick={saveVersion} disabled={busy}>
          <Save size={15} /> Save version
        </button>
        {['md', 'docx', 'pdf'].map((format) => (
          <button type="button" className="btn-icon" key={format} onClick={() => download(format)} title={`Download ${format.toUpperCase()}`}>
            <Download size={15} /><span>{format.toUpperCase()}</span>
          </button>
        ))}
      </div>
      {versions.length > 0 && (
        <details className="generation-version-list">
          <summary><History size={15} /> Saved versions ({versions.length})</summary>
          {versions.map((version) => (
            <div className="generation-version-row" key={version._id}>
              <span>
                v{version.version}{version.label ? ` · ${version.label}` : ''}
                <small>{new Date(version.createdAt).toLocaleString()}</small>
              </span>
              <button type="button" className="btn-icon" onClick={() => restoreVersion(version)} disabled={busy}>Restore</button>
            </div>
          ))}
        </details>
      )}
      {error && <p className="auth-error" role="alert">{error}</p>}
      {notice && <p className="settings-success" role="status">{notice}</p>}
    </div>
  );
}
