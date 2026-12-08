import { useEffect, useState } from 'react';
import { api } from '../api/api';

function formatDurata(sec) {
  const min = Math.floor(sec / 60);
  const rem = sec % 60;
  return `${min}:${String(rem).padStart(2, '0')}`;
}

export default function CatalogTab({ onSelectExemplarPentruComanda }) {
  const [tipFiltru, setTipFiltru] = useState('');
  const [produse, setProduse] = useState([]);
  const [produsSelectat, setProdusSelectat] = useState(null);
  const [loading, setLoading] = useState(false);
  const [eroare, setEroare] = useState('');

  useEffect(() => {
    setLoading(true);
    setEroare('');
    api
      .getProduse(tipFiltru || null)
      .then((data) => setProduse(data))
      .catch((err) => setEroare(err.message))
      .finally(() => setLoading(false));
  }, [tipFiltru]);

  async function deschideDetalii(idProdus) {
    try {
      setEroare('');
      const detalii = await api.getProdusById(idProdus);
      setProdusSelectat(detalii);
    } catch (err) {
      setEroare(err.message);
    }
  }

  return (
    <div>
      <div className="toolbar">
        <button className={tipFiltru === '' ? 'active' : ''} onClick={() => setTipFiltru('')}>
          Toate ({produse.length})
        </button>
        <button className={tipFiltru === 'MUZICA' ? 'active' : ''} onClick={() => setTipFiltru('MUZICA')}>
          Muzică (Vinil / CD / Casetă)
        </button>
        <button className={tipFiltru === 'ECHIPAMENT' ? 'active' : ''} onClick={() => setTipFiltru('ECHIPAMENT')}>
          Echipamente Hi-Fi
        </button>
      </div>

      {eroare && <div className="alert error">{eroare}</div>}
      {loading && <p>Se încarcă catalogul...</p>}

      <div className="split-layout">
        <div className="card-list">
          {produse.map((p) => (
            <div
              key={p.id_produs}
              className={`item-card ${produsSelectat?.id_produs === p.id_produs ? 'selected' : ''}`}
              onClick={() => deschideDetalii(p.id_produs)}
            >
              <div className="card-header">
                <span className={`badge ${p.tip_produs.toLowerCase()}`}>{p.tip_produs}</span>
                <span className="sku">{p.cod_sku}</span>
              </div>
              <h4>{p.denumire_comerciala}</h4>
              <div className="card-footer">
                <span>
                  Stoc: <strong>{p.bucati_disponibile} buc.</strong>
                </span>
                <span>
                  {p.pret_minim !== null ? `de la ${p.pret_minim} RON` : 'Stoc epuizat'}
                </span>
              </div>
            </div>
          ))}
        </div>

        <div className="detail-panel">
          {!produsSelectat ? (
            <p className="muted">Selectează un produs din stânga pentru a vedea detaliile, stocul și legăturile din baza de date.</p>
          ) : (
            <div>
              <span className={`badge ${produsSelectat.tip_produs.toLowerCase()}`}>
                {produsSelectat.tip_produs}
              </span>
              <h3>{produsSelectat.denumire_comerciala}</h3>
              <p className="muted">{produsSelectat.descriere}</p>

              {/* Detalii specifice MUZICA */}
              {produsSelectat.tip_produs === 'MUZICA' && produsSelectat.detalii && (
                <div className="section">
                  <h4>Detalii Ediție Muzicală</h4>
                  <ul className="specs-list">
                    <li><strong>Artiști:</strong> {produsSelectat.detalii.artisti}</li>
                    <li><strong>Album:</strong> {produsSelectat.detalii.titlu_album} ({produsSelectat.detalii.an_lansare_initial})</li>
                    <li><strong>Gen:</strong> {produsSelectat.detalii.gen_muzical}</li>
                    <li><strong>Format / Ediție:</strong> {produsSelectat.detalii.format_fizic}, anul {produsSelectat.detalii.an_editie}</li>
                    <li><strong>Casă de discuri:</strong> {produsSelectat.detalii.nume_casa} ({produsSelectat.detalii.numar_catalog})</li>
                  </ul>

                  {produsSelectat.detalii.piese?.length > 0 && (
                    <>
                      <h4>Tracklist ({produsSelectat.detalii.piese.length} piese)</h4>
                      <ol className="tracklist">
                        {produsSelectat.detalii.piese.map((piesa) => (
                          <li key={piesa.numar_ordine}>
                            <span>{piesa.titlu_piesa}</span>
                            <span className="muted">{formatDurata(piesa.durata_secunde)}</span>
                          </li>
                        ))}
                      </ol>
                    </>
                  )}
                </div>
              )}

              {/* Detalii specifice ECHIPAMENT */}
              {produsSelectat.tip_produs === 'ECHIPAMENT' && produsSelectat.detalii && (
                <div className="section">
                  <h4>Specificații Tehnice</h4>
                  <ul className="specs-list">
                    <li><strong>Categorie:</strong> {produsSelectat.detalii.nume_categorie}</li>
                    <li><strong>Producător / Model:</strong> {produsSelectat.detalii.producator} {produsSelectat.detalii.model}</li>
                    <li><strong>Conectori:</strong> {produsSelectat.detalii.tip_conectori || '-'}</li>
                    <li><strong>Montură / Detalii:</strong> {produsSelectat.detalii.specificatii_montura || '-'}</li>
                    {produsSelectat.detalii.impedanta_ohmi && (
                      <li><strong>Impedanță:</strong> {produsSelectat.detalii.impedanta_ohmi} Ω</li>
                    )}
                    {produsSelectat.detalii.putere_wati && (
                      <li><strong>Putere:</strong> {produsSelectat.detalii.putere_wati} W</li>
                    )}
                    <li><strong>Garanție:</strong> {produsSelectat.detalii.garantie_luni} luni</li>
                  </ul>

                  <h4>Echipamente Compatibile ({produsSelectat.detalii.compatibilitati?.length || 0})</h4>
                  {produsSelectat.detalii.compatibilitati?.length > 0 ? (
                    <table className="data-table">
                      <thead>
                        <tr>
                          <th>Echipament</th>
                          <th>Categorie</th>
                          <th>Tip</th>
                          <th>Observații</th>
                        </tr>
                      </thead>
                      <tbody>
                        {produsSelectat.detalii.compatibilitati.map((c) => (
                          <tr key={c.id_produs}>
                            <td>
                              <button className="link-btn" onClick={() => deschideDetalii(c.id_produs)}>
                                {c.echipament_compatibil}
                              </button>
                            </td>
                            <td>{c.categorie}</td>
                            <td>{c.tip_compatibilitate}</td>
                            <td>{c.observatii_tehnice}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  ) : (
                    <p className="muted">Nu există compatibilități înregistrate.</p>
                  )}
                </div>
              )}

              {/* Exemplare în stoc */}
              <div className="section">
                <h4>Exemplare Fizice în Stoc</h4>
                {produsSelectat.exemplare.length === 0 ? (
                  <p className="muted">Niciun exemplar înregistrat în stoc pentru acest produs.</p>
                ) : (
                  <table className="data-table">
                    <thead>
                      <tr>
                        <th>Cod bare</th>
                        <th>Stare</th>
                        <th>Grading</th>
                        <th>Stoc</th>
                        <th>Preț</th>
                        <th>Acțiune</th>
                      </tr>
                    </thead>
                    <tbody>
                      {produsSelectat.exemplare.map((ex) => (
                        <tr key={ex.id_exemplar}>
                          <td>{ex.cod_bare_unic}</td>
                          <td>{ex.este_second_hand ? 'Second-Hand' : 'Nou'}</td>
                          <td>{ex.grad_stare_media} / {ex.grad_stare_coperta || '-'}</td>
                          <td>{ex.cantitate_stoc} ({ex.status_stoc})</td>
                          <td><strong>{ex.pret_vanzare} RON</strong></td>
                          <td>
                            <button
                              disabled={ex.status_stoc !== 'DISPONIBIL' || ex.cantitate_stoc <= 0}
                              onClick={() =>
                                onSelectExemplarPentruComanda({
                                  id_exemplar: ex.id_exemplar,
                                  eticheta: `${produsSelectat.denumire_comerciala} [${ex.cod_bare_unic} - ${ex.pret_vanzare} RON]`,
                                })
                              }
                            >
                              Comandă
                            </button>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                )}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}