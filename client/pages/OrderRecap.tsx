/**
 * Order Recap Page
 * Shows order summary before final confirmation
 * Route: /order-recap
 */

import { useEffect, useState } from "react";
import { useNavigate, useLocation } from "react-router-dom";
import { AlertCircle, CheckCircle, Truck, Calendar, CreditCard } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { toast } from "sonner";

import Layout from "@/components/Layout";
import PayPalButton from "@/components/PayPalButton";
import { useCart } from "@/context/CartContext";
import { useAuth } from "@/context/AuthContext";
import { calculateCartTotal } from "@/services/cartCalculationService";

interface OrderState {
  formData: {
    customerName: string;
    customerEmail: string;
    customerPhone: string;
    region: string;
    ville: string;
    adresse: string;
    remarque?: string;
  };
  paymentMethod: string;
  items: any[];
  totalPrice: number;
}

export default function OrderRecap() {
  const navigate = useNavigate();
  const location = useLocation();
  const { user, userProfile } = useAuth();
  const { clearCart } = useCart();

  const [orderState, setOrderState] = useState<OrderState | null>(null);
  const [deliveryDate, setDeliveryDate] = useState<string>("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [cartCalculation, setCartCalculation] = useState<any>(null);
  const [calculationLoading, setCalculationLoading] = useState(true);

  useEffect(() => {
    const state = location.state as OrderState;
    if (!state || !state.formData) {
      navigate("/order");
      return;
    }

    setOrderState(state);

    // Calculate delivery date (48-72 hours from now)
    const today = new Date();
    const deliveryStart = new Date(today.getTime() + 48 * 60 * 60 * 1000);
    const deliveryEnd = new Date(today.getTime() + 72 * 60 * 60 * 1000);

    const formatDate = (d: Date) => d.toLocaleDateString("fr-FR");
    setDeliveryDate(`${formatDate(deliveryStart)} - ${formatDate(deliveryEnd)}`);

    // Calculate cart total with delivery fees
    const loadCartCalculation = async () => {
      try {
        setCalculationLoading(true);
        const calc = await calculateCartTotal(state.totalPrice, state.formData.ville);
        setCartCalculation(calc);
        console.log("📊 Cart calculation loaded:", calc);
      } catch (error) {
        console.error("❌ Cart calculation error:", error);
        // Fallback: use subtotal as total
        setCartCalculation({
          subtotal: state.totalPrice,
          smallOrderFee: 0,
          deliveryFee: 0,
          total: state.totalPrice,
          explanation: "Erreur calcul frais",
        });
      } finally {
        setCalculationLoading(false);
      }
    };

    loadCartCalculation();
  }, [location, navigate]);

  if (!orderState) {
    return (
      <Layout>
        <div className="container mx-auto px-4 py-12">
          <Card className="p-12 text-center bg-gray-50">
            <AlertCircle className="w-16 h-16 text-gray-400 mx-auto mb-6 opacity-50" />
            <h2 className="text-2xl font-bold text-gray-900 mb-3">
              Chargement...
            </h2>
          </Card>
        </div>
      </Layout>
    );
  }

  const getPaymentMethodLabel = (method: string) => {
    const methods: Record<string, string> = {
      agency: "Paiement par agence",
      paypal: "PayPal",
      delivery: "À la livraison",
    };
    return methods[method] || method;
  };

  const getPaymentMethodIcon = (method: string) => {
    const icons: Record<string, JSX.Element> = {
      agency: <span className="text-2xl">🏢</span>,
      paypal: <span className="text-2xl">💳</span>,
      delivery: <span className="text-2xl">🚚</span>,
    };
    return icons[method] || null;
  };

  const handleConfirmOrder = async () => {
    if (orderState.paymentMethod === "paypal") {
      // PayPal will handle submission
      return;
    }

    if (orderState.paymentMethod === "delivery") {
      await createOrder();
    }
  };

  const createOrder = async () => {
    try {
      setIsSubmitting(true);

      // Utiliser le total calculé avec frais
      const finalTotal = cartCalculation?.total || orderState.totalPrice;

      const payload = {
        userId: user?.id || userProfile?.id,
        items: orderState.items.map((item: any) => {
          // Assurer que productId et productName sont présents
          const mappedItem = {
            productId: item.productId || item.id,
            productName: item.productName || "Produit inconnu",
            quantity: item.quantity || 1,
            price: item.price || 0,
          };
          console.log("✓ Mapped item:", mappedItem);
          return mappedItem;
        }),
        total: finalTotal,
        customerName: orderState.formData.customerName,
        customerEmail: orderState.formData.customerEmail,
        customerPhone: orderState.formData.customerPhone,
        region: orderState.formData.region,
        ville: orderState.formData.ville,
        adresse: orderState.formData.adresse,
        remarque: orderState.formData.remarque || "",
        paymentMethod: orderState.paymentMethod,
        paypalOrderId: null,
        // Ajouter le détail des frais pour le serveur
        smallOrderFee: cartCalculation?.smallOrderFee || 0,
        deliveryFee: cartCalculation?.deliveryFee || 0,
      };

      console.log("📤 Sending order payload:", JSON.stringify(payload, null, 2));

      const orderResponse = await fetch("/api/orders", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify(payload),
      });

      if (!orderResponse.ok) {
        const errorData = await orderResponse.json();
        console.error("❌ Order creation failed:", JSON.stringify(errorData, null, 2));
        const errorMsg = errorData.error || "Erreur lors de la création de la commande";
        toast.error(errorMsg);
        return;
      }

      const orderResult = await orderResponse.json();
      const createdOrderId = orderResult.orderId;

      if (!createdOrderId) {
        console.error("❌ No order ID returned");
        toast.error("Erreur: Commande sans ID");
        return;
      }

      clearCart();
      toast.success("✅ Commande créée avec succès!");

      setTimeout(() => {
        navigate(`/order-confirmation/${createdOrderId}`);
      }, 2000);
    } catch (err) {
      console.error("❌ Error creating order:", err);
      toast.error("Erreur lors de la création de la commande");
    } finally {
      setIsSubmitting(false);
    }
  };

  const handlePaymentSuccess = async (paypalOrderId: string) => {
    try {
      setIsSubmitting(true);

      // Utiliser le total calculé avec frais
      const finalTotal = cartCalculation?.total || orderState.totalPrice;

      const payload = {
        userId: user?.id || userProfile?.id,
        items: orderState.items.map((item: any) => {
          // Assurer que productId et productName sont présents
          const mappedItem = {
            productId: item.productId || item.id,
            productName: item.productName || "Produit inconnu",
            quantity: item.quantity || 1,
            price: item.price || 0,
          };
          console.log("✓ Mapped PayPal item:", mappedItem);
          return mappedItem;
        }),
        total: finalTotal,
        customerName: orderState.formData.customerName,
        customerEmail: orderState.formData.customerEmail,
        customerPhone: orderState.formData.customerPhone,
        region: orderState.formData.region,
        ville: orderState.formData.ville,
        adresse: orderState.formData.adresse,
        remarque: orderState.formData.remarque || "",
        paymentMethod: orderState.paymentMethod,
        paypalOrderId,
        // Ajouter le détail des frais pour le serveur
        smallOrderFee: cartCalculation?.smallOrderFee || 0,
        deliveryFee: cartCalculation?.deliveryFee || 0,
      };

      console.log("💳 Sending PayPal order payload:", JSON.stringify(payload, null, 2));

      const orderResponse = await fetch("/api/orders", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify(payload),
      });

      if (!orderResponse.ok) {
        const errorData = await orderResponse.json();
        console.error("❌ Order creation failed:", JSON.stringify(errorData, null, 2));
        const errorMsg = errorData.error || "Erreur lors de la création de la commande";
        toast.error(errorMsg);
        return;
      }

      const orderResult = await orderResponse.json();
      const createdOrderId = orderResult.orderId;

      if (!createdOrderId) {
        console.error("❌ No order ID returned");
        toast.error("Erreur: Commande sans ID");
        return;
      }

      clearCart();
      toast.success("✅ Commande créée avec succès!");

      setTimeout(() => {
        navigate(`/order-confirmation/${createdOrderId}`);
      }, 2000);
    } catch (err) {
      console.error("❌ Error creating order:", err);
      toast.error("Erreur lors de la création de la commande");
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <Layout>
      <div className="container mx-auto px-4 py-8">
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          {/* Main Content */}
          <div className="lg:col-span-2 space-y-6">
            {/* Header */}
            <Card className="p-6 bg-gradient-to-r from-green-50 to-blue-50 border-green-200">
              <div className="flex items-center gap-3 mb-2">
                <CheckCircle className="h-8 w-8 text-green-600" />
                <h1 className="text-3xl font-bold text-gray-900">
                  Récapitulatif de votre commande
                </h1>
              </div>
              <p className="text-gray-600 mt-2">
                Vérifiez vos informations avant de confirmer
              </p>
            </Card>

            {/* Personal Information */}
            <Card className="p-6">
              <h2 className="text-xl font-bold text-gray-900 mb-4">
                Informations personnelles
              </h2>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <p className="text-sm text-gray-600">Nom complet</p>
                  <p className="font-semibold text-gray-900">
                    {orderState.formData.customerName}
                  </p>
                </div>
                <div>
                  <p className="text-sm text-gray-600">Email</p>
                  <p className="font-semibold text-gray-900">
                    {orderState.formData.customerEmail}
                  </p>
                </div>
                <div>
                  <p className="text-sm text-gray-600">Téléphone</p>
                  <p className="font-semibold text-gray-900">
                    {orderState.formData.customerPhone}
                  </p>
                </div>
              </div>
            </Card>

            {/* Delivery Address */}
            <Card className="p-6">
              <div className="flex items-center gap-2 mb-4">
                <Truck className="h-6 w-6 text-blue-600" />
                <h2 className="text-xl font-bold text-gray-900">
                  Adresse de livraison
                </h2>
              </div>
              <div className="space-y-2">
                <div>
                  <p className="text-sm text-gray-600">Région</p>
                  <p className="font-semibold text-gray-900">
                    {orderState.formData.region}
                  </p>
                </div>
                <div>
                  <p className="text-sm text-gray-600">Ville</p>
                  <p className="font-semibold text-gray-900">
                    {orderState.formData.ville}
                  </p>
                </div>
                <div>
                  <p className="text-sm text-gray-600">Adresse</p>
                  <p className="font-semibold text-gray-900">
                    {orderState.formData.adresse}
                  </p>
                </div>
                {orderState.formData.remarque && (
                  <div>
                    <p className="text-sm text-gray-600">Remarque</p>
                    <p className="font-semibold text-gray-900">
                      {orderState.formData.remarque}
                    </p>
                  </div>
                )}
              </div>
            </Card>

            {/* Delivery Estimate */}
            <Card className="p-6 bg-blue-50 border-blue-200">
              <div className="flex items-center gap-2 mb-3">
                <Calendar className="h-6 w-6 text-blue-600" />
                <h3 className="font-semibold text-gray-900">
                  Livraison estimée
                </h3>
              </div>
              <p className="text-lg font-bold text-blue-600">{deliveryDate}</p>
              <p className="text-sm text-gray-600 mt-2">
                Livraison par OzoneExpress
              </p>
            </Card>

            {/* Payment Method */}
            <Card className="p-6">
              <div className="flex items-center gap-2 mb-4">
                <CreditCard className="h-6 w-6 text-blue-600" />
                <h2 className="text-xl font-bold text-gray-900">
                  Mode de paiement
                </h2>
              </div>
              <div className="flex items-center gap-4 p-4 bg-gray-50 rounded-lg border border-gray-200">
                {getPaymentMethodIcon(orderState.paymentMethod)}
                <div>
                  <p className="font-semibold text-gray-900">
                    {getPaymentMethodLabel(orderState.paymentMethod)}
                  </p>
                  {orderState.paymentMethod === "delivery" && (
                    <p className="text-sm text-gray-600">
                      Paiement à la réception du colis
                    </p>
                  )}
                  {orderState.paymentMethod === "paypal" && (
                    <p className="text-sm text-gray-600">
                      Paiement sécurisé
                    </p>
                  )}
                </div>
              </div>
            </Card>

            {/* Order Items */}
            <Card className="p-6">
              <h2 className="text-xl font-bold text-gray-900 mb-4">
                Articles commandés
              </h2>
              <div className="space-y-3">
                {orderState.items.map((item: any) => (
                  <div
                    key={item.id}
                    className="flex justify-between items-start p-3 bg-gray-50 rounded-lg"
                  >
                    <div className="flex-1">
                      <p className="font-semibold text-gray-900">
                        {item.productName}
                      </p>
                      <p className="text-sm text-gray-600">
                        {item.variantSize} • {item.patternName} • Qté: {item.quantity}
                      </p>
                    </div>
                    <p className="font-bold text-gray-900">
                      {(item.price * item.quantity).toFixed(2)} MAD
                    </p>
                  </div>
                ))}
              </div>
            </Card>

            {/* Action Buttons */}
            <div className="flex gap-3">
              <Button
                variant="outline"
                onClick={() => navigate("/order")}
                className="flex-1"
              >
                Modifier la commande
              </Button>
              {orderState.paymentMethod === "delivery" && (
                <Button
                  onClick={handleConfirmOrder}
                  disabled={isSubmitting}
                  className="flex-1 bg-green-600 hover:bg-green-700 text-white"
                >
                  {isSubmitting ? "Création..." : "Confirmer la commande"}
                </Button>
              )}
            </div>

            {/* PayPal Payment */}
            {orderState.paymentMethod === "paypal" && (
              <Card className="p-6 border-blue-200">
                <h3 className="font-semibold text-gray-900 mb-4">
                  Finaliser le paiement PayPal
                </h3>
                <p className="text-sm text-gray-600 mb-4">
                  Montant à payer: <span className="font-bold text-blue-600">{(cartCalculation?.total || orderState.totalPrice).toFixed(2)} MAD</span>
                </p>
                <PayPalButton
                  amount={cartCalculation?.total || orderState.totalPrice}
                  description={`Commande - ${orderState.items.length} article(s)`}
                  onSuccess={handlePaymentSuccess}
                  onError={(error) => {
                    toast.error(`Erreur de paiement: ${error}`);
                  }}
                />
              </Card>
            )}
          </div>

          {/* Summary Sidebar */}
          <div className="lg:col-span-1">
            <Card className="p-6 sticky top-4 bg-gradient-to-br from-gray-50 to-blue-50">
              <h2 className="text-xl font-bold text-gray-900 mb-4">
                Total de la commande
              </h2>

              <div className="space-y-3 mb-6 pb-6 border-b-2">
                {orderState.items.map((item: any) => (
                  <div key={item.id} className="flex justify-between text-sm">
                    <span className="text-gray-700">
                      {item.productName} <br />
                      <span className="text-xs text-gray-500">x{item.quantity}</span>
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
                  <span className="font-semibold">
                    {cartCalculation?.subtotal?.toFixed(2) || orderState.totalPrice.toFixed(2)} MAD
                  </span>
                </div>

                {cartCalculation?.smallOrderFee > 0 && (
                  <div className="flex justify-between text-gray-700">
                    <span>Frais petite commande</span>
                    <span className="font-semibold text-orange-600">
                      +{cartCalculation.smallOrderFee.toFixed(2)} MAD
                    </span>
                  </div>
                )}

                <div className="flex justify-between text-gray-700">
                  <span>Livraison</span>
                  <span className={`font-semibold ${cartCalculation?.deliveryFee > 0 ? 'text-red-600' : 'text-green-600'}`}>
                    {cartCalculation?.deliveryFee > 0
                      ? `+${cartCalculation.deliveryFee.toFixed(2)} MAD`
                      : 'Gratuite'}
                  </span>
                </div>
              </div>

              {cartCalculation?.explanation && (
                <div className="mb-4 p-3 bg-blue-50 rounded border border-blue-200">
                  <p className="text-xs text-blue-700">{cartCalculation.explanation}</p>
                </div>
              )}

              <div className="flex justify-between items-center pt-4 border-t-2">
                <span className="font-bold text-gray-900">Total</span>
                <span className="text-2xl font-bold text-blue-600">
                  {(cartCalculation?.total || orderState.totalPrice).toFixed(2)} MAD
                </span>
              </div>
            </Card>
          </div>
        </div>
      </div>
    </Layout>
  );
}
