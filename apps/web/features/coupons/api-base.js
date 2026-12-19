export const API_BASE_URL = (
  typeof window === 'undefined'
    ? process.env.API_SERVER_URL || 'http://localhost:5000/api/v1'
    : process.env.NEXT_PUBLIC_API_URL || '/api/v1'
).replace(/\/+$/, '');
