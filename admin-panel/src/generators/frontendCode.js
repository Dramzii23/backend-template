/**
 * Frontend Code Generator
 *
 * Generates a complete React/Vite frontend project from entity schemas.
 *
 * generateFrontendProject(entitySchemas, config)
 *   entitySchemas: Array<{ entityName: string, fields: Array<{ name, type, required, validations }> }>
 *   config: { backendUrl: string }
 *   Returns: Record<string, string> (filepath → content)
 */

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------

function toPlural(name) {
  if (!name) {
    throw new Error('toPlural: el nombre de entidad no puede ser undefined o vacío');
  }
  if (name.endsWith('s') || name.endsWith('x') || name.endsWith('z') || name.endsWith('ch') || name.endsWith('sh')) {
    return name + 'es';
  }
  if (name.endsWith('y') && !['a', 'e', 'i', 'o', 'u'].includes(name.charAt(name.length - 2).toLowerCase())) {
    return name.slice(0, -1) + 'ies';
  }
  return name + 's';
}

function toCamelCase(name) {
  if (!name) {
    throw new Error('toCamelCase: el nombre de entidad no puede ser undefined o vacío');
  }
  return name.charAt(0).toLowerCase() + name.slice(1);
}

function toKebabCase(name) {
  if (!name) {
    throw new Error('toKebabCase: el nombre de entidad no puede ser undefined o vacío');
  }
  return name.replace(/([a-z])([A-Z])/g, '$1-$2').toLowerCase();
}

function getInputType(field) {
  if (field.type === 'String' && field.validations?.enum?.length) {
    return 'select';
  }
  switch (field.type) {
    case 'String': return 'text';
    case 'Number': return 'number';
    case 'Boolean': return 'checkbox';
    case 'Date': return 'date';
    case 'ObjectId': return 'text';
    default: return 'text';
  }
}

// ---------------------------------------------------------------------------
// File Generators
// ---------------------------------------------------------------------------

function generatePackageJson() {
  const pkg = {
    name: 'frontend-app',
    private: true,
    version: '1.0.0',
    type: 'module',
    scripts: {
      dev: 'vite',
      build: 'vite build',
      preview: 'vite preview',
    },
    dependencies: {
      react: '^18.2.0',
      'react-dom': '^18.2.0',
      'react-router-dom': '^6.20.0',
      axios: '^1.6.0',
    },
    devDependencies: {
      vite: '^5.0.0',
      '@vitejs/plugin-react': '^4.2.0',
    },
  };
  return JSON.stringify(pkg, null, 2) + '\n';
}

function generateViteConfig(backendUrl) {
  return `import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

export default defineConfig({
  plugins: [react()],
  server: {
    proxy: {
      '/api': {
        target: '${backendUrl}',
        changeOrigin: true,
      },
    },
  },
  build: {
    outDir: 'dist',
  },
});
`;
}

function generateIndexHtml() {
  return `<!DOCTYPE html>
<html lang="en">
  <head>
    <meta charset="UTF-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1.0" />
    <title>Frontend App</title>
  </head>
  <body>
    <div id="root"></div>
    <script type="module" src="/src/main.jsx"></script>
  </body>
</html>
`;
}

function generateMain() {
  return `import React from 'react';
import ReactDOM from 'react-dom/client';
import { BrowserRouter } from 'react-router-dom';
import App from './App';
import './App.css';

ReactDOM.createRoot(document.getElementById('root')).render(
  <React.StrictMode>
    <BrowserRouter>
      <App />
    </BrowserRouter>
  </React.StrictMode>
);
`;
}

function generateApp(entities) {
  const imports = [
    "import { useState, useEffect } from 'react';",
    "import { Routes, Route, Navigate, useLocation } from 'react-router-dom';",
    "import Layout from './components/Layout';",
    "import Login from './pages/Login';",
    "import Register from './pages/Register';",
    "import Dashboard from './pages/Dashboard';",
  ];

  for (const entity of entities) {
    const name = entity.entityName;
    imports.push(`import ${name}List from './pages/${name}List';`);
    imports.push(`import ${name}Form from './pages/${name}Form';`);
    imports.push(`import ${name}Detail from './pages/${name}Detail';`);
  }

  const entityRoutes = entities.map((entity) => {
    const name = entity.entityName;
    const plural = toCamelCase(toPlural(name));
    return `          <Route path="/${plural}" element={token ? <${name}List /> : <Navigate to="/login" />} />
          <Route path="/${plural}/new" element={token ? <${name}Form /> : <Navigate to="/login" />} />
          <Route path="/${plural}/:id" element={token ? <${name}Detail /> : <Navigate to="/login" />} />
          <Route path="/${plural}/:id/edit" element={token ? <${name}Form /> : <Navigate to="/login" />} />`;
  }).join('\n');

  return `${imports.join('\n')}

function App() {
  const location = useLocation();
  const [token, setToken] = useState(localStorage.getItem('token'));

  useEffect(() => {
    setToken(localStorage.getItem('token'));
  }, [location]);

  return (
    <Routes>
      <Route path="/login" element={token ? <Navigate to="/" /> : <Login />} />
      <Route path="/register" element={token ? <Navigate to="/" /> : <Register />} />
      <Route element={<Layout />}>
        <Route path="/" element={token ? <Dashboard /> : <Navigate to="/login" />} />
${entityRoutes}
      </Route>
    </Routes>
  );
}

export default App;
`;
}

function generateAppCss() {
  return `/* Global Reset & Base Styles */
*, *::before, *::after {
  box-sizing: border-box;
  margin: 0;
  padding: 0;
}

body {
  font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Oxygen,
    Ubuntu, Cantarell, sans-serif;
  font-size: 14px;
  color: #333;
  background-color: #f5f5f5;
  line-height: 1.5;
}

a {
  color: #4a90d9;
  text-decoration: none;
}

a:hover {
  text-decoration: underline;
}

button {
  cursor: pointer;
  font-family: inherit;
  font-size: inherit;
}

input, select, textarea {
  font-family: inherit;
  font-size: inherit;
}

h1, h2, h3, h4 {
  color: #222;
}
`;
}

function generateApiService(backendUrl) {
  return `import axios from 'axios';

// In development, Vite proxy handles /api requests.
// In production, set VITE_API_URL to the backend URL.
const api = axios.create({
  baseURL: import.meta.env.VITE_API_URL || '',
});

api.interceptors.request.use((config) => {
  const token = localStorage.getItem('token');
  if (token) {
    config.headers.Authorization = \`Bearer \${token}\`;
  }
  return config;
});

api.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response?.status === 401) {
      localStorage.removeItem('token');
      window.location.href = '/login';
    }
    return Promise.reject(error);
  }
);

export default api;
`;
}

function generateLoginPage() {
  return `import { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import api from '../services/api';
import './Login.css';

function Login() {
  const navigate = useNavigate();
  const [form, setForm] = useState({ email: '', password: '' });
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const handleChange = (e) => {
    setForm({ ...form, [e.target.name]: e.target.value });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      const res = await api.post('/api/auth/login', form);
      const token = res.data.data?.token || res.data.token;
      localStorage.setItem('token', token);
      navigate('/');
    } catch (err) {
      setError(err.response?.data?.message || 'Login failed');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="login-page">
      <div className="login-card">
        <h2>Login</h2>
        {error && <div className="error-message">{error}</div>}
        <form onSubmit={handleSubmit}>
          <div className="form-group">
            <label htmlFor="email">Email</label>
            <input
              id="email"
              name="email"
              type="email"
              value={form.email}
              onChange={handleChange}
              required
            />
          </div>
          <div className="form-group">
            <label htmlFor="password">Password</label>
            <input
              id="password"
              name="password"
              type="password"
              value={form.password}
              onChange={handleChange}
              required
            />
          </div>
          <button type="submit" disabled={loading}>
            {loading ? 'Logging in...' : 'Login'}
          </button>
        </form>
        <p className="auth-link">
          Don't have an account? <Link to="/register">Register</Link>
        </p>
      </div>
    </div>
  );
}

export default Login;
`;
}

function generateLoginCss() {
  return `.login-page {
  display: flex;
  justify-content: center;
  align-items: center;
  min-height: 100vh;
  background: #f0f2f5;
}

.login-card {
  background: #fff;
  padding: 2rem;
  border-radius: 8px;
  box-shadow: 0 2px 8px rgba(0, 0, 0, 0.1);
  width: 100%;
  max-width: 400px;
}

.login-card h2 {
  margin-bottom: 1.5rem;
  text-align: center;
}

.form-group {
  margin-bottom: 1rem;
}

.form-group label {
  display: block;
  margin-bottom: 0.25rem;
  font-weight: 500;
}

.form-group input {
  width: 100%;
  padding: 0.5rem;
  border: 1px solid #ddd;
  border-radius: 4px;
}

.form-group input:focus {
  outline: none;
  border-color: #4a90d9;
}

.login-card button {
  width: 100%;
  padding: 0.6rem;
  background: #4a90d9;
  color: #fff;
  border: none;
  border-radius: 4px;
  font-weight: 500;
  margin-top: 0.5rem;
}

.login-card button:hover {
  background: #357abd;
}

.login-card button:disabled {
  background: #a0c4e8;
}

.error-message {
  background: #fee;
  color: #c00;
  padding: 0.5rem;
  border-radius: 4px;
  margin-bottom: 1rem;
  text-align: center;
}

.auth-link {
  text-align: center;
  margin-top: 1rem;
}
`;
}

function generateRegisterPage() {
  return `import { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import api from '../services/api';
import './Register.css';

function Register() {
  const navigate = useNavigate();
  const [form, setForm] = useState({ name: '', email: '', password: '' });
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const handleChange = (e) => {
    setForm({ ...form, [e.target.name]: e.target.value });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      const res = await api.post('/api/auth/register', form);
      const token = res.data.data?.token || res.data.token;
      localStorage.setItem('token', token);
      navigate('/');
    } catch (err) {
      setError(err.response?.data?.message || 'Registration failed');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="register-page">
      <div className="register-card">
        <h2>Register</h2>
        {error && <div className="error-message">{error}</div>}
        <form onSubmit={handleSubmit}>
          <div className="form-group">
            <label htmlFor="name">Name</label>
            <input
              id="name"
              name="name"
              type="text"
              value={form.name}
              onChange={handleChange}
              required
            />
          </div>
          <div className="form-group">
            <label htmlFor="email">Email</label>
            <input
              id="email"
              name="email"
              type="email"
              value={form.email}
              onChange={handleChange}
              required
            />
          </div>
          <div className="form-group">
            <label htmlFor="password">Password</label>
            <input
              id="password"
              name="password"
              type="password"
              value={form.password}
              onChange={handleChange}
              required
            />
          </div>
          <button type="submit" disabled={loading}>
            {loading ? 'Registering...' : 'Register'}
          </button>
        </form>
        <p className="auth-link">
          Already have an account? <Link to="/login">Login</Link>
        </p>
      </div>
    </div>
  );
}

export default Register;
`;
}

function generateRegisterCss() {
  return `.register-page {
  display: flex;
  justify-content: center;
  align-items: center;
  min-height: 100vh;
  background: #f0f2f5;
}

.register-card {
  background: #fff;
  padding: 2rem;
  border-radius: 8px;
  box-shadow: 0 2px 8px rgba(0, 0, 0, 0.1);
  width: 100%;
  max-width: 400px;
}

.register-card h2 {
  margin-bottom: 1.5rem;
  text-align: center;
}

.form-group {
  margin-bottom: 1rem;
}

.form-group label {
  display: block;
  margin-bottom: 0.25rem;
  font-weight: 500;
}

.form-group input {
  width: 100%;
  padding: 0.5rem;
  border: 1px solid #ddd;
  border-radius: 4px;
}

.form-group input:focus {
  outline: none;
  border-color: #4a90d9;
}

.register-card button {
  width: 100%;
  padding: 0.6rem;
  background: #4a90d9;
  color: #fff;
  border: none;
  border-radius: 4px;
  font-weight: 500;
  margin-top: 0.5rem;
}

.register-card button:hover {
  background: #357abd;
}

.register-card button:disabled {
  background: #a0c4e8;
}

.error-message {
  background: #fee;
  color: #c00;
  padding: 0.5rem;
  border-radius: 4px;
  margin-bottom: 1rem;
  text-align: center;
}

.auth-link {
  text-align: center;
  margin-top: 1rem;
}
`;
}

function generateDashboard(entities) {
  const fetchBlocks = entities.map((entity) => {
    const plural = toCamelCase(toPlural(entity.entityName));
    return `      try {
        const res = await api.get('/api/${plural}');
        const items = res.data.data || res.data;
        newCounts['${entity.entityName}'] = Array.isArray(items) ? items.length : 0;
      } catch {
        newCounts['${entity.entityName}'] = 0;
      }`;
  }).join('\n');

  const cardBlocks = entities.map((entity) => {
    const plural = toCamelCase(toPlural(entity.entityName));
    return `        <div className="dashboard-card" key="${entity.entityName}">
          <h3>${entity.entityName}</h3>
          <p className="count">{counts['${entity.entityName}'] ?? '...'}</p>
          <a href="/${plural}">View All →</a>
        </div>`;
  }).join('\n');

  return `import { useState, useEffect } from 'react';
import api from '../services/api';
import './Dashboard.css';

function Dashboard() {
  const [counts, setCounts] = useState({});
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchCounts = async () => {
      const newCounts = {};
${fetchBlocks}
      setCounts(newCounts);
      setLoading(false);
    };
    fetchCounts();
  }, []);

  return (
    <div className="dashboard">
      <h2>Dashboard</h2>
      {loading ? (
        <p>Loading...</p>
      ) : (
        <div className="dashboard-grid">
${cardBlocks}
        </div>
      )}
    </div>
  );
}

export default Dashboard;
`;
}

function generateDashboardCss() {
  return `.dashboard {
  padding: 1.5rem;
}

.dashboard h2 {
  margin-bottom: 1.5rem;
}

.dashboard-grid {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(200px, 1fr));
  gap: 1rem;
}

.dashboard-card {
  background: #fff;
  padding: 1.5rem;
  border-radius: 8px;
  box-shadow: 0 1px 4px rgba(0, 0, 0, 0.08);
  text-align: center;
}

.dashboard-card h3 {
  margin-bottom: 0.5rem;
  color: #555;
}

.dashboard-card .count {
  font-size: 2rem;
  font-weight: 700;
  color: #4a90d9;
  margin-bottom: 0.5rem;
}

.dashboard-card a {
  color: #4a90d9;
  font-size: 0.85rem;
}
`;
}

function generateListPage(entity) {
  const name = entity.entityName;
  const plural = toCamelCase(toPlural(name));
  const columns = entity.fields.map((f) => `{ key: '${f.name}', label: '${f.name.charAt(0).toUpperCase() + f.name.slice(1)}' }`).join(',\n    ');

  return `import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import api from '../services/api';
import DataTable from '../components/DataTable';

function ${name}List() {
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const columns = [
    ${columns}
  ];

  useEffect(() => {
    fetchItems();
  }, []);

  const fetchItems = async () => {
    try {
      const res = await api.get('/api/${plural}');
      setItems(res.data.data || res.data || []);
    } catch (err) {
      setError('Failed to load ${plural}');
    } finally {
      setLoading(false);
    }
  };

  const handleDelete = async (id) => {
    if (!window.confirm('Are you sure you want to delete this item?')) return;
    try {
      await api.delete(\`/api/${plural}/\${id}\`);
      setItems(items.filter((item) => item._id !== id));
    } catch (err) {
      setError('Failed to delete item');
    }
  };

  if (loading) return <p>Loading...</p>;
  if (error) return <p className="error-message">{error}</p>;

  return (
    <div style={{ padding: '1.5rem' }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1rem' }}>
        <h2>${name}s</h2>
        <Link to="/${plural}/new" style={{ background: '#4a90d9', color: '#fff', padding: '0.5rem 1rem', borderRadius: '4px' }}>
          + New ${name}
        </Link>
      </div>
      <DataTable
        columns={columns}
        rows={items}
        onView={(row) => \`/${plural}/\${row._id}\`}
        onEdit={(row) => \`/${plural}/\${row._id}/edit\`}
        onDelete={(row) => handleDelete(row._id)}
      />
    </div>
  );
}

export default ${name}List;
`;
}

function generateFormPage(entity) {
  const name = entity.entityName;
  const plural = toCamelCase(toPlural(name));

  const initialState = entity.fields.map((f) => {
    if (f.type === 'Boolean') return `    ${f.name}: false`;
    if (f.type === 'Number') return `    ${f.name}: ''`;
    return `    ${f.name}: ''`;
  }).join(',\n');

  const fieldComponents = entity.fields.map((f) => {
    const inputType = getInputType(f);
    const enumValues = f.validations?.enum;
    if (inputType === 'select' && enumValues?.length) {
      const options = enumValues.map((v) => `{ value: '${v}', label: '${v}' }`).join(', ');
      return `      <FormField
        label="${f.name.charAt(0).toUpperCase() + f.name.slice(1)}"
        name="${f.name}"
        type="select"
        value={form.${f.name}}
        onChange={handleChange}
        options={[${options}]}
        ${f.required ? 'required' : ''}
      />`;
    }
    return `      <FormField
        label="${f.name.charAt(0).toUpperCase() + f.name.slice(1)}"
        name="${f.name}"
        type="${inputType}"
        value={form.${f.name}}
        onChange={handleChange}
        ${f.required ? 'required' : ''}
      />`;
  }).join('\n');

  return `import { useState, useEffect } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import api from '../services/api';
import FormField from '../components/FormField';

function ${name}Form() {
  const navigate = useNavigate();
  const { id } = useParams();
  const isEdit = Boolean(id);

  const [form, setForm] = useState({
${initialState}
  });
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (isEdit) {
      const fetchItem = async () => {
        try {
          const res = await api.get(\`/api/${plural}/\${id}\`);
          const data = res.data.data || res.data;
          setForm(data);
        } catch {
          setError('Failed to load item');
        }
      };
      fetchItem();
    }
  }, [id, isEdit]);

  const handleChange = (e) => {
    const { name, value, type, checked } = e.target;
    setForm({ ...form, [name]: type === 'checkbox' ? checked : value });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      if (isEdit) {
        await api.put(\`/api/${plural}/\${id}\`, form);
      } else {
        await api.post('/api/${plural}', form);
      }
      navigate('/${plural}');
    } catch (err) {
      setError(err.response?.data?.message || 'Save failed');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div style={{ padding: '1.5rem', maxWidth: '600px' }}>
      <h2>{isEdit ? 'Edit' : 'Create'} ${name}</h2>
      {error && <p style={{ color: '#c00', marginBottom: '1rem' }}>{error}</p>}
      <form onSubmit={handleSubmit}>
${fieldComponents}
        <button
          type="submit"
          disabled={loading}
          style={{ marginTop: '1rem', padding: '0.5rem 1.5rem', background: '#4a90d9', color: '#fff', border: 'none', borderRadius: '4px' }}
        >
          {loading ? 'Saving...' : isEdit ? 'Update' : 'Create'}
        </button>
      </form>
    </div>
  );
}

export default ${name}Form;
`;
}

function generateDetailPage(entity) {
  const name = entity.entityName;
  const plural = toCamelCase(toPlural(name));

  const fieldDisplay = entity.fields.map((f) => {
    return `        <div className="detail-field">
          <span className="detail-label">${f.name.charAt(0).toUpperCase() + f.name.slice(1)}</span>
          <span className="detail-value">{String(item.${f.name} ?? '')}</span>
        </div>`;
  }).join('\n');

  return `import { useState, useEffect } from 'react';
import { useParams, Link } from 'react-router-dom';
import api from '../services/api';

function ${name}Detail() {
  const { id } = useParams();
  const [item, setItem] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    const fetchItem = async () => {
      try {
        const res = await api.get(\`/api/${plural}/\${id}\`);
        setItem(res.data.data || res.data);
      } catch {
        setError('Failed to load item');
      } finally {
        setLoading(false);
      }
    };
    fetchItem();
  }, [id]);

  if (loading) return <p>Loading...</p>;
  if (error) return <p style={{ color: '#c00' }}>{error}</p>;
  if (!item) return <p>Not found</p>;

  return (
    <div style={{ padding: '1.5rem' }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1rem' }}>
        <h2>${name} Detail</h2>
        <div>
          <Link to="/${plural}/\${id}/edit" style={{ marginRight: '0.5rem', color: '#4a90d9' }}>Edit</Link>
          <Link to="/${plural}" style={{ color: '#888' }}>Back to List</Link>
        </div>
      </div>
      <div style={{ background: '#fff', padding: '1.5rem', borderRadius: '8px', boxShadow: '0 1px 4px rgba(0,0,0,0.08)' }}>
${fieldDisplay}
      </div>
    </div>
  );
}

export default ${name}Detail;
`;
}

// ---------------------------------------------------------------------------
// Reusable Components
// ---------------------------------------------------------------------------

function generateNavbar() {
  return `import { useNavigate } from 'react-router-dom';
import './Navbar.css';

function Navbar() {
  const navigate = useNavigate();

  const handleLogout = () => {
    localStorage.removeItem('token');
    navigate('/login');
  };

  return (
    <nav className="navbar">
      <div className="navbar-brand">Frontend App</div>
      <button className="navbar-logout" onClick={handleLogout}>
        Logout
      </button>
    </nav>
  );
}

export default Navbar;
`;
}

function generateNavbarCss() {
  return `.navbar {
  display: flex;
  justify-content: space-between;
  align-items: center;
  background: #fff;
  padding: 0 1.5rem;
  height: 56px;
  border-bottom: 1px solid #e0e0e0;
  position: fixed;
  top: 0;
  left: 0;
  right: 0;
  z-index: 100;
}

.navbar-brand {
  font-size: 1.1rem;
  font-weight: 600;
  color: #333;
}

.navbar-logout {
  background: none;
  border: 1px solid #ddd;
  padding: 0.35rem 0.75rem;
  border-radius: 4px;
  color: #555;
}

.navbar-logout:hover {
  background: #f5f5f5;
}
`;
}

function generateSidebar(entities) {
  const entityLinks = entities.map((entity) => {
    const plural = toCamelCase(toPlural(entity.entityName));
    return `        <a href="/${plural}" className="sidebar-link">${entity.entityName}s</a>`;
  }).join('\n');

  return `import './Sidebar.css';

function Sidebar() {
  return (
    <aside className="sidebar">
      <nav className="sidebar-nav">
        <a href="/" className="sidebar-link">Dashboard</a>
${entityLinks}
      </nav>
    </aside>
  );
}

export default Sidebar;
`;
}

function generateSidebarCss() {
  return `.sidebar {
  width: 220px;
  background: #fff;
  border-right: 1px solid #e0e0e0;
  position: fixed;
  top: 56px;
  left: 0;
  bottom: 0;
  overflow-y: auto;
}

.sidebar-nav {
  display: flex;
  flex-direction: column;
  padding: 1rem 0;
}

.sidebar-link {
  padding: 0.6rem 1.5rem;
  color: #555;
  text-decoration: none;
  font-size: 0.9rem;
}

.sidebar-link:hover {
  background: #f5f5f5;
  color: #333;
  text-decoration: none;
}
`;
}

function generateDataTable() {
  return `import { Link } from 'react-router-dom';
import './DataTable.css';

function DataTable({ columns, rows, onView, onEdit, onDelete }) {
  if (!rows || rows.length === 0) {
    return <p className="datatable-empty">No records found.</p>;
  }

  return (
    <div className="datatable-wrapper">
      <table className="datatable">
        <thead>
          <tr>
            {columns.map((col) => (
              <th key={col.key}>{col.label}</th>
            ))}
            <th>Actions</th>
          </tr>
        </thead>
        <tbody>
          {rows.map((row, idx) => (
            <tr key={row._id || idx}>
              {columns.map((col) => (
                <td key={col.key}>{String(row[col.key] ?? '')}</td>
              ))}
              <td className="datatable-actions">
                {onView && <Link to={onView(row)}>View</Link>}
                {onEdit && <Link to={onEdit(row)}>Edit</Link>}
                {onDelete && (
                  <button onClick={() => onDelete(row)} className="delete-btn">
                    Delete
                  </button>
                )}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

export default DataTable;
`;
}

function generateDataTableCss() {
  return `.datatable-wrapper {
  overflow-x: auto;
}

.datatable {
  width: 100%;
  border-collapse: collapse;
  background: #fff;
  border-radius: 8px;
  overflow: hidden;
  box-shadow: 0 1px 4px rgba(0, 0, 0, 0.08);
}

.datatable th,
.datatable td {
  padding: 0.75rem 1rem;
  text-align: left;
  border-bottom: 1px solid #eee;
}

.datatable th {
  background: #fafafa;
  font-weight: 600;
  color: #555;
  font-size: 0.85rem;
  text-transform: uppercase;
}

.datatable-actions a {
  margin-right: 0.5rem;
  color: #4a90d9;
  font-size: 0.85rem;
}

.datatable-actions .delete-btn {
  background: none;
  border: none;
  color: #d9534f;
  font-size: 0.85rem;
  padding: 0;
}

.datatable-actions .delete-btn:hover {
  text-decoration: underline;
}

.datatable-empty {
  text-align: center;
  color: #888;
  padding: 2rem;
}
`;
}

function generateFormField() {
  return `import './FormField.css';

function FormField({ label, name, type, value, onChange, options, required }) {
  const id = \`field-\${name}\`;

  if (type === 'checkbox') {
    return (
      <div className="form-field checkbox-field">
        <label htmlFor={id}>
          <input
            id={id}
            name={name}
            type="checkbox"
            checked={!!value}
            onChange={onChange}
          />
          {' '}{label}
        </label>
      </div>
    );
  }

  if (type === 'select') {
    return (
      <div className="form-field">
        <label htmlFor={id}>{label}</label>
        <select id={id} name={name} value={value || ''} onChange={onChange} required={required}>
          <option value="">Select...</option>
          {(options || []).map((opt) => (
            <option key={opt.value} value={opt.value}>
              {opt.label}
            </option>
          ))}
        </select>
      </div>
    );
  }

  return (
    <div className="form-field">
      <label htmlFor={id}>{label}</label>
      <input
        id={id}
        name={name}
        type={type || 'text'}
        value={value || ''}
        onChange={onChange}
        required={required}
      />
    </div>
  );
}

export default FormField;
`;
}

function generateFormFieldCss() {
  return `.form-field {
  margin-bottom: 1rem;
}

.form-field label {
  display: block;
  margin-bottom: 0.25rem;
  font-weight: 500;
  color: #444;
}

.form-field input,
.form-field select {
  width: 100%;
  padding: 0.5rem;
  border: 1px solid #ddd;
  border-radius: 4px;
}

.form-field input:focus,
.form-field select:focus {
  outline: none;
  border-color: #4a90d9;
}

.checkbox-field label {
  display: flex;
  align-items: center;
  gap: 0.25rem;
}

.checkbox-field input[type="checkbox"] {
  width: auto;
}
`;
}

function generateLayout() {
  return `import { Outlet } from 'react-router-dom';
import Navbar from './Navbar';
import Sidebar from './Sidebar';
import './Layout.css';

function Layout() {
  return (
    <div className="layout">
      <Navbar />
      <div className="layout-body">
        <Sidebar />
        <main className="layout-content">
          <Outlet />
        </main>
      </div>
    </div>
  );
}

export default Layout;
`;
}

function generateLayoutCss() {
  return `.layout {
  min-height: 100vh;
}

.layout-body {
  display: flex;
  padding-top: 56px;
}

.layout-content {
  flex: 1;
  margin-left: 220px;
  min-height: calc(100vh - 56px);
  background: #f5f5f5;
}
`;
}

// ---------------------------------------------------------------------------
// Main Export
// ---------------------------------------------------------------------------

export function generateFrontendProject(entitySchemas, config) {
  const backendUrl = config?.backendUrl || 'http://localhost:3000';
  const entities = entitySchemas || [];
  const files = {};

  // Root files
  files['package.json'] = generatePackageJson();
  files['vite.config.js'] = generateViteConfig(backendUrl);
  files['index.html'] = generateIndexHtml();

  // Source entry
  files['src/main.jsx'] = generateMain();
  files['src/App.jsx'] = generateApp(entities);
  files['src/App.css'] = generateAppCss();

  // API service
  files['src/services/api.js'] = generateApiService(backendUrl);

  // Auth pages
  files['src/pages/Login.jsx'] = generateLoginPage();
  files['src/pages/Login.css'] = generateLoginCss();
  files['src/pages/Register.jsx'] = generateRegisterPage();
  files['src/pages/Register.css'] = generateRegisterCss();

  // Dashboard
  files['src/pages/Dashboard.jsx'] = generateDashboard(entities);
  files['src/pages/Dashboard.css'] = generateDashboardCss();

  // Per-entity CRUD pages
  for (const entity of entities) {
    const name = entity.entityName;
    files[`src/pages/${name}List.jsx`] = generateListPage(entity);
    files[`src/pages/${name}Form.jsx`] = generateFormPage(entity);
    files[`src/pages/${name}Detail.jsx`] = generateDetailPage(entity);
  }

  // Reusable components
  files['src/components/Navbar.jsx'] = generateNavbar();
  files['src/components/Navbar.css'] = generateNavbarCss();
  files['src/components/Sidebar.jsx'] = generateSidebar(entities);
  files['src/components/Sidebar.css'] = generateSidebarCss();
  files['src/components/DataTable.jsx'] = generateDataTable();
  files['src/components/DataTable.css'] = generateDataTableCss();
  files['src/components/FormField.jsx'] = generateFormField();
  files['src/components/FormField.css'] = generateFormFieldCss();
  files['src/components/Layout.jsx'] = generateLayout();
  files['src/components/Layout.css'] = generateLayoutCss();

  return files;
}
