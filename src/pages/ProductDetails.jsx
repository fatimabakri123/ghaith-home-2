
import { useEffect, useState } from "react";
import { useParams, Link, useNavigate } from "react-router-dom";
import { useLanguage } from "../context/useLanguage";
import { useBridalList } from "../context/BridalListContext";
import { useCart } from "../context/useCart";
import { supabase } from "../lib/supabase";

// GET COLOR HEX VALUE
function getColorValue(value) {
  const color = String(value || "").trim().toLowerCase();

  const colors = {
    black: "#171717",
    white: "#ffffff",
    red: "#e53935",
    blue: "#2196f3",
    navy: "#001f54",
    green: "#2e8b57",
    yellow: "#fdd835",
    orange: "#f57c00",
    pink: "#ec407a",
    purple: "#8e44ad",
    brown: "#795548",
    beige: "#d8c3a5",
    grey: "#9e9e9e",
    gray: "#9e9e9e",
    silver: "#c0c0c0",
    gold: "#d4af37",
    cream: "#fffdd0",
    burgundy: "#800020",
    maroon: "#800000",
    charcoal: "#36454f",
    olive: "#808000",
    turquoise: "#40e0d0",
    teal: "#008080",
    coral: "#ff7f50",
    ivory: "#fffff0",
    lavender: "#e6e6fa",
    mint: "#98ff98",
    copper: "#b87333",
    rose: "#f4c2c2",
    bronze: "#cd7f32",
  };

  // Also support custom HEX values such as #ff0000.
  if (/^#[0-9a-f]{3}([0-9a-f]{3})?$/i.test(color)) {
    return color;
  }

  return colors[color] || null;
}

function ProductDetails() {
  const { id } = useParams();
  const navigate = useNavigate();

  const { language } = useLanguage();
  const { addToList } = useBridalList();
  const { addToCart } = useCart();

  const isEnglish = language === "en";

  const [product, setProduct] = useState(null);
  const [images, setImages] = useState([]);
  const [currentImage, setCurrentImage] = useState(0);

  const [attributes, setAttributes] = useState([]);
  const [variants, setVariants] = useState([]);
  const [selectedValues, setSelectedValues] = useState({});

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [cartMessage, setCartMessage] = useState("");

  // FETCH PRODUCT, IMAGES, ATTRIBUTES AND VARIANTS
  useEffect(() => {
    let cancelled = false;

    async function fetchProduct() {
      setLoading(true);
      setError("");
      setSelectedValues({});
      setAttributes([]);
      setVariants([]);

      try {
        const {
          data: productData,
          error: productError,
        } = await supabase
          .from("products")
          .select(`
            id,
            name_en,
            name_ar,
            description_en,
            description_ar,
            price,
            image_url,
            available,
            category_id,
            subcategory,
            categories (
              id,
              name_en,
              name_ar
            )
          `)
          .eq("id", id)
          .maybeSingle();

        if (productError) throw productError;

        if (!productData) {
          if (!cancelled) setProduct(null);
          return;
        }

        const [
          { data: productImages, error: imagesError },
          { data: attributeData, error: attributesError },
          { data: variantData, error: variantsError },
        ] = await Promise.all([
          supabase
            .from("product_images")
            .select("id, image_url")
            .eq("product_id", productData.id)
            .order("id", { ascending: true }),

          supabase
            .from("product_attributes")
            .select("id, name_en, name_ar, sort_order")
            .eq("product_id", productData.id)
            .order("sort_order", { ascending: true }),

          supabase
            .from("product_variants")
            .select("id, product_id, price, stock, sku, is_active")
            .eq("product_id", productData.id)
            .eq("is_active", true),
        ]);

        if (imagesError) throw imagesError;
        if (attributesError) throw attributesError;
        if (variantsError) throw variantsError;

        const safeAttributes = attributeData || [];
        const safeVariants = variantData || [];

        let mappedAttributes = [];
        let mappedVariants = safeVariants.map((variant) => ({
          ...variant,
          selections: [],
        }));

        // FETCH ATTRIBUTE VALUES AND VARIANT MAPPINGS
        if (safeAttributes.length > 0) {
          const attributeIds = safeAttributes.map(
            (attribute) => attribute.id
          );

          const [
            { data: valueData, error: valuesError },
            { data: mappingData, error: mappingsError },
          ] = await Promise.all([
            supabase
              .from("product_attribute_values")
              .select(
                "id, attribute_id, value_en, value_ar, sort_order"
              )
              .in("attribute_id", attributeIds)
              .order("sort_order", { ascending: true }),

            supabase
              .from("product_variant_values")
              .select(
                "variant_id, attribute_id, attribute_value_id"
              )
              .eq("product_id", productData.id),
          ]);

          if (valuesError) throw valuesError;
          if (mappingsError) throw mappingsError;

          mappedAttributes = safeAttributes.map((attribute) => ({
            ...attribute,
            values: (valueData || []).filter(
              (value) => value.attribute_id === attribute.id
            ),
          }));

          mappedVariants = safeVariants.map((variant) => ({
            ...variant,
            selections: (mappingData || [])
              .filter((mapping) => mapping.variant_id === variant.id)
              .map((mapping) => ({
                attribute_id: mapping.attribute_id,
                value_id: mapping.attribute_value_id,
              })),
          }));
        }

        const allImages = [];

        if (productData.image_url) {
          allImages.push({
            id: "main",
            image_url: productData.image_url,
          });
        }

        (productImages || []).forEach((image) => {
          if (image.image_url !== productData.image_url) {
            allImages.push(image);
          }
        });

        if (!cancelled) {
          setProduct(productData);
          setImages(allImages);
          setCurrentImage(0);
          setAttributes(mappedAttributes);
          setVariants(mappedVariants);
        }
      } catch (err) {
        console.error("Product details error:", err);

        if (!cancelled) {
          setError(err.message || "Could not load product.");
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    }

    fetchProduct();

    return () => {
      cancelled = true;
    };
  }, [id]);

  // AVAILABLE VARIANTS
  const availableVariants = variants.filter(
    (variant) =>
      variant.is_active &&
      Number(variant.stock) > 0
  );

  const hasVariants = attributes.length > 0;

  const canPurchase =
    product?.available &&
    (hasVariants
      ? availableVariants.length > 0
      : true);

  // CHECK IF A VARIANT MATCHES SELECTED VALUES
  function matchesSelection(variant, selection) {
    return Object.entries(selection).every(
      ([attributeId, valueId]) =>
        variant.selections.some(
          (item) =>
            String(item.attribute_id) === String(attributeId) &&
            String(item.value_id) === String(valueId)
        )
    );
  }

  // GET AVAILABLE VALUES FOR EACH ATTRIBUTE
  function getAvailableValues(attribute) {
    const otherSelections = { ...selectedValues };
    delete otherSelections[attribute.id];

    const possibleVariants = availableVariants.filter(
      (variant) =>
        matchesSelection(variant, otherSelections)
    );

    return attribute.values.filter((value) =>
      possibleVariants.some((variant) =>
        variant.selections.some(
          (item) =>
            String(item.attribute_id) === String(attribute.id) &&
            String(item.value_id) === String(value.id)
        )
      )
    );
  }

  // CHECK IF ATTRIBUTE IS COLOR
  function isColorAttribute(attribute) {
    const englishName = String(attribute.name_en || "")
      .trim()
      .toLowerCase();

    const arabicName = String(attribute.name_ar || "")
      .trim()
      .toLowerCase();

    return [
      "color",
      "colour",
      "اللون",
      "لون",
    ].includes(englishName) ||
      [
        "color",
        "colour",
        "اللون",
        "لون",
      ].includes(arabicName);
  }

  // SELECT ATTRIBUTE VALUE
  function handleSelectValue(attribute, value) {
    const nextSelection = {
      ...selectedValues,
      [attribute.id]: value.id,
    };

    // Keep only selections that still lead to an available variant.
    let possibleVariants = availableVariants;

    const cleanedSelection = {};

    for (const currentAttribute of attributes) {
      const selectedValue = nextSelection[currentAttribute.id];

      if (selectedValue === undefined) continue;

      const matchingVariants = possibleVariants.filter(
        (variant) =>
          variant.selections.some(
            (item) =>
              String(item.attribute_id) ===
                String(currentAttribute.id) &&
              String(item.value_id) === String(selectedValue)
          )
      );

      if (matchingVariants.length > 0) {
        cleanedSelection[currentAttribute.id] = selectedValue;
        possibleVariants = matchingVariants;
      }
    }

    setSelectedValues(cleanedSelection);
    setCartMessage("");
  }

  // FIND SELECTED VARIANT
  const isSelectionComplete =
    hasVariants &&
    attributes.every(
      (attribute) =>
        selectedValues[attribute.id] !== undefined
    );

  const selectedVariant = isSelectionComplete
    ? availableVariants.find(
        (variant) =>
          variant.selections.length === attributes.length &&
          matchesSelection(variant, selectedValues)
      ) || null
    : null;

  // SELECTED OPTIONS SNAPSHOT
  const selectedOptions = selectedVariant
    ? attributes.map((attribute) => {
        const value = attribute.values.find(
          (item) =>
            String(item.id) ===
            String(selectedValues[attribute.id])
        );

        return {
          attribute_id: attribute.id,
          attribute_name_en: attribute.name_en,
          attribute_name_ar: attribute.name_ar,
          value_en: value?.value_en || "",
          value_ar: value?.value_ar || "",
        };
      })
    : [];

  // IMAGE NAVIGATION
  function nextImage() {
    if (images.length <= 1) return;

    setCurrentImage((previous) =>
      previous === images.length - 1 ? 0 : previous + 1
    );
  }

  function previousImage() {
    if (images.length <= 1) return;

    setCurrentImage((previous) =>
      previous === 0 ? images.length - 1 : previous - 1
    );
  }

  // KEYBOARD NAVIGATION
  useEffect(() => {
    function handleKeyboard(e) {
      if (e.key === "ArrowRight") nextImage();
      if (e.key === "ArrowLeft") previousImage();
    }

    window.addEventListener("keydown", handleKeyboard);

    return () => {
      window.removeEventListener("keydown", handleKeyboard);
    };
  }, [images.length]);

  // ADD TO BRIDAL LIST
  function handleAddToBridalList() {
    if (!product || !canPurchase) return;

    addToList(product);
  }

  // ADD TO CART
  function handleAddToCart() {
    if (!product || !canPurchase) return;

    if (hasVariants && !selectedVariant) {
      setCartMessage(
        isEnglish
          ? "Please select all product options."
          : "يرجى اختيار جميع خيارات المنتج."
      );
      return;
    }

    addToCart(
      product,
      selectedVariant
        ? {
            ...selectedVariant,
            options: selectedOptions,
          }
        : null
    );

    setCartMessage(
      isEnglish
        ? "Product added to cart successfully!"
        : "تمت إضافة المنتج إلى السلة بنجاح!"
    );

    setTimeout(() => setCartMessage(""), 3000);
  }

  // BUY NOW - DIRECT CHECKOUT
  function handleBuyNow() {
    if (!product || !canPurchase) return;

    if (hasVariants && !selectedVariant) {
      setCartMessage(
        isEnglish
          ? "Please select all product options."
          : "يرجى اختيار جميع خيارات المنتج."
      );
      return;
    }

    const buyNowItem = {
      ...product,
      quantity: 1,
      variant_id: selectedVariant?.id ?? null,
      selectedVariant: selectedVariant
        ? {
            ...selectedVariant,
            options: selectedOptions,
          }
        : null,
    };

    navigate("/checkout", {
      state: {
        buyNowItem,
      },
    });
  }

  // LOADING
  if (loading) {
    return (
      <main className="product-details-page">
        <div className="empty-category">
          <p>
            {isEnglish
              ? "Loading product..."
              : "جاري تحميل المنتج..."}
          </p>
        </div>
      </main>
    );
  }

  // ERROR
  if (error) {
    return (
      <main className="product-details-page">
        <div className="empty-category">
          <p>{error}</p>
        </div>
      </main>
    );
  }

  // NOT FOUND
  if (!product) {
    return (
      <main className="product-details-page">
        <div className="empty-category">
          <p>
            {isEnglish
              ? "Product Not Found"
              : "المنتج غير موجود"}
          </p>
        </div>
      </main>
    );
  }

  // PRODUCT TEXT
  const name = isEnglish ? product.name_en : product.name_ar;

  const description = isEnglish
    ? product.description_en
    : product.description_ar;

  const categoryName = isEnglish
    ? product.categories?.name_en
    : product.categories?.name_ar;

  // PRICE
  const displayedPrice = selectedVariant
    ? Number(selectedVariant.price)
    : hasVariants && variants.length > 0
      ? Math.min(...variants.map((variant) => Number(variant.price)))
      : Number(product.price || 0);

  const formattedPrice = new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: "USD",
    minimumFractionDigits: 2,
  }).format(displayedPrice);

  // PAGE
  return (
    <main className="product-details-page">
      {/* BACK */}
      <div className="product-details-back">
        <Link to={`/category/${product.category_id}`}>
          ←{" "}
          {isEnglish ? "Back to Category" : "العودة إلى القسم"}
        </Link>
      </div>

      <div className="product-details-container">

        {/* IMAGE GALLERY */}
        <div className="product-gallery">
          <div className="product-main-image">
            {images.length > 0 ? (
              <img
                src={images[currentImage]?.image_url}
                alt={name}
              />
            ) : (
              <div className="no-product-image">
                {isEnglish ? "No Image" : "لا توجد صورة"}
              </div>
            )}

            {images.length > 1 && (
              <>
                <button
                  type="button"
                  className="gallery-arrow gallery-arrow-left"
                  onClick={previousImage}
                  aria-label={
                    isEnglish ? "Previous image" : "الصورة السابقة"
                  }
                >
                  ‹
                </button>

                <button
                  type="button"
                  className="gallery-arrow gallery-arrow-right"
                  onClick={nextImage}
                  aria-label={
                    isEnglish ? "Next image" : "الصورة التالية"
                  }
                >
                  ›
                </button>

                <div className="image-counter">
                  {currentImage + 1} / {images.length}
                </div>
              </>
            )}
          </div>

          {images.length > 1 && (
            <div className="product-thumbnails">
              {images.map((image, index) => (
                <button
                  type="button"
                  key={image.id}
                  className={`product-thumbnail ${
                    currentImage === index ? "active" : ""
                  }`}
                  onClick={() => setCurrentImage(index)}
                >
                  <img
                    src={image.image_url}
                    alt={`${name} ${index + 1}`}
                  />
                </button>
              ))}
            </div>
          )}
        </div>

        {/* PRODUCT INFORMATION */}
        <div className="product-details-info">

          <p className="product-details-category">
            {categoryName ||
              (isEnglish ? "Uncategorized" : "بدون قسم")}
          </p>

          {/* BRIDAL LIST HEART */}
          <button
            type="button"
            className="bridal-heart-button"
            onClick={handleAddToBridalList}
            disabled={!canPurchase}
            aria-label={
              isEnglish
                ? "Add to Bridal List"
                : "إضافة إلى قائمة العروس"
            }
            title={
              isEnglish
                ? "Add to Bridal List"
                : "إضافة إلى قائمة العروس"
            }
          >
            <span>♡</span>
          </button>

          <h1>{name}</h1>

          {description && (
            <p className="product-details-description">
              {description}
            </p>
          )}

          {/* PRICE */}
          <p className="product-details-price">
            {hasVariants && !selectedVariant
              ? `${isEnglish ? "From" : "ابتداءً من"} ${formattedPrice}`
              : formattedPrice}
          </p>

          {/* AVAILABILITY - DIRECTLY UNDER PRICE */}
          <div className="product-details-stock">
            {canPurchase ? (
              <span className="stock-available">
                ✓ {isEnglish ? "Available" : "متوفر"}
              </span>
            ) : (
              <span className="stock-unavailable">
                ✕ {isEnglish ? "Out of Stock" : "غير متوفر"}
              </span>
            )}
          </div>

          {/* DYNAMIC ATTRIBUTES */}
          {hasVariants && (
            <div className="product-variant-options">
              {attributes.map((attribute) => {
                const availableValues =
                  getAvailableValues(attribute);

                const colorAttribute =
                  isColorAttribute(attribute);

                return (
                  <div
                    className="product-variant-group"
                    key={attribute.id}
                  >
                    <h3>
                      {isEnglish
                        ? attribute.name_en
                        : attribute.name_ar}
                    </h3>

                    <div className="product-variant-values">
                      {attribute.values.map((value) => {
                        const isAvailable =
                          availableValues.some(
                            (item) => item.id === value.id
                          );

                        const isSelected =
                          String(selectedValues[attribute.id]) ===
                          String(value.id);

                        const valueName = isEnglish
                          ? value.value_en
                          : value.value_ar;

                        const colorValue = colorAttribute
                          ? getColorValue(value.value_en)
                          : null;

                        return (
                          <button
                            type="button"
                            key={value.id}
                            className={`variant-option ${
                              isSelected ? "selected" : ""
                            } ${
                              !isAvailable ? "unavailable" : ""
                            } ${
                              colorValue ? "variant-color-option" : ""
                            }`}
                            disabled={!isAvailable}
                            onClick={() =>
                              handleSelectValue(attribute, value)
                            }
                          >
                            {colorValue && (
                              <span
                                className="variant-color-circle"
                                style={{
                                  backgroundColor: colorValue,
                                }}
                                aria-hidden="true"
                              />
                            )}

                            <span>{valueName}</span>
                          </button>
                        );
                      })}
                    </div>
                  </div>
                );
              })}

              {selectedVariant && (
                <p className="variant-stock-message">
                  ✓{" "}
                  {isEnglish
                    ? `${selectedVariant.stock} available in stock`
                    : `${selectedVariant.stock} قطعة متوفرة`}
                </p>
              )}

              {!selectedVariant && canPurchase && (
                <p className="variant-selection-hint">
                  {isEnglish
                    ? "Please select all options to see the final price."
                    : "يرجى اختيار جميع الخيارات لمعرفة السعر النهائي."}
                </p>
              )}
            </div>
          )}

          {/* ADD TO CART */}
          <button
            type="button"
            className="add-to-cart"
            onClick={handleAddToCart}
            disabled={
              !canPurchase ||
              (hasVariants && !selectedVariant)
            }
          >
            <span className="add-icon">🛒</span>

            <span>
              {isEnglish ? "Add to Cart" : "إضافة إلى السلة"}
            </span>
          </button>

          {/* BUY NOW */}
          <button
            type="button"
            className="buy-now-button"
            onClick={handleBuyNow}
            disabled={
              !canPurchase ||
              (hasVariants && !selectedVariant)
            }
          >
            {isEnglish ? "Buy Now" : "اشتري الآن"}
          </button>

          {cartMessage && (
            <p className="cart-success-message">
              {cartMessage}
            </p>
          )}

        </div>
      </div>
    </main>
  );
}

export default ProductDetails;
