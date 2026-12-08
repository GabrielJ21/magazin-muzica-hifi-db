import { useEffect, useState } from 'react';
import { api } from '../api/api';

const RAPOARTE = [
  { id: 'lanturi', titlu: 'Lanțuri Semnal (Graf Orientat)' },
  { id: 'ecosistem', titlu: 'Ecosistem Compatibil (Graf Neorientat)' },
  { id: 'ontologie', titlu: 'Ontologie Muzicală (DAG)' },
  { id: 'abc', titlu: 'Clasificare ABC (Window Functions)' },
  { id: 'vanzari', titlu: 'Vânzări Zilnice (Serie Recursivă)' },
];

const ECHIPAMENTE_START = [
  { id: 7, nume: 'Dual 1214 (Pickup)' },
  { id: 8, nume: 'Audio-Technica AT-VM95E (Doză)' },
  { id: 9, nume: 'Pro-Ject Phono Box E (Preamp)' },
  { id: 10, nume: 'Yamaha A-S301 (Amplificator)' },
  { id: 11, nume: 'HiFiMAN HE400se (Căști)' },
  { id: 12, nume: 'LD Systems HPA 4 (Amp Căști)' },
];

export default function RapoarteTab() {
  const [raportActiv, setRaportActiv] = useState('lanturi');
  const [idStart, setIdStart] = useState(7);
  const [randuri, setRanduri] = useState([]);
  const [loading, setLoading] = useState(false);
  const [eroare, setEroare] = useState('');

  useEffect(() => {
    setLoading(true);
    setEroare('');

    let promise;
    if (raportActiv === 'lanturi') promise = api.getLanturiSemnal();
    else if (raportActiv === 'ecosistem') promise = api.getEcosistem(idStart);
    else if (raportActiv === 'ontologie') promise = api.getOntologie();
    else if (raportActiv === 'abc') promise = api.getClasificareABC();
    else promise = api.getVanzariZilnice();

    promise
      .then((data) => setRanduri(data))
      .catch((err) => setEroare(err.message))
      .finally(() => setLoading(false));
  }, [raportActiv, idStart]);

  const coloane = randuri.length > 0 ? Object.keys(randuri[0]) : [];

  return (
    <div>
      <div className="toolbar">
        {RAPOARTE.map((r) => (
          <button
            key={r.id}
            className={raportActiv === r.id ? 'active' : ''}
            onClick={() => setRaportActiv(r.id)}
          >
            {r.titlu}
          </button>
        ))}
      </div>

      {raportActiv === 'ecosistem' && (
        <div className="sub-toolbar">
          <label>
            Nod de pornire în graf:{' '}
            <select value={idStart} onChange={(e) => setIdStart(Number(e.target.value))}>
              {ECHIPAMENTE_START.map((eq) => (
                <option key={eq.id} value={eq.id}>
                  {eq.nume}
                </option>
              ))}
            </select>
          </label>
        </div>
      )}

      {eroare && <div className="alert error">{eroare}</div>}
      {loading && <p>Se execută interogarea în PostgreSQL...</p>}

      {!loading && randuri.length > 0 && (
        <div className="table-wrap">
          <table className="data-table">
            <thead>
              <tr>
                {coloane.map((col) => (
                  <th key={col}>{col.replaceAll('_', ' ')}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {randuri.map((row, idx) => (
                <tr key={idx}>
                  {coloane.map((col) => (
                    <td key={col}>{row[col] ?? '-'}</td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}