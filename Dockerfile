# Imagem enxuta para deploy (Render, Railway, Fly.io, Cloud Run).
FROM node:22-alpine

WORKDIR /app

# As dependencias sao copiadas antes do codigo para aproveitar o cache de camadas:
# mudar um arquivo de src nao reinstala node_modules.
COPY package*.json ./
RUN npm ci --omit=dev

COPY src ./src

ENV NODE_ENV=production
EXPOSE 3000

# Roda como usuario sem privilegios (a imagem node ja traz o usuario "node").
USER node

CMD ["node", "src/server.js"]
