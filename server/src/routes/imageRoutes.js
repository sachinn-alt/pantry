import { Router } from 'express';
import * as imageController from '../controllers/imageController.js';
import { validate } from '../middleware/validate.js';
import { idParamsSchema } from '../validators/common.js';
import { uploadImageSchema } from '../validators/imageValidator.js';

const router = Router();

router.post('/', validate({ body: uploadImageSchema }), imageController.uploadImage);
router.get('/:id', validate({ params: idParamsSchema }), imageController.getImage);

export default router;
