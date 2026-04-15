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
