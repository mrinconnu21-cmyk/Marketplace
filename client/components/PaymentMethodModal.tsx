/**
 * Payment Method Selection Modal
 * Allows users to choose between:
 * - Payment by agency (not available yet)
 * - Payment by PayPal
 * - Payment on delivery
 */

import { X, AlertCircle } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";

interface PaymentMethodModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSelectMethod: (method: string) => void;
}

export default function PaymentMethodModal({
  isOpen,
  onClose,
  onSelectMethod,
}: PaymentMethodModalProps) {
  if (!isOpen) return null;

  const paymentMethods = [
    {
      id: "agency",
      name: "Paiement par agence",
      description: "Payer via notre agence partenaire",
      icon: "🏢",
      available: false,
      comingSoon: true,
    },
    {
      id: "paypal",
      name: "PayPal",
      description: "Paiement sécurisé par PayPal",
      icon: "💳",
      available: true,
      comingSoon: false,
    },
    {
      id: "delivery",
      name: "À la livraison",
      description: "Paiement en espèces à la livraison",
      icon: "🚚",
      available: true,
      comingSoon: false,
    },
  ];

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
      <Card className="w-full max-w-md bg-white rounded-lg shadow-lg">
        <div className="p-6">
          {/* Header */}
          <div className="flex items-center justify-between mb-6">
            <h2 className="text-2xl font-bold text-gray-900">
              Mode de paiement
            </h2>
            <button
              onClick={onClose}
              className="text-gray-500 hover:text-gray-700 transition-colors"
            >
              <X className="h-6 w-6" />
            </button>
          </div>

          {/* Payment Methods */}
          <div className="space-y-3">
            {paymentMethods.map((method) => (
              <button
                key={method.id}
                onClick={() => {
                  if (method.available) {
                    onSelectMethod(method.id);
                  }
                }}
                disabled={!method.available}
                className={`w-full p-4 border-2 rounded-lg transition-all ${
                  method.available
                    ? "border-gray-300 hover:border-blue-500 hover:bg-blue-50 cursor-pointer"
                    : "border-gray-200 bg-gray-50 cursor-not-allowed opacity-60"
                }`}
              >
                <div className="flex items-start gap-4">
                  <div className="text-3xl mt-1">{method.icon}</div>
                  <div className="flex-1 text-left">
                    <div className="flex items-center gap-2">
                      <h3 className="font-semibold text-gray-900">
                        {method.name}
                      </h3>
                      {method.comingSoon && (
                        <span className="bg-yellow-100 text-yellow-800 text-xs font-semibold px-2 py-1 rounded">
                          Bientôt
                        </span>
                      )}
                    </div>
                    <p className="text-sm text-gray-600 mt-1">
                      {method.description}
                    </p>
                  </div>
                </div>
              </button>
            ))}
          </div>

          {/* Info Message */}
          <div className="mt-6 p-4 bg-blue-50 border border-blue-200 rounded-lg flex gap-3">
            <AlertCircle className="h-5 w-5 text-blue-600 flex-shrink-0 mt-0.5" />
            <p className="text-sm text-blue-800">
              Les modes de paiement non disponibles seront activés bientôt
            </p>
          </div>

          {/* Close Button */}
          <Button
            variant="outline"
            onClick={onClose}
            className="w-full mt-6"
          >
            Fermer
          </Button>
        </div>
      </Card>
    </div>
  );
}
