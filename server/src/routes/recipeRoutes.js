import { Router } from 'express';
import * as recipeController from '../controllers/recipeController.js';
import { validate } from '../middleware/validate.js';
import { idParamsSchema } from '../validators/common.js';
import {
  cookRecipeSchema,
  createRecipeSchema,
  listRecipesQuerySchema,
  updateRecipeSchema,
} from '../validators/recipeValidator.js';

const router = Router();

router.get('/', validate({ query: listRecipesQuerySchema }), recipeController.listRecipes);
router.post('/', validate({ body: createRecipeSchema }), recipeController.createRecipe);
router.patch(
  '/:id',
  validate({ params: idParamsSchema, body: updateRecipeSchema }),
  recipeController.updateRecipe
);
router.post(
  '/:id/cook',
  validate({ params: idParamsSchema, body: cookRecipeSchema }),
  recipeController.cookRecipe
);
router.post(
  '/:id/shop-missing',
  validate({ params: idParamsSchema }),
  recipeController.shopMissingIngredients
);
router.delete('/:id', validate({ params: idParamsSchema }), recipeController.deleteRecipe);

export default router;
