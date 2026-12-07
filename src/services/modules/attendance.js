import { http } from '../http';

export const attendanceApi = {
  employees: () => http.get('/employees', { params: { employment_type: 'harian' } }),
  day: (date) => http.get('/attendances', { params: { date } }),
  create: (entry) => http.post('/attendances', entry),
  correct: (id, entry) => http.patch(`/attendances/${encodeURIComponent(id)}`, entry),
  remove: (id) => http.delete(`/attendances/${encodeURIComponent(id)}`),
};
