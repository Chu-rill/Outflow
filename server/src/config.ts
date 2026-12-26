import 'dotenv/config';

function required(name: string, minLength = 1) {
  const value = process.env[name] ?? '';
  if (value.length < minLength) throw new Error(`${name} must be set and at least ${minLength} characters long. See .env.example.`);
  return value;
}

export const config = {
  databaseUrl: required('DATABASE_URL'),
  appPassword: required('APP_PASSWORD', 12),
  sessionSecret: required('SESSION_SECRET', 32),
  ingestToken: required('INGEST_TOKEN', 32),
  timeZone: process.env.APP_TIME_ZONE ?? 'America/Toronto',
  port: Number(process.env.PORT ?? 3000),
  secureCookie: process.env.NODE_ENV === 'production',
};
