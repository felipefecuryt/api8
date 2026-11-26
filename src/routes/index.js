import { Router } from 'express';
import validate from '../middlewares/validate.js';
import asyncHandler from '../middlewares/asyncHandler.js';
import autenticar from '../middlewares/autenticar.js';
import { registerSchema, loginSchema } from '../schemas/auth.schema.js';
import * as auth from '../controllers/auth.controller.js';
import produtoRoutes from './produto.routes.js';
import usuarioRoutes from './usuario.routes.js';

const routes = Router();

routes.get('/health', (_req, res) =>
  res.json({ status: 200, uptime: process.uptime(), timestamp: new Date().toISOString() })
);

// ---------- Autenticacao ----------
routes.post('/register', validate(registerSchema), asyncHandler(auth.register));
routes.post('/login', validate(loginSchema), asyncHandler(auth.login));
routes.get('/perfil', autenticar, asyncHandler(auth.perfil));

// ---------- Recursos ----------
routes.use('/produtos', produtoRoutes);
routes.use('/usuarios', usuarioRoutes);

export default routes;
