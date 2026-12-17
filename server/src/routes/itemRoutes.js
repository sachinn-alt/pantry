import { Router } from 'express';
import * as itemController from '../controllers/itemController.js';
import { validate } from '../middleware/validate.js';
import { idParamsSchema } from '../validators/common.js';
import {
  bulkRestockSchema,
  createItemSchema,
  generateShoppingListSchema,
  listItemsQuerySchema,
  updateItemSchema,
} from '../validators/itemValidator.js';

const router = Router();

router.get('/', validate({ query: listItemsQuerySchema }), itemController.listItems);
router.get('/analytics', itemController.getAnalytics);
router.post('/restock-bulk', validate({ body: bulkRestockSchema }), itemController.bulkRestock);
router.post(
  '/generate-shopping-list',
  validate({ body: generateShoppingListSchema }),
  itemController.generateShoppingList
);
router.post('/', validate({ body: createItemSchema }), itemController.createItem);
router.get('/:id', validate({ params: idParamsSchema }), itemController.getItem);
router.patch(
  '/:id',
  validate({ params: idParamsSchema, body: updateItemSchema }),
  itemController.updateItem
);
router.delete('/:id', validate({ params: idParamsSchema }), itemController.deleteItem);

export default router;
