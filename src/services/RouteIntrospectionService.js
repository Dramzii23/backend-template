/**
 * RouteIntrospectionService
 * Traverses Express app._router.stack to extract all registered routes.
 * Groups routes by resource based on the first path segment after /api/.
 */
class RouteIntrospectionService {
  /**
   * Extract all registered routes from an Express app.
   * @param {object} app - Express application instance
   * @returns {Array<{method: string, path: string, middlewares: string[], resource: string}>}
   */
  getRegisteredRoutes(app) {
    const routes = [];

    if (!app || !app._router || !app._router.stack) {
      return routes;
    }

    for (const layer of app._router.stack) {
      if (layer.route) {
        // Directly mounted route (app.get, app.post, etc.)
        this._extractRouteLayer(layer.route, '', routes);
      } else if (layer.name === 'router' && layer.handle && layer.handle.stack) {
        // Mounted sub-router via app.use(path, router)
        const basePath = this._getLayerPath(layer);
        for (const subLayer of layer.handle.stack) {
          if (subLayer.route) {
            this._extractRouteLayer(subLayer.route, basePath, routes);
          }
        }
      }
    }

    return routes;
  }

  /**
   * Extract route info from an Express Route object.
   * @param {object} route - Express Route object
   * @param {string} basePath - The base path prefix from app.use()
   * @param {Array} routes - Accumulator array
   */
  _extractRouteLayer(route, basePath, routes) {
    const fullPath = this._normalizePath(basePath + route.path);

    for (const method of Object.keys(route.methods)) {
      if (!route.methods[method]) continue;

      const middlewares = this._extractMiddlewareNames(route.stack);

      routes.push({
        method: method.toUpperCase(),
        path: fullPath,
        middlewares,
        resource: this._getResource(fullPath),
      });
    }
  }

  /**
   * Extract the base path from a router layer's regexp.
   * @param {object} layer - Express layer with regexp
   * @returns {string}
   */
  _getLayerPath(layer) {
    if (layer.keys && layer.keys.length === 0 && layer.regexp) {
      // Express stores the path in regexp; extract it
      const match = layer.regexp
        .toString()
        .replace('\\/?', '')
        .replace('(?=\\/|$)', '$')
        .match(/^\/\^(.*?)\$\//);

      if (match && match[1]) {
        return match[1].replace(/\\\//g, '/');
      }
    }

    // Fallback: try the path property if available
    if (layer.path) {
      return layer.path;
    }

    return '';
  }

  /**
   * Extract middleware function names from a route's stack.
   * Filters out anonymous functions and the final route handler.
   * @param {Array} stack - Route layer stack
   * @returns {string[]}
   */
  _extractMiddlewareNames(stack) {
    if (!stack || !Array.isArray(stack)) return [];

    return stack
      .filter((layer) => layer.name && layer.name !== '<anonymous>' && layer.name !== 'bound dispatch')
      .map((layer) => layer.name)
      .filter(Boolean);
  }

  /**
   * Determine the resource group from a route path.
   * Groups by the first segment after /api/ (e.g., /api/tasks/... → "Tasks").
   * Routes not under /api/ use the first meaningful segment (e.g., /health → "Health").
   * @param {string} path - Full route path
   * @returns {string}
   */
  _getResource(path) {
    // Try to match /api/{resource}/...
    const apiMatch = path.match(/^\/api\/([^/]+)/);
    if (apiMatch) {
      return this._capitalize(apiMatch[1]);
    }

    // For non-api routes, use the first segment
    const segments = path.split('/').filter(Boolean);
    if (segments.length > 0) {
      return this._capitalize(segments[0]);
    }

    return 'Root';
  }

  /**
   * Capitalize the first letter of a string.
   * @param {string} str
   * @returns {string}
   */
  _capitalize(str) {
    if (!str) return str;
    return str.charAt(0).toUpperCase() + str.slice(1);
  }

  /**
   * Normalize a path by removing duplicate slashes and ensuring leading slash.
   * @param {string} path
   * @returns {string}
   */
  _normalizePath(path) {
    return ('/' + path).replace(/\/+/g, '/');
  }
}

module.exports = new RouteIntrospectionService();
