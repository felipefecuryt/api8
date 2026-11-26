/**
 * Gera docs/EVIDENCIAS.md com as requisicoes e respostas REAIS da API.
 *
 * Sobe a aplicacao numa porta efemera, executa os fluxos de sucesso e os erros
 * esperados e grava a transcricao (metodo, rota, corpo enviado, status e corpo
 * recebido). Rode com: npm run evidencias
 *
 * O objetivo e que a evidencia seja reproduzivel: qualquer pessoa regenera o
 * arquivo e confere que os status continuam os mesmos.
 */
process.env.NODE_ENV = process.env.NODE_ENV ?? 'test';
process.env.JWT_SECRET = process.env.JWT_SECRET ?? 'segredo-local-para-gerar-evidencias-com-32-chars';
process.env.BCRYPT_ROUNDS = process.env.BCRYPT_ROUNDS ?? '6';

import { writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import path from 'node:path';
import app from '../src/app.js';
import { garantirAdmin } from '../src/services/auth.service.js';

const DIR = path.dirname(fileURLToPath(import.meta.url));
const ADMIN = { email: 'admin@exemplo.com', senha: 'admin12345' };
const COMUM = { nome: 'Ana Souza', email: 'ana@exemplo.com', senha: 'senhaforte123' };

const server = app.listen(0);
await new Promise((resolve) => server.once('listening', resolve));
const base = `http://127.0.0.1:${server.address().port}`;
await garantirAdmin();

const secoes = [];
let secaoAtual = null;

const secao = (titulo, descricao) => {
  secaoAtual = { titulo, descricao, itens: [] };
  secoes.push(secaoAtual);
};

/** Executa a requisicao e registra a transcricao. */
const capturar = async (rotulo, metodo, rota, { corpo, token, raw } = {}) => {
  const headers = {};
  if (corpo !== undefined || raw !== undefined) headers['Content-Type'] = 'application/json';
  if (token) headers.Authorization = `Bearer ${token}`;

  const res = await fetch(`${base}${rota}`, {
    method: metodo,
    headers,
    body: raw ?? (corpo === undefined ? undefined : JSON.stringify(corpo))
  });

  const recebido = await res.json().catch(() => null);

  secaoAtual.itens.push({
    rotulo,
    metodo,
    rota,
    enviado: raw ?? corpo,
    token: Boolean(token),
    status: res.status,
    recebido
  });

  return { status: res.status, corpo: recebido };
};

/** Encurta o token e as listas longas, para a evidencia caber na tela. */
const formatar = (valor) => {
  if (valor === undefined) return null;
  if (typeof valor === 'string') return valor;

  const copia = structuredClone(valor);

  if (copia?.data?.token) copia.data.token = `${copia.data.token.slice(0, 24)}... (truncado)`;
  if (Array.isArray(copia?.data) && copia.data.length > 2) {
    const total = copia.data.length;
    copia.data = [...copia.data.slice(0, 2), `... (${total - 2} itens omitidos nesta evidencia)`];
  }

  return copia;
};

// ---------------------------------------------------------------------------
secao('1. Fluxo de sucesso', 'Cadastro, login e acesso a rota protegida com o token recebido.');

await capturar('Cadastro de usuario comum', 'POST', '/register', { corpo: COMUM });

const loginComum = await capturar('Login do usuario comum', 'POST', '/login', {
  corpo: { email: COMUM.email, senha: COMUM.senha }
});
const tokenComum = loginComum.corpo.data.token;

await capturar('Rota protegida com token valido', 'GET', '/perfil', { token: tokenComum });

const loginAdmin = await capturar('Login do administrador', 'POST', '/login', { corpo: ADMIN });
const tokenAdmin = loginAdmin.corpo.data.token;

// ---------------------------------------------------------------------------
secao(
  '2. CRUD de produtos (escrita restrita a admin)',
  'Criacao, leitura, atualizacao e remocao com token de administrador.'
);

const criado = await capturar('Admin cria produto', 'POST', '/produtos', {
  token: tokenAdmin,
  corpo: {
    nome: 'Teclado Mecanico',
    categoria: 'eletronicos',
    preco: 349.9,
    estoque: 25,
    avaliacao: 4.5
  }
});
const idProduto = criado.corpo.data.id;

await capturar('Leitura publica do produto criado', 'GET', `/produtos/${idProduto}`);
await capturar('Admin atualiza o preco', 'PUT', `/produtos/${idProduto}`, {
  token: tokenAdmin,
  corpo: { preco: 299.9, estoque: 10 }
});
await capturar('Admin remove o produto', 'DELETE', `/produtos/${idProduto}`, { token: tokenAdmin });
await capturar('Produto removido deixa de existir (404)', 'GET', `/produtos/${idProduto}`);

// ---------------------------------------------------------------------------
secao(
  '3. Paginacao, filtros e metadados',
  'Resposta no formato data + meta, com links de navegacao.'
);

await capturar('Pagina 2 com 5 itens', 'GET', '/produtos?page=2&limit=5');
await capturar('limit acima do teto e reduzido a 100', 'GET', '/produtos?limit=9999999');
await capturar(
  'Filtros combinados e intervalo de preco',
  'GET',
  '/produtos?categoria=eletronicos&ativo=true&minPrice=100&maxPrice=500&sort=preco&order=desc'
);

// ---------------------------------------------------------------------------
secao('4. Erros esperados', 'Os erros planejados da API, todos no mesmo contrato JSON.');

await capturar('401 - rota protegida sem token', 'GET', '/perfil');
await capturar('401 - token adulterado', 'GET', '/perfil', {
  token: `${tokenComum.slice(0, -4)}aaaa`
});
await capturar('401 - credenciais incorretas', 'POST', '/login', {
  corpo: { email: COMUM.email, senha: 'senha-errada-123' }
});
await capturar('403 - perfil comum em rota administrativa', 'POST', '/produtos', {
  token: tokenComum,
  corpo: { nome: 'Produto Proibido', categoria: 'eletronicos', preco: 10 }
});
await capturar('400 - dados invalidos no cadastro', 'POST', '/register', {
  corpo: { nome: 'Jo', email: 'invalido', senha: '123' }
});
await capturar('400 - parametro de query desconhecido', 'GET', '/produtos?pagina=2');
await capturar('400 - JSON malformado', 'POST', '/login', { raw: '{"email":"a@a.com",}' });
await capturar('404 - recurso inexistente', 'GET', '/produtos/999999');
await capturar('404 - rota inexistente', 'GET', '/rota-que-nao-existe');
await capturar('409 - e-mail duplicado', 'POST', '/register', { corpo: COMUM });

// ---------------------------------------------------------------------------
server.close();

const linhas = [
  '# Evidencias de funcionamento',
  '',
  '> Arquivo **gerado automaticamente** por `npm run evidencias`',
  `> (\`docs/gerar-evidencias.mjs\`). Ultima geracao: ${new Date().toISOString()}.`,
  '',
  'Cada item abaixo e uma requisicao real executada contra a API, com o status e o corpo',
  'que a aplicacao devolveu. Tokens aparecem truncados e listas longas sao abreviadas',
  'apenas para caber na pagina; nada mais foi editado a mao.',
  '',
  'Para reproduzir: `npm install && npm run evidencias`.',
  '',
  '## Resumo',
  '',
  '| # | Cenario | Esperado | Obtido |',
  '|---|---|---|---|'
];

let indice = 0;
for (const s of secoes) {
  for (const item of s.itens) {
    indice += 1;
    const esperado = item.rotulo.match(/(?:^|\()(\d{3})(?:\)|\s)/)?.[1] ?? 'sucesso';
    linhas.push(`| ${indice} | ${item.rotulo} | ${esperado} | **${item.status}** |`);
  }
}

linhas.push('');

for (const s of secoes) {
  linhas.push(`## ${s.titulo}`, '', s.descricao, '');

  for (const item of s.itens) {
    linhas.push(`### ${item.rotulo}`, '');
    linhas.push('```http');
    linhas.push(`${item.metodo} ${item.rota}`);
    if (item.token) linhas.push('Authorization: Bearer <token>');
    if (item.enviado !== undefined && item.enviado !== null) {
      linhas.push('Content-Type: application/json');
      linhas.push('');
      linhas.push(
        typeof item.enviado === 'string' ? item.enviado : JSON.stringify(item.enviado, null, 2)
      );
    }
    linhas.push('```', '');
    linhas.push(`**Status: ${item.status}**`, '');
    linhas.push('```json');
    linhas.push(JSON.stringify(formatar(item.recebido), null, 2));
    linhas.push('```', '');
  }
}

writeFileSync(path.join(DIR, 'EVIDENCIAS.md'), `${linhas.join('\n')}\n`);
console.log(`docs/EVIDENCIAS.md gerado com ${indice} evidencias.`);
