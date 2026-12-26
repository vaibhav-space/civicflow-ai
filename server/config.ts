export type DatabaseConfig = {
  connectionString: string;
  host: string;
  port: string;
  database: string;
};

export function resolveDatabaseConfig(env: NodeJS.ProcessEnv = process.env): DatabaseConfig {
  const supplied = env.DATABASE_URL?.trim();
  if (!supplied && env.NODE_ENV === 'production') {
    throw Error('DATABASE_URL is required in production. Set it in the app runtime environment.');
  }
  const connectionString = supplied || 'postgres://demo:demo@localhost:5432/varasat';
  let parsed: URL;
  try {
    parsed = new URL(connectionString);
    if (
      !['postgres:', 'postgresql:'].includes(parsed.protocol) ||
      !parsed.hostname ||
      parsed.pathname.length < 2
    ) {
      throw Error('Invalid database URL');
    }
  } catch {
    // Deliberately never log the input: it can contain the username and password.
    throw Error('DATABASE_URL must be a valid PostgreSQL connection URI.');
  }
  return {
    connectionString,
    host: parsed.hostname,
    port: parsed.port || '5432',
    database: parsed.pathname.slice(1),
  };
}
