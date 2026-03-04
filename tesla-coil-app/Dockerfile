FROM node:20-alpine

WORKDIR /app

# Copy dependency files first for better layer caching
COPY package.json package-lock.json ./

RUN npm ci --omit=dev

# Copy application source
COPY server.js ./
COPY public ./public

# HTTP + WebSocket
EXPOSE 3000
# OSC UDP receiver
EXPOSE 8000/udp

ENV NODE_ENV=production

CMD ["node", "server.js"]
