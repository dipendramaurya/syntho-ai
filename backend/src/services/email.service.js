import nodemailer from 'nodemailer';

const getTransport = () => {
  const { SMTP_HOST, SMTP_PORT, SMTP_USER, SMTP_PASSWORD } = process.env;
  if (!SMTP_HOST || !SMTP_PORT || !SMTP_USER || !SMTP_PASSWORD) {
    throw new Error('Email delivery is not configured. Set SMTP_HOST, SMTP_PORT, SMTP_USER, and SMTP_PASSWORD.');
  }

  return nodemailer.createTransport({
    host: SMTP_HOST,
    port: Number(SMTP_PORT),
    secure: Number(SMTP_PORT) === 465,
    auth: { user: SMTP_USER, pass: SMTP_PASSWORD },
  });
};

const sendEmail = async ({ to, subject, text, html }) => {
  const transport = getTransport();
  return transport.sendMail({
    from: process.env.EMAIL_FROM || process.env.SMTP_USER,
    to,
    subject,
    text,
    html,
  });
};

export const sendPasswordResetEmail = async (email, resetUrl) => sendEmail({
  to: email,
  subject: 'Reset your SynthoAI password',
  text: `Use this link within 30 minutes to reset your SynthoAI password: ${resetUrl}`,
  html: `<p>Use this link within 30 minutes to reset your SynthoAI password:</p><p><a href="${resetUrl}">Reset password</a></p>`,
});

export const sendTeamInvitationEmail = async (email, teamName, inviteUrl) => sendEmail({
  to: email,
  subject: `Invitation to join ${teamName} on SynthoAI`,
  text: `You have been invited to join ${teamName} on SynthoAI. Sign in or create an account with this email, then accept the invitation: ${inviteUrl}`,
  html: `<p>You have been invited to join <strong>${teamName}</strong> on SynthoAI.</p><p>Sign in or create an account with this email, then <a href="${inviteUrl}">accept the invitation</a>.</p>`,
});
