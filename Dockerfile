# Ultra Hero: serwer domowy (np. ZimaOS). Budowa gry, potem lekki obraz z samym Node.
# SPDX-License-Identifier: GPL-3.0-or-later
FROM node:24-alpine AS build
WORKDIR /app
COPY package.json package-lock.json ./
RUN npm ci --ignore-scripts
COPY . .
RUN npm run build

FROM node:24-alpine
WORKDIR /app
ENV NODE_ENV=production PORT=8080 SONGS_DIR=/songs DATA_DIR=/data NODE_OPTIONS=--disable-warning=ExperimentalWarning
COPY package.json ./
COPY server/server.mjs server/store.mjs server/activity.mjs server/stats.mjs server/library.mjs server/progress.mjs server/campaignRules.mjs server/shop.mjs server/singers.mjs server/compat.mjs server/folders.mjs server/relay.mjs server/songCache.mjs server/rooms.mjs server/singers.json server/main.mjs ./server/
COPY --from=build /app/dist ./dist
RUN mkdir -p /songs /data && chown node:node /data
VOLUME /data
EXPOSE 8080
USER node
CMD ["node", "server/main.mjs"]
