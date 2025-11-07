import axios from 'axios';
import { API_BASE_URL } from '../constants/config';

const api = axios.create({
  baseURL: API_BASE_URL,
  headers: {
    'Content-Type': 'application/json',
  },
});

// Interceptor para agregar el rol del usuario (temporal)
api.interceptors.request.use((config) => {
  // Intentar obtener el rol de localStorage primero
  let userRole = localStorage.getItem('userRole');
  
  // Si no está en localStorage, intentar obtenerlo del objeto user
  if (!userRole) {
    try {
      const userData = localStorage.getItem('user');
      if (userData) {
        const user = JSON.parse(userData);
        userRole = user.rol;
        if (userRole) {
          localStorage.setItem('userRole', userRole);
        }
      }
    } catch (error) {
      console.error('Error al obtener rol del usuario:', error);
    }
  }
  
  if (userRole) {
    config.headers = config.headers ?? {};
    config.headers['x-user-rol'] = userRole;
  }
  
  return config;
});

// Interceptor para manejar errores
api.interceptors.response.use(
  (response) => response,
  (error) => {
    // Solo redirigir a login si realmente no hay usuario en localStorage
    // Esto evita redirecciones innecesarias cuando las rutas no requieren autenticación
    if (error.response?.status === 401) {
      const userData = localStorage.getItem('user');
      if (!userData) {
        // Solo redirigir si realmente no hay usuario autenticado
        localStorage.removeItem('user');
        localStorage.removeItem('userRole');
        window.location.href = '/login';
      }
    }
    return Promise.reject(error);
  }
);

export default api;

