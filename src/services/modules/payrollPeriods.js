import { http } from '../http';

export const payrollPeriodsApi = {
  periods: () => http.get('/payrolls'),
  detail: (id) => http.get(`/payrolls/${encodeURIComponent(id)}`),
  createDraft: ({ requestId, start, end }) =>
    http.post('/payrolls', { request_id: requestId, start_date: start, end_date: end }),
  recalculateDraft: (id) => http.patch(`/payrolls/${encodeURIComponent(id)}/recalculate`),
  setCashAdvance: (id, itemId, amount) =>
    http.patch(`/payrolls/${encodeURIComponent(id)}/items/${encodeURIComponent(itemId)}/cash-advance`, { amount }),
  recordPayment: (id, expectedNetTotal) =>
    http.patch(`/payrolls/${encodeURIComponent(id)}/finalize`, { expected_net_total: expectedNetTotal }),
};
