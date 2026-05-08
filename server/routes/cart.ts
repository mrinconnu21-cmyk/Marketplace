/**
 * Cart Routes
 * Calcul du total panier avec frais de livraison
 */

import { RequestHandler } from "express";
import { z } from "zod";
import { calculateCartTotal, CartCalculationInput } from "../services/cartCalculation";

// Validation schema
const CartCalculationSchema = z.object({
  subtotal: z.number().min(0, "Le sous-total doit être >= 0"),
  city: z.string().min(1, "La ville est requise"),
});

type CartCalculationRequest = z.infer<typeof CartCalculationSchema>;

/**
 * POST /api/cart/calculate
 * Calcule le total du panier avec frais selon les règles métier
 *
 * Body:
 *   - subtotal: number (somme des produits)
 *   - city: string (ville de livraison)
 *
 * Response:
 *   {
 *     subtotal: number,
 *     smallOrderFee: number,
 *     deliveryFee: number,
 *     total: number,
 *     explanation?: string
 *   }
 *
 * Exemples:
 *   - subtotal: 80, city: "Safi" → total: 105 (10 small fee + 15 delivery)
 *   - subtotal: 500, city: "Casablanca" → total: 535 (5% TVA + 10 fixe)
 */
export const calculateCart: RequestHandler = async (req, res) => {
  try {
    console.log("🛒 Calculating cart total...");
    console.log("📥 Request body:", JSON.stringify(req.body, null, 2));

    // Validate input
    const data = CartCalculationSchema.parse(req.body);

    // Calculate
    const result = calculateCartTotal(data as CartCalculationInput);

    console.log("✅ Cart calculation successful");
    console.log("📤 Result:", JSON.stringify(result, null, 2));

    return res.json({
      success: true,
      data: result,
    });
  } catch (error) {
    if (error instanceof z.ZodError) {
      console.error("❌ Validation error:", error.errors);
      return res.status(400).json({
        success: false,
        error: "Données invalides",
        details: error.errors,
      });
    }

    console.error("❌ Cart calculation error:", error);
    return res.status(500).json({
      success: false,
      error: "Erreur lors du calcul du panier",
      details: String(error),
    });
  }
};

/**
 * GET /api/cart/test
 * Lance les tests unitaires (développement uniquement)
 */
export const testCartCalculation: RequestHandler = (req, res) => {
  try {
    console.log("🧪 Running cart calculation tests...");
    
    // Import dynamique pour éviter les imports circulaires
    const { runCartCalculationTests } = require("../services/cartCalculation");
    
    runCartCalculationTests();

    return res.json({
      success: true,
      message: "Tests exécutés - consultez les logs serveur",
    });
  } catch (error) {
    console.error("❌ Test error:", error);
    return res.status(500).json({
      success: false,
      error: "Erreur lors de l'exécution des tests",
      details: String(error),
    });
  }
};
