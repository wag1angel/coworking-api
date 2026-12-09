# Steg 1: här installerar jag bara paketen som behövs i produktion
FROM node:24-alpine AS deps
WORKDIR /app
COPY package*.json ./
RUN npm ci --omit=dev

# Steg 2: den färdiga imagen. Jag kopierar bara in det som behövs för att köra appen.
FROM node:24-alpine
ENV NODE_ENV=production
WORKDIR /app
COPY --from=deps /app/node_modules ./node_modules
COPY package.json ./
COPY src ./src
COPY public ./public

# Jag kör appen som användaren node, inte som root (minsta privilegium).
# Därför måste node äga loggmappen.
RUN mkdir logs && chown node:node logs
USER node

EXPOSE 3000
CMD ["node", "src/server.js"]
