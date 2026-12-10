import { useEffect, useMemo, useState } from 'react'
import { Link, Navigate } from 'react-router-dom'
import type { Repere } from '../components/Carte'
import { Carte } from '../components/CarteLazy'
import { CounterRolls, Segmented, LangueToggle, ThemeToggle } from '../components/effets'
import { MenuCompte, Logo } from '../components/Layout'
import { CREDITS, Photo } from '../components/Photo'
import { EcranPatient, EcranPharmacie } from '../components/Vitrine'
import { ArrowRightIcon, CheckCircleIcon, InboxIcon, MapIcon, PhoneIcon, SearchIcon, StoreIcon } from '../components/icons'
import { espaceDe, useAuth } from '../lib/auth'
import { centreQuartier, point, QUARTIERS, nomQuartier } from '../lib/format'
import { tr } from '../lib/langue'
import { PHARMACIE_COLS, supabase, type Pharmacie } from '../lib/supabase'

type Espace = 'patient' | 'pharmacie'

const etapes = (): Record<Espace, { titre: string; texte: string; Icone: typeof SearchIcon }[]> => ({
  patient: [
    { titre: tr('Écrivez le nom du médicament', 'اكتب اسم الدواء'), texte: tr('Avec votre quartier, ou votre position exacte si vous l’autorisez.', 'مع حيّك، أو موقعك الدقيق إذا سمحت بذلك.'), Icone: SearchIcon },
    { titre: tr('Lisez les réponses en direct', 'اقرأ الردود مباشرة'), texte: tr('En stock ou non, le prix et la distance, triés pour vous.', 'متوفر أم لا، السعر والمسافة، مرتبة لك.'), Icone: MapIcon },
    { titre: tr('Appelez ou partez', 'اتصل أو انطلق'), texte: tr('Un bouton pour appeler la pharmacie, un autre pour l’itinéraire.', 'زر للاتصال بالصيدلية، وآخر للاتجاهات.'), Icone: PhoneIcon },
  ],
  pharmacie: [
    { titre: tr('Recevez les demandes du quartier', 'استقبل طلبات الحي'), texte: tr('Elles arrivent sur votre écran, avec une notification.', 'تصل إلى شاشتك مع إشعار.'), Icone: InboxIcon },
    { titre: tr('Répondez en deux touches', 'رُدّ بلمستين'), texte: tr('Un prix rapide, puis Disponible ou Pas en stock.', 'سعر سريع، ثم متوفر أو غير متوفر.'), Icone: CheckCircleIcon },
    { titre: tr('Le patient vous appelle', 'المريض يتصل بك'), texte: tr('Ou il arrive au comptoir avec l’itinéraire.', 'أو يصل إلى الصيدلية باتباع الاتجاهات.'), Icone: StoreIcon },
  ],
})

export default function Home() {
  const { profil, pret } = useAuth()
  const [pharmacies, setPharmacies] = useState<Pharmacie[]>([])
  const [espace, setEspace] = useState<Espace>('patient')

  useEffect(() => {
    supabase
      .from('pharmacies')
      .select(PHARMACIE_COLS)
      .eq('demo', false)
      .then(({ data }) => setPharmacies((data as Pharmacie[] | null) ?? []))
  }, [])

  const reperes: Repere[] = useMemo(
    () =>
      pharmacies.flatMap((p) => {
        const pt = point(p.latitude, p.longitude) ?? centreQuartier(p.quartier)
        return pt
          ? [{ id: p.id, ...pt, type: p.ouverte ? ('pharmacie' as const) : ('fermee' as const), titre: `${p.nom}, ${nomQuartier(p.quartier)}` }]
          : []
      }),
    [pharmacies],
  )
  const ouvertes = pharmacies.filter((p) => p.ouverte).length

  // Connecté : l'accueil public n'a plus d'intérêt, on va directement à son espace
  if (pret && profil) return <Navigate to={espaceDe(profil)} replace />

  const lienPatient = '/patient'
  const lienPharmacie = '/connexion?mode=inscription&role=pharmacie'

  return (
    <div className="min-h-dvh bg-surface">
      <header className="nav">
        <div className="wrap flex h-16 items-center justify-between">
          <Logo />
          <div className="flex items-center gap-1">
            <LangueToggle />
            <ThemeToggle />
            <MenuCompte />
          </div>
        </div>
      </header>

      <main>
      {/* 1. Héros : la promesse et l'écran du produit, un écran exactement */}
      <section aria-labelledby="hero-h" className="hero ecran-hero aura flex items-center">
        <div className="wrap grid gap-6 pt-8 pb-12 lg:grid-cols-2 lg:items-center lg:py-6">
          <div className="min-w-0">
            <p className="hero-item inline-flex max-w-full items-center gap-2 rounded-full bg-brand-50 px-3 py-1 text-sm font-bold text-brand-ink" style={{ ['--i' as string]: 0 }}>
              <span className="live-dot size-2 rounded-full bg-brand text-brand" />
              {ouvertes > 0 ? tr(`${ouvertes} pharmacies ouvertes en ce moment`, `${ouvertes} صيدليات مفتوحة الآن`) : tr('Pharmacies de Nouakchott', 'صيدليات نواكشوط')}
            </p>
            <div className="hero-mask mt-5">
              <h1 id="hero-h" className="hero-h1 text-[2.75rem] leading-[1.02] xs:text-5xl font-extrabold text-balance text-ink sm:text-6xl">
                {tr('Votre médicament, dans une pharmacie de ', 'دواؤك، في صيدلية من صيدليات ')}<span className="text-brand">{tr('Nouakchott', 'نواكشوط')}</span>.
              </h1>
            </div>
            <p className="hero-item mt-5 max-w-md text-lg text-pretty text-muted" style={{ ['--i' as string]: 1 }}>
              {tr('Une demande, et les pharmacies ouvertes répondent en direct : en stock ou non, le prix, la distance. Gratuit.', 'طلب واحد، والصيدليات المفتوحة ترد مباشرة: متوفر أم لا، السعر، المسافة. مجانا.')}
            </p>

            <div className="hero-item mt-8 grid gap-3 sm:max-w-md" style={{ ['--i' as string]: 2 }}>
              <Link to={lienPatient} className="btn btn-primary btn-lg min-h-16 justify-between px-6 text-lg sm:text-xl">
                <span className="flex items-center gap-3">
                  <SearchIcon className="size-6" />
                  {tr('Chercher un médicament', 'ابحث عن دواء')}
                </span>
                <ArrowRightIcon className="m-arrow size-6 rtl:-scale-x-100" />
              </Link>
              <Link to={lienPharmacie} className="btn btn-secondary btn-lg min-h-16 justify-between px-6">
                <span className="flex items-center gap-3">
                  <StoreIcon className="size-6 text-brand-ink" />
                  {tr('Inscrire ma pharmacie', 'سجّل صيدليتي')}
                </span>
                <ArrowRightIcon className="m-arrow size-5 text-muted rtl:-scale-x-100" />
              </Link>
              <p className="text-sm text-muted">
                {tr('Déjà inscrit ?', 'مسجل بالفعل؟')}{' '}
                <Link to="/connexion" className="link font-bold text-brand-ink">
                  {tr('Se connecter', 'تسجيل الدخول')}
                </Link>
              </p>
            </div>
            <figure className="photo-cadre hero-item relative mt-8 aspect-[16/9] lg:hidden" style={{ ['--i' as string]: 3 }}>
              <Photo
                nom="pharmacie-rayons"
                sizes="100vw"
                alt={tr('Rayons d’une pharmacie, avec des boîtes de médicaments sur des étagères en bois', 'رفوف صيدلية عليها علب أدوية على رفوف خشبية')}
                className="size-full object-cover"
              />
            </figure>
          </div>

          <div className="hero-visual relative hidden min-w-0 py-6 lg:block">
            <figure className="photo-cadre absolute inset-y-0 end-0 w-[74%]">
              <Photo
                nom="pharmacie-rayons"
                prioritaire
                sizes="(min-width: 64rem) 34vw, 100vw"
                alt={tr('Rayons d’une pharmacie, avec des boîtes de médicaments sur des étagères en bois', 'رفوف صيدلية عليها علب أدوية على رفوف خشبية')}
                className="size-full object-cover"
              />
            </figure>
            <div className="relative w-fit">
              <EcranPatient />
            </div>
          </div>
        </div>
      </section>

      {/* 2. Le problème : Nouakchott, et le tour des pharmacies */}
      <section aria-labelledby="ville-h" className="ecran flex items-center border-t border-line/60">
        <div className="wrap grid gap-10 py-16 lg:grid-cols-[minmax(0,1.15fr)_minmax(0,1fr)] lg:items-center lg:gap-16 lg:py-20">
          <figure className="photo-cadre relative aspect-[4/3]">
            <Photo
              nom="nouakchott-vue-aerienne"
              sizes="(min-width: 64rem) 52vw, 100vw"
              alt={tr('Nouakchott vue du ciel : les quartiers, les grandes avenues et une palmeraie', 'نواكشوط من الجو: الأحياء والشوارع الكبرى وواحة نخيل')}
              className="size-full object-cover"
            />
          </figure>
          <div>
            <p className="kicker">{tr('Nouakchott', 'نواكشوط')}</p>
            <h2 id="ville-h" className="mt-3 text-4xl leading-tight font-extrabold text-balance text-ink sm:text-5xl">
              {tr('Fini le tour des pharmacies.', 'انتهى زمن التنقل بين الصيدليات.')}
            </h2>
            <p className="mt-5 max-w-prose text-lg text-pretty text-muted">
              {tr('Un médicament introuvable, c\'est souvent des heures à passer d\'une pharmacie à l\'autre, de Tevragh Zeina à Arafat. Avec Dawa, une seule demande part vers toutes les pharmacies ouvertes.', 'دواء غير متوفر يعني غالبا ساعات من التنقل من صيدلية إلى أخرى، من تفرغ زينة إلى عرفات. مع دواء، يصل طلب واحد إلى كل الصيدليات المفتوحة.')}
            </p>
            <ul className="mt-8 grid gap-4">
              {[
                [tr('Une demande, plusieurs réponses', 'طلب واحد، ردود متعددة'), tr('Les pharmacies répondent en quelques minutes.', 'ترد الصيدليات في دقائق.')],
                [tr('Le prix avant de vous déplacer', 'السعر قبل أن تتنقل'), tr('Comparez, puis allez à la plus proche ou la moins chère.', 'قارن، ثم اذهب إلى الأقرب أو الأرخص.')],
              ].map(([titre, texte]) => (
                <li key={titre} className="flex gap-4">
                  <span className="mt-1 grid size-8 shrink-0 place-items-center rounded-full bg-brand-50 text-brand-ink">
                    <CheckCircleIcon className="size-5" />
                  </span>
                  <span>
                    <span className="block font-bold text-ink">{titre}</span>
                    <span className="block text-muted">{texte}</span>
                  </span>
                </li>
              ))}
            </ul>
          </div>
        </div>
      </section>

      {/* 3. La carte en direct, avec le moment counter-rolls */}
      <section aria-labelledby="carte-h" className="ecran border-y border-line/60 bg-canvas">
        <div className="wrap grid gap-10 py-16 lg:py-20">
          <div className="grid gap-6 lg:grid-cols-2 lg:items-start">
            <h2 id="carte-h" className="text-4xl leading-tight font-extrabold text-balance text-ink sm:text-5xl">
              {tr('Les pharmacies partenaires, sur la carte.', 'الصيدليات الشريكة على الخريطة.')}
            </h2>
            <dl className="grid grid-cols-3 gap-4">
              {[
                { valeur: String(ouvertes || pharmacies.length || 0), legende: tr('ouvertes maintenant', 'مفتوحة الآن') },
                { valeur: String(QUARTIERS.length), legende: tr('quartiers couverts', 'حيًّا مشمولا') },
                { valeur: tr('Gratuit', 'مجاني'), legende: tr('pour le patient', 'للمريض') },
              ].map(({ valeur, legende }) => (
                <div key={legende}>
                  <dt className="sr-only">{legende}</dt>
                  <dd className="font-display text-2xl leading-tight font-extrabold text-ink xs:text-3xl sm:text-5xl">
                    {/* la clé relance le compteur quand le vrai chiffre arrive de la base */}
                    <CounterRolls key={valeur} value={valeur} />
                  </dd>
                  <dd className="mt-1 text-sm text-muted">{legende}</dd>
                </div>
              ))}
            </dl>
          </div>
          <Carte reperes={reperes} zoomMax={13} className="map--hero rounded-3xl border border-line/80 shadow-card" label={tr('Carte des pharmacies partenaires à Nouakchott', 'خريطة الصيدليات الشريكة في نواكشوط')} />
        </div>
      </section>

      {/* 4. Deux espaces : onglets, un clic change l'écran */}
      <section aria-labelledby="espaces-h">
        <div className="wrap grid gap-10 py-16 lg:py-20">
          <div className="flex flex-col gap-6 lg:flex-row lg:items-end lg:justify-between">
            <h2 id="espaces-h" className="max-w-xl text-4xl leading-tight font-extrabold text-balance text-ink sm:text-5xl">
              {tr('Un espace pour le patient, un pour la pharmacie.', 'مساحة للمريض، وأخرى للصيدلية.')}
            </h2>
            <Segmented<Espace>
              label={tr('Choisir l’espace', 'اختر المساحة')}
              value={espace}
              onChange={setEspace}
              options={[
                { value: 'patient', label: tr('Patient', 'مريض') },
                { value: 'pharmacie', label: tr('Pharmacie', 'صيدلية') },
              ]}
            />
          </div>
          <div role="tabpanel" aria-label={espace === 'patient' ? tr('Espace patient', 'مساحة المريض') : tr('Espace pharmacie', 'مساحة الصيدلية')} className="grid gap-6 lg:grid-cols-2 lg:items-center">
            <ol key={espace} className="grid gap-6">
              {etapes()[espace].map(({ titre, texte, Icone }, i) => (
                <li key={titre} className="app-row flex gap-5" style={{ animationDelay: `calc(${i} * var(--m-stagger))` }}>
                  <span className="relative grid size-12 shrink-0 place-items-center rounded-2xl bg-brand-50 text-brand-ink">
                    <Icone className="size-6" />
                    <span className="absolute -top-2 -end-2 grid size-6 place-items-center rounded-full bg-brand-dark text-xs font-extrabold text-white">
                      {i + 1}
                    </span>
                  </span>
                  <div>
                    <h3 className="text-xl font-bold text-ink">{titre}</h3>
                    <p className="mt-1 max-w-prose text-muted">{texte}</p>
                  </div>
                </li>
              ))}
            </ol>
            <div key={`ecran-${espace}`} className="app-row">
              {espace === 'patient' ? <EcranPatientFixe /> : <EcranPharmacie />}
            </div>
          </div>
        </div>
      </section>

      {/* 5. Clôture : la phrase, puis l'action */}
      <section aria-labelledby="fin-h" className="bg-deep text-white">
        <div className="wrap grid items-center gap-10 py-20 lg:grid-cols-[minmax(0,1fr)_minmax(0,0.9fr)] lg:py-28">
          <div className="grid justify-items-start gap-8">
          <div>
            <p className="text-sm font-bold tracking-widest text-brand-100 uppercase">{tr('Pharmaciens', 'الصيادلة')}</p>
            <h2 id="fin-h" className="mt-3 max-w-3xl text-4xl leading-tight font-extrabold text-balance sm:text-6xl">
              {tr('Les patients du quartier vous cherchent déjà.', 'مرضى الحي يبحثون عنك بالفعل.')}
            </h2>
            <p className="mt-4 max-w-xl text-lg text-white/80">{tr('Inscription gratuite, sans engagement. Vos réponses partent en deux touches.', 'تسجيل مجاني بدون التزام. ردودك تُرسل بلمستين.')}</p>
          </div>
          <Link to={lienPharmacie} className="btn btn-lg btn-on-deep px-6">
            {tr('Inscrire ma pharmacie', 'سجّل صيدليتي')}
            <ArrowRightIcon className="m-arrow size-5 rtl:-scale-x-100" />
          </Link>
          </div>
          <figure className="photo-cadre photo-cadre--sombre relative aspect-[4/3]">
            <Photo
              nom="preparateur"
              sizes="(min-width: 64rem) 42vw, 100vw"
              alt={tr('Un préparateur en pharmacie, en blouse et masque, prépare un médicament au mortier', 'محضّر صيدلي بالمعطف والكمامة يحضّر دواء في الهاون')}
              className="size-full object-cover"
            />
          </figure>
        </div>
      </section>
      </main>

      <footer className="closing border-t border-line">
        <div className="wrap grid gap-1 py-8 text-sm text-muted">
          <p>
            <span className="font-bold text-ink">{tr('Dawa', 'دواء')}</span> {tr('(دواء) veut dire « médicament ».', 'تعني «الدواء».')}
          </p>
          <p>{tr('Démo réalisée pour un hackathon. Pharmacies et positions fictives. Carte : OpenStreetMap.', 'نسخة تجريبية لهاكاثون. الصيدليات والمواقع افتراضية. الخريطة: OpenStreetMap.')}</p>
          <p>
            {tr('Photos (Wikimedia Commons) : ', 'الصور (ويكيميديا كومنز): ')}
            {CREDITS.map((c, i) => (
              <span key={c.page}>
                {i > 0 && ', '}
                <a href={c.page} target="_blank" rel="noreferrer" className="link">
                  {c.auteur}
                </a>{' '}
                ({c.licence})
              </span>
            ))}
          </p>
        </div>
      </footer>
    </div>
  )
}

/** L'écran patient sans boucle : une seule boucle par page, celle du héros. */
function EcranPatientFixe() {
  return (
    <div className="mx-auto w-full max-w-md rounded-3xl border border-line bg-surface p-5 shadow-card">
      <p className="text-sm text-muted">{tr('Meilleure option', 'أفضل خيار')}</p>
      <p className="font-display text-2xl font-extrabold text-ink">Pharmacie Al Amal</p>
      <p className="text-sm text-muted">{tr('Tevragh Zeina · à 1,2 km', 'تفرغ زينة · على بعد 1.2 كم')}</p>
      <div className="mt-4 flex items-baseline gap-2">
        <span className="font-display text-4xl font-extrabold text-ink">350</span>
        <span className="font-bold text-muted">{tr('MRU', 'أوقية')}</span>
        <span className="badge badge-dispo ms-auto">
          <CheckCircleIcon className="size-4" /> {tr('En stock', 'متوفر')}
        </span>
      </div>
      <div className="mt-4 grid grid-cols-[1fr_auto] gap-2">
        <span className="inline-flex min-h-11 items-center justify-center gap-1.5 rounded-2xl bg-brand-dark font-bold text-white">
          <PhoneIcon className="size-4" /> {tr('Appeler', 'اتصل')}
        </span>
        <span className="inline-flex min-h-11 items-center justify-center rounded-2xl border border-line px-4 font-bold text-ink">{tr('Itinéraire', 'الاتجاهات')}</span>
      </div>
    </div>
  )
}
