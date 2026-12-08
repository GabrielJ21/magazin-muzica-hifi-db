import { rapoarteDao } from '../dao/rapoarte.dao.js';

export const rapoarteController = {
  async getLanturiSemnal(req, res) {
    try {
      const data = await rapoarteDao.getLanturiSemnal();
      res.json(data);
    } catch (err) {
      console.error('Eroare raport lanturi semnal:', err);
      res.status(500).json({ eroare: 'Eroare la generarea raportului de lanțuri de semnal.' });
    }
  },

  async getEcosistem(req, res) {
    try {
      const idStart = req.params.id ? Number(req.params.id) : 7;
      if (!Number.isInteger(idStart) || idStart <= 0) {
        return res.status(400).json({ eroare: 'ID echipament invalid.' });
      }
      const data = await rapoarteDao.getEcosistem(idStart);
      res.json(data);
    } catch (err) {
      console.error('Eroare raport ecosistem:', err);
      res.status(500).json({ eroare: 'Eroare la generarea ecosistemului compatibil.' });
    }
  },

  async getOntologie(req, res) {
    try {
      const data = await rapoarteDao.getOntologieMuzicala();
      res.json(data);
    } catch (err) {
      console.error('Eroare raport ontologie:', err);
      res.status(500).json({ eroare: 'Eroare la generarea raportului ontologic.' });
    }
  },

  async getClasificareABC(req, res) {
    try {
      const data = await rapoarteDao.getClasificareABC();
      res.json(data);
    } catch (err) {
      console.error('Eroare raport ABC:', err);
      res.status(500).json({ eroare: 'Eroare la generarea clasificării ABC.' });
    }
  },

  async getVanzariZilnice(req, res) {
    try {
      const data = await rapoarteDao.getVanzariZilnice();
      res.json(data);
    } catch (err) {
      console.error('Eroare raport vanzari zilnice:', err);
      res.status(500).json({ eroare: 'Eroare la generarea raportului de vânzări zilnice.' });
    }
  },
};