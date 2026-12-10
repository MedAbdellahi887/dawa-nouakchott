import { useEffect, useId, useMemo, useState, type FormEvent, type ReactNode } from 'react'
import { Link, Navigate, useSearchParams } from 'react-router-dom'
import type { Repere } from '../components/Carte'
import { Carte } from '../components/CarteLazy'
import { Chargement, Logo } from '../components/Layout'
import { CheckCircleIcon, EyeIcon, EyeOffIcon, PinIcon, PlusIcon, SearchIcon, StoreIcon } from '../components/icons'
import { espaceDe, useAuth } from '../lib/auth'
import { centreQuartier, QUARTIERS, type Point } from '../lib/format'
import { PHARMACIE_COLS, supabase, type Pharmacie, type Role } from '../lib/supabase'

type Mode = 'connexion' | 'inscription'

export default function Connexion() {
  const { profil, pret } = useAuth()
  const [params] = useSearchParams()
  const [mode, setMode] = useState<Mode>(params.get('mode') === 'inscription' ? 'inscription' : 'connexion')
  const roleInitial: Role = params.get('role') === 'pharmacie' ? 'pharmacie' : 'patient'

  if (!pret) return <Chargement />
  if (profil) {
    const suite = params.get('suite')
    const espace = espaceDe(profil)
    return <Navigate to={suite && suite.startsWith(espace) ? suite : espace} replace />
  }

  return (
    <div className="min-h-dvh lg:grid lg:grid-cols-[minmax(0,1fr)_minmax(0,1.1fr)]">
      <aside className="relative hidden overflow-hidden bg-brand-darker p-12 text-white lg:flex lg:flex-col">
        <Link to="/" className="inline-flex w-fit items-center gap-2 rounded-lg focus-visible:outline-3 focus-visible:outline-white">
          <span className="grid size-11 place-items-center rounded-xl bg-white text-brand-dark">
            <svg viewBox="0 0 24 24" className="size-6" aria-hidden="true">
              <path d="M9 3h6v6h6v6h-6v6H9v-6H3V9h6z" fill="currentColor" />
            </svg>
          </span>
          <span className="text-3xl font-extrabold tracking-tight">Dawa</span>
        </Link>
        <div className="mt-auto max-w-md">
          <p className="text-4xl leading-tight font-extrabold tracking-tight text-balance">
            Le bon médicament, dans la bonne pharmacie, sans faire le tour de la ville.
          </p>
          <ul className="mt-8 grid gap-4 text-lg text-white/85">
            <li className="flex gap-3">
              <CheckCircleIcon className="mt-0.5 size-6 shrink-0 text-brand-100" />
              Les pharmacies de Nouakchott répondent en direct.
            </li>
            <li className="flex gap-3">
              <CheckCircleIcon className="mt-0.5 size-6 shrink-0 text-brand-100" />
              Prix, distance et itinéraire sur la carte.
            </li>
            <li className="flex gap-3">
              <CheckCircleIcon className="mt-0.5 size-6 shrink-0 text-brand-100" />
              Vos demandes restent privées : seules les pharmacies les voient.
            </li>
          </ul>
        </div>
        <div aria-hidden="true" className="pointer-events-none absolute -right-24 -bottom-24 size-96 rounded-full bg-white/5" />
      </aside>

      <main className="mx-auto w-full max-w-lg px-5 pt-8 pb-16 lg:max-w-xl lg:px-12 lg:pt-16">
        <Link to="/" className="inline-flex rounded-lg focus-visible:outline-3 focus-visible:outline-brand lg:hidden" aria-label="Dawa, accueil">
          <Logo />
        </Link>

        <h1 className="mt-8 text-3xl font-extrabold tracking-tight text-ink lg:mt-0">
          {mode === 'connexion' ? 'Bon retour sur Dawa' : 'Créer votre compte'}
        </h1>
        <p className="mt-2 text-muted">
          {mode === 'connexion'
            ? 'Connectez-vous pour suivre vos demandes ou répondre aux patients.'
            : 'Une minute suffit. Choisissez d’abord votre profil.'}
        </p>

        <div role="tablist" aria-label="Connexion ou inscription" className="mt-6 grid grid-cols-2 gap-1 rounded-xl bg-line/60 p-1">
          {(['connexion', 'inscription'] as Mode[]).map((m) => (
            <button
              key={m}
              role="tab"
              type="button"
              aria-selected={mode === m}
              onClick={() => setMode(m)}
              className={`min-h-11 rounded-lg font-bold transition-colors focus-visible:outline-3 focus-visible:outline-brand ${
                mode === m ? 'bg-surface text-ink shadow-card' : 'text-muted hover:text-ink'
              }`}
            >
              {m === 'connexion' ? 'Se connecter' : 'Créer un compte'}
            </button>
          ))}
        </div>

        <div className="mt-6">
          {mode === 'connexion' ? (
            <FormConnexion onInscription={() => setMode('inscription')} />
          ) : (
            <FormInscription roleInitial={roleInitial} />
          )}
        </div>
      </main>
    </div>
  )
}

function ChampMotDePasse({
  value,
  onChange,
  autoComplete,
  invalide,
  hint,
}: {
  value: string
  onChange: (v: string) => void
  autoComplete: string
  invalide?: boolean
  hint?: string
}) {
  const [visible, setVisible] = useState(false)
  const id = useId()
  return (
    <div>
      <label htmlFor={id} className="field-label">
        Mot de passe
      </label>
      <div className="relative">
        <input
          id={id}
          type={visible ? 'text' : 'password'}
          className="field pr-14"
          value={value}
          onChange={(e) => onChange(e.target.value)}
          autoComplete={autoComplete}
          aria-invalid={invalide || undefined}
          aria-describedby={hint ? `${id}-hint` : undefined}
          required
        />
        <button
          type="button"
          onClick={() => setVisible((v) => !v)}
          aria-label={visible ? 'Masquer le mot de passe' : 'Afficher le mot de passe'}
          aria-pressed={visible}
          className="absolute top-1/2 right-1.5 grid size-11 -translate-y-1/2 place-items-center rounded-lg text-muted transition-colors hover:bg-canvas hover:text-ink focus-visible:outline-3 focus-visible:outline-brand"
        >
          {visible ? <EyeOffIcon className="size-5" /> : <EyeIcon className="size-5" />}
        </button>
      </div>
      {hint && (
        <p id={`${id}-hint`} className="field-hint">
          {hint}
        </p>
      )}
    </div>
  )
}

function Champ({
  label,
  hint,
  children,
}: {
  label: ReactNode
  hint?: string
  children: (id: string, hintId?: string) => ReactNode
}) {
  const id = useId()
  return (
    <div>
      <label htmlFor={id} className="field-label">
        {label}
      </label>
      {children(id, hint ? `${id}-hint` : undefined)}
      {hint && (
        <p id={`${id}-hint`} className="field-hint">
          {hint}
        </p>
      )}
    </div>
  )
}

function traduireErreur(message: string): string {
  const m = message.toLowerCase()
  if (m.includes('invalid login credentials')) return 'E-mail ou mot de passe incorrect.'
  if (m.includes('email not confirmed')) return 'Confirmez d’abord votre adresse e-mail (lien reçu par e-mail).'
  if (m.includes('already registered') || m.includes('already been registered'))
    return 'Un compte existe déjà avec cet e-mail. Connectez-vous.'
  if (m.includes('password should be') || m.includes('weak password'))
    return 'Mot de passe trop faible : 6 caractères minimum.'
  if (m.includes('database error saving new user'))
    return 'Cette pharmacie vient d’être inscrite par quelqu’un d’autre. Choisissez-en une autre ou ajoutez la vôtre.'
  if (m.includes('is invalid')) return 'Cette adresse e-mail n’est pas valide.'
  if (m.includes('rate limit')) return 'Trop de tentatives. Patientez une minute puis réessayez.'
  return 'Une erreur est survenue. Vérifiez votre connexion et réessayez.'
}

function FormConnexion({ onInscription }: { onInscription: () => void }) {
  const [email, setEmail] = useState('')
  const [motDePasse, setMotDePasse] = useState('')
  const [envoi, setEnvoi] = useState(false)
  const [erreur, setErreur] = useState<string | null>(null)

  async function envoyer(e: FormEvent) {
    e.preventDefault()
    setErreur(null)
    setEnvoi(true)
    const { error } = await supabase.auth.signInWithPassword({ email: email.trim(), password: motDePasse })
    setEnvoi(false)
    if (error) setErreur(traduireErreur(error.message))
    // la redirection se fait dès que le profil est chargé (Connexion)
  }

  return (
    <form onSubmit={envoyer} className="grid gap-5" noValidate>
      <Champ label="E-mail">
        {(id) => (
          <input
            id={id}
            type="email"
            inputMode="email"
            className="field"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            autoComplete="email"
            placeholder="vous@exemple.com"
            required
            aria-invalid={!!erreur || undefined}
          />
        )}
      </Champ>
      <ChampMotDePasse value={motDePasse} onChange={setMotDePasse} autoComplete="current-password" invalide={!!erreur} />
      {erreur && (
        <p role="alert" className="alert-error">
          {erreur}
        </p>
      )}
      <button type="submit" className="btn btn-primary btn-lg" disabled={envoi || !email || !motDePasse}>
        {envoi ? 'Connexion…' : 'Se connecter'}
      </button>
      <p className="text-center text-muted">
        Pas encore de compte ?{' '}
        <button type="button" onClick={onInscription} className="rounded font-bold text-brand-dark underline-offset-4 hover:underline focus-visible:outline-3 focus-visible:outline-brand">
          Créer un compte
        </button>
      </p>
    </form>
  )
}

type ChoixPharmacie = 'existante' | 'nouvelle'

function FormInscription({ roleInitial }: { roleInitial: Role }) {
  const [role, setRole] = useState<Role>(roleInitial)
  const [nom, setNom] = useState('')
  const [email, setEmail] = useState('')
  const [motDePasse, setMotDePasse] = useState('')
  const [telephone, setTelephone] = useState('')

  const [choix, setChoix] = useState<ChoixPharmacie>('existante')
  const [pharmacies, setPharmacies] = useState<Pharmacie[]>([])
  const [pharmacieId, setPharmacieId] = useState('')
  const [nomPharmacie, setNomPharmacie] = useState('')
  const [quartier, setQuartier] = useState(QUARTIERS[0].nom)
  const [position, setPosition] = useState<Point | null>(null)

  const [envoi, setEnvoi] = useState(false)
  const [erreur, setErreur] = useState<string | null>(null)
  const [aConfirmer, setAConfirmer] = useState(false)

  useEffect(() => {
    if (role !== 'pharmacie') return
    supabase
      .from('pharmacies')
      .select(PHARMACIE_COLS)
      .order('nom')
      .then(({ data }) => {
        const liste = (data as Pharmacie[] | null) ?? []
        setPharmacies(liste)
        if (!liste.some((p) => !p.revendiquee)) setChoix('nouvelle')
      })
  }, [role])

  const libres = pharmacies.filter((p) => !p.revendiquee)
  const pointPharmacie = position ?? centreQuartier(quartier)
  const reperes: Repere[] = useMemo(
    () =>
      pointPharmacie
        ? [{ id: 'nouvelle', ...pointPharmacie, type: 'pharmacie', label: nomPharmacie.trim() || 'Ma pharmacie', titre: 'Position de ma pharmacie' }]
        : [],
    [pointPharmacie, nomPharmacie],
  )

  function valider(): string | null {
    if (!nom.trim()) return role === 'pharmacie' ? 'Indiquez le nom du responsable.' : 'Indiquez votre nom.'
    if (!/^\S+@\S+\.\S+$/.test(email.trim())) return 'Indiquez une adresse e-mail valide.'
    if (motDePasse.length < 6) return 'Le mot de passe doit contenir au moins 6 caractères.'
    if (role === 'pharmacie') {
      if (choix === 'existante' && !pharmacieId) return 'Choisissez votre pharmacie dans la liste.'
      if (choix === 'nouvelle' && !nomPharmacie.trim()) return 'Indiquez le nom de votre pharmacie.'
    }
    return null
  }

  async function envoyer(e: FormEvent) {
    e.preventDefault()
    const probleme = valider()
    setErreur(probleme)
    if (probleme) return

    const data: Record<string, string> = { role, nom: nom.trim(), telephone: telephone.trim() }
    if (role === 'pharmacie') {
      if (choix === 'existante') data.pharmacie_id = pharmacieId
      else {
        data.pharmacie_nom = nomPharmacie.trim()
        data.pharmacie_quartier = quartier
        if (pointPharmacie) {
          data.latitude = String(pointPharmacie.lat)
          data.longitude = String(pointPharmacie.lng)
        }
      }
    }

    setEnvoi(true)
    const { data: res, error } = await supabase.auth.signUp({
      email: email.trim(),
      password: motDePasse,
      options: { data, emailRedirectTo: window.location.origin + '/connexion' },
    })
    setEnvoi(false)
    if (error) {
      setErreur(traduireErreur(error.message))
      return
    }
    if (!res.session) setAConfirmer(true)
    // sinon : session ouverte, redirection automatique
  }

  if (aConfirmer) {
    return (
      <div className="card-enter card p-6 text-center">
        <span className="mx-auto grid size-14 place-items-center rounded-full bg-brand-50 text-brand-dark">
          <CheckCircleIcon className="size-8" />
        </span>
        <h2 className="mt-4 text-xl font-extrabold text-ink">Vérifiez votre boîte mail</h2>
        <p className="mt-2 text-muted">
          Nous avons envoyé un lien de confirmation à <strong className="text-ink">{email}</strong>. Ouvrez-le pour
          activer votre compte, puis connectez-vous.
        </p>
      </div>
    )
  }

  return (
    <form onSubmit={envoyer} className="grid gap-6" noValidate>
      <fieldset>
        <legend className="field-label">Vous êtes</legend>
        <div className="mt-2 grid grid-cols-2 gap-3">
          {(
            [
              { v: 'patient', titre: 'Patient', texte: 'Je cherche un médicament', Icone: SearchIcon },
              { v: 'pharmacie', titre: 'Pharmacie', texte: 'Je réponds aux demandes', Icone: StoreIcon },
            ] as const
          ).map(({ v, titre, texte, Icone }) => (
            <label key={v} className="cursor-pointer">
              <input type="radio" name="role" value={v} checked={role === v} onChange={() => setRole(v)} className="peer sr-only" />
              <span className="flex h-full flex-col gap-3 rounded-2xl border-2 border-line bg-surface p-4 transition-colors peer-checked:border-brand peer-checked:bg-brand-50 peer-focus-visible:outline-3 peer-focus-visible:outline-offset-2 peer-focus-visible:outline-brand hover:border-brand/50">
                <span className="grid size-10 place-items-center rounded-xl bg-brand-50 text-brand-dark">
                  <Icone className="size-5" />
                </span>
                <span>
                  <span className="block text-lg font-extrabold text-ink">{titre}</span>
                  <span className="block text-sm text-muted">{texte}</span>
                </span>
              </span>
            </label>
          ))}
        </div>
      </fieldset>

      <Champ label={role === 'pharmacie' ? 'Nom du responsable' : 'Votre nom'}>
        {(id) => (
          <input
            id={id}
            className="field"
            value={nom}
            onChange={(e) => setNom(e.target.value)}
            autoComplete="name"
            placeholder={role === 'pharmacie' ? 'Ex. Dr Mohamed Ould Ahmed' : 'Ex. Aminata Ba'}
            required
          />
        )}
      </Champ>

      <Champ label="E-mail">
        {(id) => (
          <input
            id={id}
            type="email"
            inputMode="email"
            className="field"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            autoComplete="email"
            placeholder="vous@exemple.com"
            required
          />
        )}
      </Champ>

      <ChampMotDePasse value={motDePasse} onChange={setMotDePasse} autoComplete="new-password" hint="6 caractères minimum." />

      <Champ
        label={
          <>
            Téléphone {role === 'patient' && <span className="font-normal text-muted">(facultatif)</span>}
          </>
        }
        hint={role === 'pharmacie' ? 'Affiché aux patients pour qu’ils puissent vous appeler.' : undefined}
      >
        {(id, hintId) => (
          <input
            id={id}
            type="tel"
            inputMode="tel"
            className="field"
            value={telephone}
            onChange={(e) => setTelephone(e.target.value)}
            autoComplete="tel"
            placeholder="+222 …"
            aria-describedby={hintId}
          />
        )}
      </Champ>

      {role === 'pharmacie' && (
        <section className="card-enter grid gap-4 rounded-2xl bg-canvas p-4 ring-1 ring-line">
          <h2 className="text-lg font-extrabold text-ink">Votre pharmacie</h2>
          <div role="radiogroup" aria-label="Pharmacie" className="grid grid-cols-2 gap-1 rounded-xl bg-line/60 p-1">
            {(
              [
                { v: 'existante', t: 'Dans la liste' },
                { v: 'nouvelle', t: 'Ajouter la mienne' },
              ] as const
            ).map(({ v, t }) => (
              <button
                key={v}
                type="button"
                role="radio"
                aria-checked={choix === v}
                onClick={() => setChoix(v)}
                className={`min-h-11 rounded-lg text-sm font-bold transition-colors focus-visible:outline-3 focus-visible:outline-brand ${
                  choix === v ? 'bg-surface text-ink shadow-card' : 'text-muted hover:text-ink'
                }`}
              >
                {t}
              </button>
            ))}
          </div>

          {choix === 'existante' ? (
            <fieldset>
              <legend className="sr-only">Choisir ma pharmacie</legend>
              {pharmacies.length === 0 ? (
                <p className="text-muted">Chargement des pharmacies…</p>
              ) : (
                <div className="grid gap-2">
                  {pharmacies.map((p) => (
                    <label key={p.id} className={p.revendiquee ? 'cursor-not-allowed' : 'cursor-pointer'}>
                      <input
                        type="radio"
                        name="pharmacie"
                        value={p.id}
                        checked={pharmacieId === p.id}
                        onChange={() => setPharmacieId(p.id)}
                        disabled={p.revendiquee}
                        className="peer sr-only"
                      />
                      <span className="flex min-h-14 items-center gap-3 rounded-xl border-2 border-line bg-surface px-4 py-2 transition-colors peer-checked:border-brand peer-checked:bg-brand-50 peer-focus-visible:outline-3 peer-focus-visible:outline-offset-2 peer-focus-visible:outline-brand peer-disabled:opacity-50 hover:border-brand/50">
                        <StoreIcon className="size-5 shrink-0 text-brand-dark" />
                        <span className="min-w-0 flex-1">
                          <span className="block font-bold text-ink">{p.nom}</span>
                          <span className="block text-sm text-muted">{p.quartier}</span>
                        </span>
                        {p.revendiquee && <span className="text-xs font-bold text-muted">Déjà inscrite</span>}
                      </span>
                    </label>
                  ))}
                  {libres.length === 0 && (
                    <p className="text-sm text-muted">Toutes les pharmacies de la liste sont déjà inscrites : ajoutez la vôtre.</p>
                  )}
                </div>
              )}
            </fieldset>
          ) : (
            <div className="grid gap-4">
              <Champ label="Nom de la pharmacie">
                {(id) => (
                  <input
                    id={id}
                    className="field"
                    value={nomPharmacie}
                    onChange={(e) => setNomPharmacie(e.target.value)}
                    placeholder="Ex. Pharmacie Ibn Sina"
                    autoComplete="organization"
                    required
                  />
                )}
              </Champ>
              <fieldset>
                <legend className="field-label">Quartier</legend>
                <div className="mt-2 flex flex-wrap gap-2">
                  {QUARTIERS.map((q) => (
                    <label key={q.nom} className="cursor-pointer">
                      <input
                        type="radio"
                        name="quartier-pharmacie"
                        value={q.nom}
                        checked={quartier === q.nom}
                        onChange={() => {
                          setQuartier(q.nom)
                          setPosition(null)
                        }}
                        className="peer sr-only"
                      />
                      <span className="chip">{q.nom}</span>
                    </label>
                  ))}
                </div>
              </fieldset>
              <div>
                <p className="field-label flex items-center gap-2">
                  <PinIcon className="size-5 text-brand-dark" /> Position exacte
                </p>
                <p className="field-hint">Touchez la carte à l’endroit de votre pharmacie.</p>
                <Carte
                  className="mt-3"
                  reperes={reperes}
                  onChoisir={setPosition}
                  zoomMax={16}
                  label="Carte pour placer votre pharmacie"
                />
              </div>
            </div>
          )}
        </section>
      )}

      {erreur && (
        <p role="alert" className="alert-error">
          {erreur}
        </p>
      )}

      <button type="submit" className="btn btn-primary btn-lg" disabled={envoi}>
        {envoi ? (
          'Création du compte…'
        ) : (
          <>
            <PlusIcon className="size-5" />
            {role === 'pharmacie' ? 'Inscrire ma pharmacie' : 'Créer mon compte'}
          </>
        )}
      </button>
      <p className="text-center text-sm text-muted">
        En créant un compte, vous acceptez que votre nom soit visible des pharmacies qui reçoivent vos demandes.
      </p>
    </form>
  )
}
