import { comandaDao } from '../dao/comanda.dao.js';
import { ComandaSumar, valideazaComandaNoua } from '../models/comanda.model.js';

export const comandaController = {
  async getAll(req, res) {
    try {
      const rows = await comandaDao.findAll();
      res.json(rows.map((r) => new ComandaSumar(r)));
    } catch (err) {
      console.error('Eroare getAll comenzi:', err);
      res.status(500).json({ eroare: 'Eroare la citirea comenzilor.' });
    }
  },

  async getClienti(req, res) {
    try {
      const clienti = await comandaDao.findClienti();
      res.json(clienti);
    } catch (err) {
      console.error('Eroare getClienti:', err);
      res.status(500).json({ eroare: 'Eroare la citirea clienților.' });
    }
  },

  async create(req, res) {
    try {
      const eroareValidare = valideazaComandaNoua(req.body);
      if (eroareValidare) {
        return res.status(400).json({ eroare: eroareValidare });
      }

      const rezultat = await comandaDao.createOrder({
        id_utilizator: Number(req.body.id_utilizator),
        metoda_plata: req.body.metoda_plata,
        adresa_livrare: req.body.adresa_livrare,
        articole: req.body.articole.map((a) => ({
          id_exemplar: Number(a.id_exemplar),
          cantitate_comandata: Number(a.cantitate_comandata),
        })),
      });

      res.status(201).json(rezultat);
    } catch (err) {
      if (err.statusCode) {
        return res.status(err.statusCode).json({ eroare: err.message });
      }
      console.error('Eroare create comanda:', err);
      res.status(500).json({ eroare: 'Eroare internă la procesarea comenzii.' });
    }
  },
};