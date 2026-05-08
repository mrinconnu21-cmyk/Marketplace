# 🛒 Logique de Calcul du Panier

## 📋 Vue d'ensemble

Le système de calcul du panier gère les frais de livraison et les frais petites commandes selon des règles métier précises.

- ✅ Paiement à la livraison (cash) uniquement
- ✅ Aucun paiement en ligne
- ✅ Aucun cas scout
- ✅ Déterministe et prévisible

---

## 🔌 Endpoint API

**POST** `/api/cart/calculate`

### Request

```json
{
  "subtotal": 250,
  "city": "Safi"
}
```

### Response

```json
{
  "success": true,
  "data": {
    "subtotal": 250,
    "smallOrderFee": 0,
    "deliveryFee": 15,
    "total": 265,
    "explanation": "Livraison Safi: 15 MAD"
  }
}
```

---

## 🧠 Logique de Calcul

### RÈGLE 1: Grosse Commande (Prioritaire)
**Condition:** `subtotal >= 500`

```
total = (subtotal × 1.05) + 10
smallOrderFee = 0
deliveryFee = 0
```

✨ **Important:** Cette règle s'applique SEULE - aucune autre règle ne s'ajoute.

**Exemple:**
- Subtotal: 500 MAD
- Résultat: 500 × 1.05 + 10 = **535 MAD**

---

### RÈGLE 2: Frais Petite Commande
**Condition:** `subtotal < 100`

```
smallOrderFee = 10
total += 10
```

**Exemple:**
- Subtotal: 80 MAD
- Frais: **10 MAD**

---

### RÈGLE 3: Livraison

#### Cas A: Commande Petite (subtotal < 300)

| Ville | Frais |
|-------|-------|
| Safi  | 15 MAD |
| Autre | 40 MAD |

**Exemple 1:**
- Subtotal: 250 MAD, Safi
- Livraison: **15 MAD**
- Total: 250 + 15 = **265 MAD**

**Exemple 2:**
- Subtotal: 250 MAD, Casablanca
- Livraison: **40 MAD**
- Total: 250 + 40 = **290 MAD**

#### Cas B: Commande Moyenne/Grande (subtotal >= 300)

| Ville | Frais |
|-------|-------|
| Safi  | GRATUITE (0 MAD) |
| Autre | 5 MAD |

**Exemple 1:**
- Subtotal: 320 MAD, Safi
- Livraison: **GRATUITE**
- Total: **320 MAD**

**Exemple 2:**
- Subtotal: 320 MAD, Rabat
- Livraison: **5 MAD**
- Total: 320 + 5 = **325 MAD**

---

## 🧪 Tests Complets

Tous les cas de test doivent passer:

| # | Subtotal | Ville | Frais Petite | Livraison | Total |
|---|----------|-------|--------------|-----------|-------|
| 1 | 80 | Safi | 10 | 15 | **105** |
| 2 | 80 | Casablanca | 10 | 40 | **130** |
| 3 | 250 | Safi | 0 | 15 | **265** |
| 4 | 250 | Marrakech | 0 | 40 | **290** |
| 5 | 320 | Safi | 0 | 0 | **320** |
| 6 | 320 | Rabat | 0 | 5 | **325** |
| 7 | 500 | Casablanca | 0 | 0 | **535** |

---

## 💻 Usage Client

### Avec le service

```typescript
import { calculateCartTotal } from "@/services/cartCalculationService";

async function checkoutOrder() {
  try {
    const calculation = await calculateCartTotal(250, "Safi");
    console.log(`Total à payer: ${calculation.total} MAD`);
    console.log(`Détail: ${calculation.explanation}`);
  } catch (error) {
    console.error("Erreur calcul panier:", error);
  }
}
```

### Réponse structurée

```typescript
interface CartCalculationResponse {
  subtotal: number;           // Somme des produits
  smallOrderFee: number;      // Frais si < 100 MAD
  deliveryFee: number;        // Frais livraison selon règles
  total: number;              // Total final à payer
  explanation?: string;       // Description des frais appliqués
}
```

---

## 🔒 Règles Strictes

❌ **INTERDITES:**
- Calculer côté frontend
- Ignorer la ville
- Retourner uniquement le total
- Cumuler les règles (ex: grosse commande + livraison)
- Modifier les valeurs métier

✅ **OBLIGATOIRES:**
- Valider input (subtotal >= 0, city non-vide)
- Respecter l'ordre des règles
- Retourner l'objet structuré complet
- Logging détaillé pour debug

---

## 📊 Cas Limites

### Safi avec petite commande
```
subtotal: 80, city: "Safi"
→ smallOrderFee: 10 (< 100)
→ deliveryFee: 15 (< 300 et Safi)
→ total: 105
```

### Grosse commande ignore tout
```
subtotal: 500, city: "N'importe où"
→ smallOrderFee: 0
→ deliveryFee: 0
→ total: 535 (formule grosse commande)
```

### Limite 300 MAD (Safi gratuit)
```
subtotal: 300, city: "Safi"
→ deliveryFee: 0 (>= 300 et Safi)
→ total: 300
```

```
subtotal: 299, city: "Safi"
→ deliveryFee: 15 (< 300 et Safi)
→ total: 314
```

---

## 🚀 Architecture

```
Frontend
  └─ calculateCartTotal(subtotal, city)
      └─ POST /api/cart/calculate
          └─ Backend (server/routes/cart.ts)
              └─ calculateCartTotal()
                  └─ server/services/cartCalculation.ts
                      └─ Retourne: { subtotal, smallOrderFee, deliveryFee, total, explanation }
```

---

## 📝 Notes

- Ville est case-insensitive (normalisation intégrée)
- TVA 5% + 10 MAD pour grosse commande
- Pas de TVA pour petites/moyennes commandes
- Livraison est toujours gratuite à Safi si subtotal >= 300

---

**Dernière mise à jour:** Mai 2026  
**Status:** ✅ Production-ready
