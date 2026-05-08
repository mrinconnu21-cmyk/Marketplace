/**
 * Order Form Page - Checkout
 * Route: /order
 */

import { useState, useEffect, useRef } from "react";
import { useNavigate, useLocation } from "react-router-dom";
import { z } from "zod";
import { AlertCircle, ShoppingCart, Lock } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { toast } from "sonner";

import Layout from "@/components/Layout";
import PaymentMethodModal from "@/components/PaymentMethodModal";
import { useCart } from "@/context/CartContext";
import { useAuth } from "@/context/AuthContext";

// Validation schema - matches registration fields
const OrderFormSchema = z.object({
  customerName: z.string().min(2, "Le nom doit contenir au moins 2 caractères"),
  customerEmail: z.string().email("Email invalide"),
  customerPhone: z.string().min(9, "Téléphone invalide"),
  region: z.string().min(1, "La région est requise"),
  ville: z.string().min(1, "La ville est requise"),
  adresse: z.string().min(5, "L'adresse est requise"),
  remarque: z.string().optional(),
});

type OrderFormData = z.infer<typeof OrderFormSchema>;

// List of Moroccan regions
const MOROCCAN_REGIONS = [
  "Tanger-Tétouan-Al Hoceïma",
  "Oriental",
  "Fès-Meknès",
  "Rabat-Salé-Kénitra",
  "Béni Mellal-Khénifra",
  "Casablanca-Settat",
  "Marrakech-Safi",
  "Drâa-Tafilalet",
  "Souss-Massa",
  "Guelmim-Oued Noun",
  "Laâyoune-Sakia El Hamra",
  "Dakhla-Oued Ed-Dahab",
];

export default function OrderForm() {
  const navigate = useNavigate();
  const location = useLocation();
  const { items, totalPrice } = useCart();
  const { userProfile, loading, setRedirectUrl, isAuthenticated } = useAuth();

  const [formData, setFormData] = useState<OrderFormData>({
    customerName: "",
    customerEmail: "",
    customerPhone: "",
    region: "",
    ville: "",
    adresse: "",
    remarque: "",
  });

  const [formErrors, setFormErrors] = useState<Record<string, string>>({});
  const [showPaymentModal, setShowPaymentModal] = useState(false);

  const hasRedirectedRef = useRef(false);

  // Check authentication
  useEffect(() => {
    if (loading) return;

    if (items.length === 0) {
      hasRedirectedRef.current = false;
      return;
    }

    if (!isAuthenticated && items.length > 0) {
      if (!hasRedirectedRef.current) {
        hasRedirectedRef.current = true;
        setRedirectUrl(location.pathname);
        toast.error("Veuillez vous connecter pour passer une commande");
        navigate("/auth", { replace: true });
      }
      return;
    }

    if (isAuthenticated && items.length > 0) {
      hasRedirectedRef.current = false;
    }
  }, [loading, isAuthenticated, items, navigate, location.pathname, setRedirectUrl]);

  // Pre-fill form with user data
  useEffect(() => {
    if (userProfile) {
      setFormData((prev) => ({
        ...prev,
        customerName: userProfile.nom || "",
        customerEmail: userProfile.email || "",
        customerPhone: userProfile.telephone || "",
        region: userProfile.region || "",
        ville: userProfile.ville || "",
        adresse: userProfile.adresse || "",
      }));
    }
  }, [userProfile]);

  if (items.length === 0) {
    return (
      <Layout>
        <div className="container mx-auto px-4 py-12">
          <Card className="p-12 text-center bg-gray-50">
            <ShoppingCart className="w-16 h-16 text-gray-400 mx-auto mb-6 opacity-50" />
            <h2 className="text-2xl font-bold text-gray-900 mb-3">
              Panier vide
            </h2>
            <p className="text-gray-600 mb-6">
              Ajoutez des produits avant de passer une commande
            </p>
            <Button
              onClick={() => navigate("/")}
              className="gap-2 bg-blue-600 hover:bg-blue-700 text-white"
            >
              Continuer le shopping
            </Button>
          </Card>
        </div>
      </Layout>
    );
  }

  const handleInputChange = (
    e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>
  ) => {
    const { name, value } = e.target;
    setFormData((prev) => ({
      ...prev,
      [name]: value,
    }));
    if (formErrors[name]) {
      setFormErrors((prev) => {
        const updated = { ...prev };
        delete updated[name];
        return updated;
      });
    }
  };

  const validateForm = (): boolean => {
    try {
      OrderFormSchema.parse(formData);
      setFormErrors({});
      return true;
    } catch (error) {
      if (error instanceof z.ZodError) {
        const errors: Record<string, string> = {};
        error.errors.forEach((err) => {
          if (err.path[0]) {
            errors[err.path[0] as string] = err.message;
          }
        });
        setFormErrors(errors);
      }
      return false;
    }
  };

  const handleFinalizeOrder = (e: React.FormEvent) => {
    e.preventDefault();

    if (!validateForm()) {
      toast.error("Veuillez remplir tous les champs requis");
      return;
    }

    if (!isAuthenticated) {
      toast.error("Veuillez vous connecter pour commander");
      navigate("/auth");
      return;
    }

    setShowPaymentModal(true);
  };

  const handleSelectPaymentMethod = (method: string) => {
    setShowPaymentModal(false);

    // Navigate to recap page with payment method and form data
    navigate("/order-recap", {
      state: {
        formData,
        paymentMethod: method,
        items,
        totalPrice,
      },
    });
  };

  return (
    <Layout>
      <div className="container mx-auto px-4 py-8">
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          {/* Form */}
          <div className="lg:col-span-2">
            <Card className="p-6">
              <h1 className="text-3xl font-bold text-gray-900 mb-8">
                Finaliser la commande
              </h1>

              <form onSubmit={handleFinalizeOrder} className="space-y-6">
                {/* Customer Info */}
                <div className="space-y-4">
                  <h2 className="text-lg font-semibold text-gray-900">
                    Informations personnelles
                  </h2>

                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      Nom complet <span className="text-red-500">*</span>
                    </label>
                    <input
                      type="text"
                      name="customerName"
                      value={formData.customerName}
                      onChange={handleInputChange}
                      className={`w-full px-4 py-2 border rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 ${
                        formErrors.customerName ? "border-red-500" : "border-gray-300"
                      }`}
                      placeholder="Votre nom complet"
                    />
                    {formErrors.customerName && (
                      <p className="text-red-600 text-sm mt-1">
                        {formErrors.customerName}
                      </p>
                    )}
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      Email <span className="text-red-500">*</span>
                    </label>
                    <input
                      type="email"
                      name="customerEmail"
                      value={formData.customerEmail}
                      onChange={handleInputChange}
                      className={`w-full px-4 py-2 border rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 ${
                        formErrors.customerEmail ? "border-red-500" : "border-gray-300"
                      }`}
                      placeholder="votre.email@example.com"
                    />
                    {formErrors.customerEmail && (
                      <p className="text-red-600 text-sm mt-1">
                        {formErrors.customerEmail}
                      </p>
                    )}
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      Téléphone <span className="text-red-500">*</span>
                    </label>
                    <input
                      type="tel"
                      name="customerPhone"
                      value={formData.customerPhone}
                      onChange={handleInputChange}
                      className={`w-full px-4 py-2 border rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 ${
                        formErrors.customerPhone ? "border-red-500" : "border-gray-300"
                      }`}
                      placeholder="+212 6XX XXX XXX"
                    />
                    {formErrors.customerPhone && (
                      <p className="text-red-600 text-sm mt-1">
                        {formErrors.customerPhone}
                      </p>
                    )}
                  </div>
                </div>

                {/* Delivery Address */}
                <div className="space-y-4">
                  <h2 className="text-lg font-semibold text-gray-900">
                    Adresse de livraison
                  </h2>

                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      Région <span className="text-red-500">*</span>
                    </label>
                    <select
                      name="region"
                      value={formData.region}
                      onChange={handleInputChange}
                      className={`w-full px-4 py-2 border rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 ${
                        formErrors.region ? "border-red-500" : "border-gray-300"
                      }`}
                    >
                      <option value="">Sélectionner une région</option>
                      {MOROCCAN_REGIONS.map((r) => (
                        <option key={r} value={r}>
                          {r}
                        </option>
                      ))}
                    </select>
                    {formErrors.region && (
                      <p className="text-red-600 text-sm mt-1">
                        {formErrors.region}
                      </p>
                    )}
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      Ville <span className="text-red-500">*</span>
                    </label>
                    <input
                      type="text"
                      name="ville"
                      value={formData.ville}
                      onChange={handleInputChange}
                      className={`w-full px-4 py-2 border rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 ${
                        formErrors.ville ? "border-red-500" : "border-gray-300"
                      }`}
                      placeholder="Casablanca"
                    />
                    {formErrors.ville && (
                      <p className="text-red-600 text-sm mt-1">
                        {formErrors.ville}
                      </p>
                    )}
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      Adresse <span className="text-red-500">*</span>
                    </label>
                    <input
                      type="text"
                      name="adresse"
                      value={formData.adresse}
                      onChange={handleInputChange}
                      className={`w-full px-4 py-2 border rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 ${
                        formErrors.adresse ? "border-red-500" : "border-gray-300"
                      }`}
                      placeholder="Numéro, rue, avenue..."
                    />
                    {formErrors.adresse && (
                      <p className="text-red-600 text-sm mt-1">
                        {formErrors.adresse}
                      </p>
                    )}
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      Remarque / Instructions spéciales
                    </label>
                    <textarea
                      name="remarque"
                      value={formData.remarque}
                      onChange={handleInputChange}
                      className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                      placeholder="Ex: Livrer entre 14h et 16h, sonnez fort..."
                      rows={3}
                    />
                  </div>
                </div>

                <Button
                  type="submit"
                  size="lg"
                  className="w-full bg-blue-600 hover:bg-blue-700 text-white gap-2"
                >
                  <Lock className="h-5 w-5" />
                  Finaliser la commande
                </Button>
              </form>
            </Card>
          </div>

          {/* Order Summary */}
          <div className="lg:col-span-1">
            <Card className="p-6 sticky top-4 bg-gradient-to-br from-gray-50 to-blue-50">
              <h2 className="text-xl font-bold text-gray-900 mb-4">
                Résumé de la commande
              </h2>

              <div className="space-y-3 mb-6 pb-6 border-b-2">
                {items.map((item) => (
                  <div key={item.id} className="flex justify-between text-sm">
                    <span className="text-gray-700">
                      {item.productName} <br />
                      <span className="text-xs text-gray-500">
                        {item.variantSize} • {item.patternName}
                      </span>
                    </span>
                    <span className="font-semibold text-gray-900">
                      {(item.price * item.quantity).toFixed(2)} MAD
                    </span>
                  </div>
                ))}
              </div>

              <div className="space-y-2 mb-6">
                <div className="flex justify-between text-gray-700">
                  <span>Sous-total</span>
                  <span className="font-semibold">{totalPrice.toFixed(2)} MAD</span>
                </div>
                <div className="flex justify-between text-gray-700">
                  <span>Livraison</span>
                  <span className="font-semibold text-green-600">Gratuite</span>
                </div>
              </div>

              <div className="flex justify-between items-center pt-4 border-t-2">
                <span className="font-bold text-gray-900">Total</span>
                <span className="text-2xl font-bold text-blue-600">
                  {totalPrice.toFixed(2)} MAD
                </span>
              </div>
            </Card>
          </div>
        </div>
      </div>

      {/* Payment Method Modal */}
      <PaymentMethodModal
        isOpen={showPaymentModal}
        onClose={() => setShowPaymentModal(false)}
        onSelectMethod={handleSelectPaymentMethod}
      />
    </Layout>
  );
}
