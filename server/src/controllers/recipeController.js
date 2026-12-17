import * as recipeService from '../services/recipeService.js';
import { asyncHandler } from '../utils/AppError.js';

export const listRecipes = asyncHandler(async (req, res) => {
  const recipes = await recipeService.listRecipes(req.validated.query);
  res.json({ success: true, data: recipes });
});

export const createRecipe = asyncHandler(async (req, res) => {
  const recipe = await recipeService.createRecipe(req.validated.body);
  res.status(201).json({ success: true, data: recipe });
});

export const updateRecipe = asyncHandler(async (req, res) => {
  const recipe = await recipeService.updateRecipe(req.validated.params.id, req.validated.body);
  res.json({ success: true, data: recipe });
});

export const deleteRecipe = asyncHandler(async (req, res) => {
  const result = await recipeService.deleteRecipe(req.validated.params.id);
  res.json({ success: true, data: result });
});

export const cookRecipe = asyncHandler(async (req, res) => {
  const result = await recipeService.cookRecipe(req.validated.params.id, req.validated.body);
  res.json({ success: true, data: result });
});

export const shopMissingIngredients = asyncHandler(async (req, res) => {
  const result = await recipeService.addMissingIngredientsToShoppingList(req.validated.params.id);
  res.json({ success: true, data: result });
});
