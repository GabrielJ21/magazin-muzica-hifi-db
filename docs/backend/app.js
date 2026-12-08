import express from 'express';
import cors from 'cors';
import dotenv from 'dotenv';
import { testDbConnection } from './config/db.js';
import produsRoutes from './routes/produs.routes.js';
import comandaRoutes from './routes/comanda.routes.js';
import rapoarteRoutes from './routes/rapoarte.routes.js';

dotenv.config();

const app = express();
const PORT = process.env.PORT || 3000;

app.use(cors());
app.use(express.json());

// Rute API
app.use('/api/produse', produsRoutes);
app.use('/api/comenzi', comandaRoutes);
app.use('/api/rapoarte', rapoarteRoutes);

// Rută simplă de verificare
app.get('/api/health', (req, res) => {
  res.json({ status: 'ok' });
});

testDbConnection()
  .then(() => {
    app.listen(PORT, () => {
      console.log(`Serverul rulează la http://localhost:${PORT}`);
    });
  })
  .catch((err) => {
    console.error('Nu s-a putut conecta la PostgreSQL:', err.message);
    process.exit(1);
  });