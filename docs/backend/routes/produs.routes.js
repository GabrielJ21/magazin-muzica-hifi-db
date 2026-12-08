// backend/routes/produs.routes.js
import { Router } from 'express';
import { produsController } from '../controllers/produs.controller.js';

const router = Router();

router.get('/', produsController.getAll);
router.get('/:id', produsController.getById);

export default router;