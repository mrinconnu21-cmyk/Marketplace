/**
 * Cart Calculation Service - Client
 * Appelle l'endpoint backend pour calculer le total du panier
 */

export interface CartCalculationRequest {
  subtotal: number;
  city: string;
}

export interface CartCalculationResponse {
  subtotal: number;
  smallOrderFee: number;
  deliveryFee: number;
  total: number;
  explanation?: string;
}

/**
 * Calcule le total du panier en appelant le backend
 * @param subtotal - Somme des produits
 * @param city - Ville de livraison
 * @returns Détail du calcul avec frais
 */
export async function calculateCartTotal(
  subtotal: number,
  city: string
): Promise<CartCalculationResponse> {
  try {
    console.log("📤 Calling cart calculation API...");
    console.log(`   Subtotal: ${subtotal} MAD, City: ${city}`);

    const response = await fetch("/api/cart/calculate", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        subtotal,
        city,
      }),
    });

    if (!response.ok) {
      const errorData = await response.json();
      console.error("❌ Cart calculation failed:", errorData);
      throw new Error(
        errorData.error || "Erreur lors du calcul du panier"
      );
    }

    const result = await response.json();
    console.log("✅ Cart calculation successful");
    console.log("📊 Result:", JSON.stringify(result.data, null, 2));

    return result.data;
  } catch (error) {
    console.error("❌ Cart calculation error:", error);
    throw error;
  }
}

/**
 * Formate le calcul pour affichage
 */
export function formatCartCalculation(calc: CartCalculationResponse): string {
  let lines: string[] = [];

  lines.push(`Sous-total: ${calc.subtotal.toFixed(2)} MAD`);

  if (calc.smallOrderFee > 0) {
    lines.push(`+ Frais petite commande: ${calc.smallOrderFee.toFixed(2)} MAD`);
  }

  if (calc.deliveryFee > 0) {
    lines.push(`+ Livraison: ${calc.deliveryFee.toFixed(2)} MAD`);
  }

  lines.push(`─────────────────────`);
  lines.push(`Total: ${calc.total.toFixed(2)} MAD`);

  if (calc.explanation) {
    lines.push(`\n💡 ${calc.explanation}`);
  }

  return lines.join("\n");
}
