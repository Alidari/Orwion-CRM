# Aşama 1: Builder (Derleme Aşaması)
FROM node:22-alpine AS builder

WORKDIR /app

# Paket dosyalarını kopyala
COPY package.json yarn.lock ./
COPY prisma ./prisma/

# Builder'da devDependencies gerekli (nest, typescript vb.)
# Coolify NODE_ENV=production inject edebilir, burada override ediyoruz
ENV NODE_ENV=development

# BÜTÜN paketleri (dev dahil) kur
RUN yarn install --frozen-lockfile

# Tüm kodu kopyala
COPY . .

# Prisma'yı oluştur ve kodu derle (dist klasörünü yarat)
RUN npx prisma generate
RUN yarn build

# Aşama 2: Production (Canlı Ortam Aşaması)
FROM node:22-alpine

WORKDIR /app

ENV NODE_ENV=production

# Sadece çalışmak için gereken (production) paketleri kur
COPY package.json yarn.lock ./
COPY prisma ./prisma/
RUN yarn install --production --frozen-lockfile
RUN npx prisma generate

# Derlenmiş kodu (dist) birinci aşamadan (builder'dan) alıp buraya kopyala
COPY --from=builder /app/dist ./dist

# Uygulamayı başlat
CMD ["sh", "-c", "npx prisma migrate deploy && node dist/src/main.js"]