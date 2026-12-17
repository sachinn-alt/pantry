import * as itemService from '../services/itemService.js';
import { asyncHandler } from '../utils/AppError.js';

export const listItems = asyncHandler(async (req, res) => {
  const result = await itemService.listItems(req.validated.query);
  res.json({ success: true, data: result });
});

export const getAnalytics = asyncHandler(async (_req, res) => {
  const analytics = await itemService.getInventoryAnalytics();
  res.json({ success: true, data: analytics });
});

export const bulkRestock = asyncHandler(async (req, res) => {
  const result = await itemService.bulkRestockItems(req.validated.body.items);
  res.json({ success: true, data: result });
});

export const generateShoppingList = asyncHandler(async (req, res) => {
  const result = await itemService.generateShoppingList(req.validated.body);
  res.json({ success: true, data: result });
});

export const getItem = asyncHandler(async (req, res) => {
  const item = await itemService.getItemById(req.validated.params.id);
  res.json({ success: true, data: item });
});

export const createItem = asyncHandler(async (req, res) => {
  const item = await itemService.createItem(req.validated.body);
  res.status(201).json({ success: true, data: item });
});

export const updateItem = asyncHandler(async (req, res) => {
  const item = await itemService.updateItem(req.validated.params.id, req.validated.body);
  res.json({ success: true, data: item });
});

export const deleteItem = asyncHandler(async (req, res) => {
  const result = await itemService.deleteItem(req.validated.params.id);
  res.json({ success: true, data: result });
});
