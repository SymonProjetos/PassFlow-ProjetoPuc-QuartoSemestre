# Imagem única para todos os serviços do monorepo.
# Uso: docker build --build-arg APP=identity-service -t passflow/identity-service .

FROM node:22-alpine AS build
ARG APP
WORKDIR /app
COPY package*.json ./
RUN npm ci
COPY . .
RUN npx nest build ${APP}

FROM node:22-alpine AS runtime
ARG APP
ENV NODE_ENV=production
WORKDIR /app
COPY package*.json ./
RUN npm ci --omit=dev && npm cache clean --force
COPY --from=build /app/dist/apps/${APP} ./dist
USER node
CMD ["node", "dist/main.js"]
