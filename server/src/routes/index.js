import { Router } from 'express';
import healthRoutes from './healthRoutes.js';
import itemRoutes from './itemRoutes.js';
import recipeRoutes from './recipeRoutes.js';

const router = Router();

router.use('/health', healthRoutes);
router.use('/items', itemRoutes);
router.use('/recipes', recipeRoutes);

export default router;
