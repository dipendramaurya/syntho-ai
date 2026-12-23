# Backend

Node.js + Express API service for SynthoAI.

This folder contains server code, configuration, and API routes.

## Authenticated features

- `POST /api/auth/register` creates an account after validating username, email, and an 8-128 character password. `POST /api/auth/login` accepts email and password.
- `PUT /api/users/profile` updates username and avatar. A password change requires both `currentPassword` and `newPassword`.
- `GET /api/ai/history` supports `page`, `limit` (up to 50), `q` (prompt/content search), and `category`.
- `GET /api/analytics/usage` returns all-time usage plus daily and category breakdowns for the last 30 days.

All endpoints other than registration and login require `Authorization: Bearer <token>`.

### Optional email delivery

Password reset and team invitation emails require SMTP configuration in `backend/.env`: `SMTP_HOST`, `SMTP_PORT`, `SMTP_USER`, `SMTP_PASSWORD`, and optionally `EMAIL_FROM`. Set `PUBLIC_FRONTEND_URL` to the browser-reachable frontend address used in email links. Password reset links expire after 30 minutes; team invitations expire after 7 days.

### Collaboration and exports

- Team owners can invite members at `POST /api/teams/:id/members`; the invitee must sign in with the invited email and accept at `POST /api/teams/invitations/accept`.
- Members can share their own generations with a team using `/api/teams/:id/generations/:generationId/share`; team members can read the team's shared feed.
- Saved templates support `folder`, `tags`, and query filters.
- A generation's saved versions are available at `/api/ai/:generationId/versions`; restore uses `/api/ai/:generationId/versions/:versionId/restore`.
- A generation can be downloaded as PDF, DOCX, or Markdown at `/api/ai/:generationId/export/:format`.
- Payment attempts and PDF receipts are available under `/api/payments/transactions`.

### Image and video generation

- The authenticated Media Studio API generates images with `gemini-nano-banana-3` and videos with `gemini-omni-1.2-flash`, then stores outputs in `backend/storage/generated-media/` for the owning user's library, preview, download, and deletion.
- Generation is disabled by default. Set `ENABLE_BILLABLE_MEDIA_GENERATION=true` only after confirming Google API access and billing; each generation request also requires an explicit confirmation from the user. The API key is used only by the backend.
- Local media storage is suitable for development. Production deployments need a persistent private volume or a private object-storage adapter.
