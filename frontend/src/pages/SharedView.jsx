import { useEffect, useState } from 'react';
import { useParams } from 'react-router-dom';
import { getSharedGeneration } from '../services/aiService';

export default function SharedView() {
  const { shareId } = useParams();
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const load = async () => {
      try {
        const res = await getSharedGeneration(shareId);
        setData(res.data);
      } catch (e) {
        setData(null);
      } finally {
        setLoading(false);
      }
    };
    load();
  }, [shareId]);

  if (loading) return <div className="card">Loading...</div>;
  if (!data) return <div className="card">Shared content not found.</div>;

  return (
    <div>
      <h2 className="section-title">Shared Generation</h2>
      <div className="card">
        <div style={{ display: 'flex', justifyContent: 'space-between' }}>
          <h3>{data.category || 'General'}</h3>
          <small className="muted">{new Date(data.createdAt).toLocaleString()}</small>
        </div>
        <p style={{ marginTop: 8 }}><strong>Prompt:</strong> {data.prompt}</p>
        <p style={{ whiteSpace: 'pre-wrap', marginTop: 8 }}>{data.content}</p>
      </div>
    </div>
  );
}
