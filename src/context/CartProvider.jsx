
import { useEffect, useState } from "react";
import { CartContext } from "./CartContext";
import { supabase } from "../lib/supabase";

// Give every cart line a unique identity.
function createCartItemId(productId, variantId = null) {
  return `${productId}::${variantId ?? "default"}`;
}

// Support old cart items saved before variants were introduced.
function normalizeCartItem(item) {
  const variantId = item.variant_id ?? null;

  return {
    ...item,
    variant_id: variantId,
    variant_options: item.variant_options || [],
    variant_sku: item.variant_sku || null,
    variant_unavailable: item.variant_unavailable || false,
    cartItemId:
      item.cartItemId ||
      createCartItemId(item.id, variantId),
    quantity: Math.max(1, Number(item.quantity) || 1),
  };
}

function isSameCartItem(item, identifier, items) {
  if (item.cartItemId === identifier) return true;

  // Backward compatibility for old components passing product ID.
  const matchingProductItems = items.filter(
    (cartItem) => String(cartItem.id) === String(identifier)
  );

  return (
    matchingProductItems.length === 1 &&
    String(item.id) === String(identifier)
  );
}

export function CartProvider({ children }) {
  const [cartItems, setCartItems] = useState(() => {
    try {
      const savedCart = localStorage.getItem("ghaith-home-cart");

      if (!savedCart) return [];

      const parsedCart = JSON.parse(savedCart);

      return Array.isArray(parsedCart)
        ? parsedCart.map(normalizeCartItem)
        : [];
    } catch (error) {
      console.error("Could not load cart:", error);
      return [];
    }
  });

  // SAVE CART IN LOCAL STORAGE
  useEffect(() => {
    localStorage.setItem(
      "ghaith-home-cart",
      JSON.stringify(cartItems)
    );
  }, [cartItems]);

  // IDS USED TO REFRESH PRICES AND STOCK
  const legacyProductIds = [
    ...new Set(
      cartItems
        .filter((item) => !item.variant_id)
        .map((item) => String(item.id))
    ),
  ].join(",");

  const variantIds = [
    ...new Set(
      cartItems
        .filter((item) => item.variant_id)
        .map((item) => String(item.variant_id))
    ),
  ].join(",");

  // REFRESH PRICES AND STOCK FROM SUPABASE
  useEffect(() => {
    if (!legacyProductIds && !variantIds) return;

    let cancelled = false;

    async function refreshCartData() {
      try {
        const requests = [];

        if (legacyProductIds) {
          requests.push(
            supabase
              .from("products")
              .select("id, price")
              .in("id", legacyProductIds.split(","))
          );
        }

        if (variantIds) {
          requests.push(
            supabase
              .from("product_variants")
              .select("id, price, stock, sku, is_active")
              .in("id", variantIds.split(","))
          );
        }

        const results = await Promise.all(requests);

        if (cancelled) return;

        let resultIndex = 0;
        let latestProductPrices = new Map();
        let latestVariantData = new Map();

        if (legacyProductIds) {
          const result = results[resultIndex++];

          if (result.error) throw result.error;

          latestProductPrices = new Map(
            (result.data || []).map((product) => [
              String(product.id),
              Number(product.price ?? 0),
            ])
          );
        }

        if (variantIds) {
          const result = results[resultIndex++];

          if (result.error) throw result.error;

          latestVariantData = new Map(
            (result.data || []).map((variant) => [
              String(variant.id),
              {
                price: Number(variant.price ?? 0),
                stock:
                  variant.is_active &&
                  Number(variant.stock ?? 0) > 0
                    ? Number(variant.stock)
                    : 0,
                sku: variant.sku || null,
                unavailable:
                  !variant.is_active ||
                  Number(variant.stock ?? 0) <= 0,
              },
            ])
          );
        }

        setCartItems((previousItems) => {
          let changed = false;

          const updatedItems = previousItems.map((item) => {
            // REFRESH VARIANT DATA
            if (item.variant_id) {
              const latestVariant = latestVariantData.get(
                String(item.variant_id)
              );

              // Variant was deleted or is no longer accessible.
              if (!latestVariant) {
                if (
                  Number(item.stock) === 0 &&
                  item.variant_unavailable === true
                ) {
                  return item;
                }

                changed = true;

                return {
                  ...item,
                  stock: 0,
                  variant_unavailable: true,
                };
              }

              const needsUpdate =
                Number(item.price) !== latestVariant.price ||
                Number(item.stock) !== latestVariant.stock ||
                (item.variant_sku || null) !== latestVariant.sku ||
                Boolean(item.variant_unavailable) !==
                  latestVariant.unavailable;

              if (!needsUpdate) return item;

              changed = true;

              return {
                ...item,
                price: latestVariant.price,
                stock: latestVariant.stock,
                variant_sku: latestVariant.sku,
                variant_unavailable: latestVariant.unavailable,
              };
            }

            // REFRESH LEGACY PRODUCT PRICE
            const latestPrice = latestProductPrices.get(
              String(item.id)
            );

            if (
              latestPrice === undefined ||
              Number(item.price) === latestPrice
            ) {
              return item;
            }

            changed = true;

            return {
              ...item,
              price: latestPrice,
            };
          });

          return changed ? updatedItems : previousItems;
        });
      } catch (error) {
        console.error("Could not refresh cart data:", error);
      }
    }

    refreshCartData();

    return () => {
      cancelled = true;
    };
  }, [legacyProductIds, variantIds]);

  // ADD PRODUCT OR VARIANT TO CART
  function addToCart(product, selectedVariant = null) {
    if (!product || !product.available) return;

    if (
      selectedVariant &&
      (!selectedVariant.is_active ||
        Number(selectedVariant.stock) <= 0)
    ) {
      return;
    }

    const variantId = selectedVariant?.id ?? null;

    const cartItemId = createCartItemId(
      product.id,
      variantId
    );

    const itemPrice = selectedVariant
      ? Number(selectedVariant.price)
      : Number(product.price ?? 0);

    const itemStock = selectedVariant
      ? Number(selectedVariant.stock)
      : null;

    const newItem = {
      cartItemId,
      id: product.id,
      name_en: product.name_en,
      name_ar: product.name_ar,
      price: itemPrice,
      image_url: product.image_url,
      quantity: 1,

      variant_id: variantId,
      variant_options: selectedVariant?.options || [],
      variant_sku: selectedVariant?.sku || null,
      stock: itemStock,
      variant_unavailable: false,
    };

    setCartItems((previousItems) => {
      const existingItem = previousItems.find(
        (item) => item.cartItemId === cartItemId
      );

      if (existingItem) {
        if (
          selectedVariant &&
          existingItem.quantity >= itemStock
        ) {
          return previousItems;
        }

        return previousItems.map((item) =>
          item.cartItemId === cartItemId
            ? {
                ...item,
                name_en: product.name_en,
                name_ar: product.name_ar,
                price: itemPrice,
                image_url: product.image_url,
                quantity: item.quantity + 1,
                stock: itemStock,
                variant_options: newItem.variant_options,
                variant_sku: newItem.variant_sku,
                variant_unavailable: false,
              }
            : item
        );
      }

      return [...previousItems, newItem];
    });
  }

  // UPDATE QUANTITY
  function updateQuantity(identifier, quantity) {
    const newQuantity = Number(quantity);

    if (!Number.isInteger(newQuantity) || newQuantity < 1) {
      return;
    }

    setCartItems((previousItems) =>
      previousItems.map((item) => {
        if (!isSameCartItem(item, identifier, previousItems)) {
          return item;
        }

        const safeQuantity =
          item.stock !== null && item.stock !== undefined
            ? Math.min(newQuantity, Number(item.stock))
            : newQuantity;

        return {
          ...item,
          quantity: Math.max(1, safeQuantity),
        };
      })
    );
  }

  // INCREASE QUANTITY
  function increaseQuantity(identifier) {
    setCartItems((previousItems) =>
      previousItems.map((item) => {
        if (!isSameCartItem(item, identifier, previousItems)) {
          return item;
        }

        if (
          item.stock !== null &&
          item.stock !== undefined &&
          item.quantity >= Number(item.stock)
        ) {
          return item;
        }

        return {
          ...item,
          quantity: item.quantity + 1,
        };
      })
    );
  }

  // DECREASE QUANTITY
  function decreaseQuantity(identifier) {
    setCartItems((previousItems) =>
      previousItems.map((item) =>
        isSameCartItem(item, identifier, previousItems)
          ? {
              ...item,
              quantity: Math.max(1, item.quantity - 1),
            }
          : item
      )
    );
  }

  // REMOVE CART ITEM
  function removeFromCart(identifier) {
    setCartItems((previousItems) =>
      previousItems.filter(
        (item) =>
          !isSameCartItem(item, identifier, previousItems)
      )
    );
  }

  // CLEAR CART
  function clearCart() {
    setCartItems([]);
  }

  // TOTAL NUMBER OF ITEMS
  const cartCount = cartItems.reduce(
    (total, item) => total + Number(item.quantity || 0),
    0
  );

  // TOTAL PRICE
  const cartTotal = cartItems.reduce(
    (total, item) =>
      total +
      Number(item.price ?? 0) * Number(item.quantity || 0),
    0
  );

  return (
    <CartContext.Provider
      value={{
        cart: cartItems,
        cartItems,
        cartCount,
        cartTotal,
        addToCart,
        updateQuantity,
        increaseQuantity,
        decreaseQuantity,
        removeFromCart,
        clearCart,
      }}
    >
      {children}
    </CartContext.Provider>
  );
}
