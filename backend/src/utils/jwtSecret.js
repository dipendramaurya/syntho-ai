const DEVELOPMENT_JWT_SECRET = 'dev_jwt_secret_change_me';

export const getJwtSecret = () => {
  const secret = process.env.JWT_SECRET;
  if (secret) return secret;

  if (process.env.NODE_ENV === 'production') {
    throw new Error('JWT_SECRET must be set in production');
  }

  return DEVELOPMENT_JWT_SECRET;
};
