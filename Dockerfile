FROM node:22-alpine

# Prisma needs OpenSSL
RUN apk add --no-cache openssl

WORKDIR /app

COPY package*.json ./
COPY prisma ./prisma/
RUN npm ci && npx prisma generate

COPY . .

EXPOSE 3456

# Create or update tables, then serve
CMD ["sh", "-c", "npx prisma db push --skip-generate && node api/server.js"]
