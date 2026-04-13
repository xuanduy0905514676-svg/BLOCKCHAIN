const API_BASE = (import.meta.env.VITE_API_BASE || 'http://localhost:4000/api').replace(/\/$/, '');

async function request(path, options = {}) {
  const response = await fetch(`${API_BASE}${path}`, {
    headers: { 'Content-Type': 'application/json' },
    ...options,
  });
  const data = await response.json();
  if (!response.ok || data.ok === false) {
    throw new Error(data.error || 'Request failed');
  }
  return data;
}

export const api = {
  health: () => request('/health'),
  enrollCA: (payload) => request('/ca/enroll', { method: 'POST', body: JSON.stringify(payload) }),
  query: (payload) => request('/query', { method: 'POST', body: JSON.stringify(payload) }),
  invoke: (payload) => request('/invoke', { method: 'POST', body: JSON.stringify(payload) }),
  createEkycProof: (payload) => request('/ekyc/proof', { method: 'POST', body: JSON.stringify(payload) }),
  requestTransfer: (payload) => request('/transfers/request', { method: 'POST', body: JSON.stringify(payload) }),
  getPendingTransfers: () => request('/transfers/pending'),
  reviewTransfer: (txId, payload) => request(`/transfers/${txId}/review`, { method: 'POST', body: JSON.stringify(payload) }),
  getSecurityOverview: () => request('/security/overview'),
  getLedgerBlocks: () => request('/ledger/blocks'),
  getCustomers: () => request('/customers'),
  getTransactions: () => request('/transactions'),
  getCustomerHistory: (id) => request(`/customers/${id}/history`),
};
