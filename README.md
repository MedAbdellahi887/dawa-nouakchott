# Dawa

Trouvez votre médicament en 30 secondes à Nouakchott. Un patient envoie une demande, les pharmacies répondent en temps réel (disponible + prix, ou pas en stock).

**Site :** https://dawa-three-rho.vercel.app (déployé automatiquement par Vercel à chaque push sur `main`).

**Stack :** React + Vite + TypeScript, Tailwind CSS, React Router, Supabase (Postgres, RLS, Realtime), Vercel.

## Lancer en local

```bash
cp .env.example .env.local   # puis renseignez l'URL et la clé publique Supabase
npm install
npm run dev
```

## Fonctionnalités

- **Comptes** : connexion et inscription par e-mail, rôle patient ou pharmacie. Une pharmacie revendique une fiche existante ou ajoute la sienne en la plaçant sur la carte.
- **Patient** (`/patient`) : demande avec géolocalisation, historique, suivi en direct (`/patient/demande/:id`) avec la meilleure option, la carte des réponses, la distance, l'appel et l'itinéraire.
- **Pharmacie** (`/pharmacie`) : tableau de bord, statut ouverte ou fermée, onglets à traiter et répondues, vue carte, prix rapides.
- **Sécurité** : RLS par utilisateur (un patient ne voit que ses demandes, une pharmacie ne répond qu'en son nom).
- **Carte** : Leaflet et OpenStreetMap, chargés à la demande.

## Démo

1. Fenêtre A : créez un compte **pharmacie** en choisissant « Pharmacie Al Amal ».
2. Fenêtre B (navigation privée) : créez un compte **patient** et envoyez une demande.
3. La demande apparaît côté pharmacie ; répondez avec un prix : la réponse s'affiche côté patient, sur la carte, sans recharger.

> Démo de hackathon : pharmacies et positions fictives.
