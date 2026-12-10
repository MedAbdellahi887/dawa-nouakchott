import { useEffect, useId, useMemo, useState, type FormEvent, type ReactNode } from 'react'
import { Link, Navigate, useSearchParams } from 'react-router-dom'
import type { Repere } from '../components/Carte'
import { Carte } from '../components/CarteLazy'
import { Segmented, LangueToggle, ThemeToggle } from '../components/effets'
import { Chargement, Logo } from '../components/Layout'
import { Photo } from '../components/Photo'
import { CheckCircleIcon, EyeIcon, EyeOffIcon, PinIcon, PlusIcon, SearchIcon, StoreIcon } from '../components/icons'
import { espaceDe, useAuth } from '../lib/auth'
import { centreQuartier, QUARTIERS, type Point, nomQuartier } from '../lib/format'
import { tr } from '../lib/langue'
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
      <aside className="relative isolate hidden overflow-hidden bg-deep p-12 text-white lg:flex lg:flex-col">
        <Photo
          nom="comprimes-noir"
          sizes="45vw"
          alt=""
          className="absolute inset-0 -z-10 size-full object-cover opacity-35"
        />
        <div aria-hidden="true" className="voile-deep absolute inset-0 -z-10" />
        <Link to="/" className="inline-flex w-fit rounded-lg focus-visible:outline-3 focus-visible:outline-white" aria-label={tr('Dawa, accueil', 'دواء، الرئيسية')}>
          <Logo size="lg" inverse />
        </Link>
        <div className="mt-auto max-w-md">
          <p className="text-4xl leading-tight font-extrabold tracking-tight text-balance">
            {tr('Le bon médicament, dans la bonne pharmacie, sans faire le tour de la ville.', 'الدواء المناسب، في الصيدلية المناسبة، دون أن تجوب المدينة.')}
          </p>
          <ul className="mt-8 grid gap-4 text-lg text-white/85">
            <li className="flex gap-3">
              <CheckCircleIcon className="mt-0.5 size-6 shrink-0 text-brand-100" />
              {tr('Les pharmacies de Nouakchott répondent en direct.', 'صيدليات نواكشوط ترد مباشرة.')}
            </li>
            <li className="flex gap-3">
              <CheckCircleIcon className="mt-0.5 size-6 shrink-0 text-brand-100" />
              {tr('Prix, distance et itinéraire sur la carte.', 'السعر والمسافة والاتجاهات على الخريطة.')}
            </li>
            <li className="flex gap-3">
              <CheckCircleIcon className="mt-0.5 size-6 shrink-0 text-brand-100" />
              {tr('Vos demandes restent privées : seules les pharmacies les voient.', 'طلباتك تبقى خاصة: الصيدليات فقط تراها.')}
            </li>
          </ul>
        </div>
        <div aria-hidden="true" className="pointer-events-none absolute -end-24 -bottom-24 size-96 rounded-full bg-white/5" />
      </aside>

      <main className="mx-auto w-full max-w-lg px-5 pt-8 pb-16 lg:max-w-xl lg:px-12 lg:pt-16">
        <div className="flex items-center justify-between lg:justify-end">
          <Link to="/" className="inline-flex rounded-lg focus-visible:outline-3 focus-visible:outline-brand lg:hidden" aria-label={tr('Dawa, accueil', 'دواء، الرئيسية')}>
            <Logo />
          </Link>
          <div className="flex items-center gap-1">
            <LangueToggle />
            <ThemeToggle />
          </div>
        </div>

        <h1 className="mt-6 text-3xl font-extrabold tracking-tight text-ink lg:mt-4">
          {mode === 'connexion' ? tr('Bon retour sur Dawa', 'مرحبا بعودتك إلى دواء') : tr('Créer votre compte', 'أنشئ حسابك')}
        </h1>
        <p className="mt-2 text-muted">
          {mode === 'connexion'
            ? tr('Connectez-vous pour suivre vos demandes ou répondre aux patients.', 'سجّل الدخول لمتابعة طلباتك أو للرد على المرضى.')
            : tr('Une minute suffit. Choisissez d’abord votre profil.', 'دقيقة واحدة تكفي. اختر صفتك أولا.')}
        </p>

        <Segmented<Mode>
          className="mt-6"
          pleineLargeur
          label={tr('Connexion ou inscription', 'تسجيل الدخول أو إنشاء حساب')}
          value={mode}
          onChange={setMode}
          options={[
            { value: 'connexion', label: tr('Se connecter', 'تسجيل الدخول') },
            { value: 'inscription', label: tr('Créer un compte', 'إنشاء حساب') },
          ]}
        />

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
        {tr('Mot de passe', 'كلمة المرور')}
      </label>
      <div className="relative">
        <input
          id={id}
          type={visible ? 'text' : 'password'}
          className="field pe-14"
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
          aria-label={visible ? tr('Masquer le mot de passe', 'إخفاء كلمة المرور') : tr('Afficher le mot de passe', 'إظهار كلمة المرور')}
          aria-pressed={visible}
          className="absolute top-1/2 end-1.5 grid size-11 -translate-y-1/2 place-items-center rounded-lg text-muted transition-colors hover:bg-surface-2 hover:text-ink focus-visible:outline-3 focus-visible:outline-brand"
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
  if (m.includes('invalid login credentials')) return tr('E-mail ou mot de passe incorrect.', 'البريد الإلكتروني أو كلمة المرور غير صحيحة.')
  if (m.includes('email not confirmed')) return tr('Confirmez d’abord votre adresse e-mail (lien reçu par e-mail).', 'أكّد بريدك الإلكتروني أولا (الرابط المرسل إليك).')
  if (m.includes('already registered') || m.includes('already been registered'))
    return tr('Un compte existe déjà avec cet e-mail. Connectez-vous.', 'يوجد حساب بهذا البريد بالفعل. سجّل الدخول.')
  if (m.includes('password should be') || m.includes('weak password'))
    return tr('Mot de passe trop faible : 6 caractères minimum.', 'كلمة المرور ضعيفة: 6 أحرف على الأقل.')
  if (m.includes('database error saving new user'))
    return tr('Cette pharmacie vient d’être inscrite par quelqu’un d’autre. Choisissez-en une autre ou ajoutez la vôtre.', 'سجّل شخص آخر هذه الصيدلية للتو. اختر غيرها أو أضف صيدليتك.')
  if (m.includes('is invalid')) return tr('Cette adresse e-mail n’est pas valide.', 'هذا البريد الإلكتروني غير صالح.')
  if (m.includes('rate limit')) return tr('Trop de tentatives. Patientez une minute puis réessayez.', 'محاولات كثيرة. انتظر دقيقة ثم أعد المحاولة.')
  return tr('Une erreur est survenue. Vérifiez votre connexion et réessayez.', 'حدث خطأ. تحقق من اتصالك وأعد المحاولة.')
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
      <Champ label={tr('E-mail', 'البريد الإلكتروني')}>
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
        {envoi ? tr('Connexion…', 'جارٍ تسجيل الدخول…') : tr('Se connecter', 'تسجيل الدخول')}
      </button>
      <p className="text-center text-muted">
        {tr('Pas encore de compte ?', 'ليس لديك حساب؟')}{' '}
        <button type="button" onClick={onInscription} className="rounded font-bold text-brand-ink underline-offset-4 hover:underline focus-visible:outline-3 focus-visible:outline-brand">
          {tr('Créer un compte', 'إنشاء حساب')}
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
      .eq('demo', false)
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
        ? [{ id: 'nouvelle', ...pointPharmacie, type: 'pharmacie', label: nomPharmacie.trim() || tr('Ma pharmacie', 'صيدليتي'), titre: tr('Position de ma pharmacie', 'موقع صيدليتي') }]
        : [],
    [pointPharmacie, nomPharmacie],
  )

  function valider(): string | null {
    if (!nom.trim()) return role === 'pharmacie' ? tr('Indiquez le nom du responsable.', 'اكتب اسم المسؤول.') : tr('Indiquez votre nom.', 'اكتب اسمك.')
    if (!/^\S+@\S+\.\S+$/.test(email.trim())) return tr('Indiquez une adresse e-mail valide.', 'اكتب بريدا إلكترونيا صالحا.')
    if (motDePasse.length < 6) return tr('Le mot de passe doit contenir au moins 6 caractères.', 'يجب أن تحتوي كلمة المرور على 6 أحرف على الأقل.')
    if (role === 'pharmacie') {
      if (choix === 'existante' && !pharmacieId) return tr('Choisissez votre pharmacie dans la liste.', 'اختر صيدليتك من القائمة.')
      if (choix === 'nouvelle' && !nomPharmacie.trim()) return tr('Indiquez le nom de votre pharmacie.', 'اكتب اسم صيدليتك.')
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
        <span className="mx-auto grid size-14 place-items-center rounded-full bg-brand-50 text-brand-ink">
          <CheckCircleIcon className="size-8" />
        </span>
        <h2 className="mt-4 text-xl font-extrabold text-ink">{tr('Vérifiez votre boîte mail', 'تحقق من بريدك الإلكتروني')}</h2>
        <p className="mt-2 text-muted">
          {tr('Nous avons envoyé un lien de confirmation à ', 'أرسلنا رابط تأكيد إلى ')}<strong className="text-ink">{email}</strong>{tr('. Ouvrez-le pour activer votre compte, puis connectez-vous.', '. افتحه لتفعيل حسابك، ثم سجّل الدخول.')}
        </p>
      </div>
    )
  }

  return (
    <form onSubmit={envoyer} className="grid gap-6" noValidate>
      <fieldset>
        <legend className="field-label">{tr('Vous êtes', 'أنت')}</legend>
        <div className="mt-2 grid grid-cols-2 gap-3">
          {(
            [
              { v: 'patient', titre: tr('Patient', 'مريض'), texte: tr('Je cherche un médicament', 'أبحث عن دواء'), Icone: SearchIcon },
              { v: 'pharmacie', titre: tr('Pharmacie', 'صيدلية'), texte: tr('Je réponds aux demandes', 'أرد على الطلبات'), Icone: StoreIcon },
            ] as const
          ).map(({ v, titre, texte, Icone }) => (
            <label key={v} className="cursor-pointer">
              <input type="radio" name="role" value={v} checked={role === v} onChange={() => setRole(v)} className="peer sr-only" />
              <span className="lift flex h-full flex-col gap-3 rounded-2xl border-2 border-line bg-surface p-4 peer-checked:border-brand peer-checked:bg-brand-50 peer-focus-visible:outline-3 peer-focus-visible:outline-offset-2 peer-focus-visible:outline-brand hover:border-brand/50">
                <span className="grid size-10 place-items-center rounded-xl bg-brand-50 text-brand-ink">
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

      <Champ label={role === 'pharmacie' ? tr('Nom du responsable', 'اسم المسؤول') : tr('Votre nom', 'اسمك')}>
        {(id) => (
          <input
            id={id}
            className="field"
            value={nom}
            onChange={(e) => setNom(e.target.value)}
            autoComplete="name"
            placeholder={role === 'pharmacie' ? tr('Ex. Dr Mohamed Ould Ahmed', 'مثال: د. محمد ولد أحمد') : tr('Ex. Aminata Ba', 'مثال: أميناتا با')}
            required
          />
        )}
      </Champ>

      <Champ label={tr('E-mail', 'البريد الإلكتروني')}>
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

      <ChampMotDePasse value={motDePasse} onChange={setMotDePasse} autoComplete="new-password" hint={tr('6 caractères minimum.', '6 أحرف على الأقل.')} />

      <Champ
        label={
          <>
            {tr('Téléphone', 'الهاتف')} {role === 'patient' && <span className="font-normal text-muted">{tr('(facultatif)', '(اختياري)')}</span>}
          </>
        }
        hint={role === 'pharmacie' ? tr('Affiché aux patients pour qu’ils puissent vous appeler.', 'يظهر للمرضى ليتمكنوا من الاتصال بك.') : undefined}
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
        <section className="card-enter grid gap-4 rounded-2xl bg-surface-2 p-4 ring-1 ring-line">
          <h2 className="text-lg font-extrabold text-ink">{tr('Votre pharmacie', 'صيدليتك')}</h2>
          <Segmented<ChoixPharmacie>
            pleineLargeur
            taille="sm"
            role="radiogroup"
            label={tr('Pharmacie', 'صيدلية')}
            value={choix}
            onChange={setChoix}
            options={[
              { value: 'existante', label: tr('Dans la liste', 'من القائمة') },
              { value: 'nouvelle', label: tr('Ajouter la mienne', 'أضف صيدليتي') },
            ]}
          />

          {choix === 'existante' ? (
            <fieldset>
              <legend className="sr-only">{tr('Choisir ma pharmacie', 'اختر صيدليتي')}</legend>
              {pharmacies.length === 0 ? (
                <p className="text-muted">{tr('Chargement des pharmacies…', 'جارٍ تحميل الصيدليات…')}</p>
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
                        <StoreIcon className="size-5 shrink-0 text-brand-ink" />
                        <span className="min-w-0 flex-1">
                          <span className="block font-bold text-ink">{p.nom}</span>
                          <span className="block text-sm text-muted">{nomQuartier(p.quartier)}</span>
                        </span>
                        {p.revendiquee && <span className="text-xs font-bold text-muted">{tr('Déjà inscrite', 'مسجلة بالفعل')}</span>}
                      </span>
                    </label>
                  ))}
                  {libres.length === 0 && (
                    <p className="text-sm text-muted">{tr('Toutes les pharmacies de la liste sont déjà inscrites : ajoutez la vôtre.', 'كل صيدليات القائمة مسجلة بالفعل: أضف صيدليتك.')}</p>
                  )}
                </div>
              )}
            </fieldset>
          ) : (
            <div className="grid gap-4">
              <Champ label={tr('Nom de la pharmacie', 'اسم الصيدلية')}>
                {(id) => (
                  <input
                    id={id}
                    className="field"
                    value={nomPharmacie}
                    onChange={(e) => setNomPharmacie(e.target.value)}
                    placeholder={tr('Ex. Pharmacie Ibn Sina', 'مثال: صيدلية ابن سينا')}
                    autoComplete="organization"
                    required
                  />
                )}
              </Champ>
              <fieldset>
                <legend className="field-label">{tr('Quartier', 'الحي')}</legend>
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
                      <span className="chip">{nomQuartier(q.nom)}</span>
                    </label>
                  ))}
                </div>
              </fieldset>
              <div>
                <p className="field-label flex items-center gap-2">
                  <PinIcon className="size-5 text-brand-ink" /> {tr('Position exacte', 'الموقع الدقيق')}
                </p>
                <p className="field-hint">{tr('Touchez la carte à l’endroit de votre pharmacie.', 'المس الخريطة في مكان صيدليتك.')}</p>
                <Carte
                  className="mt-3"
                  reperes={reperes}
                  onChoisir={setPosition}
                  zoomMax={16}
                  label={tr('Carte pour placer votre pharmacie', 'خريطة لتحديد مكان صيدليتك')}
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
          tr('Création du compte…', 'جارٍ إنشاء الحساب…')
        ) : (
          <>
            <PlusIcon className="size-5" />
            {role === 'pharmacie' ? tr('Inscrire ma pharmacie', 'سجّل صيدليتي') : tr('Créer mon compte', 'أنشئ حسابي')}
          </>
        )}
      </button>
      <p className="text-center text-sm text-muted">
        {tr('En créant un compte, vous acceptez que votre nom soit visible des pharmacies qui reçoivent vos demandes.', 'بإنشاء حساب، توافق على أن يظهر اسمك للصيدليات التي تستقبل طلباتك.')}
      </p>
    </form>
  )
}
