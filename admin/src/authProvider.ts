import { AuthProvider } from 'react-admin';

const API_URL = '/api';

const authProvider: AuthProvider = {
  login: async ({ username, password }) => {
    const response = await fetch(`${API_URL}/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: username, password }),
    });

    if (!response.ok) {
      const err = await response.json().catch(() => ({ error: 'Login failed' }));
      throw new Error(err.error || 'Login failed');
    }

    const { token, user } = await response.json();
    localStorage.setItem('sv_admin_token', token);
    localStorage.setItem('sv_admin_user', JSON.stringify(user));
  },

  logout: () => {
    localStorage.removeItem('sv_admin_token');
    localStorage.removeItem('sv_admin_user');
    return Promise.resolve();
  },

  checkAuth: () => {
    return localStorage.getItem('sv_admin_token') ? Promise.resolve() : Promise.reject();
  },

  checkError: (error: any) => {
    const status = error?.status || error?.response?.status;
    if (status === 401 || status === 403) {
      localStorage.removeItem('sv_admin_token');
      localStorage.removeItem('sv_admin_user');
      return Promise.reject();
    }
    return Promise.resolve();
  },

  getIdentity: () => {
    try {
      const user = JSON.parse(localStorage.getItem('sv_admin_user') || '{}');
      return Promise.resolve({
        id: user.id || 'admin',
        fullName: user.displayName || user.email || 'Admin',
        avatar: user.avatarUrl,
      });
    } catch {
      return Promise.reject();
    }
  },

  getPermissions: () => Promise.resolve('admin'),
};

export default authProvider;
