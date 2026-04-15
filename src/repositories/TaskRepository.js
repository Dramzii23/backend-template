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
