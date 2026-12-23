import { useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import Button from '../components/common/Button';
import Input from '../components/common/Input';
import { useAuth } from '../context/AuthContext';
import { getGenerationHistory } from '../services/aiService';
import {
  acceptTeamInvitation,
  createTeam,
  getTeamGenerations,
  inviteTeamMember,
  listTeams,
  shareGenerationWithTeam,
} from '../services/teamService';

export default function TeamWorkspace() {
  const { user } = useAuth();
  const [searchParams, setSearchParams] = useSearchParams();
  const invitationToken = searchParams.get('token');
  const [teams, setTeams] = useState([]);
  const [name, setName] = useState('');
  const [emailByTeam, setEmailByTeam] = useState({});
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [loading, setLoading] = useState(false);
  const [history, setHistory] = useState([]);
  const [teamGenerations, setTeamGenerations] = useState({});
  const [selectedGeneration, setSelectedGeneration] = useState({});

  const refresh = async () => setTeams(await listTeams());

  useEffect(() => {
    refresh().catch((requestError) => setError(requestError.response?.data?.message || 'Unable to load teams.'));
    getGenerationHistory({ limit: 50 })
      .then((response) => setHistory(response.data || []))
      .catch((requestError) => setError(requestError.response?.data?.message || 'Unable to load your generations.'));
  }, []);

  const loadTeamGenerations = async (teamId) => {
    try {
      const generations = await getTeamGenerations(teamId);
      setTeamGenerations((current) => ({ ...current, [teamId]: generations }));
    } catch (requestError) {
      setError(requestError.response?.data?.message || 'Unable to load shared team generations.');
    }
  };

  useEffect(() => {
    if (!invitationToken) return;
    let active = true;
    acceptTeamInvitation(invitationToken)
      .then(async (response) => {
        if (!active) return;
        setNotice(response.message);
        setSearchParams({}, { replace: true });
        await refresh();
      })
      .catch((requestError) => {
        if (active) setError(requestError.response?.data?.message || 'Unable to accept this invitation.');
      });
    return () => {
      active = false;
    };
  }, [invitationToken, setSearchParams]);

  const handleCreate = async (event) => {
    event.preventDefault();
    setLoading(true);
    setError('');
    try {
      await createTeam(name.trim());
      setName('');
      setNotice('Team created.');
      await refresh();
    } catch (requestError) {
      setError(requestError.response?.data?.message || 'Unable to create team.');
    } finally {
      setLoading(false);
    }
  };

  const handleInvite = async (event, teamId) => {
    event.preventDefault();
    const email = emailByTeam[teamId]?.trim();
    if (!email) return;
    setLoading(true);
    setError('');
    try {
      const response = await inviteTeamMember(teamId, email);
      setNotice(response.message || 'Invitation sent.');
      setEmailByTeam((current) => ({ ...current, [teamId]: '' }));
    } catch (requestError) {
      setError(requestError.response?.data?.message || 'Unable to send team invitation.');
    } finally {
      setLoading(false);
    }
  };

  const handleShare = async (teamId) => {
    const generationId = selectedGeneration[teamId];
    if (!generationId) return;
    setError('');
    try {
      await shareGenerationWithTeam(teamId, generationId);
      setNotice('Generation shared with your team.');
      await loadTeamGenerations(teamId);
    } catch (requestError) {
      setError(requestError.response?.data?.message || 'Unable to share generation with team.');
    }
  };

  return (
    <section className="workspace-page">
      <header className="favorites-header">
        <div>
          <span className="favorites-eyebrow">COLLABORATION</span>
          <h2 className="section-title">Team workspace</h2>
          <p className="muted">Create teams and invite people to collaborate in your workspace.</p>
        </div>
      </header>
      {error && <div className="favorites-message favorites-message-error" role="alert">{error}</div>}
      {notice && <div className="favorites-message" role="status">{notice}</div>}
      <form className="card workspace-create" onSubmit={handleCreate}>
        <h3>Create a team</h3>
        <Input label="Team name" id="team-name" minLength={2} maxLength={60} required value={name} onChange={(event) => setName(event.target.value)} />
        <Button type="submit" disabled={loading}>{loading ? 'Working...' : 'Create team'}</Button>
      </form>
      {teams.length === 0 ? (
        <div className="card"><p className="muted">Your teams will appear here.</p></div>
      ) : (
        <div className="workspace-team-list">
          {teams.map((team) => (
            <article className="card workspace-team" key={team._id}>
              <h3>{team.name}</h3>
              <p className="muted">Owner: {team.owner?.username || team.owner?.email}</p>
              <h4>Members</h4>
              <ul>
                {team.members.map((member) => <li key={member._id}>{member.username} <span className="muted">({member.email})</span></li>)}
              </ul>
              {String(team.owner?._id) === String(user?._id) && (
                <form className="workspace-invite" onSubmit={(event) => handleInvite(event, team._id)}>
                  <Input
                    label="Invite by email"
                    id={`invite-${team._id}`}
                    type="email"
                    required
                    value={emailByTeam[team._id] || ''}
                    onChange={(event) => setEmailByTeam((current) => ({ ...current, [team._id]: event.target.value }))}
                  />
                  <Button type="submit" disabled={loading}>{loading ? 'Sending...' : 'Send invite'}</Button>
                </form>
              )}
              <div className="workspace-team-sharing">
                <h4>Shared generations</h4>
                <div className="workspace-invite">
                  <select
                    aria-label={`Choose a generation to share with ${team.name}`}
                    value={selectedGeneration[team._id] || ''}
                    onChange={(event) => setSelectedGeneration((current) => ({ ...current, [team._id]: event.target.value }))}
                  >
                    <option value="">Choose one of your outputs</option>
                    {history.map((generation) => (
                      <option value={generation._id} key={generation._id}>
                        {generation.category}: {generation.prompt.slice(0, 60)}
                      </option>
                    ))}
                  </select>
                  <Button type="button" disabled={!selectedGeneration[team._id]} onClick={() => handleShare(team._id)}>Share output</Button>
                  <Button type="button" variant="secondary" onClick={() => loadTeamGenerations(team._id)}>Refresh</Button>
                </div>
                {(teamGenerations[team._id] || []).map((generation) => (
                  <div className="list-item" key={generation._id}>
                    <strong>{generation.category} · {generation.userId?.username || 'Team member'}</strong>
                    <p>{generation.prompt}</p>
                    <p className="favorite-content">{generation.content}</p>
                  </div>
                ))}
              </div>
            </article>
          ))}
        </div>
      )}
    </section>
  );
}
