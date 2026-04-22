/**
 * Export Service
 *
 * Orchestrates full project export by assembling base files, entity code,
 * frontend code, Docker config, and README into a single ZIP download.
 */

import {
  toCamelCase,
  toPlural,
  generateModelTemplate,
  generateRepositoryTemplate,
  generateServiceTemplate,
  generateControllerTemplate,
  generateRoutesTemplate,
  generateValidatorsTemplate,
} from '../generators/entityTemplates';
import { generateFrontendProject } from '../generators/frontendCode';
import { generateBackendOnly, generateFullStack } from '../generators/dockerConfig';
import { createZip, downloadBlob } from '../utils/zipExport';
import { toKebabCase } from '../utils/projectSerializer';

// ---------------------------------------------------------------------------
// Base file generators
// ---------------------------------------------------------------------------

export function generateBaseFiles(projectName) {
  const files = {};

  // server.js
  files['server.js'] = `require('dotenv').config();

const app = require('./src/app');
const { connectDB, disconnectDB } = require('./src/config/database');
const logger = require('./src/config/logger');

const PORT = process.env.PORT || 3000;
const NODE_ENV = process.env.NODE_ENV || 'development';

let server;

/**
 * Start the server
 */
const startServer = async () => {
  try {
    // Connect to MongoDB
    await connectDB();

    // Start Express server
    server = app.listen(PORT, () => {
      console.log('');
      console.log('='.repeat(50));
      console.log(\`  🚀 Backend API:  http://localhost:\${PORT}\`);
      console.log(\`  📡 Health:       http://localhost:\${PORT}/health\`);
      console.log(\`  🖥️  Frontend:     http://localhost:4173\`);
      console.log('='.repeat(50));
      console.log('');
      logger.info(\`Server started successfully\`, {
        port: PORT,
        environment: NODE_ENV,
        timestamp: new Date().toISOString(),
      });
    });

    // Handle graceful shutdown
    process.on('SIGTERM', gracefulShutdown);
    process.on('SIGINT', gracefulShutdown);
  } catch (error) {
    logger.error('Failed to start server', {
      error: error.message,
      stack: error.stack,
    });
    process.exit(1);
  }
};

/**
 * Graceful shutdown
 */
const gracefulShutdown = async () => {
  logger.info('Received shutdown signal, closing gracefully...');

  if (server) {
    server.close(async () => {
      logger.info('HTTP server closed');

      try {
        await disconnectDB();
        logger.info('Database connection closed');
        process.exit(0);
      } catch (error) {
        logger.error('Error closing database connection', {
          error: error.message,
        });
        process.exit(1);
      }
    });

    // Force shutdown after 10 seconds
    setTimeout(() => {
      logger.error('Forced shutdown after timeout');
      process.exit(1);
    }, 10000);
  }
};

// Handle uncaught exceptions
process.on('uncaughtException', (error) => {
  logger.error('Uncaught Exception', {
    error: error.message,
    stack: error.stack,
  });
  process.exit(1);
});

// Handle unhandled promise rejections
process.on('unhandledRejection', (reason, promise) => {
  logger.error('Unhandled Rejection', {
    reason: reason instanceof Error ? reason.message : String(reason),
    promise: String(promise),
  });
  process.exit(1);
});

// Start the server
startServer();

module.exports = server;
`;

  // package.json
  files['package.json'] = JSON.stringify({
    name: toKebabCase(projectName),
    version: '1.0.0',
    description: `Backend API for ${projectName}`,
    main: 'server.js',
    scripts: {
      start: 'node server.js',
      dev: 'nodemon server.js',
      test: 'jest --detectOpenHandles',
      'test:watch': 'jest --watch',
      lint: 'eslint src/',
      'lint:fix': 'eslint src/ --fix',
    },
    keywords: ['nodejs', 'express', 'mongodb', 'jwt', 'authentication'],
    author: '',
    license: 'MIT',
    dependencies: {
      bcryptjs: '^2.4.3',
      cors: '^2.8.5',
      dotenv: '^16.3.1',
      express: '^4.18.2',
      'express-rate-limit': '^7.1.5',
      helmet: '^7.1.0',
      joi: '^17.11.0',
      jsonwebtoken: '^9.0.2',
      mongoose: '^8.0.0',
      winston: '^3.11.0',
    },
    devDependencies: {
      eslint: '^8.54.0',
      jest: '^29.7.0',
      nodemon: '^3.0.2',
    },
    engines: {
      node: '>=18.0.0',
      npm: '>=9.0.0',
    },
  }, null, 2) + '\n';

  // src/config/database.js
  files['src/config/database.js'] = `const mongoose = require('mongoose');
const logger = require('./logger');

/**
 * Connect to MongoDB with retry logic
 * Implements exponential backoff for connection failures
 */
const connectDB = async () => {
  const maxRetries = 5;
  let retries = 0;

  const connect = async () => {
    try {
      const mongoUri = process.env.MONGODB_URI || 'mongodb://localhost:27017/backend-template';
      
      await mongoose.connect(mongoUri, {
        useNewUrlParser: true,
        useUnifiedTopology: true,
      });

      logger.info(\`MongoDB connected successfully to \${mongoUri}\`);
      return true;
    } catch (error) {
      retries++;
      const delay = Math.min(1000 * Math.pow(2, retries), 30000);

      if (retries < maxRetries) {
        logger.warn(
          \`MongoDB connection failed (attempt \${retries}/\${maxRetries}). Retrying in \${delay}ms...\`,
          { error: error.message }
        );
        await new Promise(resolve => setTimeout(resolve, delay));
        return connect();
      } else {
        logger.error('MongoDB connection failed after maximum retries', {
          error: error.message,
          retries: maxRetries,
        });
        throw error;
      }
    }
  };

  return connect();
};

/**
 * Disconnect from MongoDB gracefully
 */
const disconnectDB = async () => {
  try {
    await mongoose.disconnect();
    logger.info('MongoDB disconnected successfully');
  } catch (error) {
    logger.error('Error disconnecting from MongoDB', { error: error.message });
    throw error;
  }
};

/**
 * Get MongoDB connection status
 */
const getConnectionStatus = () => {
  return mongoose.connection.readyState === 1;
};

module.exports = {
  connectDB,
  disconnectDB,
  getConnectionStatus,
};
`;

  // src/config/logger.js
  files['src/config/logger.js'] = `const winston = require('winston');
const path = require('path');

// Ensure logs directory exists
const logsDir = path.join(__dirname, '../../logs');

/**
 * Configure Winston logger with console and file transports
 */
const logger = winston.createLogger({
  level: process.env.LOG_LEVEL || 'info',
  format: winston.format.combine(
    winston.format.timestamp({ format: 'YYYY-MM-DD HH:mm:ss' }),
    winston.format.errors({ stack: true }),
    winston.format.splat(),
    winston.format.json()
  ),
  defaultMeta: { service: 'backend-template' },
  transports: [],
});

// Development: Console transport with readable formatting
if (process.env.NODE_ENV !== 'production') {
  logger.add(
    new winston.transports.Console({
      format: winston.format.combine(
        winston.format.colorize(),
        winston.format.printf(({ level, message, timestamp, ...meta }) => {
          const metaStr = Object.keys(meta).length ? JSON.stringify(meta, null, 2) : '';
          return \`\${timestamp} [\${level}]: \${message} \${metaStr}\`;
        })
      ),
    })
  );
}

// Production: File transports with rotation
if (process.env.NODE_ENV === 'production') {
  logger.add(
    new winston.transports.File({
      filename: path.join(logsDir, 'combined.log'),
      maxsize: 5242880,
      maxFiles: 5,
      format: winston.format.combine(
        winston.format.timestamp(),
        winston.format.json()
      ),
    })
  );

  logger.add(
    new winston.transports.File({
      filename: path.join(logsDir, 'error.log'),
      level: 'error',
      maxsize: 5242880,
      maxFiles: 5,
      format: winston.format.combine(
        winston.format.timestamp(),
        winston.format.json()
      ),
    })
  );
}

// Always add console in production for visibility
if (process.env.NODE_ENV === 'production') {
  logger.add(
    new winston.transports.Console({
      format: winston.format.combine(
        winston.format.timestamp(),
        winston.format.printf(({ level, message, timestamp }) => {
          return \`\${timestamp} [\${level}]: \${message}\`;
        })
      ),
    })
  );
}

module.exports = logger;
`;

  // src/middleware/auth.js
  files['src/middleware/auth.js'] = `const AuthService = require('../services/AuthService');
const AppError = require('../utils/AppError');

/**
 * JWT Authentication Middleware
 * Verifies JWT token from Authorization header and attaches user ID to request
 */
const authMiddleware = (req, res, next) => {
  try {
    const authHeader = req.headers.authorization;
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      throw new AppError('Authorization header missing or invalid', 401, {
        code: 'MISSING_TOKEN',
      });
    }

    const token = authHeader.substring(7);
    const decoded = AuthService.verifyToken(token);

    req.userId = decoded.userId;
    req.user = { id: decoded.userId };

    next();
  } catch (error) {
    if (error instanceof AppError) {
      return next(error);
    }
    next(new AppError('Authentication failed', 401, { error: error.message }));
  }
};

/**
 * Optional Authentication Middleware
 */
const optionalAuthMiddleware = (req, res, next) => {
  try {
    const authHeader = req.headers.authorization;
    if (authHeader && authHeader.startsWith('Bearer ')) {
      const token = authHeader.substring(7);
      const decoded = AuthService.verifyToken(token);
      req.userId = decoded.userId;
      req.user = { id: decoded.userId };
    }
    next();
  } catch (error) {
    next();
  }
};

module.exports = {
  authMiddleware,
  optionalAuthMiddleware,
};
`;

  // src/middleware/errorHandler.js
  files['src/middleware/errorHandler.js'] = `const AppError = require('../utils/AppError');
const logger = require('../config/logger');

/**
 * Global Error Handler Middleware
 */
const errorHandler = (err, req, res, next) => {
  let statusCode = 500;
  let errorCode = 'INTERNAL_ERROR';
  let message = 'Internal server error';
  let details = null;

  if (err instanceof AppError) {
    statusCode = err.statusCode;
    message = err.message;
    details = err.details;
    errorCode = getErrorCode(statusCode, message);
  } else if (err.name === 'ValidationError') {
    statusCode = 400;
    message = 'Validation failed';
    errorCode = 'VALIDATION_ERROR';
    details = Object.values(err.errors).map(e => ({
      field: e.path,
      message: e.message,
    }));
  } else if (err.code === 11000) {
    statusCode = 409;
    message = 'Duplicate field value';
    errorCode = 'DUPLICATE_ERROR';
    const field = Object.keys(err.keyPattern)[0];
    details = { field };
  } else if (err.name === 'CastError') {
    statusCode = 400;
    message = 'Invalid ID format';
    errorCode = 'INVALID_ID';
    details = { field: err.path };
  } else if (err.name === 'JsonWebTokenError') {
    statusCode = 401;
    message = 'Invalid token';
    errorCode = 'INVALID_TOKEN';
  } else if (err.name === 'TokenExpiredError') {
    statusCode = 401;
    message = 'Token expired';
    errorCode = 'TOKEN_EXPIRED';
  } else {
    logger.error('Unexpected error', {
      error: err.message,
      stack: err.stack,
      url: req.originalUrl,
      method: req.method,
    });
  }

  const logLevel = statusCode >= 500 ? 'error' : 'warn';
  logger[logLevel](\`[\${statusCode}] \${message}\`, {
    errorCode,
    url: req.originalUrl,
    method: req.method,
    userId: req.userId,
    details,
    stack: process.env.NODE_ENV === 'development' ? err.stack : undefined,
  });

  const response = {
    success: false,
    statusCode,
    errorCode,
    message,
  };

  if (details) {
    response.details = details;
  }

  if (process.env.NODE_ENV === 'development' && err.stack) {
    response.stack = err.stack;
  }

  res.status(statusCode).json(response);
};

const getErrorCode = (statusCode, message) => {
  const codeMap = {
    400: 'BAD_REQUEST',
    401: 'UNAUTHORIZED',
    403: 'FORBIDDEN',
    404: 'NOT_FOUND',
    409: 'CONFLICT',
    429: 'TOO_MANY_REQUESTS',
    500: 'INTERNAL_ERROR',
  };
  return codeMap[statusCode] || 'INTERNAL_ERROR';
};

/**
 * 404 Not Found Handler
 */
const notFoundHandler = (req, res, next) => {
  const error = new AppError(\`Route \${req.originalUrl} not found\`, 404, {
    method: req.method,
    path: req.originalUrl,
  });
  next(error);
};

module.exports = {
  errorHandler,
  notFoundHandler,
};
`;

  // src/middleware/validator.js
  files['src/middleware/validator.js'] = `const AppError = require('../utils/AppError');

/**
 * Joi Validation Middleware Factory
 */
const validateRequest = (schema) => {
  return (req, res, next) => {
    try {
      const { error, value } = schema.validate(req.body, {
        abortEarly: false,
        stripUnknown: true,
      });

      if (error) {
        const details = error.details.map(err => ({
          field: err.path.join('.'),
          message: err.message,
          type: err.type,
        }));
        throw new AppError('Validation failed', 400, details);
      }

      req.body = value;
      next();
    } catch (err) {
      if (err instanceof AppError) {
        return next(err);
      }
      next(new AppError('Validation error', 400, { error: err.message }));
    }
  };
};

/**
 * Validate request parameters
 */
const validateParams = (schema) => {
  return (req, res, next) => {
    try {
      const { error, value } = schema.validate(req.params, {
        abortEarly: false,
        stripUnknown: true,
      });

      if (error) {
        const details = error.details.map(err => ({
          field: err.path.join('.'),
          message: err.message,
          type: err.type,
        }));
        throw new AppError('Validation failed', 400, details);
      }

      req.params = value;
      next();
    } catch (err) {
      if (err instanceof AppError) {
        return next(err);
      }
      next(new AppError('Validation error', 400, { error: err.message }));
    }
  };
};

/**
 * Validate request query
 */
const validateQuery = (schema) => {
  return (req, res, next) => {
    try {
      const { error, value } = schema.validate(req.query, {
        abortEarly: false,
        stripUnknown: true,
      });

      if (error) {
        const details = error.details.map(err => ({
          field: err.path.join('.'),
          message: err.message,
          type: err.type,
        }));
        throw new AppError('Validation failed', 400, details);
      }

      req.query = value;
      next();
    } catch (err) {
      if (err instanceof AppError) {
        return next(err);
      }
      next(new AppError('Validation error', 400, { error: err.message }));
    }
  };
};

module.exports = {
  validateRequest,
  validateParams,
  validateQuery,
};
`;

  // src/utils/AppError.js
  files['src/utils/AppError.js'] = `/**
 * Custom AppError class for consistent error handling
 */
class AppError extends Error {
  constructor(message, statusCode = 500, details = null) {
    super(message);
    this.statusCode = statusCode;
    this.details = details;
    this.isOperational = true;

    Error.captureStackTrace(this, this.constructor);
  }

  toJSON() {
    return {
      message: this.message,
      statusCode: this.statusCode,
      details: this.details,
      stack: process.env.NODE_ENV === 'development' ? this.stack : undefined,
    };
  }

  toString() {
    return \`[\${this.statusCode}] \${this.message}\${this.details ? \` - \${JSON.stringify(this.details)}\` : ''}\`;
  }
}

module.exports = AppError;
`;

  // src/utils/responses.js
  files['src/utils/responses.js'] = `/**
 * Standardized response formatting utilities
 */

const successResponse = (data, message = 'Success', statusCode = 200) => {
  return {
    success: true,
    statusCode,
    message,
    data,
  };
};

const errorResponse = (message, statusCode = 500, errorCode = 'INTERNAL_ERROR', details = null) => {
  return {
    success: false,
    statusCode,
    errorCode,
    message,
    details,
  };
};

const paginatedResponse = (data, total, page = 1, limit = 10, message = 'Success') => {
  return {
    success: true,
    statusCode: 200,
    message,
    data,
    pagination: {
      total,
      page,
      limit,
      pages: Math.ceil(total / limit),
    },
  };
};

const sendSuccess = (res, data, message = 'Success', statusCode = 200) => {
  res.status(statusCode).json(successResponse(data, message, statusCode));
};

const sendError = (res, message, statusCode = 500, errorCode = 'INTERNAL_ERROR', details = null) => {
  res.status(statusCode).json(errorResponse(message, statusCode, errorCode, details));
};

const sendPaginated = (res, data, total, page = 1, limit = 10, message = 'Success') => {
  res.status(200).json(paginatedResponse(data, total, page, limit, message));
};

module.exports = {
  successResponse,
  errorResponse,
  paginatedResponse,
  sendSuccess,
  sendError,
  sendPaginated,
};
`;

  // .env.example
  files['.env.example'] = `# Server Configuration
PORT=4000

# Database Configuration
MONGODB_URI=mongodb://localhost:27017/${toKebabCase(projectName)}

# JWT Configuration
JWT_SECRET=your-super-secret-jwt-key-change-this-in-production
JWT_EXPIRES_IN=7d

# CORS Configuration
CORS_ORIGIN=http://localhost:4173

# Logging Configuration
LOG_LEVEL=info

# Rate Limiting
RATE_LIMIT_WINDOW_MS=900000
RATE_LIMIT_MAX_REQUESTS=100
`;

  return files;
}

// ---------------------------------------------------------------------------
// Entity file generation
// ---------------------------------------------------------------------------

export function generateEntityFiles(entities) {
  const files = {};
  const nonAuthEntities = entities.filter(e => e.entityName !== 'Auth');

  for (const entity of nonAuthEntities) {
    const name = entity.entityName;
    const camelName = toCamelCase(name);

    files[`src/models/${name}.js`] = generateModelTemplate(entity);
    files[`src/repositories/${name}Repository.js`] = generateRepositoryTemplate(entity);
    files[`src/services/${name}Service.js`] = generateServiceTemplate(entity);
    files[`src/controllers/${name}Controller.js`] = generateControllerTemplate(entity);
    files[`src/routes/${camelName}Routes.js`] = generateRoutesTemplate(entity);
    files[`src/validators/${camelName}Schemas.js`] = generateValidatorsTemplate(entity);
  }

  return files;
}

// ---------------------------------------------------------------------------
// App.js generation
// ---------------------------------------------------------------------------

export function generateAppJs(entities) {
  // Exclude Auth and User — they have hardcoded imports below
  const customEntities = entities.filter(e => e.entityName !== 'Auth' && e.entityName !== 'User');

  const entityImports = customEntities.map(e => {
    const camelName = toCamelCase(e.entityName);
    return `const ${camelName}Routes = require('./routes/${camelName}Routes');`;
  }).join('\n');

  const entityRoutes = customEntities.map(e => {
    const camelName = toCamelCase(e.entityName);
    const plural = toPlural(camelName);
    return `app.use('/api/${plural}', ${camelName}Routes);`;
  }).join('\n');

  return `const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const rateLimit = require('express-rate-limit');
require('dotenv').config();

const logger = require('./config/logger');
const { errorHandler, notFoundHandler } = require('./middleware/errorHandler');
const authRoutes = require('./routes/authRoutes');
const userRoutes = require('./routes/userRoutes');
${entityImports}

const app = express();

// ============================================
// Security Middleware
// ============================================

app.use(helmet());

const allowedOrigins = (process.env.CORS_ORIGIN || 'http://localhost:5173')
  .split(',')
  .map(o => o.trim());
const corsOptions = {
  origin: function (origin, callback) {
    if (!origin) return callback(null, true);
    if (allowedOrigins.includes(origin)) {
      callback(null, true);
    } else {
      callback(null, true);
    }
  },
  credentials: true,
  optionsSuccessStatus: 200,
};
app.use(cors(corsOptions));

const limiter = rateLimit({
  windowMs: parseInt(process.env.RATE_LIMIT_WINDOW_MS) || 15 * 60 * 1000,
  max: parseInt(process.env.RATE_LIMIT_MAX_REQUESTS) || 100,
  message: 'Too many requests from this IP, please try again later.',
  standardHeaders: true,
  legacyHeaders: false,
});
app.use(limiter);

// ============================================
// Body Parser Middleware
// ============================================

app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ limit: '10mb', extended: true }));

// ============================================
// Request Logging Middleware
// ============================================

app.use((req, res, next) => {
  const startTime = Date.now();

  logger.info(\`\${req.method} \${req.originalUrl}\`, {
    ip: req.ip,
    userAgent: req.get('user-agent'),
  });

  res.on('finish', () => {
    const duration = Date.now() - startTime;
    const logLevel = res.statusCode >= 400 ? 'warn' : 'info';
    logger[logLevel](\`\${req.method} \${req.originalUrl} - \${res.statusCode}\`, {
      statusCode: res.statusCode,
      duration: \`\${duration}ms\`,
      ip: req.ip,
    });
  });

  next();
});

// ============================================
// Routes
// ============================================

// Health check route (public)
app.get('/health', (req, res) => {
  res.json({ status: 'ok', timestamp: new Date().toISOString() });
});

// Authentication routes (public)
app.use('/api/auth', authRoutes);

// User management routes (protected)
app.use('/api/users', userRoutes);

// Entity routes (protected)
${entityRoutes}

// ============================================
// Error Handling
// ============================================

app.use(notFoundHandler);
app.use(errorHandler);

module.exports = app;
`;
}

// ---------------------------------------------------------------------------
// Merge .env.example files
// ---------------------------------------------------------------------------

export function mergeEnvExamples(baseEnv, dockerEnv) {
  const parseEnv = (str) => {
    const keys = new Map();
    const lines = str.split('\n');
    for (const line of lines) {
      const trimmed = line.trim();
      if (!trimmed || trimmed.startsWith('#')) continue;
      const eqIdx = trimmed.indexOf('=');
      if (eqIdx === -1) continue;
      const key = trimmed.substring(0, eqIdx).trim();
      const value = trimmed.substring(eqIdx + 1).trim();
      keys.set(key, value);
    }
    return keys;
  };

  const baseKeys = parseEnv(baseEnv);
  const dockerKeys = parseEnv(dockerEnv);

  // Docker values take priority
  const merged = new Map([...baseKeys, ...dockerKeys]);

  const sections = [
    { header: '# Server Configuration', keys: ['PORT'] },
    { header: '# Database Configuration', keys: ['MONGODB_URI'] },
    { header: '# JWT Configuration', keys: ['JWT_SECRET', 'JWT_EXPIRES_IN'] },
    { header: '# CORS Configuration', keys: ['CORS_ORIGIN'] },
    { header: '# Logging Configuration', keys: ['LOG_LEVEL'] },
    { header: '# Rate Limiting', keys: ['RATE_LIMIT_WINDOW_MS', 'RATE_LIMIT_MAX_REQUESTS'] },
  ];

  const usedKeys = new Set();
  const lines = [];

  for (const section of sections) {
    lines.push(section.header);
    for (const key of section.keys) {
      if (merged.has(key)) {
        lines.push(`${key}=${merged.get(key)}`);
        usedKeys.add(key);
      }
    }
    lines.push('');
  }

  // Add any remaining keys not in known sections
  for (const [key, value] of merged) {
    if (!usedKeys.has(key)) {
      lines.push(`${key}=${value}`);
    }
  }

  return lines.join('\n').replace(/\n{3,}/g, '\n\n').trim() + '\n';
}

// ---------------------------------------------------------------------------
// README generation
// ---------------------------------------------------------------------------

export function generateReadme(project, mode) {
  const nonAuthEntities = (project.entities || []).filter(e => e.entityName !== 'Auth');

  const entityList = nonAuthEntities.map(e => {
    const fieldCount = e.fields ? e.fields.length : 0;
    return `- **${e.entityName}** — ${fieldCount} fields`;
  }).join('\n');

  const frontendInstructions = mode === 'full-stack' ? `
## Frontend

The \`frontend/\` directory contains a complete React/Vite application.

\`\`\`bash
cd frontend
npm install
npm run dev
\`\`\`

The frontend proxies API requests to \`http://localhost:4000\` by default.
` : '';

  return `# ${project.name}

## Entities

${entityList || '_No custom entities._'}

## Quick Start with Docker

\`\`\`bash
docker-compose up --build
\`\`\`

The backend will be available at \`http://localhost:4000\`.

## Running without Docker

1. Install dependencies:

\`\`\`bash
npm install
\`\`\`

2. Copy \`.env.example\` to \`.env\` and configure your environment variables:

\`\`\`bash
cp .env.example .env
\`\`\`

3. Start the server:

\`\`\`bash
node server.js
\`\`\`
${frontendInstructions}
## API Endpoints

- \`POST /api/auth/register\` — Register a new user
- \`POST /api/auth/login\` — Login and get JWT token
- \`GET /health\` — Health check
${nonAuthEntities.map(e => {
  const plural = toPlural(toCamelCase(e.entityName));
  return `- \`GET /api/${plural}\` — List all ${e.entityName}s
- \`POST /api/${plural}\` — Create a ${e.entityName}
- \`GET /api/${plural}/:id\` — Get a ${e.entityName} by ID
- \`PUT /api/${plural}/:id\` — Update a ${e.entityName}
- \`DELETE /api/${plural}/:id\` — Delete a ${e.entityName}`;
}).join('\n')}
`;
}

// ---------------------------------------------------------------------------
// Main orchestrator
// ---------------------------------------------------------------------------

export async function exportFullProject(project, mode = 'full-stack') {
  // 1. Base files
  const files = { ...generateBaseFiles(project.name) };

  // 2. Entity files
  const entityFiles = generateEntityFiles(project.entities || []);
  Object.assign(files, entityFiles);

  // 3. App.js
  files['src/app.js'] = generateAppJs(project.entities || []);

  // 4. Auth routes + service (built-in)
  files['src/routes/authRoutes.js'] = generateAuthRoutesTemplate();
  files['src/services/AuthService.js'] = generateAuthServiceTemplate();
  files['src/routes/userRoutes.js'] = generateUserRoutesTemplate();

  // 5. Docker config
  const dockerFiles = mode === 'full-stack'
    ? generateFullStack({ PORT: '4000' }, { framework: 'react', projectDir: './frontend', buildCommand: 'npm run build' })
    : generateBackendOnly({ PORT: '4000' });

  // Merge .env.example
  const baseEnv = files['.env.example'];
  const dockerEnv = dockerFiles['.env.example'] || '';
  const mergedEnv = mergeEnvExamples(baseEnv, dockerEnv);
  files['.env.example'] = mergedEnv;
  files['.env'] = mergedEnv; // Include a ready-to-use .env so docker-compose works immediately

  // Add Docker files (except .env.example which is already merged)
  for (const [path, content] of Object.entries(dockerFiles)) {
    if (path !== '.env.example') {
      files[path] = content;
    }
  }

  // 6. Frontend (if full-stack)
  if (mode === 'full-stack') {
    const nonAuthEntities = (project.entities || []).filter(e => e.entityName !== 'Auth');
    const frontendFiles = generateFrontendProject(nonAuthEntities, { backendUrl: 'http://localhost:4000' });
    for (const [path, content] of Object.entries(frontendFiles)) {
      files[`frontend/${path}`] = content;
    }
  }

  // 7. README
  files['README.md'] = generateReadme(project, mode);

  // 8. Create ZIP and download
  const blob = await createZip(files);
  const filename = `${toKebabCase(project.name)}-full.zip`;
  downloadBlob(blob, filename);
}

// ---------------------------------------------------------------------------
// Built-in auth/user route templates
// ---------------------------------------------------------------------------

function generateAuthRoutesTemplate() {
  return `const express = require('express');
const AuthService = require('../services/AuthService');
const { sendSuccess } = require('../utils/responses');
const { validateRequest } = require('../middleware/validator');
const Joi = require('joi');

const router = express.Router();

const registerSchema = Joi.object({
  name: Joi.string().min(2).max(50).required(),
  email: Joi.string().email().required(),
  password: Joi.string().min(6).required(),
});

const loginSchema = Joi.object({
  email: Joi.string().email().required(),
  password: Joi.string().required(),
});

router.post('/register', validateRequest(registerSchema), async (req, res, next) => {
  try {
    const result = await AuthService.register(req.body);
    sendSuccess(res, result, 'Registration successful', 201);
  } catch (error) { next(error); }
});

router.post('/login', validateRequest(loginSchema), async (req, res, next) => {
  try {
    const result = await AuthService.login(req.body.email, req.body.password);
    sendSuccess(res, result, 'Login successful');
  } catch (error) { next(error); }
});

module.exports = router;
`;
}

function generateAuthServiceTemplate() {
  return `const jwt = require('jsonwebtoken');
const bcrypt = require('bcryptjs');
const User = require('../models/User');
const AppError = require('../utils/AppError');

class AuthService {
  async register({ name, email, password }) {
    const existing = await User.findOne({ email });
    if (existing) {
      throw new AppError('Email already registered', 409);
    }

    const hashedPassword = await bcrypt.hash(password, 12);
    const user = new User({ username: name, email, password: hashedPassword });
    await user.save();

    const token = this.generateToken(user._id);
    return { token, user: { id: user._id, name: user.username, email: user.email } };
  }

  async login(email, password) {
    const user = await User.findOne({ email });
    if (!user) {
      throw new AppError('Invalid credentials', 401);
    }

    const isMatch = await bcrypt.compare(password, user.password);
    if (!isMatch) {
      throw new AppError('Invalid credentials', 401);
    }

    const token = this.generateToken(user._id);
    return { token, user: { id: user._id, name: user.username, email: user.email } };
  }

  generateToken(userId) {
    return jwt.sign({ userId }, process.env.JWT_SECRET || 'default-secret', {
      expiresIn: process.env.JWT_EXPIRES_IN || '7d',
    });
  }

  verifyToken(token) {
    return jwt.verify(token, process.env.JWT_SECRET || 'default-secret');
  }
}

module.exports = new AuthService();
`;
}

function generateUserRoutesTemplate() {
  return `const express = require('express');
const { authMiddleware } = require('../middleware/auth');
const { sendSuccess } = require('../utils/responses');
const User = require('../models/User');

const router = express.Router();

router.get('/me', authMiddleware, async (req, res, next) => {
  try {
    const user = await User.findById(req.userId).select('-password');
    sendSuccess(res, user, 'User retrieved successfully');
  } catch (error) { next(error); }
});

module.exports = router;
`;
}
