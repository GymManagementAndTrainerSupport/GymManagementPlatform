// Switch for clearly-labelled development sample data, used while backend endpoints are missing.
// Defaults to ON in `next dev` and OFF in production builds. Override with USE_MOCK_DATA=true|false.
// Server-only: read it in server components and data functions, never in client code.
export function isMockDataEnabled(): boolean {
  const flag = process.env.USE_MOCK_DATA;
  if (flag === 'true') return true;
  if (flag === 'false') return false;
  return process.env.NODE_ENV === 'development';
}
