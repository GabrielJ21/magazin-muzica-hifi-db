import { Router } from 'express';
import { comandaController } from '../controllers/comanda.controller.js';

const router = Router();

router.get('/', comandaController.getAll);
router.get('/clienti', comandaController.getClienti);
router.post('/', comandaController.create);

export default router;