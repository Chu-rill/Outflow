FROM node:22-slim
WORKDIR /app
RUN apt-get update && apt-get install -y --no-install-recommends openssl && rm -rf /var/lib/apt/lists/*
COPY package*.json ./
RUN npm ci
COPY . .
RUN npm run build
ENV NODE_ENV=production
USER node
# Applies any new migrations, then starts the API.
CMD ["sh", "-c", "npx prisma migrate deploy && node dist/main.js"]
