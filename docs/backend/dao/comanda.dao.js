import { pool } from '../config/db.js';

function createAppError(message, statusCode) {
  const err = new Error(message);
  err.statusCode = statusCode;
  return err;
}

export const comandaDao = {
  // Listare comenzi valide cu total și marjă de profit
  async findAll() {
    const sql = `
      SELECT
        c.id_comanda,
        u.nume_complet AS client,
        c.data_plasare::DATE AS data_comenzii,
        c.status_comanda,
        c.metoda_plata,
        COALESCE(SUM(dc.cantitate_comandata), 0) AS total_articole,
        COALESCE(SUM(dc.cantitate_comandata * dc.pret_vanzare_final), 0.00) AS total_comanda_ron,
        COALESCE(SUM(dc.cantitate_comandata * (dc.pret_vanzare_final - es.pret_achizitie)), 0.00) AS marja_profit_ron
      FROM comanda c
      JOIN utilizator u ON c.id_utilizator = u.id_utilizator
      LEFT JOIN detalii_comanda dc ON c.id_comanda = dc.id_comanda
      LEFT JOIN exemplar_stoc es ON dc.id_exemplar = es.id_exemplar
      GROUP BY c.id_comanda, u.nume_complet, c.data_plasare, c.status_comanda, c.metoda_plata
      ORDER BY c.id_comanda DESC;
    `;
    const { rows } = await pool.query(sql);
    return rows;
  },

  // Listă clienți (utilă pentru dropdown-ul din frontend)
  async findClienti() {
    const sql = `
      SELECT id_utilizator, nume_complet, email, adresa_implicita
      FROM utilizator
      WHERE rol = 'CLIENT'
      ORDER BY id_utilizator;
    `;
    const { rows } = await pool.query(sql);
    return rows;
  },

  // Tranzacție ACID: plasare comandă + verificare/blocare stoc + actualizare automată
  async createOrder({ id_utilizator, metoda_plata, adresa_livrare, articole }) {
    const client = await pool.connect();

    try {
      await client.query('BEGIN');

      // 1. Verificăm existența utilizatorului
      const userRes = await client.query(
        'SELECT id_utilizator, nume_complet FROM utilizator WHERE id_utilizator = $1;',
        [id_utilizator]
      );
      if (userRes.rows.length === 0) {
        throw createAppError(`Utilizatorul cu ID ${id_utilizator} nu există.`, 404);
      }

      // 2. Inserăm antetul comenzii
      const comandaRes = await client.query(
        `INSERT INTO comanda (id_utilizator, metoda_plata, adresa_livrare)
         VALUES ($1, $2::metoda_plata_enum, $3)
         RETURNING id_comanda, id_utilizator, data_plasare, status_comanda, metoda_plata, adresa_livrare;`,
        [id_utilizator, metoda_plata.toUpperCase(), adresa_livrare.trim()]
      );
      const comandaNoua = comandaRes.rows[0];

      const liniiInserate = [];
      let totalComanda = 0;

      // 3. Procesăm fiecare exemplar cu blocare la nivel de rând (FOR UPDATE)
      for (const item of articole) {
        const exRes = await client.query(
          `SELECT id_exemplar, cod_bare_unic, cantitate_stoc, status_stoc, pret_vanzare
           FROM exemplar_stoc
           WHERE id_exemplar = $1
           FOR UPDATE;`,
          [item.id_exemplar]
        );

        if (exRes.rows.length === 0) {
          throw createAppError(`Exemplarul cu ID ${item.id_exemplar} nu există.`, 404);
        }

        const exemplar = exRes.rows[0];

        if (exemplar.status_stoc !== 'DISPONIBIL' || exemplar.cantitate_stoc < item.cantitate_comandata) {
          throw createAppError(
            `Stoc insuficient pentru exemplarul ${exemplar.cod_bare_unic} (disponibil: ${exemplar.cantitate_stoc}, status: ${exemplar.status_stoc}).`,
            409
          );
        }

        // Inserăm linia în detalii_comanda folosind prețul curent din DB
        const pretFinal = Number(exemplar.pret_vanzare);
        await client.query(
          `INSERT INTO detalii_comanda (id_comanda, id_exemplar, cantitate_comandata, pret_vanzare_final)
           VALUES ($1, $2, $3, $4);`,
          [comandaNoua.id_comanda, exemplar.id_exemplar, item.cantitate_comandata, pretFinal]
        );

        // Scădem stocul și marcăm 'VANDUT' dacă a ajuns la 0
        const updRes = await client.query(
          `UPDATE exemplar_stoc
           SET cantitate_stoc = cantitate_stoc - $1,
               status_stoc = CASE
                 WHEN cantitate_stoc - $1 = 0 THEN 'VANDUT'::status_stoc_enum
                 ELSE status_stoc
               END
           WHERE id_exemplar = $2
           RETURNING cantitate_stoc, status_stoc;`,
          [item.cantitate_comandata, exemplar.id_exemplar]
        );

        totalComanda += pretFinal * item.cantitate_comandata;
        liniiInserate.push({
          id_exemplar: exemplar.id_exemplar,
          cod_bare_unic: exemplar.cod_bare_unic,
          cantitate_comandata: item.cantitate_comandata,
          pret_vanzare_final: pretFinal,
          stoc_ramas: updRes.rows[0].cantitate_stoc,
          status_stoc_nou: updRes.rows[0].status_stoc,
        });
      }

      await client.query('COMMIT');

      return {
        ...comandaNoua,
        client: userRes.rows[0].nume_complet,
        total_comanda_ron: Number(totalComanda.toFixed(2)),
        linii: liniiInserate,
      };
    } catch (err) {
      await client.query('ROLLBACK');
      throw err;
    } finally {
      client.release();
    }
  },
};