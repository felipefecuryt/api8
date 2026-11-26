import * as repo from '../repositories/produtoRepository.js';
import { consultar } from '../services/paginacao.js';
import { NotFoundError } from '../errors/index.js';
import { categoriasDisponiveis } from '../data/produtos.js';
import { CAMPOS_ORDENAVEIS, LIMITE_MAXIMO, LIMITE_PADRAO } from '../schemas/produto.query.schema.js';

/** GET /produtos - publico, paginado, com filtros e ordenacao. */
export const listar = async (req, res) => {
  const { data, meta } = consultar({
    lista: await repo.list(),
    query: req.query,
    rotaBase: '/produtos'
  });
  return res.status(200).json({ data, meta });
};

/** GET /produtos/:id - publico. */
export const buscar = async (req, res) => {
  const produto = await repo.findById(req.params.id);
  if (!produto) throw new NotFoundError(`Produto com id ${req.params.id} nao encontrado.`);
  return res.status(200).json({ status: 200, data: produto });
};

/** POST /produtos - restrito a admin. */
export const criar = async (req, res) => {
  const produto = await repo.create(req.body);
  return res.status(201).json({ status: 201, data: produto });
};

/** PUT /produtos/:id - restrito a admin. */
export const atualizar = async (req, res) => {
  const produto = await repo.update(req.params.id, req.body);
  if (!produto) throw new NotFoundError(`Produto com id ${req.params.id} nao encontrado.`);
  return res.status(200).json({ status: 200, data: produto });
};

/** DELETE /produtos/:id - restrito a admin. */
export const remover = async (req, res) => {
  const produto = await repo.remove(req.params.id);
  if (!produto) throw new NotFoundError(`Produto com id ${req.params.id} nao encontrado.`);
  return res.status(200).json({ status: 200, data: produto });
};

/** GET /produtos/meta/opcoes - publico: alimenta os seletores do frontend. */
export const opcoes = async (_req, res) =>
  res.status(200).json({
    data: {
      categorias: categoriasDisponiveis,
      ordenarPor: CAMPOS_ORDENAVEIS,
      order: ['asc', 'desc'],
      limitPadrao: LIMITE_PADRAO,
      limitMaximo: LIMITE_MAXIMO
    }
  });
