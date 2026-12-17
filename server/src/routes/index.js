import { Router } from 'express';
import healthRoutes from './healthRoutes.js';
import imageRoutes from './imageRoutes.js';
import itemRoutes from './itemRoutes.js';
import recipeRoutes from './recipeRoutes.js';

const router = Router();

router.use('/health', healthRoutes);
router.use('/images', imageRoutes);
router.use('/items', itemRoutes);
router.use('/recipes', recipeRoutes);

export default router;
