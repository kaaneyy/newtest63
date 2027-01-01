FROM node:24-bookworm-slim
WORKDIR /game/server
COPY server/package*.json ./
RUN --mount=type=secret,id=registry_ca \
    if [ -f /run/secrets/registry_ca ]; then export NODE_EXTRA_CA_CERTS=/run/secrets/registry_ca; fi; \
    npm ci --omit=dev --ignore-scripts --no-audit && npm cache clean --force
COPY --chown=node:node public /game/public
COPY scripts/offline-worker.cjs scripts/room-media.cjs /game/scripts/
COPY server/*.cjs server/schema.sql ./
RUN node ../scripts/room-media.cjs && chmod -R a+rX /game
USER node
EXPOSE 8080
CMD ["node","main.cjs"]
