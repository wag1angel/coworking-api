# Steg 1: installera bara paketen som behövs i produktion
FROM node:24-alpine AS deps
WORKDIR /app
COPY package*.json ./
RUN npm ci --omit=dev

# Steg 2: den färdiga imagen. Bara det som behövs för att köra kopieras hit.
FROM node:24-alpine
ENV NODE_ENV=production
WORKDIR /app
COPY --from=deps /app/node_modules ./node_modules
COPY package.json ./
COPY src ./src
COPY public ./public

# Appen körs som användaren node, inte root (minsta privilegium).
# Loggmappen måste därför ägas av node.
RUN mkdir logs && chown node:node logs
USER node

EXPOSE 3000
CMD ["node", "src/server.js"]
