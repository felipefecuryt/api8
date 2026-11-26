import { Router } from 'express';
import validate from '../middlewares/validate.js';
import asyncHandler from '../middlewares/asyncHandler.js';
import autenticar from '../middlewares/autenticar.js';
import autorizar from '../middlewares/autorizar.js';
import { idParamSchema } from '../schemas/auth.schema.js';
import * as usuarios from '../controllers/usuario.controller.js';

const router = Router();

// Todas as rotas deste arquivo exigem token valido E perfil admin.
router.get('/', autenticar, autorizar('admin'), asyncHandler(usuarios.listar));
router.delete(
  '/:id',
  autenticar,
  autorizar('admin'),
  validate(idParamSchema, 'params'),
  asyncHandler(usuarios.remover)
);

export default router;
