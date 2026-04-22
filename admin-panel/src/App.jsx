import { useState } from 'react'
import { BrowserRouter as Router, Routes, Route } from 'react-router-dom'
import Navbar from './components/Navbar'
import Sidebar from './components/Sidebar'
import Dashboard from './pages/Dashboard'
import ConnectionManager from './pages/ConnectionManager'
import EntityGenerator from './pages/EntityGenerator'
import APIExplorer from './pages/APIExplorer'
import DockerExporter from './pages/DockerExporter'
import FrontendGenerator from './pages/FrontendGenerator'
import AppsManager from './pages/AppsManager'
import ProjectManager from './pages/ProjectManager'
import './App.css'

function App() {
  const [sidebarOpen, setSidebarOpen] = useState(true)

  return (
    <Router>
      <div className="app">
        <Navbar onMenuClick={() => setSidebarOpen(!sidebarOpen)} />
        <div className="app-container">
          <Sidebar isOpen={sidebarOpen} />
          <main className="main-content">
            <Routes>
              <Route path="/" element={<Dashboard />} />
              <Route path="/connections" element={<ConnectionManager />} />
              <Route path="/generator" element={<EntityGenerator />} />
              <Route path="/api" element={<APIExplorer />} />
              <Route path="/docker" element={<DockerExporter />} />
              <Route path="/frontend" element={<FrontendGenerator />} />
              <Route path="/apps" element={<AppsManager />} />
              <Route path="/projects" element={<ProjectManager />} />
            </Routes>
          </main>
        </div>
      </div>
    </Router>
  )
}

export default App
