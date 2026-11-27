import api from './api';

const authService = {
  register: async (payload) => {
    const { data } = await api.post('/auth/register', payload);
    return data.data;
  },

  login: async (payload) => {
    const { data } = await api.post('/auth/login', payload);
    return data.data;
  },

  logout: async () => {
    const { data } = await api.post('/auth/logout');
    return data;
  },

  refresh: async () => {
    const { data } = await api.post('/auth/refresh');
    return data.data;
  },

  getMe: async () => {
    const { data } = await api.get('/auth/me');
    return data.data;
  },

  forgotPassword: async (email) => {
    const { data } = await api.post('/auth/forgot-password', { email });
    return data;
  },

  resetPassword: async (payload) => {
    const { data } = await api.post('/auth/reset-password', payload);
    return data;
  },

  getInstitution: async () => {
    const { data } = await api.get('/institution', {
      params: { _t: Date.now() }
    });
    return data.data;
  }
};

export default authService;

