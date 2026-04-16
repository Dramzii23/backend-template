const express = require('express');
const RouteIntrospectionService = require('../../services/RouteIntrospectionService');

describe('RouteIntrospectionService', () => {
  describe('getRegisteredRoutes', () => {
    it('should return empty array for app with no routes', () => {
      const app = express();
      // Initialize the router by adding a dummy middleware
      app.use((req, res, next) => next());
      const routes = RouteIntrospectionService.getRegisteredRoutes(app);
      // Filter out middleware-only layers
      const actualRoutes = routes.filter((r) => r.path !== '/');
      expect(actualRoutes).toEqual([]);
    });

    it('should return empty array for null/undefined app', () => {
      expect(RouteIntrospectionService.getRegisteredRoutes(null)).toEqual([]);
      expect(RouteIntrospectionService.getRegisteredRoutes(undefined)).toEqual([]);
      expect(RouteIntrospectionService.getRegisteredRoutes({})).toEqual([]);
    });

    it('should extract directly mounted routes', () => {
      const app = express();
      app.get('/health', (req, res) => res.send('ok'));

      const routes = RouteIntrospectionService.getRegisteredRoutes(app);
      expect(routes).toEqual(
        expect.arrayContaining([
          expect.objectContaining({
            method: 'GET',
            path: '/health',
            resource: 'Health',
          }),
        ])
      );
    });

    it('should extract routes from sub-routers mounted with app.use', () => {
      const app = express();
      const router = express.Router();
      router.get('/', (req, res) => res.json([]));
      router.post('/', (req, res) => res.json({}));
      router.get('/:id', (req, res) => res.json({}));

      app.use('/api/tasks', router);

      const routes = RouteIntrospectionService.getRegisteredRoutes(app);

      expect(routes).toEqual(
        expect.arrayContaining([
          expect.objectContaining({ method: 'GET', path: '/api/tasks/', resource: 'Tasks' }),
          expect.objectContaining({ method: 'POST', path: '/api/tasks/', resource: 'Tasks' }),
          expect.objectContaining({ method: 'GET', path: '/api/tasks/:id', resource: 'Tasks' }),
        ])
      );
    });

    it('should group routes by resource based on first segment after /api/', () => {
      const app = express();

      const authRouter = express.Router();
      authRouter.post('/login', (req, res) => res.json({}));
      authRouter.post('/register', (req, res) => res.json({}));

      const userRouter = express.Router();
      userRouter.get('/', (req, res) => res.json([]));

      app.use('/api/auth', authRouter);
      app.use('/api/users', userRouter);

      const routes = RouteIntrospectionService.getRegisteredRoutes(app);

      const authRoutes = routes.filter((r) => r.resource === 'Auth');
      const userRoutes = routes.filter((r) => r.resource === 'Users');

      expect(authRoutes).toHaveLength(2);
      expect(userRoutes).toHaveLength(1);
    });

    it('should extract middleware names from route stack', () => {
      const app = express();
      const router = express.Router();

      function authMiddleware(req, res, next) { next(); }
      function validateRequest(req, res, next) { next(); }

      router.get('/', authMiddleware, validateRequest, (req, res) => res.json([]));
      app.use('/api/tasks', router);

      const routes = RouteIntrospectionService.getRegisteredRoutes(app);
      const taskRoute = routes.find((r) => r.path === '/api/tasks/');

      expect(taskRoute.middlewares).toContain('authMiddleware');
      expect(taskRoute.middlewares).toContain('validateRequest');
    });

    it('should handle routes not under /api/ prefix', () => {
      const app = express();
      app.get('/health', (req, res) => res.send('ok'));

      const routes = RouteIntrospectionService.getRegisteredRoutes(app);
      const healthRoute = routes.find((r) => r.path === '/health');

      expect(healthRoute).toBeDefined();
      expect(healthRoute.resource).toBe('Health');
    });

    it('should handle multiple HTTP methods on the same path', () => {
      const app = express();
      const router = express.Router();
      router.get('/:id', (req, res) => res.json({}));
      router.put('/:id', (req, res) => res.json({}));
      router.delete('/:id', (req, res) => res.json({}));

      app.use('/api/tasks', router);

      const routes = RouteIntrospectionService.getRegisteredRoutes(app);
      const taskIdRoutes = routes.filter((r) => r.path === '/api/tasks/:id');

      expect(taskIdRoutes).toHaveLength(3);
      const methods = taskIdRoutes.map((r) => r.method).sort();
      expect(methods).toEqual(['DELETE', 'GET', 'PUT']);
    });

    it('should work with the actual app structure', () => {
      // Simulate the real app structure
      const app = express();

      // Health route (mounted at /)
      const healthRouter = express.Router();
      healthRouter.get('/health', (req, res) => res.json({}));
      app.use('/', healthRouter);

      // Auth routes
      const authRouter = express.Router();
      function validateRequest(req, res, next) { next(); }
      authRouter.post('/register', validateRequest, (req, res) => res.json({}));
      authRouter.post('/login', validateRequest, (req, res) => res.json({}));
      function authMiddleware(req, res, next) { next(); }
      authRouter.get('/profile', authMiddleware, (req, res) => res.json({}));
      app.use('/api/auth', authRouter);

      // Task routes
      const taskRouter = express.Router();
      taskRouter.post('/', authMiddleware, validateRequest, (req, res) => res.json({}));
      taskRouter.get('/', authMiddleware, (req, res) => res.json([]));
      app.use('/api/tasks', taskRouter);

      const routes = RouteIntrospectionService.getRegisteredRoutes(app);

      expect(routes.length).toBeGreaterThanOrEqual(5);

      const resources = [...new Set(routes.map((r) => r.resource))];
      expect(resources).toContain('Health');
      expect(resources).toContain('Auth');
      expect(resources).toContain('Tasks');
    });
  });
});
