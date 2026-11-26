import { Router } from 'express';
import validate from '../middlewares/validate.js';
import asyncHandler from '../middlewares/asyncHandler.js';
import autenticar from '../middlewares/autenticar.js';
import autorizar from '../middlewares/autorizar.js';
import { listarProdutosQuerySchema } from '../schemas/produto.query.schema.js';
import {
  criarProdutoSchema,
  atualizarProdutoSchema,
  idParamSchema
} from '../schemas/produto.schema.js';
import * as controller from '../controllers/produto.controller.js';

const router = Router();

// ---------- Leitura: publica ----------
router.get('/', validate(listarProdutosQuerySchema, 'query'), asyncHandler(controller.listar));
router.get('/meta/opcoes', asyncHandler(controller.opcoes));
router.get('/:id', validate(idParamSchema, 'params'), asyncHandler(controller.buscar));

// ---------- Escrita: token valido + perfil admin ----------
router.post(
  '/',
  autenticar,
  autorizar('admin'),
  validate(criarProdutoSchema),
  asyncHandler(controller.criar)
);

router.put(
  '/:id',
  autenticar,
  autorizar('admin'),
  validate(idParamSchema, 'params'),
  validate(atualizarProdutoSchema),
  asyncHandler(controller.atualizar)
);

router.delete(
  '/:id',
  autenticar,
  autorizar('admin'),
  validate(idParamSchema, 'params'),
  asyncHandler(controller.remover)
);

export default router;
