# Backend Template

A professional, reusable Node.js/Express backend template with layered architecture, JWT authentication, MongoDB integration, advanced logging, and Docker support.

## Features

- ✅ **JWT Authentication** - Secure token-based authentication with bcrypt password hashing
- ✅ **MongoDB Integration** - Mongoose ODM with schema validation
- ✅ **Advanced Logging** - Winston logger with console and file rotation
- ✅ **Error Handling** - Global error handler with consistent response format
- ✅ **Security** - Helmet headers, CORS, rate limiting
- ✅ **Docker Support** - Dockerfile and docker-compose for easy deployment
- ✅ **Layered Architecture** - Clean separation of concerns (Controllers → Services → Repositories → Models)
- ✅ **Input Validation** - Joi schema validation for all endpoints
- ✅ **Health Check** - Built-in health check endpoint

## Tech Stack

- **Runtime**: Node.js 18+
- **Framework**: Express 4.18
- **Database**: MongoDB with Mongoose 8.0
- **Authentication**: JWT with bcryptjs
- **Logging**: Winston 3.11
- **Validation**: Joi 17.11
- **Security**: Helmet, CORS, Rate Limiting
- **Containerization**: Docker & Docker Compose

## Project Structure

```
backend-template/
├── backend/                 # Backend API
│   ├── src/
│   │   ├── config/          # Configuration files
│   │   ├── controllers/     # HTTP request handlers
│   │   ├── services/        # Business logic
│   │   ├── repositories/    # Data access layer
│   │   ├── models/          # Mongoose schemas
│   │   ├── middleware/      # Express middleware
│   │   ├── routes/          # API routes
│   │   ├── utils/           # Utility functions
│   │   ├── validators/      # Joi schemas
│   │   └── app.js           # Express app setup
│   ├── logs/                # Application logs
│   ├── .env.example         # Environment variables template
│   ├── Dockerfile           # Docker image definition
│   ├── package.json         # Dependencies
│   └── server.js            # Application entry point
│
├── admin-panel/             # Admin GUI
│   ├── src/
│   │   ├── components/      # React components
│   │   ├── pages/           # Page components
│   │   ├── App.jsx          # Main app component
│   │   └── main.jsx         # Entry point
│   ├── index.html           # HTML template
│   ├── vite.config.js       # Vite configuration
│   ├── package.json         # Dependencies
│   └── README.md            # Admin panel docs
│
├── docker-compose.yml       # Docker Compose configuration
├── .gitignore               # Git ignore rules
└── README.md                # This file
```

## Installation

### Prerequisites

- Node.js 18+ and npm 9+
- MongoDB (local or Atlas)
- Docker & Docker Compose (optional)

### Local Setup - Backend

1. **Clone the repository**
   ```bash
   git clone https://github.com/Dramzii23/backend-template.git
   cd backend-template/backend
   ```

2. **Install dependencies**
   ```bash
   npm install
   ```

3. **Configure environment variables**
   ```bash
   cp .env.example .env
   # Edit .env with your configuration
   ```

4. **Start MongoDB** (if running locally)
   ```bash
   mongod
   ```

5. **Start the development server**
   ```bash
   npm run dev
   ```

   The server will start on `http://localhost:3000`

### Local Setup - Admin Panel

1. **Navigate to admin-panel**
   ```bash
   cd admin-panel
   ```

2. **Install dependencies**
   ```bash
   npm install
   ```

3. **Start the development server**
   ```bash
   npm run dev
   ```

   The admin panel will start on `http://localhost:5173`

### Docker Setup

1. **Build and start all services**
   ```bash
   docker-compose up -d
   ```

2. **View logs**
   ```bash
   docker-compose logs -f backend
   docker-compose logs -f admin
   ```

3. **Stop services**
   ```bash
   docker-compose down
   ```

4. **Access services**
   - Backend API: `http://localhost:3000`
   - Admin Panel: `http://localhost:5173`

## Environment Variables

Create a `.env` file based on `.env.example`:

```env
# Server Configuration
PORT=3000
NODE_ENV=development

# Database Configuration
MONGODB_URI=mongodb://localhost:27017/backend-template

# JWT Configuration
JWT_SECRET=your-super-secret-jwt-key-change-this-in-production
JWT_EXPIRES_IN=7d

# Logging Configuration
LOG_LEVEL=info

# CORS Configuration
CORS_ORIGIN=http://localhost:5173

# Rate Limiting
RATE_LIMIT_WINDOW_MS=900000
RATE_LIMIT_MAX_REQUESTS=100
```

## API Endpoints

### Authentication (Public)

#### Register User
```http
POST /api/auth/register
Content-Type: application/json

{
  "name": "John Doe",
  "email": "john@example.com",
  "password": "password123"
}
```

**Response (201 Created)**
```json
{
  "success": true,
  "statusCode": 201,
  "message": "User registered successfully",
  "data": {
    "user": {
      "_id": "507f1f77bcf86cd799439011",
      "name": "John Doe",
      "email": "john@example.com",
      "role": "user",
      "isActive": true,
      "createdAt": "2024-01-15T10:30:00Z",
      "updatedAt": "2024-01-15T10:30:00Z"
    },
    "token": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9..."
  }
}
```

#### Login User
```http
POST /api/auth/login
Content-Type: application/json

{
  "email": "john@example.com",
  "password": "password123"
}
```

**Response (200 OK)**
```json
{
  "success": true,
  "statusCode": 200,
  "message": "Login successful",
  "data": {
    "user": {
      "_id": "507f1f77bcf86cd799439011",
      "name": "John Doe",
      "email": "john@example.com",
      "role": "user",
      "isActive": true,
      "createdAt": "2024-01-15T10:30:00Z",
      "updatedAt": "2024-01-15T10:30:00Z"
    },
    "token": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9..."
  }
}
```

#### Get Profile (Protected)
```http
GET /api/auth/profile
Authorization: Bearer <token>
```

**Response (200 OK)**
```json
{
  "success": true,
  "statusCode": 200,
  "message": "Profile retrieved successfully",
  "data": {
    "_id": "507f1f77bcf86cd799439011",
    "name": "John Doe",
    "email": "john@example.com",
    "role": "user",
    "isActive": true,
    "createdAt": "2024-01-15T10:30:00Z",
    "updatedAt": "2024-01-15T10:30:00Z"
  }
}
```

#### Update Profile (Protected)
```http
PUT /api/auth/profile
Authorization: Bearer <token>
Content-Type: application/json

{
  "name": "Jane Doe",
  "email": "jane@example.com"
}
```

**Response (200 OK)**
```json
{
  "success": true,
  "statusCode": 200,
  "message": "Profile updated successfully",
  "data": {
    "_id": "507f1f77bcf86cd799439011",
    "name": "Jane Doe",
    "email": "jane@example.com",
    "role": "user",
    "isActive": true,
    "createdAt": "2024-01-15T10:30:00Z",
    "updatedAt": "2024-01-15T10:35:00Z"
  }
}
```

### User Management (Protected - Admin)

#### Get All Users
```http
GET /api/users?page=1&limit=10
Authorization: Bearer <admin-token>
```

**Response (200 OK)**
```json
{
  "success": true,
  "statusCode": 200,
  "message": "Users retrieved successfully",
  "data": [
    {
      "_id": "507f1f77bcf86cd799439011",
      "name": "John Doe",
      "email": "john@example.com",
      "role": "user",
      "isActive": true,
      "createdAt": "2024-01-15T10:30:00Z",
      "updatedAt": "2024-01-15T10:30:00Z"
    }
  ],
  "pagination": {
    "total": 1,
    "page": 1,
    "limit": 10,
    "pages": 1
  }
}
```

#### Get User by ID
```http
GET /api/users/:id
Authorization: Bearer <admin-token>
```

#### Update User
```http
PUT /api/users/:id
Authorization: Bearer <admin-token>
Content-Type: application/json

{
  "name": "Updated Name",
  "email": "updated@example.com",
  "role": "admin",
  "isActive": true
}
```

#### Delete User
```http
DELETE /api/users/:id
Authorization: Bearer <admin-token>
```

### Health Check (Public)

```http
GET /health
```

**Response (200 OK)**
```json
{
  "status": "ok",
  "timestamp": "2024-01-15T10:30:00Z",
  "uptime": 3600,
  "mongodb": "connected"
}
```

## Error Responses

### Validation Error (400)
```json
{
  "success": false,
  "statusCode": 400,
  "errorCode": "VALIDATION_ERROR",
  "message": "Validation failed",
  "details": [
    {
      "field": "email",
      "message": "Please provide a valid email address",
      "type": "string.email"
    }
  ]
}
```

### Unauthorized (401)
```json
{
  "success": false,
  "statusCode": 401,
  "errorCode": "UNAUTHORIZED",
  "message": "Invalid email or password"
}
```

### Conflict (409)
```json
{
  "success": false,
  "statusCode": 409,
  "errorCode": "CONFLICT",
  "message": "Email already exists",
  "details": {
    "field": "email"
  }
}
```

### Not Found (404)
```json
{
  "success": false,
  "statusCode": 404,
  "errorCode": "NOT_FOUND",
  "message": "User not found"
}
```

### Internal Server Error (500)
```json
{
  "success": false,
  "statusCode": 500,
  "errorCode": "INTERNAL_ERROR",
  "message": "Internal server error"
}
```

## Authentication

The API uses JWT (JSON Web Token) for authentication. Include the token in the `Authorization` header:

```
Authorization: Bearer <your-jwt-token>
```

Tokens expire after 7 days (configurable via `JWT_EXPIRES_IN`).

## Logging

Logs are managed by Winston and configured based on the environment:

- **Development**: Console output with readable formatting
- **Production**: File rotation with separate combined.log and error.log files

Log files are stored in the `logs/` directory.

## Rate Limiting

The API implements rate limiting to prevent abuse:

- **Default**: 100 requests per 15 minutes per IP address
- **Configurable**: Via `RATE_LIMIT_WINDOW_MS` and `RATE_LIMIT_MAX_REQUESTS` environment variables

When rate limit is exceeded, the API returns a 429 Too Many Requests response.

## CORS Configuration

CORS is configured to allow requests from specified origins:

- **Default**: `http://localhost:5173`
- **Configurable**: Via `CORS_ORIGIN` environment variable

## Security Features

- **Helmet**: Sets security-related HTTP headers
- **CORS**: Configurable cross-origin resource sharing
- **Rate Limiting**: Prevents abuse and DDoS attacks
- **Password Hashing**: bcryptjs with salt rounds
- **JWT**: Secure token-based authentication
- **Input Validation**: Joi schema validation
- **Error Handling**: Consistent error responses without exposing internal details

## Scripts

```bash
# Development
npm run dev          # Start with auto-reload (nodemon)

# Production
npm start            # Start server

# Testing
npm test             # Run tests
npm run test:watch   # Run tests in watch mode

# Linting
npm run lint         # Check code style
npm run lint:fix     # Fix code style issues
```

## Adapting for Your Project

To use this template for a new project:

1. Clone the template
2. Update `package.json` with your project name and details
3. Modify the User model if needed
4. Add new models, services, and routes as required
5. Update environment variables
6. Deploy using Docker or your preferred hosting

## Troubleshooting

### MongoDB Connection Failed
- Ensure MongoDB is running locally or check your `MONGODB_URI`
- For Docker: Ensure the MongoDB service is healthy with `docker-compose ps`

### Port Already in Use
- Change the `PORT` environment variable
- Or kill the process using the port: `lsof -ti:3000 | xargs kill -9`

### JWT Token Expired
- Generate a new token by logging in again
- Adjust `JWT_EXPIRES_IN` if needed

### CORS Errors
- Check that your frontend URL matches `CORS_ORIGIN`
- Ensure the Authorization header is included in requests

## Contributing

1. Follow the existing code structure and naming conventions
2. Add tests for new features
3. Update documentation as needed
4. Ensure all tests pass before submitting

## License

MIT

## Support

For issues or questions, please open an issue in the repository.


---

## 🎨 Cómo Adaptar el Template a Tu Proyecto

### Visión General del Proceso

El template ya incluye autenticación de usuarios. Para agregar nuevas funcionalidades, sigues este flujo:

```
┌─────────────────────────────────────────────────────────────┐
│ PASO 1: Identificar Datos                                   │
│ ¿Qué información necesita tu app? (Tareas, Productos, etc) │
└────────────────┬────────────────────────────────────────────┘
                 ↓
┌─────────────────────────────────────────────────────────────┐
│ PASO 2: Crear Modelo                                        │
│ Definir estructura en MongoDB (campos, tipos, validaciones) │
└────────────────┬────────────────────────────────────────────┘
                 ↓
┌─────────────────────────────────────────────────────────────┐
│ PASO 3: Crear Repositorio                                   │
│ Métodos para acceder a datos (crear, leer, actualizar, etc)│
└────────────────┬────────────────────────────────────────────┘
                 ↓
┌─────────────────────────────────────────────────────────────┐
│ PASO 4: Crear Servicio                                      │
│ Lógica de negocio (validaciones, cálculos, reglas)         │
└────────────────┬────────────────────────────────────────────┘
                 ↓
┌─────────────────────────────────────────────────────────────┐
│ PASO 5: Crear Controlador                                   │
│ Endpoints HTTP (recibir peticiones, devolver respuestas)   │
└────────────────┬────────────────────────────────────────────┘
                 ↓
┌─────────────────────────────────────────────────────────────┐
│ PASO 6: Crear Rutas                                         │
│ Conectar endpoints a controladores                          │
└────────────────┬────────────────────────────────────────────┘
                 ↓
┌─────────────────────────────────────────────────────────────┐
│ PASO 7: Registrar Rutas en app.js                           │
│ Agregar rutas a la aplicación principal                     │
└────────────────┬────────────────────────────────────────────┘
                 ↓
            ✅ ¡LISTO!
```

---

### Ejemplo Práctico: App de TODO LIST

Vamos a crear un backend para una app de tareas. Seguiremos los 7 pasos.

#### PASO 1: Identificar Datos

**¿Qué información necesitamos?**

Una tarea tiene:
- Título (texto)
- Descripción (texto)
- Estado (pendiente, completada)
- Fecha de creación
- Usuario propietario

#### PASO 2: Crear Modelo

Crea el archivo `src/models/Task.js`:

```javascript
const mongoose = require('mongoose');

const taskSchema = new mongoose.Schema(
  {
    title: {
      type: String,
      required: [true, 'Title is required'],
      minlength: [3, 'Title must be at least 3 characters'],
      maxlength: [100, 'Title cannot exceed 100 characters'],
    },
    description: {
      type: String,
      maxlength: [500, 'Description cannot exceed 500 characters'],
    },
    status: {
      type: String,
      enum: ['pending', 'completed'],
      default: 'pending',
    },
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: [true, 'Task must belong to a user'],
    },
  },
  { timestamps: true }
);

module.exports = mongoose.model('Task', taskSchema);
```

#### PASO 3: Crear Repositorio

Crea el archivo `src/repositories/TaskRepository.js`:

```javascript
const Task = require('../models/Task');
const AppError = require('../utils/AppError');

class TaskRepository {
  async createTask(taskData) {
    try {
      const task = new Task(taskData);
      await task.save();
      return task;
    } catch (error) {
      if (error.name === 'ValidationError') {
        const details = Object.values(error.errors).map(err => ({
          field: err.path,
          message: err.message,
        }));
        throw new AppError('Validation failed', 400, details);
      }
      throw new AppError('Failed to create task', 500);
    }
  }

  async findByUserId(userId) {
    try {
      return await Task.find({ userId }).sort({ createdAt: -1 });
    } catch (error) {
      throw new AppError('Failed to fetch tasks', 500);
    }
  }

  async findById(taskId) {
    try {
      const task = await Task.findById(taskId);
      if (!task) {
        throw new AppError('Task not found', 404);
      }
      return task;
    } catch (error) {
      if (error instanceof AppError) throw error;
      throw new AppError('Failed to fetch task', 500);
    }
  }

  async updateTask(taskId, updateData) {
    try {
      const task = await Task.findByIdAndUpdate(taskId, updateData, {
        new: true,
        runValidators: true,
      });
      if (!task) {
        throw new AppError('Task not found', 404);
      }
      return task;
    } catch (error) {
      if (error instanceof AppError) throw error;
      throw new AppError('Failed to update task', 500);
    }
  }

  async deleteTask(taskId) {
    try {
      const task = await Task.findByIdAndDelete(taskId);
      if (!task) {
        throw new AppError('Task not found', 404);
      }
      return task;
    } catch (error) {
      if (error instanceof AppError) throw error;
      throw new AppError('Failed to delete task', 500);
    }
  }
}

module.exports = new TaskRepository();
```

#### PASO 4: Crear Servicio

Crea el archivo `src/services/TaskService.js`:

```javascript
const TaskRepository = require('../repositories/TaskRepository');
const AppError = require('../utils/AppError');
const logger = require('../config/logger');

class TaskService {
  async createTask(userId, taskData) {
    try {
      const task = await TaskRepository.createTask({
        ...taskData,
        userId,
      });
      logger.info(`Task created by user ${userId}`);
      return task;
    } catch (error) {
      if (error instanceof AppError) throw error;
      throw new AppError('Failed to create task', 500);
    }
  }

  async getUserTasks(userId) {
    try {
      return await TaskRepository.findByUserId(userId);
    } catch (error) {
      if (error instanceof AppError) throw error;
      throw new AppError('Failed to fetch tasks', 500);
    }
  }

  async getTaskById(taskId, userId) {
    try {
      const task = await TaskRepository.findById(taskId);
      
      // Verificar que el usuario es propietario
      if (task.userId.toString() !== userId) {
        throw new AppError('Not authorized to access this task', 403);
      }
      
      return task;
    } catch (error) {
      if (error instanceof AppError) throw error;
      throw new AppError('Failed to fetch task', 500);
    }
  }

  async updateTask(taskId, userId, updateData) {
    try {
      const task = await TaskRepository.findById(taskId);
      
      // Verificar que el usuario es propietario
      if (task.userId.toString() !== userId) {
        throw new AppError('Not authorized to update this task', 403);
      }
      
      const updatedTask = await TaskRepository.updateTask(taskId, updateData);
      logger.info(`Task updated by user ${userId}`);
      return updatedTask;
    } catch (error) {
      if (error instanceof AppError) throw error;
      throw new AppError('Failed to update task', 500);
    }
  }

  async deleteTask(taskId, userId) {
    try {
      const task = await TaskRepository.findById(taskId);
      
      // Verificar que el usuario es propietario
      if (task.userId.toString() !== userId) {
        throw new AppError('Not authorized to delete this task', 403);
      }
      
      await TaskRepository.deleteTask(taskId);
      logger.info(`Task deleted by user ${userId}`);
    } catch (error) {
      if (error instanceof AppError) throw error;
      throw new AppError('Failed to delete task', 500);
    }
  }
}

module.exports = new TaskService();
```

#### PASO 5: Crear Controlador

Crea el archivo `src/controllers/TaskController.js`:

```javascript
const TaskService = require('../services/TaskService');
const { sendSuccess, sendError } = require('../utils/responses');

class TaskController {
  async create(req, res, next) {
    try {
      const { title, description, status } = req.body;
      const userId = req.userId;

      const task = await TaskService.createTask(userId, {
        title,
        description,
        status,
      });

      sendSuccess(res, task, 'Task created successfully', 201);
    } catch (error) {
      next(error);
    }
  }

  async getMyTasks(req, res, next) {
    try {
      const userId = req.userId;
      const tasks = await TaskService.getUserTasks(userId);
      sendSuccess(res, tasks, 'Tasks retrieved successfully');
    } catch (error) {
      next(error);
    }
  }

  async getById(req, res, next) {
    try {
      const { id } = req.params;
      const userId = req.userId;

      const task = await TaskService.getTaskById(id, userId);
      sendSuccess(res, task, 'Task retrieved successfully');
    } catch (error) {
      next(error);
    }
  }

  async update(req, res, next) {
    try {
      const { id } = req.params;
      const userId = req.userId;
      const { title, description, status } = req.body;

      const updateData = {};
      if (title) updateData.title = title;
      if (description) updateData.description = description;
      if (status) updateData.status = status;

      const task = await TaskService.updateTask(id, userId, updateData);
      sendSuccess(res, task, 'Task updated successfully');
    } catch (error) {
      next(error);
    }
  }

  async delete(req, res, next) {
    try {
      const { id } = req.params;
      const userId = req.userId;

      await TaskService.deleteTask(id, userId);
      sendSuccess(res, { id }, 'Task deleted successfully');
    } catch (error) {
      next(error);
    }
  }
}

module.exports = new TaskController();
```

#### PASO 6: Crear Rutas

Crea el archivo `src/routes/taskRoutes.js`:

```javascript
const express = require('express');
const TaskController = require('../controllers/TaskController');
const { authMiddleware } = require('../middleware/auth');
const { validateRequest, validateParams } = require('../middleware/validator');
const Joi = require('joi');

const router = express.Router();

// Esquemas de validación
const createTaskSchema = Joi.object({
  title: Joi.string().required().min(3).max(100),
  description: Joi.string().optional().max(500),
  status: Joi.string().optional().valid('pending', 'completed'),
});

const updateTaskSchema = Joi.object({
  title: Joi.string().optional().min(3).max(100),
  description: Joi.string().optional().max(500),
  status: Joi.string().optional().valid('pending', 'completed'),
});

const taskIdSchema = Joi.object({
  id: Joi.string().required().regex(/^[0-9a-fA-F]{24}$/),
});

// Rutas
router.post('/', authMiddleware, validateRequest(createTaskSchema), (req, res, next) =>
  TaskController.create(req, res, next)
);

router.get('/', authMiddleware, (req, res, next) =>
  TaskController.getMyTasks(req, res, next)
);

router.get('/:id', authMiddleware, validateParams(taskIdSchema), (req, res, next) =>
  TaskController.getById(req, res, next)
);

router.put('/:id', authMiddleware, validateParams(taskIdSchema), validateRequest(updateTaskSchema), (req, res, next) =>
  TaskController.update(req, res, next)
);

router.delete('/:id', authMiddleware, validateParams(taskIdSchema), (req, res, next) =>
  TaskController.delete(req, res, next)
);

module.exports = router;
```

#### PASO 7: Registrar Rutas en app.js

Abre `src/app.js` y agrega esta línea después de las otras rutas:

```javascript
const taskRoutes = require('./routes/taskRoutes');
app.use('/api/tasks', taskRoutes);
```

---

### Resultado Final

Ahora tienes estos endpoints:

```
POST   /api/tasks              # Crear tarea
GET    /api/tasks              # Listar mis tareas
GET    /api/tasks/:id          # Ver tarea específica
PUT    /api/tasks/:id          # Actualizar tarea
DELETE /api/tasks/:id          # Eliminar tarea
```

Todos requieren autenticación (token JWT).

---

### Prueba los Endpoints

```cmd
# Crear tarea
curl -X POST http://localhost:3000/api/tasks ^
  -H "Authorization: Bearer TOKEN" ^
  -H "Content-Type: application/json" ^
  -d "{\"title\":\"Comprar leche\",\"description\":\"Ir al supermercado\"}"

# Listar tareas
curl -X GET http://localhost:3000/api/tasks ^
  -H "Authorization: Bearer TOKEN"

# Actualizar tarea
curl -X PUT http://localhost:3000/api/tasks/ID ^
  -H "Authorization: Bearer TOKEN" ^
  -H "Content-Type: application/json" ^
  -d "{\"status\":\"completed\"}"

# Eliminar tarea
curl -X DELETE http://localhost:3000/api/tasks/ID ^
  -H "Authorization: Bearer TOKEN"
```

---

### Resumen del Proceso

| Paso | Archivo | Qué Hace |
|------|---------|----------|
| 1 | - | Identificar datos necesarios |
| 2 | `models/Task.js` | Definir estructura en MongoDB |
| 3 | `repositories/TaskRepository.js` | Acceso a datos |
| 4 | `services/TaskService.js` | Lógica de negocio |
| 5 | `controllers/TaskController.js` | Endpoints HTTP |
| 6 | `routes/taskRoutes.js` | Conectar endpoints |
| 7 | `app.js` | Registrar rutas |

Repite este proceso para cada nueva funcionalidad que necesites.


---

## 📚 Guía Detallada: Entendiendo Cada Paso

### Ejemplo Elegido: TODO LIST App

Seguiremos un ejemplo completo de una app de tareas (TODO LIST) a través de todos los pasos. Al final de cada paso, verás el código generado.

---

### PASO 1: Identificar Datos

#### ¿Por Qué es Importante?

Este es el paso más crítico. Si no identificas correctamente qué datos necesitas, todo lo demás será incorrecto.

**¿Qué pasa si NO lo haces?**
- ❌ Crearás modelos innecesarios
- ❌ Te faltarán campos importantes
- ❌ Tendrás que refactorizar todo después
- ❌ Perderás tiempo y dinero

**¿Para qué sirve?**
- ✅ Define la estructura de tu base de datos
- ✅ Evita cambios posteriores
- ✅ Clarifica qué información necesita tu app
- ✅ Facilita la comunicación con el equipo

#### Técnica: Análisis de Requisitos

**Estrategia para identificar datos:**

1. **Haz preguntas sobre tu app:**
   - ¿Qué información necesita el usuario?
   - ¿Qué información necesita el sistema?
   - ¿Qué relaciones existen entre datos?
   - ¿Qué validaciones son necesarias?

2. **Crea un diagrama mental:**
   ```
   Mi App: TODO LIST
   
   ¿Qué es lo principal? → Tareas
   ¿Qué tiene una tarea?
     - Título (texto)
     - Descripción (texto)
     - Estado (pendiente/completada)
     - Fecha de creación (automática)
     - Usuario propietario (relación)
   ```

3. **Haz una lista:**
   ```
   TAREA
   ├── title (String, requerido, 3-100 caracteres)
   ├── description (String, opcional, máx 500 caracteres)
   ├── status (String, enum: pending/completed)
   ├── userId (ObjectId, referencia a User)
   ├── createdAt (Date, automática)
   └── updatedAt (Date, automática)
   ```

#### Requisitos para Este Paso

- Entender el negocio/app
- Hablar con stakeholders (usuarios, clientes)
- Documentar los requisitos
- Pensar en escalabilidad futura

#### ✅ Resultado del PASO 1: Datos Identificados

Para nuestra TODO LIST, identificamos:

```
TAREA (Task)
├── title: String (requerido, 3-100 caracteres)
├── description: String (opcional, máx 500 caracteres)
├── status: String (enum: 'pending' | 'completed', default: 'pending')
├── priority: String (enum: 'low' | 'medium' | 'high', default: 'medium')
├── dueDate: Date (opcional)
├── userId: ObjectId (referencia a User, requerido)
├── createdAt: Date (automática)
└── updatedAt: Date (automática)
```

Esto es lo que necesita nuestra app. Ahora pasamos al Paso 2.

---

### PASO 2: Crear Modelo

#### ¿Por Qué es Importante?

El modelo es el "contrato" entre tu app y la base de datos. Define exactamente cómo se guardan los datos.

**¿Qué pasa si NO lo haces?**
- ❌ Datos inconsistentes en la BD
- ❌ Validaciones débiles
- ❌ Errores difíciles de debuggear
- ❌ Datos corruptos o inválidos

**¿Para qué sirve?**
- ✅ Valida datos antes de guardar
- ✅ Define tipos de datos
- ✅ Establece restricciones
- ✅ Previene errores

#### Técnica: Diseño de Esquema

**Estrategia para crear modelos:**

1. **Define cada campo:**
   ```
   Campo: title
   ├── Tipo: String
   ├── Requerido: Sí
   ├── Validación: 3-100 caracteres
   └── Mensaje de error: "Title must be 3-100 characters"
   ```

2. **Piensa en validaciones:**
   - ¿Es requerido?
   - ¿Qué tipo de dato?
   - ¿Hay límites de tamaño?
   - ¿Hay valores permitidos (enum)?
   - ¿Debe ser único?

3. **Considera relaciones:**
   - ¿Este campo referencia otro modelo?
   - ¿Es una relación 1-a-1, 1-a-muchos, muchos-a-muchos?

#### Requisitos para Este Paso

- Conocer Mongoose
- Entender tipos de datos MongoDB
- Saber qué validaciones aplicar
- Pensar en índices para búsquedas rápidas

#### Checklist para Crear un Modelo

```javascript
const schema = new mongoose.Schema({
  // ✅ Campo con validación completa
  title: {
    type: String,           // ✅ Tipo definido
    required: true,         // ✅ Es obligatorio
    minlength: 3,          // ✅ Validación mínima
    maxlength: 100,        // ✅ Validación máxima
    trim: true,            // ✅ Elimina espacios
  },
  
  // ✅ Campo con enum (valores permitidos)
  status: {
    type: String,
    enum: ['pending', 'completed'],  // ✅ Solo estos valores
    default: 'pending',              // ✅ Valor por defecto
  },
  
  // ✅ Relación con otro modelo
  userId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',           // ✅ Referencia a User
    required: true,
  },
  
  // ✅ Timestamps automáticos
}, { timestamps: true });
```

#### ✅ Código Generado: PASO 2 - Modelo Task

Crea el archivo `src/models/Task.js`:

```javascript
const mongoose = require('mongoose');

const taskSchema = new mongoose.Schema(
  {
    // Título de la tarea
    title: {
      type: String,
      required: [true, 'Title is required'],
      minlength: [3, 'Title must be at least 3 characters'],
      maxlength: [100, 'Title cannot exceed 100 characters'],
      trim: true,
    },

    // Descripción de la tarea
    description: {
      type: String,
      maxlength: [500, 'Description cannot exceed 500 characters'],
      trim: true,
    },

    // Estado de la tarea
    status: {
      type: String,
      enum: {
        values: ['pending', 'completed'],
        message: 'Status must be either pending or completed',
      },
      default: 'pending',
    },

    // Prioridad de la tarea
    priority: {
      type: String,
      enum: {
        values: ['low', 'medium', 'high'],
        message: 'Priority must be low, medium, or high',
      },
      default: 'medium',
    },

    // Fecha de vencimiento (opcional)
    dueDate: {
      type: Date,
      validate: {
        validator: function (value) {
          // Si hay dueDate, debe ser en el futuro
          if (value && value < new Date()) {
            return false;
          }
          return true;
        },
        message: 'Due date must be in the future',
      },
    },

    // Usuario propietario de la tarea
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: [true, 'Task must belong to a user'],
    },
  },
  {
    timestamps: true, // Agrega createdAt y updatedAt automáticamente
  }
);

// Índice para búsquedas rápidas por usuario
taskSchema.index({ userId: 1, createdAt: -1 });

module.exports = mongoose.model('Task', taskSchema);
```

**¿Qué hace este modelo?**
- ✅ Valida que title tenga 3-100 caracteres
- ✅ Valida que description no exceda 500 caracteres
- ✅ Solo permite status: 'pending' o 'completed'
- ✅ Solo permite priority: 'low', 'medium', 'high'
- ✅ Valida que dueDate sea en el futuro
- ✅ Requiere userId (relación con User)
- ✅ Agrega timestamps automáticos
- ✅ Crea índice para búsquedas rápidas

---

### PASO 3: Crear Repositorio

#### ¿Por Qué es Importante?

El repositorio es la "puerta de entrada" a la base de datos. Centraliza todo acceso a datos.

**¿Qué pasa si NO lo haces?**
- ❌ Código duplicado en múltiples lugares
- ❌ Difícil cambiar la BD después
- ❌ Errores inconsistentes
- ❌ Difícil de testear

**¿Para qué sirve?**
- ✅ Centraliza acceso a datos
- ✅ Facilita cambios de BD
- ✅ Manejo consistente de errores
- ✅ Fácil de testear

#### Técnica: Patrón Repository

**Estrategia para crear repositorios:**

1. **Identifica operaciones CRUD:**
   ```
   CREATE → createTask()
   READ   → findById(), findByUserId()
   UPDATE → updateTask()
   DELETE → deleteTask()
   ```

2. **Crea un método por operación:**
   ```javascript
   class TaskRepository {
     async createTask(data) { }      // CREATE
     async findById(id) { }          // READ
     async findByUserId(userId) { }  // READ
     async updateTask(id, data) { }  // UPDATE
     async deleteTask(id) { }        // DELETE
   }
   ```

3. **Maneja errores consistentemente:**
   ```javascript
   try {
     // Operación
   } catch (error) {
     // Convierte error de MongoDB a AppError
     throw new AppError('Mensaje', statusCode);
   }
   ```

#### Requisitos para Este Paso

- Conocer operaciones MongoDB/Mongoose
- Entender manejo de errores
- Saber qué métodos necesita tu app

#### Métodos Comunes en Repositorios

```javascript
// CREATE
async createTask(data) { }

// READ - Uno
async findById(id) { }

// READ - Muchos
async findByUserId(userId) { }
async findAll(filters) { }

// UPDATE
async updateTask(id, data) { }

// DELETE
async deleteTask(id) { }

// BÚSQUEDA
async search(query) { }

// CONTAR
async count(filters) { }
```

#### ✅ Código Generado: PASO 3 - Repositorio Task

Crea el archivo `src/repositories/TaskRepository.js`:

```javascript
const Task = require('../models/Task');
const AppError = require('../utils/AppError');

class TaskRepository {
  /**
   * Crear una nueva tarea
   */
  async createTask(taskData) {
    try {
      const task = new Task(taskData);
      await task.save();
      return task;
    } catch (error) {
      // Manejo de errores de validación
      if (error.name === 'ValidationError') {
        const details = Object.values(error.errors).map(err => ({
          field: err.path,
          message: err.message,
        }));
        throw new AppError('Validation failed', 400, details);
      }
      throw new AppError('Failed to create task', 500);
    }
  }

  /**
   * Encontrar tarea por ID
   */
  async findById(taskId) {
    try {
      const task = await Task.findById(taskId).populate('userId', 'name email');
      if (!task) {
        throw new AppError('Task not found', 404);
      }
      return task;
    } catch (error) {
      // Manejo de ID inválido
      if (error.name === 'CastError') {
        throw new AppError('Invalid task ID', 400);
      }
      if (error instanceof AppError) throw error;
      throw new AppError('Failed to fetch task', 500);
    }
  }

  /**
   * Encontrar todas las tareas de un usuario
   */
  async findByUserId(userId, filters = {}) {
    try {
      const query = { userId };

      // Filtros opcionales
      if (filters.status) {
        query.status = filters.status;
      }
      if (filters.priority) {
        query.priority = filters.priority;
      }

      const tasks = await Task.find(query)
        .sort({ createdAt: -1 })
        .limit(filters.limit || 50)
        .skip(filters.skip || 0);

      return tasks;
    } catch (error) {
      throw new AppError('Failed to fetch tasks', 500);
    }
  }

  /**
   * Contar tareas de un usuario
   */
  async countByUserId(userId, filters = {}) {
    try {
      const query = { userId };

      if (filters.status) {
        query.status = filters.status;
      }

      return await Task.countDocuments(query);
    } catch (error) {
      throw new AppError('Failed to count tasks', 500);
    }
  }

  /**
   * Actualizar una tarea
   */
  async updateTask(taskId, updateData) {
    try {
      const task = await Task.findByIdAndUpdate(taskId, updateData, {
        new: true,           // Devuelve el documento actualizado
        runValidators: true, // Ejecuta validaciones del modelo
      });

      if (!task) {
        throw new AppError('Task not found', 404);
      }

      return task;
    } catch (error) {
      if (error.name === 'CastError') {
        throw new AppError('Invalid task ID', 400);
      }
      if (error.name === 'ValidationError') {
        const details = Object.values(error.errors).map(err => ({
          field: err.path,
          message: err.message,
        }));
        throw new AppError('Validation failed', 400, details);
      }
      if (error instanceof AppError) throw error;
      throw new AppError('Failed to update task', 500);
    }
  }

  /**
   * Eliminar una tarea
   */
  async deleteTask(taskId) {
    try {
      const task = await Task.findByIdAndDelete(taskId);

      if (!task) {
        throw new AppError('Task not found', 404);
      }

      return task;
    } catch (error) {
      if (error.name === 'CastError') {
        throw new AppError('Invalid task ID', 400);
      }
      if (error instanceof AppError) throw error;
      throw new AppError('Failed to delete task', 500);
    }
  }
}

module.exports = new TaskRepository();
```

**¿Qué hace este repositorio?**
- ✅ Centraliza acceso a datos
- ✅ Maneja errores consistentemente
- ✅ Convierte errores de MongoDB a AppError
- ✅ Proporciona métodos CRUD
- ✅ Permite filtros y paginación
- ✅ Fácil de testear

---

### PASO 4: Crear Servicio

#### ¿Por Qué es Importante?

El servicio contiene la lógica de negocio. Es donde ocurren las decisiones importantes.

**¿Qué pasa si NO lo haces?**
- ❌ Lógica esparcida en controladores
- ❌ Difícil de reutilizar
- ❌ Difícil de testear
- ❌ Código desorganizado

**¿Para qué sirve?**
- ✅ Centraliza lógica de negocio
- ✅ Reutilizable desde múltiples controladores
- ✅ Fácil de testear
- ✅ Separación de responsabilidades

#### Técnica: Lógica de Negocio

**Estrategia para crear servicios:**

1. **Identifica reglas de negocio:**
   ```
   Regla 1: Solo el propietario puede ver su tarea
   Regla 2: No se puede completar una tarea eliminada
   Regla 3: Máximo 100 tareas por usuario
   ```

2. **Implementa validaciones:**
   ```javascript
   async getTaskById(taskId, userId) {
     const task = await repository.findById(taskId);
     
     // Validación: ¿Es propietario?
     if (task.userId.toString() !== userId) {
       throw new AppError('Not authorized', 403);
     }
     
     return task;
   }
   ```

3. **Usa el repositorio, no la BD directamente:**
   ```javascript
   // ❌ MAL - Acceso directo a BD
   const task = await Task.findById(id);
   
   // ✅ BIEN - A través del repositorio
   const task = await TaskRepository.findById(id);
   ```

#### Requisitos para Este Paso

- Entender reglas de negocio
- Saber qué validaciones aplicar
- Conocer el flujo de la app

#### Ejemplos de Lógica de Negocio

```javascript
// Validación de autorización
if (task.userId.toString() !== userId) {
  throw new AppError('Not authorized', 403);
}

// Validación de estado
if (task.status === 'completed') {
  throw new AppError('Cannot modify completed task', 400);
}

// Cálculos
const totalPrice = items.reduce((sum, item) => sum + item.price, 0);

// Transformaciones
const taskWithoutPassword = { ...task, password: undefined };
```

#### ✅ Código Generado: PASO 4 - Servicio Task

Crea el archivo `src/services/TaskService.js`:

```javascript
const TaskRepository = require('../repositories/TaskRepository');
const AppError = require('../utils/AppError');
const logger = require('../config/logger');

class TaskService {
  /**
   * Crear una nueva tarea
   * Regla: El usuario debe estar autenticado
   */
  async createTask(userId, taskData) {
    try {
      // Validar que userId existe
      if (!userId) {
        throw new AppError('User ID is required', 400);
      }

      // Crear tarea con userId
      const task = await TaskRepository.createTask({
        ...taskData,
        userId,
      });

      logger.info(`Task created by user ${userId}`, { taskId: task._id });
      return task;
    } catch (error) {
      if (error instanceof AppError) throw error;
      throw new AppError('Failed to create task', 500);
    }
  }

  /**
   * Obtener todas las tareas del usuario
   * Regla: Solo ve sus propias tareas
   */
  async getUserTasks(userId, filters = {}) {
    try {
      if (!userId) {
        throw new AppError('User ID is required', 400);
      }

      const tasks = await TaskRepository.findByUserId(userId, filters);
      const total = await TaskRepository.countByUserId(userId, filters);

      logger.info(`Retrieved ${tasks.length} tasks for user ${userId}`);

      return {
        tasks,
        total,
        count: tasks.length,
      };
    } catch (error) {
      if (error instanceof AppError) throw error;
      throw new AppError('Failed to fetch tasks', 500);
    }
  }

  /**
   * Obtener una tarea específica
   * Regla: Solo el propietario puede verla
   */
  async getTaskById(taskId, userId) {
    try {
      const task = await TaskRepository.findById(taskId);

      // Validación: ¿Es propietario?
      if (task.userId.toString() !== userId) {
        logger.warn(`Unauthorized access attempt to task ${taskId} by user ${userId}`);
        throw new AppError('Not authorized to access this task', 403);
      }

      return task;
    } catch (error) {
      if (error instanceof AppError) throw error;
      throw new AppError('Failed to fetch task', 500);
    }
  }

  /**
   * Actualizar una tarea
   * Regla: Solo el propietario puede actualizarla
   * Regla: No se puede actualizar una tarea completada
   */
  async updateTask(taskId, userId, updateData) {
    try {
      // Obtener tarea actual
      const task = await TaskRepository.findById(taskId);

      // Validación: ¿Es propietario?
      if (task.userId.toString() !== userId) {
        throw new AppError('Not authorized to update this task', 403);
      }

      // Validación: No se puede actualizar si está completada
      if (task.status === 'completed' && updateData.status !== 'completed') {
        throw new AppError('Cannot modify a completed task', 400);
      }

      // Actualizar
      const updatedTask = await TaskRepository.updateTask(taskId, updateData);

      logger.info(`Task ${taskId} updated by user ${userId}`);
      return updatedTask;
    } catch (error) {
      if (error instanceof AppError) throw error;
      throw new AppError('Failed to update task', 500);
    }
  }

  /**
   * Completar una tarea
   * Regla: Solo el propietario puede completarla
   */
  async completeTask(taskId, userId) {
    try {
      const task = await TaskRepository.findById(taskId);

      // Validación: ¿Es propietario?
      if (task.userId.toString() !== userId) {
        throw new AppError('Not authorized to complete this task', 403);
      }

      // Ya está completada
      if (task.status === 'completed') {
        throw new AppError('Task is already completed', 400);
      }

      const updatedTask = await TaskRepository.updateTask(taskId, {
        status: 'completed',
      });

      logger.info(`Task ${taskId} completed by user ${userId}`);
      return updatedTask;
    } catch (error) {
      if (error instanceof AppError) throw error;
      throw new AppError('Failed to complete task', 500);
    }
  }

  /**
   * Eliminar una tarea
   * Regla: Solo el propietario puede eliminarla
   */
  async deleteTask(taskId, userId) {
    try {
      const task = await TaskRepository.findById(taskId);

      // Validación: ¿Es propietario?
      if (task.userId.toString() !== userId) {
        throw new AppError('Not authorized to delete this task', 403);
      }

      await TaskRepository.deleteTask(taskId);

      logger.info(`Task ${taskId} deleted by user ${userId}`);
    } catch (error) {
      if (error instanceof AppError) throw error;
      throw new AppError('Failed to delete task', 500);
    }
  }
}

module.exports = new TaskService();
```

**¿Qué hace este servicio?**
- ✅ Implementa reglas de negocio
- ✅ Valida autorización (solo propietario)
- ✅ Valida estado (no modificar completadas)
- ✅ Usa el repositorio, no la BD directamente
- ✅ Registra acciones en logs
- ✅ Maneja errores consistentemente

---

### PASO 5: Crear Controlador

#### ¿Por Qué es Importante?

El controlador es la "interfaz" entre HTTP y tu lógica. Recibe peticiones y devuelve respuestas.

**¿Qué pasa si NO lo haces?**
- ❌ Lógica HTTP mezclada con negocio
- ❌ Difícil de mantener
- ❌ Respuestas inconsistentes
- ❌ Manejo de errores inconsistente

**¿Para qué sirve?**
- ✅ Maneja peticiones HTTP
- ✅ Valida entrada
- ✅ Llama servicios
- ✅ Devuelve respuestas formateadas

#### Técnica: Patrón Controlador

**Estrategia para crear controladores:**

1. **Un método por endpoint:**
   ```javascript
   class TaskController {
     async create(req, res, next) { }    // POST
     async getMyTasks(req, res, next) { } // GET
     async getById(req, res, next) { }   // GET :id
     async update(req, res, next) { }    // PUT :id
     async delete(req, res, next) { }    // DELETE :id
   }
   ```

2. **Estructura de cada método:**
   ```javascript
   async create(req, res, next) {
     try {
       // 1. Extraer datos
       const { title, description } = req.body;
       const userId = req.userId;
       
       // 2. Llamar servicio
       const task = await TaskService.createTask(userId, {
         title,
         description,
       });
       
       // 3. Devolver respuesta
       sendSuccess(res, task, 'Task created', 201);
     } catch (error) {
       // 4. Pasar error al middleware
       next(error);
     }
   }
   ```

3. **Siempre usa try-catch:**
   ```javascript
   try {
     // Tu código
   } catch (error) {
     next(error);  // Pasa al error handler
   }
   ```

#### Requisitos para Este Paso

- Entender HTTP (GET, POST, PUT, DELETE)
- Saber extraer datos de req
- Conocer códigos de estado HTTP

#### Códigos HTTP Comunes

```javascript
201  // Created - POST exitoso
200  // OK - GET/PUT/DELETE exitoso
400  // Bad Request - Datos inválidos
401  // Unauthorized - Sin autenticación
403  // Forbidden - Sin autorización
404  // Not Found - Recurso no existe
409  // Conflict - Duplicado/Conflicto
500  // Internal Server Error - Error del servidor
```

#### ✅ Código Generado: PASO 5 - Controlador Task

Crea el archivo `src/controllers/TaskController.js`:

```javascript
const TaskService = require('../services/TaskService');
const { sendSuccess } = require('../utils/responses');

class TaskController {
  /**
   * POST /api/tasks
   * Crear una nueva tarea
   */
  async create(req, res, next) {
    try {
      const { title, description, priority, dueDate } = req.body;
      const userId = req.userId;

      const task = await TaskService.createTask(userId, {
        title,
        description,
        priority,
        dueDate,
      });

      sendSuccess(res, task, 'Task created successfully', 201);
    } catch (error) {
      next(error);
    }
  }

  /**
   * GET /api/tasks
   * Obtener todas las tareas del usuario
   */
  async getMyTasks(req, res, next) {
    try {
      const userId = req.userId;
      const { status, priority, limit = 50, skip = 0 } = req.query;

      const filters = {};
      if (status) filters.status = status;
      if (priority) filters.priority = priority;
      filters.limit = parseInt(limit);
      filters.skip = parseInt(skip);

      const result = await TaskService.getUserTasks(userId, filters);

      sendSuccess(res, result.tasks, 'Tasks retrieved successfully', 200);
    } catch (error) {
      next(error);
    }
  }

  /**
   * GET /api/tasks/:id
   * Obtener una tarea específica
   */
  async getById(req, res, next) {
    try {
      const { id } = req.params;
      const userId = req.userId;

      const task = await TaskService.getTaskById(id, userId);

      sendSuccess(res, task, 'Task retrieved successfully', 200);
    } catch (error) {
      next(error);
    }
  }

  /**
   * PUT /api/tasks/:id
   * Actualizar una tarea
   */
  async update(req, res, next) {
    try {
      const { id } = req.params;
      const userId = req.userId;
      const { title, description, priority, dueDate, status } = req.body;

      // Construir objeto de actualización solo con campos proporcionados
      const updateData = {};
      if (title !== undefined) updateData.title = title;
      if (description !== undefined) updateData.description = description;
      if (priority !== undefined) updateData.priority = priority;
      if (dueDate !== undefined) updateData.dueDate = dueDate;
      if (status !== undefined) updateData.status = status;

      const task = await TaskService.updateTask(id, userId, updateData);

      sendSuccess(res, task, 'Task updated successfully', 200);
    } catch (error) {
      next(error);
    }
  }

  /**
   * PATCH /api/tasks/:id/complete
   * Completar una tarea
   */
  async complete(req, res, next) {
    try {
      const { id } = req.params;
      const userId = req.userId;

      const task = await TaskService.completeTask(id, userId);

      sendSuccess(res, task, 'Task completed successfully', 200);
    } catch (error) {
      next(error);
    }
  }

  /**
   * DELETE /api/tasks/:id
   * Eliminar una tarea
   */
  async delete(req, res, next) {
    try {
      const { id } = req.params;
      const userId = req.userId;

      await TaskService.deleteTask(id, userId);

      sendSuccess(res, { id }, 'Task deleted successfully', 200);
    } catch (error) {
      next(error);
    }
  }
}

module.exports = new TaskController();
```

**¿Qué hace este controlador?**
- ✅ Un método por endpoint
- ✅ Extrae datos de req.body y req.params
- ✅ Llama servicios
- ✅ Devuelve respuestas formateadas
- ✅ Maneja errores con try-catch
- ✅ Pasa errores al middleware

---

### PASO 6: Crear Rutas

#### ¿Por Qué es Importante?

Las rutas conectan URLs con controladores. Sin ellas, no hay endpoints.

**¿Qué pasa si NO lo haces?**
- ❌ No hay endpoints
- ❌ Clientes no pueden acceder
- ❌ Desorganización

**¿Para qué sirve?**
- ✅ Define endpoints HTTP
- ✅ Aplica middleware (validación, auth)
- ✅ Conecta URLs con controladores

#### Técnica: Definición de Rutas

**Estrategia para crear rutas:**

1. **Define endpoints RESTful:**
   ```
   POST   /api/tasks              → Crear
   GET    /api/tasks              → Listar
   GET    /api/tasks/:id          → Ver uno
   PUT    /api/tasks/:id          → Actualizar
   DELETE /api/tasks/:id          → Eliminar
   ```

2. **Aplica middleware en orden:**
   ```javascript
   router.post(
     '/',                              // URL
     authMiddleware,                   // 1. Autenticación
     validateRequest(createSchema),    // 2. Validación
     (req, res, next) => controller()  // 3. Controlador
   );
   ```

3. **Crea esquemas de validación:**
   ```javascript
   const createSchema = Joi.object({
     title: Joi.string().required().min(3).max(100),
     description: Joi.string().optional().max(500),
   });
   ```

#### Requisitos para Este Paso

- Entender REST
- Conocer Express Router
- Saber qué middleware aplicar

#### Orden de Middleware

```javascript
// ✅ CORRECTO
router.post(
  '/',
  authMiddleware,           // 1. Verificar usuario
  validateRequest(schema),  // 2. Validar datos
  (req, res, next) => controller()  // 3. Procesar
);

// ❌ INCORRECTO
router.post(
  '/',
  validateRequest(schema),  // Validar sin usuario
  authMiddleware,           // Verificar después
  (req, res, next) => controller()
);
```

#### ✅ Código Generado: PASO 6 - Rutas Task

Crea el archivo `src/routes/taskRoutes.js`:

```javascript
const express = require('express');
const TaskController = require('../controllers/TaskController');
const { authMiddleware } = require('../middleware/auth');
const { validateRequest, validateParams } = require('../middleware/validator');
const Joi = require('joi');

const router = express.Router();

// ============================================
// ESQUEMAS DE VALIDACIÓN
// ============================================

const createTaskSchema = Joi.object({
  title: Joi.string()
    .required()
    .min(3)
    .max(100)
    .messages({
      'string.empty': 'Title is required',
      'string.min': 'Title must be at least 3 characters',
      'string.max': 'Title cannot exceed 100 characters',
    }),
  description: Joi.string()
    .optional()
    .max(500)
    .messages({
      'string.max': 'Description cannot exceed 500 characters',
    }),
  priority: Joi.string()
    .optional()
    .valid('low', 'medium', 'high')
    .messages({
      'any.only': 'Priority must be low, medium, or high',
    }),
  dueDate: Joi.date()
    .optional()
    .greater('now')
    .messages({
      'date.greater': 'Due date must be in the future',
    }),
});

const updateTaskSchema = Joi.object({
  title: Joi.string()
    .optional()
    .min(3)
    .max(100),
  description: Joi.string()
    .optional()
    .max(500),
  priority: Joi.string()
    .optional()
    .valid('low', 'medium', 'high'),
  status: Joi.string()
    .optional()
    .valid('pending', 'completed'),
  dueDate: Joi.date()
    .optional()
    .greater('now'),
});

const taskIdSchema = Joi.object({
  id: Joi.string()
    .required()
    .regex(/^[0-9a-fA-F]{24}$/)
    .messages({
      'string.pattern.base': 'Invalid task ID format',
    }),
});

// ============================================
// RUTAS
// ============================================

/**
 * POST /api/tasks
 * Crear una nueva tarea
 * Requiere: autenticación
 */
router.post(
  '/',
  authMiddleware,
  validateRequest(createTaskSchema),
  (req, res, next) => TaskController.create(req, res, next)
);

/**
 * GET /api/tasks
 * Obtener todas las tareas del usuario
 * Requiere: autenticación
 * Query params: status, priority, limit, skip
 */
router.get(
  '/',
  authMiddleware,
  (req, res, next) => TaskController.getMyTasks(req, res, next)
);

/**
 * GET /api/tasks/:id
 * Obtener una tarea específica
 * Requiere: autenticación
 */
router.get(
  '/:id',
  authMiddleware,
  validateParams(taskIdSchema),
  (req, res, next) => TaskController.getById(req, res, next)
);

/**
 * PUT /api/tasks/:id
 * Actualizar una tarea
 * Requiere: autenticación
 */
router.put(
  '/:id',
  authMiddleware,
  validateParams(taskIdSchema),
  validateRequest(updateTaskSchema),
  (req, res, next) => TaskController.update(req, res, next)
);

/**
 * PATCH /api/tasks/:id/complete
 * Completar una tarea
 * Requiere: autenticación
 */
router.patch(
  '/:id/complete',
  authMiddleware,
  validateParams(taskIdSchema),
  (req, res, next) => TaskController.complete(req, res, next)
);

/**
 * DELETE /api/tasks/:id
 * Eliminar una tarea
 * Requiere: autenticación
 */
router.delete(
  '/:id',
  authMiddleware,
  validateParams(taskIdSchema),
  (req, res, next) => TaskController.delete(req, res, next)
);

module.exports = router;
```

**¿Qué hace este archivo de rutas?**
- ✅ Define 6 endpoints RESTful
- ✅ Aplica autenticación a todos
- ✅ Valida entrada con Joi
- ✅ Conecta URLs con controladores
- ✅ Incluye documentación de cada endpoint

---

### PASO 7: Registrar Rutas en app.js

#### ¿Por Qué es Importante?

Sin registrar las rutas, no existen en la app. Es el paso final que activa todo.

**¿Qué pasa si NO lo haces?**
- ❌ Endpoints no funcionan
- ❌ 404 Not Found
- ❌ Todo el trabajo anterior es inútil

**¿Para qué sirve?**
- ✅ Activa los endpoints
- ✅ Integra con la app principal
- ✅ Hace accesibles los endpoints

#### Técnica: Integración

**Estrategia para registrar rutas:**

1. **Importa las rutas:**
   ```javascript
   const taskRoutes = require('./routes/taskRoutes');
   ```

2. **Registra en app:**
   ```javascript
   app.use('/api/tasks', taskRoutes);
   ```

3. **Orden importa:**
   ```javascript
   // ✅ CORRECTO - Rutas antes del error handler
   app.use('/api/auth', authRoutes);
   app.use('/api/tasks', taskRoutes);
   app.use('/api/users', userRoutes);
   app.use(notFoundHandler);      // 404
   app.use(errorHandler);         // Errores
   
   // ❌ INCORRECTO - Error handler antes de rutas
   app.use(errorHandler);
   app.use('/api/tasks', taskRoutes);  // Nunca se ejecuta
   ```

#### Requisitos para Este Paso

- Entender orden de middleware
- Saber dónde va cada ruta

#### ✅ Código Generado: PASO 7 - Registrar en app.js

Abre el archivo `src/app.js` y busca la sección de rutas. Agrega esta línea después de las rutas existentes:

```javascript
// Importar rutas de tareas
const taskRoutes = require('./routes/taskRoutes');

// ... resto del código ...

// Registrar rutas
app.use('/api/auth', authRoutes);
app.use('/api/users', userRoutes);
app.use('/api/tasks', taskRoutes);  // ← AGREGAR ESTA LÍNEA
app.use('/health', healthRoutes);

// Middleware de error (debe ir al final)
app.use(errorHandler);
```

**Ubicación exacta en app.js:**

```javascript
// ... después de las otras rutas ...

// Routes
app.use('/api/auth', authRoutes);
app.use('/api/users', userRoutes);
app.use('/api/tasks', taskRoutes);  // ← AQUÍ
app.use('/health', healthRoutes);

// Error handling middleware (must be last)
app.use(errorHandler);

module.exports = app;
```

**¿Qué hace esto?**
- ✅ Importa las rutas de tareas
- ✅ Registra todos los endpoints bajo `/api/tasks`
- ✅ Activa los 6 endpoints que creamos
- ✅ Mantiene el orden correcto (rutas antes de error handler)

---

## 🧪 Ejemplos de API Calls Completos

### Flujo Completo: Crear, Listar, Actualizar y Completar Tareas

#### 1. Registrarse (Obtener Token)

```bash
curl -X POST http://localhost:3000/api/auth/register \
  -H "Content-Type: application/json" \
  -d '{
    "name": "Juan Pérez",
    "email": "juan@example.com",
    "password": "password123"
  }'
```

**Respuesta:**
```json
{
  "success": true,
  "statusCode": 201,
  "message": "User registered successfully",
  "data": {
    "user": {
      "_id": "507f1f77bcf86cd799439011",
      "name": "Juan Pérez",
      "email": "juan@example.com",
      "role": "user",
      "isActive": true,
      "createdAt": "2024-01-15T10:30:00Z",
      "updatedAt": "2024-01-15T10:30:00Z"
    },
    "token": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJ1c2VySWQiOiI1MDdmMWY3N2JjZjg2Y2Q3OTk0MzkwMTEiLCJpYXQiOjE3MDUzMjAwMDB9.abc123..."
  }
}
```

**Guarda el token para los siguientes requests:**
```
TOKEN=eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJ1c2VySWQiOiI1MDdmMWY3N2JjZjg2Y2Q3OTk0MzkwMTEiLCJpYXQiOjE3MDUzMjAwMDB9.abc123...
```

---

#### 2. Crear una Tarea

```bash
curl -X POST http://localhost:3000/api/tasks \
  -H "Authorization: Bearer $TOKEN" \
  -H "Content-Type: application/json" \
  -d '{
    "title": "Comprar leche",
    "description": "Ir al supermercado a comprar leche y pan",
    "priority": "high",
    "dueDate": "2024-01-20T18:00:00Z"
  }'
```

**Respuesta:**
```json
{
  "success": true,
  "statusCode": 201,
  "message": "Task created successfully",
  "data": {
    "_id": "507f1f77bcf86cd799439012",
    "title": "Comprar leche",
    "description": "Ir al supermercado a comprar leche y pan",
    "priority": "high",
    "status": "pending",
    "dueDate": "2024-01-20T18:00:00Z",
    "userId": "507f1f77bcf86cd799439011",
    "createdAt": "2024-01-15T10:30:00Z",
    "updatedAt": "2024-01-15T10:30:00Z"
  }
}
```

**Guarda el ID de la tarea:**
```
TASK_ID=507f1f77bcf86cd799439012
```

---

#### 3. Crear Más Tareas

```bash
# Tarea 2
curl -X POST http://localhost:3000/api/tasks \
  -H "Authorization: Bearer $TOKEN" \
  -H "Content-Type: application/json" \
  -d '{
    "title": "Hacer la tarea de matemáticas",
    "description": "Resolver ejercicios del capítulo 5",
    "priority": "medium"
  }'

# Tarea 3
curl -X POST http://localhost:3000/api/tasks \
  -H "Authorization: Bearer $TOKEN" \
  -H "Content-Type: application/json" \
  -d '{
    "title": "Llamar al doctor",
    "description": "Agendar cita para el próximo mes",
    "priority": "low"
  }'
```

---

#### 4. Listar Todas las Tareas

```bash
curl -X GET http://localhost:3000/api/tasks \
  -H "Authorization: Bearer $TOKEN"
```

**Respuesta:**
```json
{
  "success": true,
  "statusCode": 200,
  "message": "Tasks retrieved successfully",
  "data": [
    {
      "_id": "507f1f77bcf86cd799439012",
      "title": "Comprar leche",
      "description": "Ir al supermercado a comprar leche y pan",
      "priority": "high",
      "status": "pending",
      "dueDate": "2024-01-20T18:00:00Z",
      "userId": "507f1f77bcf86cd799439011",
      "createdAt": "2024-01-15T10:30:00Z",
      "updatedAt": "2024-01-15T10:30:00Z"
    },
    {
      "_id": "507f1f77bcf86cd799439013",
      "title": "Hacer la tarea de matemáticas",
      "description": "Resolver ejercicios del capítulo 5",
      "priority": "medium",
      "status": "pending",
      "userId": "507f1f77bcf86cd799439011",
      "createdAt": "2024-01-15T10:35:00Z",
      "updatedAt": "2024-01-15T10:35:00Z"
    }
  ]
}
```

---

#### 5. Filtrar Tareas por Estado

```bash
# Solo tareas pendientes
curl -X GET "http://localhost:3000/api/tasks?status=pending" \
  -H "Authorization: Bearer $TOKEN"

# Solo tareas completadas
curl -X GET "http://localhost:3000/api/tasks?status=completed" \
  -H "Authorization: Bearer $TOKEN"

# Solo tareas de alta prioridad
curl -X GET "http://localhost:3000/api/tasks?priority=high" \
  -H "Authorization: Bearer $TOKEN"
```

---

#### 6. Ver una Tarea Específica

```bash
curl -X GET http://localhost:3000/api/tasks/$TASK_ID \
  -H "Authorization: Bearer $TOKEN"
```

**Respuesta:**
```json
{
  "success": true,
  "statusCode": 200,
  "message": "Task retrieved successfully",
  "data": {
    "_id": "507f1f77bcf86cd799439012",
    "title": "Comprar leche",
    "description": "Ir al supermercado a comprar leche y pan",
    "priority": "high",
    "status": "pending",
    "dueDate": "2024-01-20T18:00:00Z",
    "userId": "507f1f77bcf86cd799439011",
    "createdAt": "2024-01-15T10:30:00Z",
    "updatedAt": "2024-01-15T10:30:00Z"
  }
}
```

---

#### 7. Actualizar una Tarea

```bash
curl -X PUT http://localhost:3000/api/tasks/$TASK_ID \
  -H "Authorization: Bearer $TOKEN" \
  -H "Content-Type: application/json" \
  -d '{
    "title": "Comprar leche y pan",
    "description": "Ir al supermercado a comprar leche, pan y queso",
    "priority": "medium"
  }'
```

**Respuesta:**
```json
{
  "success": true,
  "statusCode": 200,
  "message": "Task updated successfully",
  "data": {
    "_id": "507f1f77bcf86cd799439012",
    "title": "Comprar leche y pan",
    "description": "Ir al supermercado a comprar leche, pan y queso",
    "priority": "medium",
    "status": "pending",
    "dueDate": "2024-01-20T18:00:00Z",
    "userId": "507f1f77bcf86cd799439011",
    "createdAt": "2024-01-15T10:30:00Z",
    "updatedAt": "2024-01-15T10:35:00Z"
  }
}
```

---

#### 8. Completar una Tarea

```bash
curl -X PATCH http://localhost:3000/api/tasks/$TASK_ID/complete \
  -H "Authorization: Bearer $TOKEN"
```

**Respuesta:**
```json
{
  "success": true,
  "statusCode": 200,
  "message": "Task completed successfully",
  "data": {
    "_id": "507f1f77bcf86cd799439012",
    "title": "Comprar leche y pan",
    "description": "Ir al supermercado a comprar leche, pan y queso",
    "priority": "medium",
    "status": "completed",
    "dueDate": "2024-01-20T18:00:00Z",
    "userId": "507f1f77bcf86cd799439011",
    "createdAt": "2024-01-15T10:30:00Z",
    "updatedAt": "2024-01-15T10:40:00Z"
  }
}
```

---

#### 9. Eliminar una Tarea

```bash
curl -X DELETE http://localhost:3000/api/tasks/$TASK_ID \
  -H "Authorization: Bearer $TOKEN"
```

**Respuesta:**
```json
{
  "success": true,
  "statusCode": 200,
  "message": "Task deleted successfully",
  "data": {
    "id": "507f1f77bcf86cd799439012"
  }
}
```

---

### Errores Comunes

#### Error: Token Inválido o Expirado

```bash
curl -X GET http://localhost:3000/api/tasks \
  -H "Authorization: Bearer invalid-token"
```

**Respuesta (401):**
```json
{
  "success": false,
  "statusCode": 401,
  "errorCode": "UNAUTHORIZED",
  "message": "Invalid or expired token"
}
```

**Solución:** Registrate de nuevo para obtener un nuevo token.

---

#### Error: Tarea No Encontrada

```bash
curl -X GET http://localhost:3000/api/tasks/invalid-id \
  -H "Authorization: Bearer $TOKEN"
```

**Respuesta (404):**
```json
{
  "success": false,
  "statusCode": 404,
  "errorCode": "NOT_FOUND",
  "message": "Task not found"
}
```

---

#### Error: Validación Fallida

```bash
curl -X POST http://localhost:3000/api/tasks \
  -H "Authorization: Bearer $TOKEN" \
  -H "Content-Type: application/json" \
  -d '{
    "title": "ab"
  }'
```

**Respuesta (400):**
```json
{
  "success": false,
  "statusCode": 400,
  "errorCode": "VALIDATION_ERROR",
  "message": "Validation failed",
  "details": [
    {
      "field": "title",
      "message": "Title must be at least 3 characters"
    }
  ]
}
```

---

#### Error: No Autorizado

```bash
# Intentar acceder a tarea de otro usuario
curl -X GET http://localhost:3000/api/tasks/507f1f77bcf86cd799439099 \
  -H "Authorization: Bearer $TOKEN"
```

**Respuesta (403):**
```json
{
  "success": false,
  "statusCode": 403,
  "errorCode": "FORBIDDEN",
  "message": "Not authorized to access this task"
}
```

---

## 📋 Checklist Completo

Antes de crear cada funcionalidad, verifica:

```
PASO 1: Identificar Datos
☐ ¿Entiendo qué datos necesito?
☐ ¿He hablado con stakeholders?
☐ ¿He documentado los requisitos?
☐ ¿He pensado en escalabilidad?

PASO 2: Crear Modelo
☐ ¿Definí todos los campos?
☐ ¿Agregué validaciones?
☐ ¿Definí relaciones?
☐ ¿Agregué timestamps?

PASO 3: Crear Repositorio
☐ ¿Creé métodos CRUD?
☐ ¿Manejo errores consistentemente?
☐ ¿Centralicé acceso a datos?

PASO 4: Crear Servicio
☐ ¿Implementé lógica de negocio?
☐ ¿Agregué validaciones?
☐ ¿Uso el repositorio, no la BD?

PASO 5: Crear Controlador
☐ ¿Un método por endpoint?
☐ ¿Uso try-catch?
☐ ¿Paso errores a next()?

PASO 6: Crear Rutas
☐ ¿Definí endpoints RESTful?
☐ ¿Apliqué middleware en orden?
☐ ¿Creé esquemas de validación?

PASO 7: Registrar Rutas
☐ ¿Importé las rutas?
☐ ¿Las registré en app.js?
☐ ¿Están antes del error handler?
```

---

## 🎯 Resumen: Por Qué Cada Paso Importa

| Paso | Importancia | Si No Lo Haces |
|------|-------------|----------------|
| 1. Identificar Datos | 🔴 CRÍTICO | Estructura incorrecta, refactorización |
| 2. Crear Modelo | 🔴 CRÍTICO | Datos inválidos, inconsistencias |
| 3. Crear Repositorio | 🟠 IMPORTANTE | Código duplicado, difícil mantener |
| 4. Crear Servicio | 🟠 IMPORTANTE | Lógica esparcida, difícil testear |
| 5. Crear Controlador | 🟡 NECESARIO | Respuestas inconsistentes |
| 6. Crear Rutas | 🟡 NECESARIO | Endpoints no funcionan |
| 7. Registrar Rutas | 🔴 CRÍTICO | Endpoints no existen |

---

## 📊 Tabla de Archivos Generados

| Paso | Archivo | Líneas | Responsabilidad |
|------|---------|--------|-----------------|
| 1 | - | - | Análisis y documentación |
| 2 | `src/models/Task.js` | ~80 | Estructura y validación |
| 3 | `src/repositories/TaskRepository.js` | ~150 | Acceso a datos |
| 4 | `src/services/TaskService.js` | ~180 | Lógica de negocio |
| 5 | `src/controllers/TaskController.js` | ~140 | Endpoints HTTP |
| 6 | `src/routes/taskRoutes.js` | ~120 | Definición de rutas |
| 7 | `src/app.js` | +3 líneas | Integración |
| **TOTAL** | **6 archivos** | **~670 líneas** | **Funcionalidad completa** |

---

## 🚀 Próximos Pasos

Después de completar los 7 pasos, puedes:

1. **Agregar más funcionalidades:**
   - Repetir los 7 pasos para cada nueva entidad (Productos, Órdenes, etc.)
   - Reutilizar el patrón que aprendiste

2. **Mejorar la app:**
   - Agregar búsqueda avanzada
   - Agregar paginación
   - Agregar filtros complejos
   - Agregar ordenamiento

3. **Agregar seguridad:**
   - Rate limiting por usuario
   - Validación de permisos más granular
   - Auditoría de cambios

4. **Agregar testing:**
   - Tests unitarios para servicios
   - Tests de integración para endpoints
   - Tests de validación

5. **Desplegar:**
   - Desplegar en Railway, Render o Heroku
   - Configurar CI/CD
   - Monitorear en producción

---

## ✅ Archivos Creados - Ejemplo TODO LIST

El tutorial anterior incluye código completo. Aquí están los archivos que se crearon:

### Archivos Generados

```
src/
├── models/
│   └── Task.js                    # Modelo de tarea con validaciones
├── repositories/
│   └── TaskRepository.js          # Acceso a datos de tareas
├── services/
│   └── TaskService.js             # Lógica de negocio de tareas
├── controllers/
│   └── TaskController.js          # Endpoints HTTP de tareas
└── routes/
    └── taskRoutes.js              # Definición de rutas de tareas
```

### Cambios en Archivos Existentes

```
src/
└── app.js                         # Agregada línea: app.use('/api/tasks', taskRoutes)
```

### Script de Prueba

```
test-tasks-api.ps1                 # Script para probar todos los endpoints
```

---

## 🧪 Probar el Ejemplo TODO LIST

### Opción 1: Usar el Script PowerShell

```bash
# En PowerShell
.\test-tasks-api.ps1
```

Este script:
1. Registra un usuario
2. Crea 2 tareas
3. Lista todas las tareas
4. Obtiene una tarea específica
5. Actualiza una tarea
6. Completa una tarea
7. Filtra tareas por estado
8. Elimina una tarea
9. Verifica que fue eliminada

### Opción 2: Probar Manualmente con curl

```bash
# 1. Registrarse
curl -X POST http://localhost:3000/api/auth/register \
  -H "Content-Type: application/json" \
  -d '{"name":"Juan","email":"juan@test.com","password":"pass123"}'

# Guardar el token de la respuesta
TOKEN="eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9..."

# 2. Crear tarea
curl -X POST http://localhost:3000/api/tasks \
  -H "Authorization: Bearer $TOKEN" \
  -H "Content-Type: application/json" \
  -d '{"title":"Mi primera tarea","priority":"high"}'

# 3. Listar tareas
curl -X GET http://localhost:3000/api/tasks \
  -H "Authorization: Bearer $TOKEN"
```

---

## 📝 Próximos Pasos

Ahora que tienes el ejemplo TODO LIST funcionando:

1. **Crea tu propia entidad:**
   - Elige una entidad (Productos, Órdenes, Comentarios, etc.)
   - Sigue los 7 pasos del tutorial
   - Reutiliza el patrón que aprendiste

2. **Agrega relaciones:**
   - Tareas pueden tener subtareas
   - Tareas pueden tener etiquetas
   - Tareas pueden tener comentarios

3. **Mejora la funcionalidad:**
   - Agregar búsqueda
   - Agregar ordenamiento avanzado
   - Agregar estadísticas

4. **Despliega tu app:**
   - Usa Docker (ya está configurado)
   - Despliega en Railway, Render o Heroku
   - Configura dominio personalizado

---

## 🎓 Conclusión

Completaste el tutorial completo de adaptación del template. Ahora sabes:

✅ Cómo identificar datos necesarios
✅ Cómo crear modelos con validaciones
✅ Cómo centralizar acceso a datos
✅ Cómo implementar lógica de negocio
✅ Cómo crear endpoints HTTP
✅ Cómo definir rutas
✅ Cómo integrar todo en la app

**¡Estás listo para crear cualquier backend con este template!**

### ✅ Haz

- ✅ Sigue siempre los 7 pasos en orden
- ✅ Centraliza lógica en servicios
- ✅ Usa el repositorio, no la BD directamente
- ✅ Valida entrada en controladores
- ✅ Maneja errores consistentemente
- ✅ Documenta tu código
- ✅ Crea tests para lógica crítica

### ❌ No Hagas

- ❌ Mezclar lógica de negocio con HTTP
- ❌ Acceder a BD desde controladores
- ❌ Ignorar validaciones
- ❌ Duplicar código
- ❌ Crear modelos sin validaciones
- ❌ Olvidar manejo de errores
- ❌ Registrar rutas después del error handler

---

## 🎓 Conclusión

Este template te proporciona una estructura sólida y escalable para cualquier proyecto Node.js/Express. Siguiendo los 7 pasos:

1. **Identificas datos** → Claridad
2. **Creas modelo** → Validación
3. **Creas repositorio** → Centralización
4. **Creas servicio** → Lógica
5. **Creas controlador** → HTTP
6. **Creas rutas** → Endpoints
7. **Registras rutas** → Integración

Obtienes una app profesional, mantenible y escalable.

**¡Ahora estás listo para adaptar este template a cualquier proyecto!**
