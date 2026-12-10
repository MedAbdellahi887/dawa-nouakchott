import { Link } from 'react-router-dom'
import { Logo } from '../components/Layout'
import { ArrowRightIcon, SearchIcon, StoreIcon } from '../components/icons'

const ETAPES = [
  {
    titre: 'Vous demandez',
    texte: 'Indiquez le médicament et votre quartier. Pas de compte à créer.',
  },
  {
    titre: 'Les pharmacies répondent',
    texte: 'Les pharmacies de Nouakchott voient votre demande en direct et indiquent leur stock et leur prix.',
  },
  {
    titre: 'Vous appelez',
    texte: 'Comparez les réponses et appelez la pharmacie la plus pratique pour vous.',
  },
]

export default function Home() {
  return (
    <div className="min-h-dvh">
      <section className="relative overflow-hidden bg-white">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -top-32 -right-24 size-96 rounded-full bg-brand-50"
        />
        <div className="relative mx-auto max-w-xl px-5 pt-10 pb-12">
          <Logo size="lg" />
          <h1 className="mt-10 text-4xl leading-tight font-extrabold tracking-tight text-balance text-ink sm:text-5xl">
            Trouvez votre médicament en <span className="text-brand">30 secondes</span> à Nouakchott
          </h1>
          <p className="mt-4 text-lg text-pretty text-muted">
            Une seule demande, et les pharmacies autour de vous répondent en direct.
          </p>

          <div className="mt-10 grid gap-3">
            <Link
              to="/patient"
              className="group flex min-h-20 items-center gap-4 rounded-2xl bg-brand px-5 py-4 text-white shadow-card transition-colors hover:bg-brand-dark focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-brand active:scale-[0.99]"
            >
              <span className="grid size-12 shrink-0 place-items-center rounded-xl bg-white/15">
                <SearchIcon className="size-6" />
              </span>
              <span className="flex-1 text-xl font-bold">Je cherche un médicament</span>
              <ArrowRightIcon className="size-6 transition-transform group-hover:translate-x-1" />
            </Link>
            <Link
              to="/pharmacie"
              className="group flex min-h-20 items-center gap-4 rounded-2xl border border-line bg-white px-5 py-4 text-ink shadow-card transition-colors hover:border-brand hover:bg-brand-50 focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-brand active:scale-[0.99]"
            >
              <span className="grid size-12 shrink-0 place-items-center rounded-xl bg-brand-50 text-brand-dark">
                <StoreIcon className="size-6" />
              </span>
              <span className="flex-1 text-xl font-bold">Je suis une pharmacie</span>
              <ArrowRightIcon className="size-6 text-muted transition-transform group-hover:translate-x-1" />
            </Link>
          </div>
        </div>
      </section>

      <section className="mx-auto max-w-xl px-5 py-12">
        <h2 className="text-sm font-bold tracking-widest text-brand-dark uppercase">Comment ça marche</h2>
        <ol className="mt-6 grid gap-6">
          {ETAPES.map((e, i) => (
            <li key={e.titre} className="flex gap-4">
              <span className="grid size-10 shrink-0 place-items-center rounded-full bg-white text-lg font-extrabold text-brand-dark shadow-card">
                {i + 1}
              </span>
              <div>
                <h3 className="text-lg font-bold text-ink">{e.titre}</h3>
                <p className="mt-1 text-muted">{e.texte}</p>
              </div>
            </li>
          ))}
        </ol>
        <p className="mt-12 text-sm text-muted">
          Dawa (دواء) veut dire « médicament ». Démo réalisée pour un hackathon, avec des pharmacies fictives.
        </p>
      </section>
    </div>
  )
}
