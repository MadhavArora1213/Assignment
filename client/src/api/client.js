import axios from 'axios';

const API_URL = import.meta.env.VITE_API_URL ?? 'http://localhost:5000';

/**
 * Single axios instance for the whole app.
 *  · attaches the Bearer token from storage
 *  · unwraps the API envelope (`{ success, data }` → data)
 *  · normalises errors to { status, code, message, fieldErrors }
 *  · signs out when the token is rejected
 */
const client = axios.create({
  baseURL: `${API_URL}/api`,
  timeout: 15000,
});

client.interceptors.request.use((config) => {
  const token = localStorage.getItem('ocai_token');
  if (token) config.headers.Authorization = `Bearer ${token}`;
  return config;
});

export class ApiRequestError extends Error {
  constructor({ status, code, message, fieldErrors }) {
    super(message);
    this.name = 'ApiRequestError';
    this.status = status;
    this.code = code;
    this.fieldErrors = fieldErrors ?? null;
  }
}

client.interceptors.response.use(
  (response) => response.data,
  (error) => {
    const payload = error.response?.body ?? error.response?.data;
    const err =
      payload && typeof payload === 'object' && payload.error
        ? new ApiRequestError({
            status: error.response.status,
            code: payload.error.code ?? 'REQUEST_FAILED',
            message: payload.error.message ?? 'The request could not be completed.',
            fieldErrors: payload.error.fieldErrors,
          })
        : new ApiRequestError({
            status: error.response?.status ?? 0,
            code: 'NETWORK_ERROR',
            message:
              error.code === 'ERR_NETWORK'
                ? 'Cannot reach the OCAI server. Is the API running?'
                : 'The request could not be completed. Try again.',
            fieldErrors: undefined,
          });

    if (err.status === 401 && localStorage.getItem('ocai_token')) {
      // Token rejected — clear the stale session. The auth context picks
      // this up on the next hydrate.
      localStorage.removeItem('ocai_token');
      window.dispatchEvent(new CustomEvent('ocai:unauthorized'));
    }

    return Promise.reject(err);
  },
);

export default client;
