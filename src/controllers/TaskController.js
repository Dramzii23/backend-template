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
