# Dawa

Trouvez votre médicament en 30 secondes à Nouakchott. Un patient envoie une demande, les pharmacies répondent en temps réel (disponible + prix, ou pas en stock).

**Stack :** React + Vite + TypeScript, Tailwind CSS, React Router, Supabase (Postgres, RLS, Realtime), Vercel.

## Lancer en local

```bash
cp .env.example .env.local   # puis renseignez l'URL et la clé publique Supabase
npm install
npm run dev
```

## Pages

- `/` : accueil
- `/patient` : envoyer une demande et suivre les réponses en direct (`?demande=<id>` survit au rechargement)
- `/pharmacie` : choisir une pharmacie (démo), voir les demandes ouvertes en direct et répondre

## Démo

Ouvrez `/pharmacie` dans un onglet et choisissez une pharmacie, puis `/patient` dans un autre. Envoyez une demande : elle apparaît côté pharmacie. Répondez : la réponse apparaît côté patient sans recharger.

> Démo de hackathon : les pharmacies sont fictives et les politiques RLS sont volontairement ouvertes (pas d'authentification).
