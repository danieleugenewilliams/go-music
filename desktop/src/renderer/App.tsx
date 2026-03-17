import { Routes, Route } from 'react-router-dom'
import Layout from './components/Layout'
import Record from './pages/Record'
import Library from './pages/Library'
import Settings from './pages/Settings'

function App() {
  return (
    <Layout>
      <Routes>
        <Route path="/" element={<Record />} />
        <Route path="/library" element={<Library />} />
        <Route path="/settings" element={<Settings />} />
      </Routes>
    </Layout>
  )
}

export default App
