FROM node:22-slim
WORKDIR /app
ENV NODE_ENV=production
COPY package*.json ./
RUN npm ci --omit=dev || npm install --omit=dev
COPY server.js ./
COPY spec ./spec
COPY lib ./lib
COPY public ./public
USER node
EXPOSE 8080
CMD ["node", "server.js"]
