/**
 * Docker Config Generators
 *
 * generateBackendOnly(envVars)
 *   → Record<string, string> with: Dockerfile, docker-compose.yml, .env.example
 *
 * generateFullStack(envVars, frontendConfig)
 *   → Record<string, string> with: Dockerfile, Dockerfile.frontend, docker-compose.yml, nginx.conf, .env.example
 *
 * envVars – Record<string, string> with values for the 8 env vars
 * frontendConfig – { framework: string, projectDir: string, buildCommand: string }
 */

// ---------------------------------------------------------------------------
// Shared helpers
// ---------------------------------------------------------------------------

const ENV_KEYS = [
  'PORT',
  'MONGODB_URI',
  'JWT_SECRET',
  'JWT_EXPIRES_IN',
  'CORS_ORIGIN',
  'LOG_LEVEL',
  'RATE_LIMIT_WINDOW_MS',
  'RATE_LIMIT_MAX_REQUESTS',
];

function buildEnvExample(envVars) {
  const lines = [
    '# Server Configuration',
    `PORT=${envVars.PORT || '3000'}`,
    '',
    '# Database Configuration',
    `MONGODB_URI=${envVars.MONGODB_URI || 'mongodb://admin:password@mongodb:27017/backend-template?authSource=admin'}`,
    '',
    '# JWT Configuration',
    `JWT_SECRET=${envVars.JWT_SECRET || 'your-super-secret-jwt-key-change-this-in-production'}`,
    `JWT_EXPIRES_IN=${envVars.JWT_EXPIRES_IN || '7d'}`,
    '',
    '# CORS Configuration',
    `CORS_ORIGIN=${envVars.CORS_ORIGIN || 'http://localhost:5173'}`,
    '',
    '# Logging Configuration',
    `LOG_LEVEL=${envVars.LOG_LEVEL || 'info'}`,
    '',
    '# Rate Limiting',
    `RATE_LIMIT_WINDOW_MS=${envVars.RATE_LIMIT_WINDOW_MS || '900000'}`,
    `RATE_LIMIT_MAX_REQUESTS=${envVars.RATE_LIMIT_MAX_REQUESTS || '100'}`,
  ];
  return lines.join('\n') + '\n';
}

function buildBackendDockerfile() {
  return `# Build stage
FROM node:18-alpine AS builder

WORKDIR /app

# Copy package files
COPY package*.json ./

# Install dependencies
RUN npm install --production

# Runtime stage
FROM node:18-alpine

WORKDIR /app

# Create non-root user for security
RUN addgroup -g 1001 -S nodejs && adduser -S nodejs -u 1001

# Copy node_modules from builder
COPY --from=builder --chown=nodejs:nodejs /app/node_modules ./node_modules

# Copy application code
COPY --chown=nodejs:nodejs . .

# Switch to non-root user
USER nodejs

# Expose port
EXPOSE 3000

# Health check
HEALTHCHECK --interval=30s --timeout=10s --start-period=5s --retries=3 \\
  CMD node -e "require('http').get('http://localhost:3000/health', (r) => {if (r.statusCode !== 200) throw new Error(r.statusCode)})"

# Start application
CMD ["node", "server.js"]
`;
}

// ---------------------------------------------------------------------------
// Backend-Only
// ---------------------------------------------------------------------------

export function generateBackendOnly(envVars = {}) {
  const ev = { ...envVars };
  const files = {};

  // Dockerfile – multi-stage build matching existing template
  files['Dockerfile'] = buildBackendDockerfile();

  // docker-compose.yml – 2 services: backend + MongoDB
  const port = ev.PORT || '3000';
  files['docker-compose.yml'] = `version: '3.8'

services:
  # MongoDB Service
  mongodb:
    image: mongo:latest
    container_name: backend-mongodb
    restart: unless-stopped
    environment:
      MONGO_INITDB_ROOT_USERNAME: admin
      MONGO_INITDB_ROOT_PASSWORD: password
      MONGO_INITDB_DATABASE: backend-template
    ports:
      - "27017:27017"
    volumes:
      - mongodb_data:/data/db
      - mongodb_config:/data/configdb
    networks:
      - backend-network
    healthcheck:
      test: echo 'db.runCommand("ping").ok' | mongosh localhost:27017/test --quiet
      interval: 10s
      timeout: 5s
      retries: 5

  # Backend Service
  backend:
    build:
      context: .
      dockerfile: Dockerfile
    container_name: backend-app
    restart: unless-stopped
    env_file:
      - .env
    environment:
      NODE_ENV: production
      PORT: ${port}
      MONGODB_URI: \${MONGODB_URI:-mongodb://admin:password@mongodb:27017/backend-template?authSource=admin}
      JWT_SECRET: \${JWT_SECRET:-your-super-secret-jwt-key-change-this-in-production}
      JWT_EXPIRES_IN: \${JWT_EXPIRES_IN:-7d}
      CORS_ORIGIN: \${CORS_ORIGIN:-http://localhost:5173}
      LOG_LEVEL: \${LOG_LEVEL:-info}
      RATE_LIMIT_WINDOW_MS: \${RATE_LIMIT_WINDOW_MS:-900000}
      RATE_LIMIT_MAX_REQUESTS: \${RATE_LIMIT_MAX_REQUESTS:-100}
    ports:
      - "${port}:${port}"
    volumes:
      - ./logs:/app/logs
    depends_on:
      mongodb:
        condition: service_healthy
    networks:
      - backend-network
    healthcheck:
      test: ["CMD", "node", "-e", "require('http').get('http://localhost:${port}/health', (r) => {if (r.statusCode !== 200) throw new Error(r.statusCode)})"]
      interval: 30s
      timeout: 10s
      retries: 3
      start_period: 5s

volumes:
  mongodb_data:
    driver: local
  mongodb_config:
    driver: local

networks:
  backend-network:
    driver: bridge
`;

  // .env.example
  files['.env.example'] = buildEnvExample(ev);

  return files;
}

// ---------------------------------------------------------------------------
// Full-Stack
// ---------------------------------------------------------------------------

export function generateFullStack(envVars = {}, frontendConfig = {}) {
  const ev = { ...envVars };
  const fc = {
    framework: frontendConfig.framework || 'react',
    projectDir: frontendConfig.projectDir || './frontend',
    buildCommand: frontendConfig.buildCommand || 'npm run build',
  };
  const files = {};

  // Backend Dockerfile – same multi-stage build
  files['Dockerfile'] = buildBackendDockerfile();

  // Frontend Dockerfile – multi-stage: Node.js build + Nginx serve
  files['Dockerfile.frontend'] = `# Build stage
FROM node:18-alpine AS builder

WORKDIR /app

# Copy package files
COPY package*.json ./

# Install dependencies
RUN npm ci

# Copy source code
COPY . .

# Build the application
RUN ${fc.buildCommand}

# Production stage
FROM nginx:alpine

# Copy built assets from builder
COPY --from=builder /app/dist /usr/share/nginx/html

# Copy nginx configuration
COPY nginx.conf /etc/nginx/conf.d/default.conf

# Expose port
EXPOSE 80

# Start nginx
CMD ["nginx", "-g", "daemon off;"]
`;

  // nginx.conf – proxy_pass /api to backend service
  files['nginx.conf'] = `server {
    listen 80;
    server_name localhost;

    root /usr/share/nginx/html;
    index index.html;

    # Proxy API requests to backend service
    location /api {
        proxy_pass http://backend:${ev.PORT || '3000'};
        proxy_http_version 1.1;
        proxy_set_header Upgrade $http_upgrade;
        proxy_set_header Connection 'upgrade';
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto $scheme;
        proxy_cache_bypass $http_upgrade;
    }

    # Proxy health endpoint
    location /health {
        proxy_pass http://backend:${ev.PORT || '3000'};
        proxy_http_version 1.1;
        proxy_set_header Host $host;
    }

    # Serve frontend – SPA fallback
    location / {
        try_files $uri $uri/ /index.html;
    }
}
`;

  // docker-compose.yml – 3 services: MongoDB, backend, frontend
  const port = ev.PORT || '3000';
  files['docker-compose.yml'] = `version: '3.8'

services:
  # MongoDB Service
  mongodb:
    image: mongo:latest
    container_name: fullstack-mongodb
    restart: unless-stopped
    environment:
      MONGO_INITDB_ROOT_USERNAME: admin
      MONGO_INITDB_ROOT_PASSWORD: password
      MONGO_INITDB_DATABASE: backend-template
    ports:
      - "27017:27017"
    volumes:
      - mongodb_data:/data/db
      - mongodb_config:/data/configdb
    networks:
      - app-network
    healthcheck:
      test: echo 'db.runCommand("ping").ok' | mongosh localhost:27017/test --quiet
      interval: 10s
      timeout: 5s
      retries: 5

  # Backend Service
  backend:
    build:
      context: .
      dockerfile: Dockerfile
    container_name: fullstack-backend
    restart: unless-stopped
    env_file:
      - .env
    environment:
      NODE_ENV: production
      PORT: ${port}
      MONGODB_URI: \${MONGODB_URI:-mongodb://admin:password@mongodb:27017/backend-template?authSource=admin}
      JWT_SECRET: \${JWT_SECRET:-your-super-secret-jwt-key-change-this-in-production}
      JWT_EXPIRES_IN: \${JWT_EXPIRES_IN:-7d}
      CORS_ORIGIN: \${CORS_ORIGIN:-http://localhost}
      LOG_LEVEL: \${LOG_LEVEL:-info}
      RATE_LIMIT_WINDOW_MS: \${RATE_LIMIT_WINDOW_MS:-900000}
      RATE_LIMIT_MAX_REQUESTS: \${RATE_LIMIT_MAX_REQUESTS:-100}
    ports:
      - "${port}:${port}"
    volumes:
      - ./logs:/app/logs
    depends_on:
      mongodb:
        condition: service_healthy
    networks:
      - app-network
    healthcheck:
      test: ["CMD", "node", "-e", "require('http').get('http://localhost:${port}/health', (r) => {if (r.statusCode !== 200) throw new Error(r.statusCode)})"]
      interval: 30s
      timeout: 10s
      retries: 3
      start_period: 5s

  # Frontend Service
  frontend:
    build:
      context: ${fc.projectDir}
      dockerfile: Dockerfile.frontend
    container_name: fullstack-frontend
    restart: unless-stopped
    ports:
      - "80:80"
    depends_on:
      backend:
        condition: service_healthy
    networks:
      - app-network
    healthcheck:
      test: ["CMD", "wget", "--no-verbose", "--tries=1", "--spider", "http://localhost:80"]
      interval: 30s
      timeout: 10s
      retries: 3
      start_period: 10s

volumes:
  mongodb_data:
    driver: local
  mongodb_config:
    driver: local

networks:
  app-network:
    driver: bridge
`;

  // .env.example
  files['.env.example'] = buildEnvExample(ev);

  return files;
}
