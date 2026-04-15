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
