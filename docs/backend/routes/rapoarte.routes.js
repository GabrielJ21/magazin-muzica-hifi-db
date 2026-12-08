import { Router } from 'express';
import { rapoarteController } from '../controllers/rapoarte.controller.js';

const router = Router();

router.get('/lanturi-semnal', rapoarteController.getLanturiSemnal);
router.get('/ecosistem/:id', rapoarteController.getEcosistem);
router.get('/ontologie', rapoarteController.getOntologie);
router.get('/clasificare-abc', rapoarteController.getClasificareABC);
router.get('/vanzari-zilnice', rapoarteController.getVanzariZilnice);

export default router;