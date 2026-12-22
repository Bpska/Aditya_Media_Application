# ---- build stage ----
FROM node:24-alpine AS build
WORKDIR /app
COPY package*.json ./
RUN npm ci
COPY . .
RUN npx prisma generate && npm run build

# ---- run stage ----
FROM node:24-alpine AS run
WORKDIR /app
ENV NODE_ENV=production
RUN apk add --no-cache ffmpeg wget
COPY package*.json ./
RUN npm ci --omit=dev
COPY --from=build /app/dist ./dist
COPY --from=build /app/node_modules/.prisma ./node_modules/.prisma
RUN mkdir -p /app/uploads/tmp /app/uploads/videos
EXPOSE 5100
CMD ["node", "dist/main.js"]
