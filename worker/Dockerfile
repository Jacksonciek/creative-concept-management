# Media worker: sharp (images) + FFmpeg (videos). Runs as a long-lived poller.
FROM node:24-slim AS build
WORKDIR /app
RUN corepack enable
COPY package.json ./
RUN pnpm install --ignore-workspace
COPY tsconfig.json ./
COPY src ./src
RUN pnpm build && pnpm prune --prod --ignore-workspace

FROM node:24-slim
# ffmpeg for video; DejaVu so librsvg can render the text watermark.
RUN apt-get update \
  && apt-get install -y --no-install-recommends ffmpeg fonts-dejavu-core \
  && rm -rf /var/lib/apt/lists/*
WORKDIR /app
ENV NODE_ENV=production
COPY --from=build /app/node_modules ./node_modules
COPY --from=build /app/dist ./dist
COPY package.json ./
USER node
CMD ["node", "dist/index.js"]
