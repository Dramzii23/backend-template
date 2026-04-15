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
