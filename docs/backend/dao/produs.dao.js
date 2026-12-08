import { pool } from '../config/db.js';

export const produsDao = {
  // Listare catalog complet sau filtrat după tip ('MUZICA' / 'ECHIPAMENT')
  async findAll(tipProdus = null) {
    const sql = `
      SELECT
        p.id_produs,
        p.cod_sku,
        p.denumire_comerciala,
        p.tip_produs,
        p.descriere,
        COALESCE(SUM(CASE WHEN es.status_stoc = 'DISPONIBIL' THEN es.cantitate_stoc ELSE 0 END), 0) AS bucati_disponibile,
        MIN(CASE WHEN es.status_stoc = 'DISPONIBIL' THEN es.pret_vanzare END) AS pret_minim
      FROM produs p
      LEFT JOIN exemplar_stoc es ON p.id_produs = es.id_produs
      WHERE ($1::tip_produs_enum IS NULL OR p.tip_produs = $1::tip_produs_enum)
      GROUP BY p.id_produs, p.cod_sku, p.denumire_comerciala, p.tip_produs, p.descriere
      ORDER BY p.id_produs;
    `;
    const { rows } = await pool.query(sql, [tipProdus]);
    return rows;
  },

  // Datele de bază ale unui produs
  async findBaseById(idProdus) {
    const sql = `
      SELECT id_produs, cod_sku, denumire_comerciala, tip_produs, descriere, data_adaugare
      FROM produs
      WHERE id_produs = $1;
    `;
    const { rows } = await pool.query(sql, [idProdus]);
    return rows[0] || null;
  },

  // Exemplarele fizice din stoc ale unui produs
  async findExemplareByProdusId(idProdus) {
    const sql = `
      SELECT
        id_exemplar, cod_bare_unic, este_second_hand, cantitate_stoc,
        grad_stare_media, grad_stare_coperta, status_stoc, pret_vanzare, locatie_raft
      FROM exemplar_stoc
      WHERE id_produs = $1
      ORDER BY status_stoc ASC, pret_vanzare ASC;
    `;
    const { rows } = await pool.query(sql, [idProdus]);
    return rows;
  },

  // Detalii specifice subtipului MUZICA + tracklist
  async findDetaliiMuzica(idProdus) {
    const sqlEditie = `
      SELECT
        em.id_album, em.format_fizic, em.numar_catalog, em.an_editie,
        em.numar_suporturi, em.tara_presare, em.viteza_rpm,
        em.greutate_grame, em.cod_matrita,
        a.titlu_album, a.an_lansare_initial, a.gen_muzical, a.tip_album,
        cd.nume_casa, cd.tara_sediu,
        STRING_AGG(DISTINCT ar.nume_artist, ', ' ORDER BY ar.nume_artist) AS artisti
      FROM editie_muzicala em
      JOIN album a ON em.id_album = a.id_album
      JOIN casa_discuri cd ON em.id_casa_discuri = cd.id_casa_discuri
      LEFT JOIN album_artist aa ON a.id_album = aa.id_album
      LEFT JOIN artist ar ON aa.id_artist = ar.id_artist
      WHERE em.id_produs = $1
      GROUP BY em.id_produs, a.id_album, cd.id_casa_discuri;
    `;
    const { rows: editieRows } = await pool.query(sqlEditie, [idProdus]);
    if (!editieRows[0]) return null;

    const sqlPiese = `
      SELECT numar_ordine, titlu_piesa, durata_secunde
      FROM piesa
      WHERE id_album = $1
      ORDER BY numar_ordine ASC;
    `;
    const { rows: piese } = await pool.query(sqlPiese, [editieRows[0].id_album]);

    return { ...editieRows[0], piese };
  },

  // Detalii specifice subtipului ECHIPAMENT + compatibilități tehnice (bidirecțional)
  async findDetaliiEchipament(idProdus) {
    const sqlEq = `
      SELECT
        ea.producator, ea.model, ea.garantie_luni, ea.impedanta_ohmi,
        ea.putere_wati, ea.tip_conectori, ea.specificatii_montura,
        ce.nume_categorie, ce.descriere_categorie
      FROM echipament_audio ea
      JOIN categorie_echipament ce ON ea.id_categorie = ce.id_categorie
      WHERE ea.id_produs = $1;
    `;
    const { rows: eqRows } = await pool.query(sqlEq, [idProdus]);
    if (!eqRows[0]) return null;

    const sqlCompat = `
      SELECT
        e_comp.id_produs,
        e_comp.producator || ' ' || e_comp.model AS echipament_compatibil,
        ce.nume_categorie AS categorie,
        ct.tip_compatibilitate,
        ct.observatii_tehnice
      FROM compatibilitate_tehnica ct
      JOIN echipament_audio e_comp
        ON e_comp.id_produs = CASE
          WHEN ct.id_echipament_sursa = $1 THEN ct.id_echipament_tinta
          ELSE ct.id_echipament_sursa
        END
      JOIN categorie_echipament ce ON e_comp.id_categorie = ce.id_categorie
      WHERE ct.id_echipament_sursa = $1 OR ct.id_echipament_tinta = $1;
    `;
    const { rows: compatibilitati } = await pool.query(sqlCompat, [idProdus]);

    return { ...eqRows[0], compatibilitati };
  },
};