import { useEffect, useState } from 'react';
import { api } from '../api/api';

export default function ComenziTab({ exemplarPreselectat, onComandaPlasata }) {
  const [comenzi, setComenzi] = useState([]);
  const [clienti, setClienti] = useState([]);
  const [idUtilizator, setIdUtilizator] = useState('');
  const [metodaPlata, setMetodaPlata] = useState('CARD');
  const [adresaLivrare, setAdresaLivrare] = useState('');
  const [idExemplar, setIdExemplar] = useState('');
  const [cantitate, setCantitate] = useState(1);
  const [mesajSucces, setMesajSucces] = useState('');
  const [eroare, setEroare] = useState('');

  async function incarcaDate() {
    try {
      const [listaComenzi, listaClienti] = await Promise.all([
        api.getComenzi(),
        api.getClienti(),
      ]);
      setComenzi(listaComenzi);
      setClienti(listaClienti);

      if (listaClienti.length > 0 && !idUtilizator) {
        setIdUtilizator(String(listaClienti[0].id_utilizator));
        setAdresaLivrare(listaClienti[0].adresa_implicita || '');
      }
    } catch (err) {
      setEroare(err.message);
    }
  }

  useEffect(() => {
    incarcaDate();
  }, []);

  useEffect(() => {
    if (exemplarPreselectat) {
      setIdExemplar(String(exemplarPreselectat.id_exemplar));
    }
  }, [exemplarPreselectat]);

  function handleSchimbaClient(e) {
    const idNou = e.target.value;
    setIdUtilizator(idNou);
    const gasit = clienti.find((c) => String(c.id_utilizator) === idNou);
    if (gasit?.adresa_implicita) {
      setAdresaLivrare(gasit.adresa_implicita);
    }
  }

  async function handleSubmit(e) {
    e.preventDefault();
    setEroare('');
    setMesajSucces('');

    try {
      const rezultat = await api.createComanda({
        id_utilizator: Number(idUtilizator),
        metoda_plata: metodaPlata,
        adresa_livrare: adresaLivrare,
        articole: [
          {
            id_exemplar: Number(idExemplar),
            cantitate_comandata: Number(cantitate),
          },
        ],
      });

      const linie = rezultat.linii[0];
      setMesajSucces(
        `Comanda #${rezultat.id_comanda} a fost înregistrată (${rezultat.total_comanda_ron} RON). ` +
          `Stoc rămas pentru ${linie.cod_bare_unic}: ${linie.stoc_ramas} (${linie.status_stoc_nou}).`
      );
      await incarcaDate();
      if (onComandaPlasata) onComandaPlasata();
    } catch (err) {
      setEroare(err.message);
    }
  }

  return (
    <div className="split-layout">
      <div className="detail-panel">
        <h3>Plasează Comandă Nouă (Tranzacție ACID)</h3>
        {exemplarPreselectat && (
          <p className="muted">
            Articol selectat din catalog: <strong>{exemplarPreselectat.eticheta}</strong>
          </p>
        )}

        {mesajSucces && <div className="alert success">{mesajSucces}</div>}
        {eroare && <div className="alert error">{eroare}</div>}

        <form onSubmit={handleSubmit} className="order-form">
          <label>
            Client:
            <select value={idUtilizator} onChange={handleSchimbaClient} required>
              {clienti.map((c) => (
                <option key={c.id_utilizator} value={c.id_utilizator}>
                  {c.nume_complet} ({c.email})
                </option>
              ))}
            </select>
          </label>

          <label>
            ID Exemplar Stoc (îl poți alege direct din Catalog):
            <input
              type="number"
              min="1"
              value={idExemplar}
              onChange={(e) => setIdExemplar(e.target.value)}
              placeholder="ex. 3, 11, 14..."
              required
            />
          </label>

          <label>
            Cantitate:
            <input
              type="number"
              min="1"
              value={cantitate}
              onChange={(e) => setCantitate(e.target.value)}
              required
            />
          </label>

          <label>
            Metodă de plată:
            <select value={metodaPlata} onChange={(e) => setMetodaPlata(e.target.value)}>
              <option value="CARD">CARD</option>
              <option value="RAMBURS">RAMBURS</option>
              <option value="TRANSFER">TRANSFER</option>
            </select>
          </label>

          <label>
            Adresă livrare:
            <input
              type="text"
              value={adresaLivrare}
              onChange={(e) => setAdresaLivrare(e.target.value)}
              required
            />
          </label>

          <button type="submit" className="primary-btn">
            Plasează comanda
          </button>
        </form>
      </div>

      <div className="detail-panel">
        <h3>Istoric Comenzi ({comenzi.length})</h3>
        <table className="data-table">
          <thead>
            <tr>
              <th>#</th>
              <th>Client</th>
              <th>Data</th>
              <th>Status</th>
              <th>Plată</th>
              <th>Total</th>
              <th>Profit</th>
            </tr>
          </thead>
          <tbody>
            {comenzi.map((c) => (
              <tr key={c.id_comanda}>
                <td>{c.id_comanda}</td>
                <td>{c.client}</td>
                <td>{String(c.data_comenzii).slice(0, 10)}</td>
                <td>{c.status_comanda}</td>
                <td>{c.metoda_plata}</td>
                <td><strong>{c.total_comanda_ron} RON</strong></td>
                <td>{c.marja_profit_ron} RON</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}