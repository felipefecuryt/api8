import { z } from 'zod';
import { categoriasDisponiveis } from '../data/produtos.js';

/** Corpo de criacao de produto (POST /produtos, restrito a admin). */
export const criarProdutoSchema = z
  .object({
    nome: z
      .string({ required_error: 'O campo nome e obrigatorio.' })
      .trim()
      .min(3, 'O nome deve ter ao menos 3 caracteres.')
      .max(120),
    categoria: z.enum(categoriasDisponiveis, {
      required_error: 'O campo categoria e obrigatorio.'
    }),
    preco: z
      .number({
        required_error: 'O campo preco e obrigatorio.',
        invalid_type_error: 'O preco deve ser um numero.'
      })
      .positive('O preco deve ser maior que 0.')
      .max(1000000, 'O preco informado e irreal.'),
    estoque: z
      .number({ invalid_type_error: 'O estoque deve ser um numero.' })
      .int('O estoque deve ser um numero inteiro.')
      .nonnegative('O estoque nao pode ser negativo.')
      .default(0),
    ativo: z.boolean({ invalid_type_error: 'ativo deve ser true ou false.' }).default(true),
    avaliacao: z
      .number({ invalid_type_error: 'A avaliacao deve ser um numero.' })
      .min(0, 'A avaliacao minima e 0.')
      .max(5, 'A avaliacao maxima e 5.')
      .default(0)
  })
  .strict();

/**
 * Corpo de atualizacao (PUT /produtos/:id).
 * Todos os campos sao opcionais, mas o corpo nao pode vir vazio - um PUT que
 * nao altera nada e quase sempre erro de quem chamou.
 */
export const atualizarProdutoSchema = criarProdutoSchema
  .partial()
  .refine((corpo) => Object.keys(corpo).length > 0, {
    message: 'Informe ao menos um campo para atualizar.'
  });

export const idParamSchema = z.object({
  id: z.coerce.number().int('O id deve ser um numero inteiro.').positive('O id deve ser maior que 0.')
});
