import { useEffect, useRef, useState } from 'react';
import Button from '../components/common/Button';
import Input from '../components/common/Input';
import {
  deleteMedia,
  generateMedia,
  getMediaAvailability,
  getMediaFile,
  getMediaLibrary,
} from '../services/mediaService';

const errorMessage = (error) => error.response?.data?.message || error.message || 'Media request failed.';

export default function MediaStudio() {
  const [mediaType, setMediaType] = useState('image');
  const [prompt, setPrompt] = useState('');
  const [aspectRatio, setAspectRatio] = useState('16:9');
  const [confirmedBilling, setConfirmedBilling] = useState(false);
  const [enabled, setEnabled] = useState(false);
  const [availabilityLoaded, setAvailabilityLoaded] = useState(false);
  const [items, setItems] = useState([]);
  const [selected, setSelected] = useState(null);
  const [previewUrl, setPreviewUrl] = useState('');
  const [loadingPreview, setLoadingPreview] = useState(false);
  const [loadingLibrary, setLoadingLibrary] = useState(true);
  const [generating, setGenerating] = useState(false);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const previewRequestId = useRef(0);

  useEffect(() => {
    getMediaAvailability()
      .then((response) => setEnabled(response.enabled))
      .catch((requestError) => setError(errorMessage(requestError)))
      .finally(() => setAvailabilityLoaded(true));
    refreshLibrary();
  }, []);

  useEffect(() => () => {
    if (previewUrl) URL.revokeObjectURL(previewUrl);
  }, [previewUrl]);

  const refreshLibrary = async () => {
    setLoadingLibrary(true);
    try {
      const response = await getMediaLibrary();
      setItems(response.data || []);
    } catch (requestError) {
      setError(errorMessage(requestError));
    } finally {
      setLoadingLibrary(false);
    }
  };

  const openMedia = async (media) => {
    const requestId = ++previewRequestId.current;
    setSelected(media);
    setPreviewUrl('');
    setLoadingPreview(true);
    setError('');

    try {
      const blob = await getMediaFile(media._id);
      if (requestId === previewRequestId.current) {
        setPreviewUrl(URL.createObjectURL(blob));
      }
    } catch (requestError) {
      if (requestId === previewRequestId.current) setError(errorMessage(requestError));
    } finally {
      if (requestId === previewRequestId.current) setLoadingPreview(false);
    }
  };

  const handleGenerate = async (event) => {
    event.preventDefault();
    setError('');
    setNotice('');
    setGenerating(true);

    try {
      const response = await generateMedia({
        type: mediaType,
        prompt: prompt.trim(),
        aspectRatio,
        confirmBilling: confirmedBilling,
      });
      await refreshLibrary();
      await openMedia(response.data);
      setNotice(`${mediaType === 'image' ? 'Image' : 'Video'} generated and saved to your media library.`);
    } catch (requestError) {
      setError(errorMessage(requestError));
    } finally {
      setGenerating(false);
    }
  };

  const handleDownload = async () => {
    if (!selected) return;
    setError('');

    try {
      const blob = await getMediaFile(selected._id, true);
      const url = URL.createObjectURL(blob);
      const extension = selected.type === 'video' ? 'mp4' : selected.mimeType.split('/')[1] || 'png';
      const link = document.createElement('a');
      link.href = url;
      link.download = `synthoai-${selected.type}-${selected._id}.${extension}`;
      document.body.appendChild(link);
      link.click();
      link.remove();
      URL.revokeObjectURL(url);
    } catch (requestError) {
      setError(errorMessage(requestError));
    }
  };

  const handleDelete = async () => {
    if (!selected || !window.confirm('Delete this generated media from your library?')) return;
    setError('');
    previewRequestId.current += 1;

    try {
      await deleteMedia(selected._id);
      setSelected(null);
      setPreviewUrl('');
      await refreshLibrary();
      setNotice('Media deleted.');
    } catch (requestError) {
      setError(errorMessage(requestError));
    }
  };

  const canGenerate = availabilityLoaded && enabled && confirmedBilling && prompt.trim().length > 0 && !generating;

  return (
    <section>
      <h2 className="section-title">Media Studio</h2>
      <p className="muted">Create images or short videos from a text prompt, then preview and download them.</p>

      <div className="card">
        <div style={{ display: 'flex', gap: 8, marginBottom: 16 }}>
          <Button type="button" variant={mediaType === 'image' ? 'primary' : 'secondary'} aria-pressed={mediaType === 'image'} onClick={() => setMediaType('image')}>
            Image
          </Button>
          <Button type="button" variant={mediaType === 'video' ? 'primary' : 'secondary'} aria-pressed={mediaType === 'video'} onClick={() => setMediaType('video')}>
            Video
          </Button>
        </div>

        <form onSubmit={handleGenerate}>
          <Input
            label="Describe what to create"
            id="media-prompt"
            as="textarea"
            required
            maxLength={2000}
            value={prompt}
            onChange={(event) => setPrompt(event.target.value)}
            placeholder={mediaType === 'image'
              ? 'A cozy coffee shop at sunrise, warm colors, editorial photography...'
              : 'A cinematic 9:16 shot of a paper boat floating in a rain puddle...'}
          />
          {mediaType === 'image' && (
            <div className="input-group">
              <label htmlFor="media-image-aspect-ratio">Image shape</label>
              <select id="media-image-aspect-ratio" value={aspectRatio} onChange={(event) => setAspectRatio(event.target.value)}>
                <option value="1:1">Square (1:1)</option>
                <option value="16:9">Landscape (16:9)</option>
                <option value="9:16">Portrait (9:16)</option>
                <option value="4:3">Standard (4:3)</option>
                <option value="3:4">Portrait (3:4)</option>
              </select>
            </div>
          )}
          {mediaType === 'video' && (
            <div className="input-group">
              <label htmlFor="media-aspect-ratio">Video shape</label>
              <select id="media-aspect-ratio" value={aspectRatio} onChange={(event) => setAspectRatio(event.target.value)}>
                <option value="16:9">Landscape (16:9)</option>
                <option value="9:16">Portrait (9:16)</option>
              </select>
            </div>
          )}

          <label style={{ display: 'flex', alignItems: 'flex-start', gap: 10, margin: '16px 0' }}>
            <input
              type="checkbox"
              checked={confirmedBilling}
              onChange={(event) => setConfirmedBilling(event.target.checked)}
            />
            <span>I understand Google API usage may be limited or may incur charges.</span>
          </label>

          {!availabilityLoaded ? <p className="muted" role="status">Checking media API availability...</p> : null}
          {availabilityLoaded && !enabled ? (
            <p className="muted" role="status">
              Media generation is off by default. After checking Google API access and billing, enable
              <code> ENABLE_BILLABLE_MEDIA_GENERATION=true </code>
              in the backend environment and restart the backend.
            </p>
          ) : null}
          {mediaType === 'video' ? <p className="muted">Video generation can take longer than text or image generation.</p> : null}

          <Button type="submit" disabled={!canGenerate}>
            {generating ? 'Generating...' : `Generate ${mediaType}`}
          </Button>
        </form>

        {error ? <p className="auth-error" role="alert" style={{ marginTop: 16 }}>{error}</p> : null}
        {notice ? <p className="settings-success" role="status" style={{ marginTop: 16 }}>{notice}</p> : null}
      </div>

      {selected && (
        <div className="card" style={{ marginTop: 16 }}>
          <h3>{selected.type === 'image' ? 'Generated image' : 'Generated video'}</h3>
          <p className="muted">{selected.prompt}</p>
          {loadingPreview ? <p role="status">Loading preview...</p> : null}
          {previewUrl && selected.type === 'image' ? (
            <img src={previewUrl} alt={selected.prompt} style={{ display: 'block', maxWidth: '100%', maxHeight: 640, borderRadius: 12 }} />
          ) : null}
          {previewUrl && selected.type === 'video' ? (
            <video src={previewUrl} controls playsInline style={{ display: 'block', width: '100%', maxHeight: 640, borderRadius: 12 }} />
          ) : null}
          <div style={{ display: 'flex', gap: 8, marginTop: 16 }}>
            <Button type="button" onClick={handleDownload}>Download</Button>
            <Button type="button" variant="secondary" onClick={handleDelete}>Delete</Button>
          </div>
        </div>
      )}

      <div className="card" style={{ marginTop: 16 }}>
        <h3>Your media library</h3>
        {loadingLibrary ? <p className="muted" role="status">Loading saved media...</p> : null}
        {!loadingLibrary && items.length === 0 ? <p className="muted">Generated media will appear here.</p> : null}
        <div style={{ display: 'grid', gap: 8 }}>
          {items.map((item) => (
            <button
              key={item._id}
              type="button"
              className="card"
              onClick={() => openMedia(item)}
              style={{ display: 'flex', justifyContent: 'space-between', gap: 12, textAlign: 'left', color: 'inherit', cursor: 'pointer' }}
            >
              <span>
                <strong>{item.type === 'image' ? 'Image' : 'Video'}</strong>
                <span className="muted" style={{ display: 'block' }}>{item.prompt}</span>
              </span>
              <small className="muted">{new Date(item.createdAt).toLocaleString()}</small>
            </button>
          ))}
        </div>
      </div>
    </section>
  );
}
