import { produsDao } from '../dao/produs.dao.js';
import { ProdusCatalog, ExemplarStoc } from '../models/produs.model.js';

const TIPURI_VALIDE = ['MUZICA', 'ECHIPAMENT'];

export const produsController = {
  async getAll(req, res) {
    try {
      const tip = req.query.tip ? req.query.tip.toUpperCase() : null;

      if (tip && !TIPURI_VALIDE.includes(tip)) {
        return res.status(400).json({
          eroare: `Tip produs invalid. Valori permise: ${TIPURI_VALIDE.join(', ')}`,
        });
      }

      const rows = await produsDao.findAll(tip);
      const produse = rows.map((row) => new ProdusCatalog(row));

      res.json(produse);
    } catch (err) {
      console.error('Eroare getAll produse:', err);
      res.status(500).json({ eroare: 'Eroare internă la citirea catalogului.' });
    }
  },

  async getById(req, res) {
    try {
      const idProdus = Number(req.params.id);

      if (!Number.isInteger(idProdus) || idProdus <= 0) {
        return res.status(400).json({ eroare: 'ID-ul produsului trebuie să fie un număr întreg pozitiv.' });
      }

      const produs = await produsDao.findBaseById(idProdus);
      if (!produs) {
        return res.status(404).json({ eroare: 'Produsul nu a fost găsit.' });
      }

      const exemplareRaw = await produsDao.findExemplareByProdusId(idProdus);
      const exemplare = exemplareRaw.map((row) => new ExemplarStoc(row));

      let detaliiSpecifice = null;
      if (produs.tip_produs === 'MUZICA') {
        detaliiSpecifice = await produsDao.findDetaliiMuzica(idProdus);
      } else if (produs.tip_produs === 'ECHIPAMENT') {
        detaliiSpecifice = await produsDao.findDetaliiEchipament(idProdus);
      }

      res.json({
        ...produs,
        detalii: detaliiSpecifice,
        exemplare,
      });
    } catch (err) {
      console.error('Eroare getById produs:', err);
      res.status(500).json({ eroare: 'Eroare internă la citirea detaliilor produsului.' });
    }
  },
};