# Build stage
FROM node:22-alpine AS builder
WORKDIR /app
COPY package*.json ./
RUN npm ci
COPY . .
RUN npm run build

# Production stage
FROM node:22-alpine
WORKDIR /app

# Install FFmpeg for video processing in production
RUN apk add --no-cache ffmpeg

COPY package*.json ./
# Install only production dependencies
RUN npm ci --omit=dev

COPY --from=builder /app/dist ./dist

# Create uploads directory
RUN mkdir -p /app/uploads && chown node:node /app/uploads

USER node
EXPOSE 4000
CMD ["npm", "start"]
