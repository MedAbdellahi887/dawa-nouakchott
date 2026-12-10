import { lazy, Suspense } from 'react'
import { BrowserRouter, Link, Navigate, Route, Routes } from 'react-router-dom'
import { ToastProvider } from './components/effets'
import { Chargement, Layout, Protege } from './components/Layout'
import { AuthProvider } from './lib/auth'
import Home from './pages/Home'

const Connexion = lazy(() => import('./pages/Connexion'))
const PatientAccueil = lazy(() => import('./pages/Patient'))
const PatientDemande = lazy(() => import('./pages/Patient').then((m) => ({ default: m.PatientDemande })))
const Pharmacie = lazy(() => import('./pages/Pharmacie'))

function Introuvable() {
  return (
    <Layout>
      <div className="card p-6 text-center">
        <p className="text-lg font-bold text-ink">Cette page n'existe pas.</p>
        <Link to="/" className="btn btn-primary mt-5">
          Retour à l'accueil
        </Link>
      </div>
    </Layout>
  )
}

export default function App() {
  return (
    <AuthProvider>
      <ToastProvider>
      <BrowserRouter>
        <Suspense fallback={<Chargement />}>
        <Routes>
          <Route path="/" element={<Home />} />
          <Route path="/connexion" element={<Connexion />} />
          <Route
            path="/patient"
            element={
              <Protege role="patient">
                <PatientAccueil />
              </Protege>
            }
          />
          <Route
            path="/patient/demande/:id"
            element={
              <Protege role="patient">
                <PatientDemande />
              </Protege>
            }
          />
          <Route
            path="/pharmacie"
            element={
              <Protege role="pharmacie">
                <Pharmacie />
              </Protege>
            }
          />
          <Route path="/index.html" element={<Navigate to="/" replace />} />
          <Route path="*" element={<Introuvable />} />
        </Routes>
        </Suspense>
      </BrowserRouter>
      </ToastProvider>
    </AuthProvider>
  )
}
