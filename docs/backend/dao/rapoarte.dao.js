import { pool } from '../config/db.js';

export const rapoarteDao = {
  // 1. Graf orientat recursiv: lanțuri de semnal și cost minim setup
  async getLanturiSemnal() {
    const sql = `
      WITH RECURSIVE lant_semnal AS (
        SELECT
          ct.id_echipament_sursa AS id_start,
          ct.id_echipament_tinta AS id_curent,
          1 AS numar_pasi,
          ARRAY[ct.id_echipament_sursa, ct.id_echipament_tinta] AS cale_id,
          (e1.producator || ' ' || e1.model || ' -> ' || e2.producator || ' ' || e2.model)::TEXT AS lant_echipamente,
          (ct.tip_compatibilitate)::TEXT AS lant_compatibilitati
        FROM compatibilitate_tehnica ct
        JOIN echipament_audio e1 ON ct.id_echipament_sursa = e1.id_produs
        JOIN echipament_audio e2 ON ct.id_echipament_tinta = e2.id_produs

        UNION ALL

        SELECT
          ls.id_start,
          ct.id_echipament_tinta AS id_curent,
          ls.numar_pasi + 1,
          ls.cale_id || ct.id_echipament_tinta,
          ls.lant_echipamente || ' -> ' || e_next.producator || ' ' || e_next.model,
          ls.lant_compatibilitati || ' -> ' || ct.tip_compatibilitate
        FROM lant_semnal ls
        JOIN compatibilitate_tehnica ct ON ls.id_curent = ct.id_echipament_sursa
        JOIN echipament_audio e_next ON ct.id_echipament_tinta = e_next.id_produs
        WHERE NOT (ct.id_echipament_tinta = ANY(ls.cale_id))
      )
      SELECT
        ls.numar_pasi,
        ls.lant_echipamente,
        ls.lant_compatibilitati,
        (
          SELECT SUM(pret_min)
          FROM (
            SELECT es.id_produs, MIN(es.pret_vanzare) AS pret_min
            FROM exemplar_stoc es
            WHERE es.id_produs = ANY(ls.cale_id)
              AND es.status_stoc = 'DISPONIBIL'
            GROUP BY es.id_produs
          ) costuri
        ) AS cost_minim_setup_ron
      FROM lant_semnal ls
      ORDER BY ls.numar_pasi DESC, cost_minim_setup_ron ASC;
    `;
    const { rows } = await pool.query(sql);
    return rows;
  },

  // 2. Graf neorientat recursiv: cel mai scurt traseu de la un echipament dat
  async getEcosistem(idStart) {
    const sql = `
      WITH RECURSIVE graf_neorientat AS (
        SELECT id_echipament_sursa AS nod_a, id_echipament_tinta AS nod_b
        FROM compatibilitate_tehnica
        UNION ALL
        SELECT id_echipament_tinta AS nod_a, id_echipament_sursa AS nod_b
        FROM compatibilitate_tehnica
      ),
      traversare AS (
        SELECT
          e.id_produs AS nod_curent,
          0 AS distanta_pasi,
          ARRAY[e.id_produs] AS vizitate,
          (e.producator || ' ' || e.model)::TEXT AS traseu
        FROM echipament_audio e
        WHERE e.id_produs = $1

        UNION ALL

        SELECT
          g.nod_b,
          t.distanta_pasi + 1,
          t.vizitate || g.nod_b,
          t.traseu || ' <-> ' || e_next.producator || ' ' || e_next.model
        FROM traversare t
        JOIN graf_neorientat g ON t.nod_curent = g.nod_a
        JOIN echipament_audio e_next ON g.nod_b = e_next.id_produs
        WHERE NOT (g.nod_b = ANY(t.vizitate))
      )
      SELECT *
      FROM (
        SELECT DISTINCT ON (t.nod_curent)
          t.distanta_pasi AS grade_separare,
          c.nume_categorie,
          e.producator || ' ' || e.model AS echipament_compatibil,
          t.traseu AS cel_mai_scurt_traseu
        FROM traversare t
        JOIN echipament_audio e ON t.nod_curent = e.id_produs
        JOIN categorie_echipament c ON e.id_categorie = c.id_categorie
        WHERE t.distanta_pasi > 0
        ORDER BY t.nod_curent, t.distanta_pasi ASC
      ) sub
      ORDER BY grade_separare ASC, echipament_compatibil ASC;
    `;
    const { rows } = await pool.query(sql, [idStart]);
    return rows;
  },

  // 3. Ontologie muzicală cu moștenire multiplă (DAG)
  async getOntologieMuzicala() {
    const sql = `
      WITH RECURSIVE ontologie_is_a(subgen, parinte) AS (
        VALUES
          ('Rock', 'Muzică'),
          ('Jazz', 'Muzică'),
          ('Metal', 'Rock'),
          ('Progressive Rock', 'Rock'),
          ('Post-Punk / Shoegaze', 'Rock'),
          ('Thrash Metal', 'Metal'),
          ('Death Metal', 'Metal'),
          ('Progressive Metal', 'Metal'),
          ('Progressive Metal', 'Progressive Rock'),
          ('Melodic Death Metal', 'Death Metal')
      ),
      inchidere_tranzitiva(gen_concret, supergen) AS (
        SELECT DISTINCT gen_muzical::TEXT, gen_muzical::TEXT
        FROM album

        UNION

        SELECT it.gen_concret, o.parinte::TEXT
        FROM inchidere_tranzitiva it
        JOIN ontologie_is_a o ON it.supergen = o.subgen
      )
      SELECT
        it.supergen AS concept_ontologic,
        COUNT(DISTINCT a.id_album) AS numar_albume_inferate,
        STRING_AGG(DISTINCT a.titlu_album, ', ' ORDER BY a.titlu_album) AS albume_incluse,
        COALESCE(SUM(CASE WHEN es.status_stoc = 'DISPONIBIL' THEN es.cantitate_stoc ELSE 0 END), 0) AS bucati_stoc,
        COALESCE(SUM(CASE WHEN es.status_stoc = 'DISPONIBIL' THEN es.cantitate_stoc * es.pret_vanzare ELSE 0 END), 0.00) AS valoare_stoc_ron
      FROM inchidere_tranzitiva it
      JOIN album a ON a.gen_muzical = it.gen_concret
      LEFT JOIN editie_muzicala em ON a.id_album = em.id_album
      LEFT JOIN exemplar_stoc es ON em.id_produs = es.id_produs
      GROUP BY it.supergen
      ORDER BY numar_albume_inferate DESC, valoare_stoc_ron DESC;
    `;
    const { rows } = await pool.query(sql);
    return rows;
  },

  // 4. Clasificare ABC / Pareto cu Window Functions
  async getClasificareABC() {
    const sql = `
      WITH valoare_per_produs AS (
        SELECT
          p.cod_sku,
          p.denumire_comerciala,
          p.tip_produs,
          SUM(es.cantitate_stoc) AS bucati_stoc,
          SUM(es.cantitate_stoc * es.pret_vanzare) AS valoare_stoc_ron,
          SUM(es.cantitate_stoc * (es.pret_vanzare - es.pret_achizitie)) AS profit_potential_ron
        FROM produs p
        JOIN exemplar_stoc es ON p.id_produs = es.id_produs
        WHERE es.status_stoc = 'DISPONIBIL' AND es.cantitate_stoc > 0
        GROUP BY p.id_produs, p.cod_sku, p.denumire_comerciala, p.tip_produs
      ),
      metrici_window AS (
        SELECT
          *,
          DENSE_RANK() OVER (PARTITION BY tip_produs ORDER BY valoare_stoc_ron DESC) AS rang_in_tip,
          ROUND(valoare_stoc_ron * 100.0 / SUM(valoare_stoc_ron) OVER (), 2) AS pondere_procent,
          ROUND(
            SUM(valoare_stoc_ron) OVER (
              ORDER BY valoare_stoc_ron DESC, cod_sku ASC
              ROWS BETWEEN UNBOUNDED PRECEDING AND CURRENT ROW
            ) * 100.0 / SUM(valoare_stoc_ron) OVER (),
            2
          ) AS pondere_cumulata_procent
        FROM valoare_per_produs
      )
      SELECT
        cod_sku,
        denumire_comerciala,
        tip_produs,
        rang_in_tip,
        bucati_stoc,
        valoare_stoc_ron,
        profit_potential_ron,
        pondere_procent,
        pondere_cumulata_procent,
        CASE
          WHEN pondere_cumulata_procent <= 70 THEN 'Clasa A (Prioritar)'
          WHEN pondere_cumulata_procent <= 90 THEN 'Clasa B (Mediu)'
          ELSE 'Clasa C (Secundar)'
        END AS clasa_abc
      FROM metrici_window
      ORDER BY valoare_stoc_ron DESC, cod_sku ASC;
    `;
    const { rows } = await pool.query(sql);
    return rows;
  },

  // 5. Serie temporală recursivă: vânzări zilnice + running total
  async getVanzariZilnice() {
    const sql = `
      WITH RECURSIVE interval_zile AS (
        SELECT MIN(data_plasare)::DATE AS zi, MAX(data_plasare)::DATE AS zi_finala
        FROM comanda
        WHERE status_comanda <> 'ANULATA'

        UNION ALL

        SELECT (zi + INTERVAL '1 day')::DATE, zi_finala
        FROM interval_zile
        WHERE zi < zi_finala
      ),
      vanzari_zilnice AS (
        SELECT
          c.data_plasare::DATE AS zi,
          COUNT(DISTINCT c.id_comanda) AS numar_comenzi,
          SUM(dc.cantitate_comandata * dc.pret_vanzare_final) AS incasari_zi_ron
        FROM comanda c
        JOIN detalii_comanda dc ON c.id_comanda = dc.id_comanda
        WHERE c.status_comanda <> 'ANULATA'
        GROUP BY c.data_plasare::DATE
      )
      SELECT
        TO_CHAR(iz.zi, 'YYYY-MM-DD') AS zi,
        COALESCE(vz.numar_comenzi, 0) AS numar_comenzi,
        COALESCE(vz.incasari_zi_ron, 0.00) AS incasari_zi_ron,
        SUM(COALESCE(vz.incasari_zi_ron, 0.00)) OVER (
          ORDER BY iz.zi
          ROWS BETWEEN UNBOUNDED PRECEDING AND CURRENT ROW
        ) AS incasari_cumulate_ron
      FROM interval_zile iz
      LEFT JOIN vanzari_zilnice vz ON iz.zi = vz.zi
      WHERE iz.zi IS NOT NULL
      ORDER BY iz.zi;
    `;
    const { rows } = await pool.query(sql);
    return rows;
  },
};