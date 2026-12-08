# Get version from package.json (default to 'unknown' if not provided)
ARG APP_VERSION="unknown"

# Stage 1: Build the Vite application
# Pinned by digest for reproducible builds and supply chain security
# To update: docker pull node:26-alpine && docker inspect --format='{{index .RepoDigests 0}}' node:26-alpine
FROM docker.io/node:26-alpine@sha256:25872ce423ce85ce4998f8add762111cafba01acd22447fb776e30ec0b11938b AS builder

# Create non-root user for security
RUN addgroup -g 1001 -S nodejs && \
    adduser -S -u 1001 -G nodejs nodejs

WORKDIR /app

# Install dependencies first for better caching (lockfile-reproducible, same as CI)
COPY package*.json ./
RUN npm ci --quiet --no-audit --no-fund

# Copy source files
COPY . .

# Build the application
RUN npm run build

# Stage 2: Serve with Nginx
# Pinned by digest for reproducible builds and supply chain security
# To update: docker pull nginx:1.31.10-alpine && docker inspect --format='{{index .RepoDigests 0}}' nginx:1.31.10-alpine
FROM docker.io/nginx:1.31.10-alpine@sha256:54845972134f849c623fe5cfbedee7e1d35a5708c84a4f36bf9471a9b7aa673d

# Re-declare ARG for this stage
ARG APP_VERSION="unknown"

# Use the nginx user that already exists in the Alpine image
# Ensure directories exist with proper permissions
RUN mkdir -p /var/cache/nginx /var/log/nginx && \
    chown -R nginx:nginx /var/cache/nginx /var/log/nginx /usr/share/nginx/html

# Remove default Nginx files before copying our assets
RUN rm -rf /usr/share/nginx/html/*

# Copy custom Nginx configuration
COPY --chown=nginx:nginx nginx.conf /etc/nginx/conf.d/default.conf

# Copy the built static assets from the builder stage
COPY --from=builder --chown=nginx:nginx /app/dist /usr/share/nginx/html

# Health check
HEALTHCHECK --interval=30s --timeout=5s --start-period=10s --retries=3 \
  CMD wget --no-verbose --tries=1 --spider http://localhost/ || exit 1

# Note: Nginx master process runs as root (required for port < 1024)
# Worker processes run as nginx user (configured in /etc/nginx/nginx.conf)

# Expose port 80 (Nginx's default HTTP port)
EXPOSE 80

# Start Nginx
CMD ["nginx", "-g", "daemon off;"]
