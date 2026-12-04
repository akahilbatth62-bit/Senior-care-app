/**
 * Every backend endpoint the React app uses, in one file.
 * Pages call e.g. `healthApi.todayDoses(seniorId, date)` and never build URLs themselves.
 */
import { api } from './client';

const qs = (params) => {
  const clean = Object.entries(params).filter(([, v]) => v !== undefined && v !== '' && v !== null);
  return clean.length ? `?${new URLSearchParams(clean)}` : '';
};

export const authApi = {
  register: (data) => api.post('/auth/register', data, { auth: false }),
  login: (data) => api.post('/auth/login', data, { auth: false }),
  me: () => api.get('/auth/me'),
  logout: () => api.post('/auth/logout'),
};

export const usersApi = {
  updateMe: (data) => api.put('/users/me', data),
  getPublic: (id) => api.get(`/users/${id}`),
};

export const caregiversApi = {
  search: (params) => api.get(`/caregivers${qs(params)}`, { auth: false }),
  top: () => api.get('/caregivers/top', { auth: false }),
  get: (id) => api.get(`/caregivers/${id}`, { auth: false }),
};

const h = (seniorId) => `/health/${seniorId}`;
export const healthApi = {
  medications: (sid) => api.get(`${h(sid)}/medications`),
  todayDoses: (sid, date) => api.get(`${h(sid)}/medications/today${qs({ date })}`),
  createMedication: (sid, data) => api.post(`${h(sid)}/medications`, data),
  updateMedication: (sid, id, data) => api.put(`${h(sid)}/medications/${id}`, data),
  deleteMedication: (sid, id) => api.del(`${h(sid)}/medications/${id}`),
  markDose: (sid, id, dose) => api.post(`${h(sid)}/medications/${id}/doses`, dose),
  unmarkDose: (sid, id, dose) => api.del(`${h(sid)}/medications/${id}/doses`, dose),
  appointments: (sid, upcoming) => api.get(`${h(sid)}/appointments${qs({ upcoming })}`),
  createAppointment: (sid, data) => api.post(`${h(sid)}/appointments`, data),
  deleteAppointment: (sid, id) => api.del(`${h(sid)}/appointments/${id}`),
  vitals: (sid) => api.get(`${h(sid)}/vitals`),
  createVital: (sid, data) => api.post(`${h(sid)}/vitals`, data),
  deleteVital: (sid, id) => api.del(`${h(sid)}/vitals/${id}`),
};

export const careTeamApi = {
  list: () => api.get('/care-team'),
  grant: (caregiverId) => api.post('/care-team', { caregiverId }),
  revoke: (caregiverId) => api.del(`/care-team/${caregiverId}`),
  mySeniors: () => api.get('/care-team/my-seniors'),
};

export const bookingsApi = {
  list: (scope) => api.get(`/bookings${qs({ scope })}`),
  create: (data) => api.post('/bookings', data),
  setStatus: (id, status) => api.patch(`/bookings/${id}/status`, { status }),
};

export const helpRequestsApi = {
  list: (params = {}) => api.get(`/help-requests${qs(params)}`),
  get: (id) => api.get(`/help-requests/${id}`),
  create: (data) => api.post('/help-requests', data),
  close: (id) => api.patch(`/help-requests/${id}/close`),
  propose: (id, data) => api.post(`/help-requests/${id}/proposals`, data),
  decide: (id, proposalId, status) =>
    api.patch(`/help-requests/${id}/proposals/${proposalId}`, { status }),
};

export const reviewsApi = {
  create: (data) => api.post('/reviews', data),
};

export const reportsApi = {
  create: (data) => api.post('/reports', data),
  list: (status) => api.get(`/reports${qs({ status })}`),
  setStatus: (id, status) => api.patch(`/reports/${id}`, { status }),
};

export const adminApi = {
  stats: () => api.get('/admin/stats'),
};
