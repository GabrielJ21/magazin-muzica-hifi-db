const API_URL = 'http://localhost:3000/api';

async function request(endpoint, options = {}) {
  const res = await fetch(`${API_URL}${endpoint}`, {
    headers: { 'Content-Type': 'application/json' },
    ...options,
  });

  const data = await res.json();
  if (!res.ok) {
    throw new Error(data.eroare || `Eroare HTTP ${res.status}`);
  }
  return data;
}

export const api = {
  getProduse: (tip) => request(tip ? `/produse?tip=${tip}` : '/produse'),
  getProdusById: (id) => request(`/produse/${id}`),

  getComenzi: () => request('/comenzi'),
  getClienti: () => request('/comenzi/clienti'),
  createComanda: (payload) =>
    request('/comenzi', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),

  getLanturiSemnal: () => request('/rapoarte/lanturi-semnal'),
  getEcosistem: (id) => request(`/rapoarte/ecosistem/${id}`),
  getOntologie: () => request('/rapoarte/ontologie'),
  getClasificareABC: () => request('/rapoarte/clasificare-abc'),
  getVanzariZilnice: () => request('/rapoarte/vanzari-zilnice'),
};