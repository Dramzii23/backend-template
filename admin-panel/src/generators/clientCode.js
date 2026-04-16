/**
 * Client Code Generators
 *
 * Each generator receives:
 *   config  – { backendUrl: string, projectName: string }
 *   routes  – Array<{ method: string, path: string, middlewares: string[], resource: string }>
 *
 * Each returns Record<string, string> (filename → file content).
 */

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------

function groupRoutesByResource(routes) {
  const groups = {};
  for (const r of routes) {
    const key = r.resource || 'General';
    if (!groups[key]) groups[key] = [];
    groups[key].push(r);
  }
  return groups;
}

function buildMethodName(method, path, resource) {
  const segments = path
    .replace(/^\/api\//, '')
    .split('/')
    .filter((s) => s && !s.startsWith(':'));
  const tail = segments.slice(1).map((s) => s.charAt(0).toUpperCase() + s.slice(1)).join('');
  const verb = method.toLowerCase();
  const prefix =
    verb === 'get' ? (path.includes(':') ? 'getById' : 'getAll') :
    verb === 'post' ? 'create' :
    verb === 'put' || verb === 'patch' ? 'update' :
    verb === 'delete' ? 'remove' : verb;
  return `${prefix}${tail}`;
}

function generateTypeDefs(routes) {
  const grouped = groupRoutesByResource(routes);
  let out = '// Auto-generated TypeScript type definitions\n\n';
  for (const [resource, rts] of Object.entries(grouped)) {
    out += `export interface ${resource}Item {\n  id: string;\n  [key: string]: any;\n}\n\n`;
    for (const r of rts) {
      const name = buildMethodName(r.method, r.path, r.resource);
      if (r.method === 'POST' || r.method === 'PUT' || r.method === 'PATCH') {
        out += `export interface ${capitalize(name)}Payload {\n  [key: string]: any;\n}\n\n`;
      }
    }
  }
  out += `export interface AuthTokens {\n  token: string;\n}\n\n`;
  out += `export interface LoginPayload {\n  email: string;\n  password: string;\n}\n\n`;
  out += `export interface RegisterPayload {\n  name: string;\n  email: string;\n  password: string;\n}\n`;
  return out;
}

function capitalize(s) {
  return s.charAt(0).toUpperCase() + s.slice(1);
}

// ---------------------------------------------------------------------------
// React
// ---------------------------------------------------------------------------

export function generateReactCode(config, routes) {
  const { backendUrl = 'http://localhost:3000', projectName = 'my-app' } = config || {};
  const files = {};

  // .env
  files['.env'] = `REACT_APP_API_URL=${backendUrl}\n`;

  // types.ts
  files['types.ts'] = generateTypeDefs(routes);

  // api.js – Axios service
  const grouped = groupRoutesByResource(routes);
  let api = `import axios from 'axios';\n\n`;
  api += `const api = axios.create({\n  baseURL: process.env.REACT_APP_API_URL || '${backendUrl}',\n});\n\n`;
  api += `api.interceptors.request.use((cfg) => {\n  const token = localStorage.getItem('token');\n  if (token) cfg.headers.Authorization = \`Bearer \${token}\`;\n  return cfg;\n});\n\n`;

  for (const [resource, rts] of Object.entries(grouped)) {
    for (const r of rts) {
      const fn = buildMethodName(r.method, r.path, r.resource);
      const axiosMethod = r.method.toLowerCase();
      const urlExpr = r.path.includes(':')
        ? '`' + r.path.replace(/:(\w+)/g, '${$1}') + '`'
        : `'${r.path}'`;
      const hasBody = ['post', 'put', 'patch'].includes(axiosMethod);
      const params = r.path.match(/:(\w+)/g)?.map((p) => p.slice(1)) || [];
      const allParams = [...params, ...(hasBody ? ['data'] : [])];
      api += `export const ${fn} = (${allParams.join(', ')}) => api.${axiosMethod}(${urlExpr}${hasBody ? ', data' : ''});\n`;
    }
  }
  api += `\nexport default api;\n`;
  files['api.js'] = api;

  // useAuth.js
  files['useAuth.js'] = buildReactUseAuth(backendUrl);

  // useApi.js
  files['useApi.js'] = buildReactUseApi();

  return files;
}

function buildReactUseAuth(backendUrl) {
  return `import { useState, useEffect } from 'react';
import api from './api';

export function useAuth() {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const token = localStorage.getItem('token');
    if (token) {
      setUser({ token });
    }
    setLoading(false);
  }, []);

  const login = async (email, password) => {
    const res = await api.post('/api/auth/login', { email, password });
    const { token } = res.data.data || res.data;
    localStorage.setItem('token', token);
    setUser({ token });
    return res.data;
  };

  const register = async (name, email, password) => {
    const res = await api.post('/api/auth/register', { name, email, password });
    const { token } = res.data.data || res.data;
    localStorage.setItem('token', token);
    setUser({ token });
    return res.data;
  };

  const logout = () => {
    localStorage.removeItem('token');
    setUser(null);
  };

  const getToken = () => localStorage.getItem('token');

  return { user, loading, login, register, logout, getToken };
}
`;
}

function buildReactUseApi() {
  return `import { useState, useEffect, useCallback } from 'react';
import api from './api';

export function useApi(method, url, options = {}) {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);

  const execute = useCallback(async (body) => {
    setLoading(true);
    setError(null);
    try {
      const res = await api({ method, url, data: body, ...options });
      setData(res.data);
      return res.data;
    } catch (err) {
      setError(err.response?.data || err.message);
      throw err;
    } finally {
      setLoading(false);
    }
  }, [method, url]);

  return { data, loading, error, execute };
}
`;
}

// ---------------------------------------------------------------------------
// Vue
// ---------------------------------------------------------------------------

export function generateVueCode(config, routes) {
  const { backendUrl = 'http://localhost:3000', projectName = 'my-app' } = config || {};
  const files = {};

  files['.env'] = `VITE_API_URL=${backendUrl}\n`;
  files['types.ts'] = generateTypeDefs(routes);

  // api.js
  const grouped = groupRoutesByResource(routes);
  let api = `import axios from 'axios';\n\n`;
  api += `const api = axios.create({\n  baseURL: import.meta.env.VITE_API_URL || '${backendUrl}',\n});\n\n`;
  api += `api.interceptors.request.use((cfg) => {\n  const token = localStorage.getItem('token');\n  if (token) cfg.headers.Authorization = \`Bearer \${token}\`;\n  return cfg;\n});\n\n`;

  for (const [, rts] of Object.entries(grouped)) {
    for (const r of rts) {
      const fn = buildMethodName(r.method, r.path, r.resource);
      const axiosMethod = r.method.toLowerCase();
      const urlExpr = r.path.includes(':')
        ? '`' + r.path.replace(/:(\w+)/g, '${$1}') + '`'
        : `'${r.path}'`;
      const hasBody = ['post', 'put', 'patch'].includes(axiosMethod);
      const params = r.path.match(/:(\w+)/g)?.map((p) => p.slice(1)) || [];
      const allParams = [...params, ...(hasBody ? ['data'] : [])];
      api += `export const ${fn} = (${allParams.join(', ')}) => api.${axiosMethod}(${urlExpr}${hasBody ? ', data' : ''});\n`;
    }
  }
  api += `\nexport default api;\n`;
  files['api.js'] = api;

  // useAuth.js (composable)
  files['useAuth.js'] = buildVueUseAuth(backendUrl);

  // useApi.js (composable)
  files['useApi.js'] = buildVueUseApi();

  return files;
}

function buildVueUseAuth() {
  return `import { ref } from 'vue';
import api from './api';

export function useAuth() {
  const user = ref(null);
  const loading = ref(false);

  const init = () => {
    const token = localStorage.getItem('token');
    if (token) user.value = { token };
  };

  const login = async (email, password) => {
    loading.value = true;
    try {
      const res = await api.post('/api/auth/login', { email, password });
      const { token } = res.data.data || res.data;
      localStorage.setItem('token', token);
      user.value = { token };
      return res.data;
    } finally {
      loading.value = false;
    }
  };

  const register = async (name, email, password) => {
    loading.value = true;
    try {
      const res = await api.post('/api/auth/register', { name, email, password });
      const { token } = res.data.data || res.data;
      localStorage.setItem('token', token);
      user.value = { token };
      return res.data;
    } finally {
      loading.value = false;
    }
  };

  const logout = () => {
    localStorage.removeItem('token');
    user.value = null;
  };

  const getToken = () => localStorage.getItem('token');

  init();

  return { user, loading, login, register, logout, getToken };
}
`;
}

function buildVueUseApi() {
  return `import { ref } from 'vue';
import api from './api';

export function useApi(method, url, options = {}) {
  const data = ref(null);
  const loading = ref(false);
  const error = ref(null);

  const execute = async (body) => {
    loading.value = true;
    error.value = null;
    try {
      const res = await api({ method, url, data: body, ...options });
      data.value = res.data;
      return res.data;
    } catch (err) {
      error.value = err.response?.data || err.message;
      throw err;
    } finally {
      loading.value = false;
    }
  };

  return { data, loading, error, execute };
}
`;
}

// ---------------------------------------------------------------------------
// Angular
// ---------------------------------------------------------------------------

export function generateAngularCode(config, routes) {
  const { backendUrl = 'http://localhost:3000', projectName = 'my-app' } = config || {};
  const files = {};

  // environment.ts
  files['environment.ts'] = `export const environment = {\n  production: false,\n  apiUrl: '${backendUrl}',\n};\n`;

  files['types.ts'] = generateTypeDefs(routes);

  // api.service.ts
  const grouped = groupRoutesByResource(routes);
  let svc = `import { Injectable } from '@angular/core';\n`;
  svc += `import { HttpClient, HttpHeaders } from '@angular/common/http';\n`;
  svc += `import { Observable } from 'rxjs';\n`;
  svc += `import { environment } from './environment';\n\n`;
  svc += `@Injectable({ providedIn: 'root' })\n`;
  svc += `export class ApiService {\n`;
  svc += `  private baseUrl = environment.apiUrl;\n\n`;
  svc += `  constructor(private http: HttpClient) {}\n\n`;
  svc += `  private getHeaders(): HttpHeaders {\n`;
  svc += `    const token = localStorage.getItem('token');\n`;
  svc += `    let headers = new HttpHeaders({ 'Content-Type': 'application/json' });\n`;
  svc += `    if (token) headers = headers.set('Authorization', \`Bearer \${token}\`);\n`;
  svc += `    return headers;\n`;
  svc += `  }\n\n`;

  for (const [, rts] of Object.entries(grouped)) {
    for (const r of rts) {
      const fn = buildMethodName(r.method, r.path, r.resource);
      const httpMethod = r.method.toLowerCase();
      const params = r.path.match(/:(\w+)/g)?.map((p) => p.slice(1)) || [];
      const urlExpr = r.path.includes(':')
        ? '`${this.baseUrl}' + r.path.replace(/:(\w+)/g, '${$1}') + '`'
        : '`${this.baseUrl}' + r.path + '`';
      const hasBody = ['post', 'put', 'patch'].includes(httpMethod);
      const allParams = [...params, ...(hasBody ? ['data: any'] : [])];
      const callArgs = hasBody
        ? `${urlExpr}, data, { headers: this.getHeaders() }`
        : `${urlExpr}, { headers: this.getHeaders() }`;
      svc += `  ${fn}(${allParams.join(', ')}): Observable<any> {\n`;
      svc += `    return this.http.${httpMethod}(${callArgs});\n`;
      svc += `  }\n\n`;
    }
  }
  svc += `}\n`;
  files['api.service.ts'] = svc;

  // auth.service.ts
  files['auth.service.ts'] = buildAngularAuthService(backendUrl);

  return files;
}

function buildAngularAuthService() {
  return `import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable, tap } from 'rxjs';
import { environment } from './environment';

@Injectable({ providedIn: 'root' })
export class AuthService {
  private baseUrl = environment.apiUrl;

  constructor(private http: HttpClient) {}

  login(email: string, password: string): Observable<any> {
    return this.http.post(\`\${this.baseUrl}/api/auth/login\`, { email, password }).pipe(
      tap((res: any) => {
        const token = res.data?.token || res.token;
        if (token) localStorage.setItem('token', token);
      })
    );
  }

  register(name: string, email: string, password: string): Observable<any> {
    return this.http.post(\`\${this.baseUrl}/api/auth/register\`, { name, email, password }).pipe(
      tap((res: any) => {
        const token = res.data?.token || res.token;
        if (token) localStorage.setItem('token', token);
      })
    );
  }

  logout(): void {
    localStorage.removeItem('token');
  }

  getToken(): string | null {
    return localStorage.getItem('token');
  }

  isAuthenticated(): boolean {
    return !!this.getToken();
  }
}
`;
}

// ---------------------------------------------------------------------------
// Svelte
// ---------------------------------------------------------------------------

export function generateSvelteCode(config, routes) {
  const { backendUrl = 'http://localhost:3000', projectName = 'my-app' } = config || {};
  const files = {};

  files['.env'] = `VITE_API_URL=${backendUrl}\n`;
  files['types.ts'] = generateTypeDefs(routes);

  // api.js
  const grouped = groupRoutesByResource(routes);
  let api = `import axios from 'axios';\n\n`;
  api += `const api = axios.create({\n  baseURL: import.meta.env.VITE_API_URL || '${backendUrl}',\n});\n\n`;
  api += `api.interceptors.request.use((cfg) => {\n  const token = localStorage.getItem('token');\n  if (token) cfg.headers.Authorization = \`Bearer \${token}\`;\n  return cfg;\n});\n\n`;

  for (const [, rts] of Object.entries(grouped)) {
    for (const r of rts) {
      const fn = buildMethodName(r.method, r.path, r.resource);
      const axiosMethod = r.method.toLowerCase();
      const urlExpr = r.path.includes(':')
        ? '`' + r.path.replace(/:(\w+)/g, '${$1}') + '`'
        : `'${r.path}'`;
      const hasBody = ['post', 'put', 'patch'].includes(axiosMethod);
      const params = r.path.match(/:(\w+)/g)?.map((p) => p.slice(1)) || [];
      const allParams = [...params, ...(hasBody ? ['data'] : [])];
      api += `export const ${fn} = (${allParams.join(', ')}) => api.${axiosMethod}(${urlExpr}${hasBody ? ', data' : ''});\n`;
    }
  }
  api += `\nexport default api;\n`;
  files['api.js'] = api;

  // auth.js (Svelte store)
  files['auth.js'] = buildSvelteAuth();

  return files;
}

function buildSvelteAuth() {
  return `import { writable } from 'svelte/store';
import api from './api';

function createAuthStore() {
  const { subscribe, set } = writable({
    user: null,
    loading: false,
  });

  const init = () => {
    const token = localStorage.getItem('token');
    if (token) set({ user: { token }, loading: false });
  };

  const login = async (email, password) => {
    set({ user: null, loading: true });
    const res = await api.post('/api/auth/login', { email, password });
    const { token } = res.data.data || res.data;
    localStorage.setItem('token', token);
    set({ user: { token }, loading: false });
    return res.data;
  };

  const register = async (name, email, password) => {
    set({ user: null, loading: true });
    const res = await api.post('/api/auth/register', { name, email, password });
    const { token } = res.data.data || res.data;
    localStorage.setItem('token', token);
    set({ user: { token }, loading: false });
    return res.data;
  };

  const logout = () => {
    localStorage.removeItem('token');
    set({ user: null, loading: false });
  };

  const getToken = () => localStorage.getItem('token');

  init();

  return { subscribe, login, register, logout, getToken };
}

export const auth = createAuthStore();
`;
}

// ---------------------------------------------------------------------------
// Vanilla JS
// ---------------------------------------------------------------------------

export function generateVanillaCode(config, routes) {
  const { backendUrl = 'http://localhost:3000', projectName = 'my-app' } = config || {};
  const files = {};

  files['.env'] = `API_URL=${backendUrl}\n`;
  files['types.ts'] = generateTypeDefs(routes);

  // api.js – plain fetch wrappers
  const grouped = groupRoutesByResource(routes);
  let api = `const API_URL = '${backendUrl}';\n\n`;
  api += `function getHeaders() {\n`;
  api += `  const headers = { 'Content-Type': 'application/json' };\n`;
  api += `  const token = localStorage.getItem('token');\n`;
  api += `  if (token) headers['Authorization'] = \`Bearer \${token}\`;\n`;
  api += `  return headers;\n`;
  api += `}\n\n`;
  api += `async function request(method, path, body) {\n`;
  api += `  const opts = { method, headers: getHeaders() };\n`;
  api += `  if (body) opts.body = JSON.stringify(body);\n`;
  api += `  const res = await fetch(\`\${API_URL}\${path}\`, opts);\n`;
  api += `  const data = await res.json().catch(() => null);\n`;
  api += `  if (!res.ok) throw { status: res.status, data };\n`;
  api += `  return data;\n`;
  api += `}\n\n`;

  for (const [, rts] of Object.entries(grouped)) {
    for (const r of rts) {
      const fn = buildMethodName(r.method, r.path, r.resource);
      const httpMethod = r.method.toUpperCase();
      const params = r.path.match(/:(\w+)/g)?.map((p) => p.slice(1)) || [];
      const hasBody = ['POST', 'PUT', 'PATCH'].includes(httpMethod);
      const allParams = [...params, ...(hasBody ? ['data'] : [])];
      const pathExpr = r.path.includes(':')
        ? '`' + r.path.replace(/:(\w+)/g, '${$1}') + '`'
        : `'${r.path}'`;
      api += `export const ${fn} = (${allParams.join(', ')}) => request('${httpMethod}', ${pathExpr}${hasBody ? ', data' : ''});\n`;
    }
  }
  files['api.js'] = api;

  // auth.js
  files['auth.js'] = buildVanillaAuth(backendUrl);

  return files;
}

function buildVanillaAuth(backendUrl) {
  return `const API_URL = '${backendUrl}';

async function authRequest(path, body) {
  const res = await fetch(\`\${API_URL}\${path}\`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  });
  const data = await res.json();
  if (!res.ok) throw { status: res.status, data };
  return data;
}

export async function login(email, password) {
  const data = await authRequest('/api/auth/login', { email, password });
  const token = data.data?.token || data.token;
  if (token) localStorage.setItem('token', token);
  return data;
}

export async function register(name, email, password) {
  const data = await authRequest('/api/auth/register', { name, email, password });
  const token = data.data?.token || data.token;
  if (token) localStorage.setItem('token', token);
  return data;
}

export function logout() {
  localStorage.removeItem('token');
}

export function getToken() {
  return localStorage.getItem('token');
}

export function isAuthenticated() {
  return !!getToken();
}
`;
}
