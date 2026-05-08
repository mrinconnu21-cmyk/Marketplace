/**
 * Cart Calculation Service
 * 
 * Calcule le total du panier avec frais selon les règles métier
 * - Aucun paiement en ligne
 * - Aucun cas scout
 * - Paiement à la livraison (cash) uniquement
 */

export interface CartCalculationInput {
  subtotal: number;
  city: string;
}

export interface CartCalculationResult {
  subtotal: number;
  smallOrderFee: number;
  deliveryFee: number;
  total: number;
  explanation?: string;
}

/**
 * Calcule le total du panier basé sur le sous-total et la ville
 * 
 * LOGIQUE MÉTIER (ORDRE STRICT):
 * 
 * 1. CAS PRIORITAIRE - GROSSE COMMANDE (subtotal >= 500)
 *    - total = (subtotal × 1.05) + 10
 *    - smallOrderFee = 0
 *    - deliveryFee = 0
 *    → STOP (aucune autre règle)
 * 
 * 2. FRAIS PETITE COMMANDE (subtotal < 100)
 *    - smallOrderFee = 10
 * 
 * 3. LIVRAISON
 *    CAS A (subtotal < 300):
 *      - Safi: deliveryFee = 15
 *      - Autre ville: deliveryFee = 40
 *    
 *    CAS B (subtotal >= 300):
 *      - Safi: deliveryFee = 0
 *      - Autre ville: deliveryFee = 5
 */
export function calculateCartTotal(
  input: CartCalculationInput
): CartCalculationResult {
  let { subtotal, city } = input;

  // Validation
  if (subtotal < 0 || !city) {
    throw new Error("Invalid input: subtotal must be >= 0 and city must be provided");
  }

  // Initialisation
  let total = subtotal;
  let smallOrderFee = 0;
  let deliveryFee = 0;
  let explanation = "";

  // ============================================================
  // RÈGLE 1: CAS PRIORITAIRE — GROSSE COMMANDE (subtotal >= 500)
  // ============================================================
  if (subtotal >= 500) {
    console.log("✅ Cas 1: Grosse commande détectée (subtotal >= 500)");
    
    // 5% de TVA/frais + 10 MAD fixe
    total = subtotal * 1.05 + 10;
    smallOrderFee = 0;
    deliveryFee = 0;
    explanation = "Commande ≥ 500 MAD: TVA 5% + frais fixes 10 MAD appliqués";
    
    return {
      subtotal,
      smallOrderFee,
      deliveryFee,
      total,
      explanation,
    };
  }

  // ============================================================
  // RÈGLE 2: FRAIS PETITE COMMANDE (subtotal < 100)
  // ============================================================
  if (subtotal < 100) {
    console.log("✅ Cas 2: Petite commande (subtotal < 100)");
    smallOrderFee = 10;
    total += smallOrderFee;
    explanation = "Frais petite commande: 10 MAD";
  }

  // ============================================================
  // RÈGLE 3: LIVRAISON
  // ============================================================
  // Normaliser le nom de la ville (case-insensitive)
  const normalizedCity = city.toLowerCase().trim();
  const isSafi = normalizedCity === "safi";

  if (subtotal < 300) {
    // CAS A: subtotal < 300
    console.log(`✅ Cas 3A: Livraison pour subtotal < 300 (city: ${city})`);
    
    if (isSafi) {
      deliveryFee = 15;
      explanation += (explanation ? " + " : "") + "Livraison Safi: 15 MAD";
    } else {
      deliveryFee = 40;
      explanation += (explanation ? " + " : "") + `Livraison ${city}: 40 MAD`;
    }
  } else {
    // CAS B: subtotal >= 300
    console.log(`✅ Cas 3B: Livraison pour subtotal >= 300 (city: ${city})`);
    
    if (isSafi) {
      deliveryFee = 0;
      explanation += (explanation ? " + " : "") + "Livraison Safi: GRATUITE";
    } else {
      deliveryFee = 5;
      explanation += (explanation ? " + " : "") + `Livraison ${city}: 5 MAD`;
    }
  }

  total += deliveryFee;

  console.log(`📊 Résultat final:
    Sous-total: ${subtotal} MAD
    Frais petite commande: ${smallOrderFee} MAD
    Livraison: ${deliveryFee} MAD
    Total: ${total} MAD`);

  return {
    subtotal,
    smallOrderFee,
    deliveryFee,
    total,
    explanation,
  };
}

/**
 * Tests unitaires de la logique
 */
export function runCartCalculationTests(): void {
  const tests = [
    {
      name: "Cas 1: subtotal=80, Safi",
      input: { subtotal: 80, city: "Safi" },
      expected: { subtotal: 80, smallOrderFee: 10, deliveryFee: 15, total: 105 },
    },
    {
      name: "Cas 2: subtotal=80, autre ville",
      input: { subtotal: 80, city: "Casablanca" },
      expected: { subtotal: 80, smallOrderFee: 10, deliveryFee: 40, total: 130 },
    },
    {
      name: "Cas 3: subtotal=250, Safi",
      input: { subtotal: 250, city: "Safi" },
      expected: { subtotal: 250, smallOrderFee: 0, deliveryFee: 15, total: 265 },
    },
    {
      name: "Cas 4: subtotal=250, autre ville",
      input: { subtotal: 250, city: "Marrakech" },
      expected: { subtotal: 250, smallOrderFee: 0, deliveryFee: 40, total: 290 },
    },
    {
      name: "Cas 5: subtotal=320, Safi",
      input: { subtotal: 320, city: "Safi" },
      expected: { subtotal: 320, smallOrderFee: 0, deliveryFee: 0, total: 320 },
    },
    {
      name: "Cas 6: subtotal=320, autre ville",
      input: { subtotal: 320, city: "Rabat" },
      expected: { subtotal: 320, smallOrderFee: 0, deliveryFee: 5, total: 325 },
    },
    {
      name: "Cas 7: subtotal=500 (grosse commande)",
      input: { subtotal: 500, city: "Casablanca" },
      expected: { subtotal: 500, smallOrderFee: 0, deliveryFee: 0, total: 535 },
    },
  ];

  console.log("\n🧪 TESTS CART CALCULATION\n");

  let passed = 0;
  let failed = 0;

  tests.forEach((test) => {
    const result = calculateCartTotal(test.input);
    const isPass =
      result.subtotal === test.expected.subtotal &&
      result.smallOrderFee === test.expected.smallOrderFee &&
      result.deliveryFee === test.expected.deliveryFee &&
      result.total === test.expected.total;

    if (isPass) {
      console.log(`✅ ${test.name}`);
      console.log(`   Result: ${result.total} MAD (expected: ${test.expected.total} MAD)\n`);
      passed++;
    } else {
      console.log(`❌ ${test.name}`);
      console.log(`   Expected: ${JSON.stringify(test.expected)}`);
      console.log(`   Got: ${JSON.stringify({
        subtotal: result.subtotal,
        smallOrderFee: result.smallOrderFee,
        deliveryFee: result.deliveryFee,
        total: result.total,
      })}\n`);
      failed++;
    }
  });

  console.log(`\n📊 Résumé: ${passed}/${tests.length} tests passés`);
  if (failed > 0) {
    console.log(`❌ ${failed} test(s) échoué(s)`);
  }
}
