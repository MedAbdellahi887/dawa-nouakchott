import { BrowserRouter, Link, Route, Routes } from 'react-router-dom'
import { Layout } from './components/Layout'
import Home from './pages/Home'
import Patient from './pages/Patient'
import Pharmacie from './pages/Pharmacie'

function Introuvable() {
  return (
    <Layout>
      <div className="rounded-2xl bg-white p-6 text-center shadow-card">
        <p className="text-lg font-semibold text-ink">Cette page n'existe pas.</p>
        <Link to="/" className="mt-4 inline-block font-bold text-brand-dark underline">
          Retour à l'accueil
        </Link>
      </div>
    </Layout>
  )
}

export default function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/" element={<Home />} />
        <Route path="/patient" element={<Patient />} />
        <Route path="/pharmacie" element={<Pharmacie />} />
        <Route path="*" element={<Introuvable />} />
      </Routes>
    </BrowserRouter>
  )
}
