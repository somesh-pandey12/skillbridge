import axios from 'axios';

const api = axios.create({
  baseURL: (import.meta.env.VITE_API_URL || 'http://localhost:5000/api')
    .trim()
    .replace(/\/+$/, '')
    .replace(/(?:\/api)?$/, '/api'),
});

api.interceptors.request.use((config) => {
  const token = localStorage.getItem('token');
  if (token) config.headers.Authorization = `Bearer ${token}`;
  return config;
});

export default api;
api.interceptors.response.use(
  (response) => response,
  (error) => {
    if (
      error.response?.status === 401 &&
      localStorage.getItem('token') &&
      error.config.headers.Authorization ===
        'Bearer ' + localStorage.getItem('token')
    ) {
      localStorage.removeItem('token');
      window.location.replace('/?expired=1');
    }
    return Promise.reject(error);
  },
);
