# Backend Template - Admin Panel

Panel de administración visual para gestionar el backend template de manera fácil y dinámica.

## 🚀 Características

- **Dashboard** - Visualiza el estado general del backend
- **Gestor de Conexiones** - Conecta frontends al backend
- **Generador de Entidades** - Crea automáticamente modelos, servicios, controladores
- **Explorador de API** - Visualiza y prueba endpoints

## 📦 Instalación

```bash
# Instalar dependencias
npm install

# Iniciar en desarrollo
npm run dev

# Compilar para producción
npm run build
```

## 🌐 Acceso

Una vez iniciado, accede a:
```
http://localhost:5173
```

## 📁 Estructura

```
admin-panel/
├── src/
│   ├── components/        # Componentes reutilizables
│   ├── pages/            # Páginas principales
│   ├── App.jsx           # Componente principal
│   ├── main.jsx          # Punto de entrada
│   └── index.css         # Estilos globales
├── index.html            # HTML principal
├── vite.config.js        # Configuración de Vite
└── package.json          # Dependencias
```

## 🛠️ Tecnologías

- **React 18** - UI library
- **Vite** - Build tool
- **React Router** - Navegación
- **Axios** - HTTP client
- **Zustand** - State management

## 📝 Próximos Pasos

- [ ] Implementar conexión con backend
- [ ] Crear formulario de conexión
- [ ] Implementar generador de entidades
- [ ] Crear explorador de API
- [ ] Agregar autenticación
- [ ] Agregar temas (dark/light)

## 📄 Licencia

MIT
