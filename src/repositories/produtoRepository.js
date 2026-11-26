import { produtos as semente } from '../data/produtos.js';

/**
 * Repositorio de produtos em memoria, com CRUD completo.
 *
 * A semente e copiada (nao referenciada) para que as alteracoes do CRUD nao
 * contaminem o modulo de dados - e para que `reset()` devolva a base ao estado
 * inicial entre testes.
 */
let produtos = semente.map((p) => ({ ...p }));
let proximoId = semente.length + 1;

export const list = async () => produtos;

export const findById = async (id) => produtos.find((p) => p.id === id) ?? null;

export const create = async (dados) => {
  const produto = { id: proximoId++, ...dados, criadoEm: new Date().toISOString() };
  produtos.push(produto);
  return produto;
};

export const update = async (id, dados) => {
  const produto = produtos.find((p) => p.id === id);
  if (!produto) return null;
  Object.assign(produto, dados, { atualizadoEm: new Date().toISOString() });
  return produto;
};

export const remove = async (id) => {
  const indice = produtos.findIndex((p) => p.id === id);
  if (indice === -1) return null;
  return produtos.splice(indice, 1)[0];
};

export const reset = () => {
  produtos = semente.map((p) => ({ ...p }));
  proximoId = semente.length + 1;
};
