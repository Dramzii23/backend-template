# Backend Template - Especificaciones del Proyecto

## 📋 Contexto de la Conversación

**Fecha:** 14 de Abril, 2026  
**Usuario:** Quiere crear un backend template reutilizable para múltiples proyectos  
**Objetivo:** Tener una base sólida con arquitectura en capas que pueda clonar y adaptar

---

## 🎯 Objetivo del Proyecto

Crear un **backend template genérico y profesional** que sirva como base para futuros proyectos. El template debe ser:

- **Reutilizable**: Fácil de clonar y adaptar
- **Escalable**: Arquitectura en capas bien definida
- **Completo**: Con autenticación, logging, manejo de errores
- **Profesional**: Siguiendo mejores prácticas

---

## 🏗️ Arquitectura

```
FRONTEND (React, Vue, etc.)
    ↓ (HTTP/REST)
INTERMEDIARIO/API GATEWAY (Node.js + Express)
    ↓ (Lógica de negocio)
BACKEND (Servicios, BD, herramientas externas)
```

### Capas del Backend:

1. **Controllers**: Rutas HTTP, validación de entrada
2. **Services**: Lógica de negocio
3. **Repositories**: Acceso a base de datos
4. **Models**: Esquemas de datos (Mongoose)
5. **Middleware**: Autenticación, errores, logging
6. **Config**: Configuraciones (BD, logger, etc.)
7. **Utils**: Utilidades compartidas

---

## ✅ Características Incluidas

### 1. **Autenticación JWT** ✅
- Registro de usuarios
- Login
- Perfil de usuario
- Protección de rutas
- Tokens con expiración

### 2. **MongoDB** ✅
- Mongoose como ODM
- Conexión con manejo de errores
- Modelos con validación
- Repositorios para acceso a datos

### 3. **Logging Avanzado (Winston)** ✅
- Logs en consola (desarrollo)
- Logs en archivos (producción)
- Niveles: info, warn, error
- Rotación de archivos (5MB max)
- Archivos separados: `combined.log` y `error.log`

### 4. **Manejo de Errores Robusto** ✅
- Middleware global de errores
- Clase `AppError` personalizada
- Respuestas consistentes
- Stack traces en desarrollo
- Logging automático de errores

### 5. **Docker** ✅
- Dockerfile para el backend
- docker-compose.yml (backend + MongoDB)
- Variables de entorno
- Volúmenes para persistencia

---

## 📦 Dependencias

### Producción:
```json
{
  "express": "^4.18.2",           // Framework web
  "mongoose": "^8.0.0",           // ODM para MongoDB
  "bcryptjs": "^2.4.3",           // Hash de passwords
  "jsonwebtoken": "^9.0.2",       // JWT para autenticación
  "dotenv": "^16.3.1",            // Variables de entorno
  "cors": "^2.8.5",               // CORS
  "helmet": "^7.1.0",             // Seguridad HTTP
  "express-rate-limit": "^7.1.5", // Rate limiting
  "winston": "^3.11.0",           // Logging
  "joi": "^17.11.0"               // Validación de datos
}
```

### Desarrollo:
```json
{
  "nodemon": "^3.0.2"             // Auto-reload en desarrollo
}
```

---

## 📁 Estructura de Carpetas

```
backend-template/
├── src/
│   ├── controllers/
│   │   ├── AuthController.js       # Login, registro, perfil
│   │   └── UserController.js       # CRUD de usuarios (admin)
│   ├── services/
│   │   ├── AuthService.js          # Lógica de autenticación
│   │   └── UserService.js          # Lógica de usuarios
│   ├── repositories/
│   │   └── UserRepository.js       # Acceso a BD (usuarios)
│   ├── models/
│   │   └── User.js                 # Modelo de usuario (Mongoose)
│   ├── middleware/
│   │   ├── auth.js                 # Verificación de JWT
│   │   ├── errorHandler.js         # Manejo global de errores
│   │   └── validator.js            # Validación con Joi
│   ├── config/
│   │   ├── database.js             # Conexión a MongoDB
│   │   └── logger.js               # Configuración de Winston
│   ├── utils/
│   │   └── responses.js            # Respuestas HTTP estandarizadas
│   ├── routes/
│   │   ├── authRoutes.js           # Rutas de autenticación
│   │   └── userRoutes.js           # Rutas de usuarios
│   └── app.js                      # Aplicación principal
├── logs/
│   ├── combined.log                # Todos los logs
│   └── error.log                   # Solo errores
├── .env                            # Variables de entorno (no subir a git)
├── .env.example                    # Ejemplo de variables
├── .gitignore                      # Archivos ignorados
├── .dockerignore                   # Archivos ignorados por Docker
├── Dockerfile                      # Imagen Docker del backend
├── docker-compose.yml              # Orquestación (backend + MongoDB)
├── package.json                    # Dependencias
├── nodemon.json                    # Config de nodemon
└── README.md                       # Documentación completa
```

---

## 🔐 Modelo de Usuario

```javascript
{
  name: String,           // Nombre completo
  email: String,          // Email único
  password: String,       // Hash con bcrypt
  role: String,           // 'user' o 'admin'
  isActive: Boolean,      // Cuenta activa/inactiva
  createdAt: Date,        // Fecha de creación
  updatedAt: Date         // Última actualización
}
```

---

## 🛣️ Endpoints de la API

### Autenticación (Públicos):
```
POST   /api/auth/register    # Registrar usuario
POST   /api/auth/login       # Login
GET    /api/auth/profile     # Ver perfil (requiere token)
PUT    /api/auth/profile     # Actualizar perfil (requiere token)
```

### Usuarios (Admin):
```
GET    /api/users            # Listar usuarios (admin)
GET    /api/users/:id        # Ver usuario (admin)
PUT    /api/users/:id        # Actualizar usuario (admin)
DELETE /api/users/:id        # Eliminar usuario (admin)
```

### Health Check:
```
GET    /health               # Estado del servidor
```

---

## 🔧 Variables de Entorno (.env)

```env
# Server
PORT=3000
NODE_ENV=development

# MongoDB
MONGODB_URI=mongodb://localhost:27017/backend-template

# JWT
JWT_SECRET=your-super-secret-jwt-key-change-this
JWT_EXPIRES_IN=7d

# Logging
LOG_LEVEL=info

# CORS
CORS_ORIGIN=http://localhost:5173
```

---

## 🐳 Docker

### Dockerfile:
- Node.js 18 Alpine (imagen ligera)
- Multi-stage build (opcional)
- Usuario no-root para seguridad
- Health check incluido

### docker-compose.yml:
- Servicio backend (Node.js)
- Servicio MongoDB
- Red interna
- Volúmenes para persistencia
- Variables de entorno

### Comandos:
```bash
# Levantar todo
docker-compose up -d

# Ver logs
docker-compose logs -f

# Detener
docker-compose down

# Detener y eliminar volúmenes
docker-compose down -v
```

---

## 📝 Cómo Usar el Template

### 1. Clonar el template:
```bash
cp -r backend-template mi-nuevo-proyecto
cd mi-nuevo-proyecto
```

### 2. Instalar dependencias:
```bash
npm install
```

### 3. Configurar variables:
```bash
cp .env.example .env
# Editar .env con tus valores
```

### 4. Iniciar MongoDB:
```bash
# Local
mongod

# O con Docker
docker-compose up -d mongodb
```

### 5. Ejecutar:
```bash
# Desarrollo
npm run dev

# Producción
npm start

# Con Docker (todo)
docker-compose up -d
```

---

## 🎨 Adaptación para Proyectos Específicos

### Ejemplo: Proyecto con Photoshop

1. **Agregar modelo Task.js**:
```javascript
{
  tool: 'photoshop',
  action: 'apply_filter',
  params: Object,
  status: 'pending|processing|completed|failed',
  outputPath: String,
  userId: ObjectId  // Relación con User
}
```

2. **Agregar TaskService.js**:
```javascript
async executePhotoshopTask(action, params) {
  // Lógica específica de Photoshop
}
```

3. **Agregar rutas**:
```javascript
POST /api/tasks  // Crear tarea
GET  /api/tasks  // Listar tareas del usuario
```

---

## 🚀 Próximos Pasos

1. ✅ Crear estructura de carpetas
2. ⏳ Crear todos los archivos del template
3. ⏳ Documentar en README.md
4. ⏳ Probar localmente
5. ⏳ Probar con Docker
6. ⏳ Crear primer proyecto basado en el template

---

## 📍 Ubicación del Proyecto

```
D:\DESIGN\PROYECTOS\KIRO\backend-template\
```

---

## 💡 Notas Importantes

- **MongoDB**: Usar MongoDB Atlas (512MB gratis) o local
- **JWT_SECRET**: Cambiar en producción (usar generador seguro)
- **CORS**: Configurar origins permitidos en producción
- **Rate Limiting**: Ajustar límites según necesidad
- **Logs**: Revisar periódicamente y limpiar archivos viejos
- **Docker**: Opcional, pero recomendado para deployment

---

## 🎓 Conceptos Explicados

### JWT (JSON Web Token):
- Sistema de autenticación sin sesiones
- Usuario loguea → recibe token → envía token en cada petición
- Token contiene: id de usuario + expiración

### Logging:
- Guardar eventos de la app en archivos
- Útil para debugging y auditoría
- Winston: librería profesional de logging

### Docker:
- "Caja mágica" que empaqueta app + dependencias
- Funciona igual en cualquier máquina
- Facilita deployment

### Arquitectura en Capas:
- **Controllers**: Reciben peticiones HTTP
- **Services**: Procesan lógica de negocio
- **Repositories**: Hablan con la BD
- **Models**: Definen estructura de datos

---

## 📞 Instrucciones para Kiro

Cuando el usuario abra el nuevo workspace y comparta este archivo:

1. Leer este documento completo
2. Crear todos los archivos según la estructura definida
3. Implementar todas las características listadas
4. Seguir las mejores prácticas de Node.js/Express
5. Incluir comentarios explicativos en el código
6. Crear un README.md completo con ejemplos
7. Asegurar que todo esté listo para usar (npm install && npm run dev)

---

**Estado Actual:** Estructura de carpetas creada ✅  
**Siguiente Paso:** Crear todos los archivos del template
