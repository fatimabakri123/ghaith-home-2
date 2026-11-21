
import { useCallback, useEffect, useState } from "react";
import { supabase } from "../lib/supabase";

// ==========================================
// VARIANT HELPERS
// ==========================================

function createLocalKey() {
  return `new-${Date.now()}-${Math.random().toString(36).slice(2)}`;
}

function buildCombinations(attributes) {
  if (!attributes.length) return [];

  return attributes.reduce(
    (combinations, attribute, attributeIndex) => {
      const next = [];

      combinations.forEach((combination) => {
        attribute.values.forEach((value, valueIndex) => {
          next.push([
            ...combination,
            {
              attribute_index: attributeIndex,
              value_index: valueIndex,
            },
          ]);
        });
      });

      return next;
    },
    [[]]
  );
}

function getProductVariantLabels(product) {
  if (!product.attributes?.length) return [];

  return product.attributes.map((attribute) => ({
    id: attribute.id,
    name: attribute.name_en,
    values: attribute.values.map((value) => value.value_en),
  }));
}

function getCombinationKey(attributes, combination) {
  return combination
    .map(({ attribute_index, value_index }) => {
      return (
        attributes[attribute_index]?.values[value_index]?._key ||
        `${attribute_index}-${value_index}`
      );
    })
    .join("|");
}

function syncVariantDetails(attributes, previousDetails = []) {
  const previousByKey = new Map(
    previousDetails.map((detail) => [detail._key, detail])
  );

  return buildCombinations(attributes).map((combination) => {
    const key = getCombinationKey(attributes, combination);
    const previous = previousByKey.get(key);

    return {
      id: previous?.id || null,
      _key: key,
      values: combination,
      price: previous?.price ?? "",
      stock: previous?.stock ?? "0",
      sku: previous?.sku ?? "",
    };
  });
}

// ==========================================
// COMPONENT
// ==========================================

function AdminProducts() {
  const [products, setProducts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  // EDIT MODAL
  const [showEditModal, setShowEditModal] = useState(false);
  const [editingProduct, setEditingProduct] = useState(null);
  const [saving, setSaving] = useState(false);
  const [editLoading, setEditLoading] = useState(false);

  // CURRENT IMAGE FOR EACH PRODUCT
  const [currentImages, setCurrentImages] = useState({});

  // EDIT IMAGE FILES
  const [mainImageFile, setMainImageFile] = useState(null);
  const [additionalImageFiles, setAdditionalImageFiles] = useState([]);
  const [uploadingImages, setUploadingImages] = useState(false);

  // ==========================================
  // FETCH PRODUCTS
  // IMPORTANT: This function only fetches and returns data.
  // It does NOT update React state.
  // ==========================================

  const fetchProducts = useCallback(async () => {
    const [
      { data: productsData, error: productsError },
      { data: additionalImages, error: imagesError },
      { data: attributesData, error: attributesError },
      { data: variantsData, error: variantsError },
      { data: variantValuesData, error: variantValuesError },
    ] = await Promise.all([
      supabase
        .from("products")
        .select(`
          id,
          name_en,
          name_ar,
          description_en,
          description_ar,
          image_url,
          price,
          available,
          category_id,
          subcategory,
          created_at,
          categories (
            id,
            name_en,
            name_ar
          )
        `)
        .order("created_at", { ascending: false }),

      supabase
        .from("product_images")
        .select("id, product_id, image_url")
        .order("id", { ascending: true }),

      supabase
        .from("product_attributes")
        .select("id, product_id, name_en, name_ar, sort_order")
        .order("sort_order", { ascending: true }),

      supabase
        .from("product_variants")
        .select("id, product_id, price, stock, sku, is_active")
        .order("id", { ascending: true }),

      supabase
        .from("product_variant_values")
        .select("variant_id, product_id, attribute_id, attribute_value_id"),
    ]);

    if (productsError) throw productsError;
    if (imagesError) throw imagesError;
    if (attributesError) throw attributesError;
    if (variantsError) throw variantsError;
    if (variantValuesError) throw variantValuesError;

    // FETCH ATTRIBUTE VALUES
    const attributeIds = (attributesData || []).map(
      (attribute) => attribute.id
    );

    let attributeValuesData = [];

    if (attributeIds.length > 0) {
      const { data, error: valuesError } = await supabase
        .from("product_attribute_values")
        .select("id, attribute_id, value_en, value_ar, sort_order")
        .in("attribute_id", attributeIds)
        .order("sort_order", { ascending: true });

      if (valuesError) throw valuesError;

      attributeValuesData = data || [];
    }

    const productsWithData = (productsData || []).map((product) => {
      const images = [];

      if (product.image_url) {
        images.push({
          id: `main-${product.id}`,
          image_url: product.image_url,
          isMain: true,
        });
      }

      (additionalImages || [])
        .filter(
          (image) => String(image.product_id) === String(product.id)
        )
        .forEach((image) => {
          if (
            image.image_url &&
            !images.some(
              (existing) => existing.image_url === image.image_url
            )
          ) {
            images.push({
              id: image.id,
              image_url: image.image_url,
              isMain: false,
            });
          }
        });

      const productAttributes = (attributesData || [])
        .filter(
          (attribute) =>
            String(attribute.product_id) === String(product.id)
        )
        .map((attribute) => ({
          ...attribute,
          values: (attributeValuesData || [])
            .filter(
              (value) =>
                String(value.attribute_id) === String(attribute.id)
            )
            .sort((a, b) => a.sort_order - b.sort_order),
        }));

      const productVariants = (variantsData || []).filter(
        (variant) =>
          String(variant.product_id) === String(product.id)
      );

      return {
        ...product,
        images,
        attributes: productAttributes,
        variants: productVariants,
        variantValues: variantValuesData || [],
      };
    });

    return productsWithData;
  }, []);

  // ==========================================
  // APPLY FETCHED PRODUCTS TO STATE
  // ==========================================

  function applyFetchedProducts(productsData) {
    setProducts(productsData);

    const initialImages = {};

    productsData.forEach((product) => {
      initialImages[product.id] = 0;
    });

    setCurrentImages(initialImages);
  }

  // ==========================================
  // INITIAL LOAD
  // ==========================================

  useEffect(() => {
    let ignore = false;

    async function loadProducts() {
      try {
        const productsData = await fetchProducts();

        if (!ignore) {
          applyFetchedProducts(productsData);
        }
      } catch (err) {
        console.error("Fetch products error:", err);

        if (!ignore) {
          setError(err.message || "Could not load products.");
        }
      } finally {
        if (!ignore) {
          setLoading(false);
        }
      }
    }

    loadProducts();

    return () => {
      ignore = true;
    };
  }, [fetchProducts]);

  // ==========================================
  // CHANGE PRODUCT IMAGE
  // ==========================================

  function changeProductImage(productId, imageIndex) {
    setCurrentImages((previous) => ({
      ...previous,
      [productId]: imageIndex,
    }));
  }

  function nextImage(product) {
    if (!product.images?.length) return;

    const currentIndex = currentImages[product.id] || 0;

    changeProductImage(
      product.id,
      (currentIndex + 1) % product.images.length
    );
  }

  function previousImage(product) {
    if (!product.images?.length) return;

    const currentIndex = currentImages[product.id] || 0;

    changeProductImage(
      product.id,
      currentIndex === 0
        ? product.images.length - 1
        : currentIndex - 1
    );
  }

  // ==========================================
  // OPEN EDIT MODAL
  // ==========================================

  async function handleEdit(product) {
    setError("");
    setEditLoading(true);
    setShowEditModal(true);
    setEditingProduct(null);

    setMainImageFile(null);
    setAdditionalImageFiles([]);

    try {
      // FETCH ATTRIBUTES
      const { data: attributes, error: attributesError } =
        await supabase
          .from("product_attributes")
          .select("id, name_en, name_ar, sort_order")
          .eq("product_id", product.id)
          .order("sort_order", { ascending: true });

      if (attributesError) throw attributesError;

      const attributeIds = (attributes || []).map(
        (attribute) => attribute.id
      );

      let attributeValues = [];

      if (attributeIds.length > 0) {
        const { data, error: valuesError } = await supabase
          .from("product_attribute_values")
          .select("id, attribute_id, value_en, value_ar, sort_order")
          .in("attribute_id", attributeIds)
          .order("sort_order", { ascending: true });

        if (valuesError) throw valuesError;

        attributeValues = data || [];
      }

      // FETCH VARIANTS
      const { data: variants, error: variantsError } =
        await supabase
          .from("product_variants")
          .select("id, product_id, price, stock, sku, is_active")
          .eq("product_id", product.id)
          .eq("is_active", true)
          .order("id", { ascending: true });

      if (variantsError) throw variantsError;

      const variantIds = (variants || []).map(
        (variant) => variant.id
      );

      let variantMappings = [];

      if (variantIds.length > 0) {
        const { data, error: mappingsError } = await supabase
          .from("product_variant_values")
          .select("variant_id, attribute_id, attribute_value_id")
          .in("variant_id", variantIds);

        if (mappingsError) throw mappingsError;

        variantMappings = data || [];
      }

      // PREPARE ATTRIBUTES FOR EDITING
      const preparedAttributes = (attributes || []).map(
        (attribute) => ({
          id: attribute.id,
          name_en: attribute.name_en || "",
          name_ar: attribute.name_ar || "",
          values: attributeValues
            .filter(
              (value) =>
                String(value.attribute_id) === String(attribute.id)
            )
            .sort((a, b) => a.sort_order - b.sort_order)
            .map((value) => ({
              id: value.id,
              _key: `value-${value.id}`,
              value_en: value.value_en || "",
              value_ar: value.value_ar || "",
            })),
        })
      );

      // PREPARE VARIANT DETAILS
      const preparedVariantDetails = [];

      (variants || []).forEach((variant) => {
        const mappings = variantMappings.filter(
          (mapping) =>
            String(mapping.variant_id) === String(variant.id)
        );

        const combination = [];

        preparedAttributes.forEach((attribute, attributeIndex) => {
          const mapping = mappings.find(
            (item) =>
              String(item.attribute_id) === String(attribute.id)
          );

          if (!mapping) return;

          const valueIndex = attribute.values.findIndex(
            (value) =>
              String(value.id) ===
              String(mapping.attribute_value_id)
          );

          if (valueIndex === -1) return;

          combination.push({
            attribute_index: attributeIndex,
            value_index: valueIndex,
          });
        });

        if (combination.length !== preparedAttributes.length) {
          console.warn(
            "Skipping variant with incomplete attribute mappings:",
            variant.id
          );
          return;
        }

        preparedVariantDetails.push({
          id: variant.id,
          _key: getCombinationKey(preparedAttributes, combination),
          values: combination,
          price: String(variant.price ?? ""),
          stock: String(variant.stock ?? 0),
          sku: variant.sku || "",
        });
      });

      const finalVariantDetails = syncVariantDetails(
        preparedAttributes,
        preparedVariantDetails
      );

      setEditingProduct({
        id: product.id,
        name_en: product.name_en || "",
        name_ar: product.name_ar || "",
        description_en: product.description_en || "",
        description_ar: product.description_ar || "",
        image_url: product.image_url || "",
        images: product.images || [],
        available: product.available ?? true,
        category_id: product.category_id || "",
        subcategory: product.subcategory || "",
        price: product.price ?? "",
        enableVariants: preparedAttributes.length > 0,
        attributes: preparedAttributes,
        variantDetails: finalVariantDetails,
      });
    } catch (err) {
      console.error("Load product variants error:", err);
      setError(err.message || "Could not load product details.");
      setShowEditModal(false);
    } finally {
      setEditLoading(false);
    }
  }

  // ==========================================
  // CLOSE EDIT MODAL
  // ==========================================

  function closeEditModal() {
    if (saving) return;

    setShowEditModal(false);
    setEditingProduct(null);
    setMainImageFile(null);
    setAdditionalImageFiles([]);
  }

  // ==========================================
  // HANDLE NORMAL PRODUCT INPUTS
  // ==========================================

  function handleEditChange(e) {
    const { name, value, type, checked } = e.target;

    setEditingProduct((previous) => ({
      ...previous,
      [name]: type === "checkbox" ? checked : value,
    }));
  }

  // ==========================================
  // VARIANT ATTRIBUTE HANDLERS
  // ==========================================

  function updateAttributes(updater) {
    setEditingProduct((previous) => {
      const updatedAttributes =
        typeof updater === "function"
          ? updater(previous.attributes)
          : updater;

      return {
        ...previous,
        attributes: updatedAttributes,
        variantDetails: syncVariantDetails(
          updatedAttributes,
          previous.variantDetails
        ),
      };
    });
  }

  function toggleVariants(enabled) {
    setEditingProduct((previous) => {
      let attributes = previous.attributes || [];

      if (enabled && attributes.length === 0) {
        attributes = [
          {
            _key: createLocalKey(),
            name_en: "",
            name_ar: "",
            values: [
              {
                _key: createLocalKey(),
                value_en: "",
                value_ar: "",
              },
              {
                _key: createLocalKey(),
                value_en: "",
                value_ar: "",
              },
            ],
          },
        ];
      }

      return {
        ...previous,
        enableVariants: enabled,
        attributes,
        variantDetails: enabled
          ? syncVariantDetails(attributes, previous.variantDetails)
          : [],
      };
    });
  }

  function handleAttributeChange(attributeIndex, field, value) {
    updateAttributes((previous) =>
      previous.map((attribute, index) =>
        index === attributeIndex
          ? { ...attribute, [field]: value }
          : attribute
      )
    );
  }

  function addAttribute() {
    updateAttributes((previous) => [
      ...previous,
      {
        _key: createLocalKey(),
        name_en: "",
        name_ar: "",
        values: [
          {
            _key: createLocalKey(),
            value_en: "",
            value_ar: "",
          },
          {
            _key: createLocalKey(),
            value_en: "",
            value_ar: "",
          },
        ],
      },
    ]);
  }

  function removeAttribute(attributeIndex) {
    updateAttributes((previous) =>
      previous.filter((_, index) => index !== attributeIndex)
    );
  }

  function handleAttributeValueChange(
    attributeIndex,
    valueIndex,
    field,
    value
  ) {
    updateAttributes((previous) =>
      previous.map((attribute, index) => {
        if (index !== attributeIndex) return attribute;

        return {
          ...attribute,
          values: attribute.values.map((item, itemIndex) =>
            itemIndex === valueIndex
              ? { ...item, [field]: value }
              : item
          ),
        };
      })
    );
  }

  function addAttributeValue(attributeIndex) {
    updateAttributes((previous) =>
      previous.map((attribute, index) =>
        index === attributeIndex
          ? {
              ...attribute,
              values: [
                ...attribute.values,
                {
                  _key: createLocalKey(),
                  value_en: "",
                  value_ar: "",
                },
              ],
            }
          : attribute
      )
    );
  }

  function removeAttributeValue(attributeIndex, valueIndex) {
    updateAttributes((previous) =>
      previous.map((attribute, index) =>
        index === attributeIndex
          ? {
              ...attribute,
              values: attribute.values.filter(
                (_, itemIndex) => itemIndex !== valueIndex
              ),
            }
          : attribute
      )
    );
  }

  // ==========================================
  // VARIANT PRICE / STOCK / SKU
  // ==========================================

  function handleVariantChange(variantIndex, field, value) {
    setEditingProduct((previous) => ({
      ...previous,
      variantDetails: previous.variantDetails.map(
        (variant, index) =>
          index === variantIndex
            ? { ...variant, [field]: value }
            : variant
      ),
    }));
  }

  // ==========================================
  // IMAGE HANDLERS
  // ==========================================

  function handleMainImageChange(e) {
    const file = e.target.files?.[0];

    if (!file) return;

    setMainImageFile(file);
  }

  function handleAdditionalImagesChange(e) {
    const files = Array.from(e.target.files || []);

    if (!files.length) return;

    setAdditionalImageFiles((previous) => [
      ...previous,
      ...files,
    ]);

    e.target.value = "";
  }

  function removeSelectedAdditionalImage(index) {
    setAdditionalImageFiles((previous) =>
      previous.filter((_, i) => i !== index)
    );
  }

  function removeExistingAdditionalImage(imageUrl) {
    setEditingProduct((previous) => ({
      ...previous,
      images: previous.images.filter(
        (image) =>
          image.image_url !== imageUrl ||
          image.image_url === previous.image_url
      ),
    }));
  }

  // ==========================================
  // UPLOAD IMAGE TO SUPABASE STORAGE
  // ==========================================

  async function uploadImage(file, productId) {
    if (!file) return null;

    const fileExt =
      file.name.split(".").pop()?.toLowerCase() || "jpg";

    const fileName =
      `${productId}-${Date.now()}-${Math.random()
        .toString(36)
        .substring(2)}.${fileExt}`;

    const filePath = `products/${productId}/${fileName}`;

    const { error: uploadError } = await supabase.storage
      .from("product-images")
      .upload(filePath, file, {
        cacheControl: "3600",
        upsert: false,
        contentType: file.type || "image/jpeg",
      });

    if (uploadError) throw uploadError;

    const { data: publicUrlData } = supabase.storage
      .from("product-images")
      .getPublicUrl(filePath);

    if (!publicUrlData?.publicUrl) {
      throw new Error("Could not get public image URL.");
    }

    return publicUrlData.publicUrl;
  }

  // ==========================================
  // VALIDATE VARIANTS
  // ==========================================

  function validateVariants() {
    if (!editingProduct.enableVariants) return;

    const { attributes, variantDetails } = editingProduct;

    if (!attributes.length) {
      throw new Error("Please add at least one attribute.");
    }

    attributes.forEach((attribute, index) => {
      if (!attribute.name_en.trim() || !attribute.name_ar.trim()) {
        throw new Error(
          `Please enter both English and Arabic names for Attribute ${index + 1}.`
        );
      }

      if (attribute.values.length < 2) {
        throw new Error(
          `Attribute "${attribute.name_en}" needs at least two values.`
        );
      }

      attribute.values.forEach((value, valueIndex) => {
        if (!value.value_en.trim() || !value.value_ar.trim()) {
          throw new Error(
            `Please complete both languages for value ${valueIndex + 1} in "${attribute.name_en}".`
          );
        }
      });
    });

    if (!variantDetails.length) {
      throw new Error("Please add valid variant combinations.");
    }

    variantDetails.forEach((variant, index) => {
      const price = Number(variant.price);
      const stock = Number(variant.stock);

      if (
        variant.price === "" ||
        !Number.isFinite(price) ||
        price < 0
      ) {
        throw new Error(
          `Please enter a valid price for Variant ${index + 1}.`
        );
      }

      if (
        variant.stock === "" ||
        !Number.isInteger(stock) ||
        stock < 0
      ) {
        throw new Error(
          `Please enter a valid stock quantity for Variant ${index + 1}.`
        );
      }
    });
  }

  // ==========================================
  // SAVE EDIT
  // ==========================================

  async function handleSaveEdit(e) {
    e.preventDefault();

    if (!editingProduct) return;

    setSaving(true);
    setUploadingImages(true);
    setError("");

    try {
      const {
        id,
        name_en,
        name_ar,
        description_en,
        description_ar,
        image_url,
        available,
        category_id,
        subcategory,
        price,
        enableVariants,
        attributes,
        variantDetails,
      } = editingProduct;

      if (!name_en.trim() || !name_ar.trim()) {
        throw new Error(
          "Product name is required in both languages."
        );
      }

      if (!enableVariants) {
        const numericPrice = Number(price);

        if (
          price === "" ||
          !Number.isFinite(numericPrice) ||
          numericPrice < 0
        ) {
          throw new Error("Please enter a valid product price.");
        }
      }

      validateVariants();

      // UPLOAD NEW MAIN IMAGE
      let finalMainImageUrl = image_url || "";

      if (mainImageFile) {
        finalMainImageUrl = await uploadImage(mainImageFile, id);
      }

      if (!finalMainImageUrl) {
        throw new Error("Please select a main product image.");
      }

      // UPLOAD NEW ADDITIONAL IMAGES
      const uploadedAdditionalUrls = [];

      for (const file of additionalImageFiles) {
        const uploadedUrl = await uploadImage(file, id);

        if (uploadedUrl) {
          uploadedAdditionalUrls.push(uploadedUrl);
        }
      }

      // KEEP EXISTING ADDITIONAL IMAGES
      const existingAdditionalUrls = (
        editingProduct.images || []
      )
        .map((image) => image.image_url)
        .filter(
          (url) => url && url !== editingProduct.image_url
        );

      const finalImageUrls = [
        finalMainImageUrl,
        ...existingAdditionalUrls,
        ...uploadedAdditionalUrls,
      ].filter(
        (url, index, array) => array.indexOf(url) === index
      );

      // PREPARE PRODUCT DATA
      const productData = {
        name_en: name_en.trim(),
        name_ar: name_ar.trim(),
        description_en: description_en || "",
        description_ar: description_ar || "",
        image_url: finalMainImageUrl,
        price: enableVariants ? null : Number(price),
        available,
        category_id: category_id ? Number(category_id) : null,
        subcategory: subcategory.trim() || null,
      };

      // PREPARE ATTRIBUTES
      const attributesData = enableVariants
        ? attributes.map((attribute) => ({
            name_en: attribute.name_en.trim(),
            name_ar: attribute.name_ar.trim(),
            values: attribute.values.map((value) => ({
              value_en: value.value_en.trim(),
              value_ar: value.value_ar.trim(),
            })),
          }))
        : [];

      // PREPARE VARIANTS
      const variantsData = enableVariants
        ? variantDetails.map((variant) => ({
            ...(variant.id ? { id: variant.id } : {}),
            price: Number(variant.price),
            stock: Number(variant.stock),
            sku: variant.sku.trim() || null,
            values: variant.values,
          }))
        : [];

      // CALL UPDATE RPC
      const { error: updateError } = await supabase.rpc(
        "admin_update_product_with_variants",
        {
          p_product_id: id,
          p_product: productData,
          p_images: finalImageUrls,
          p_attributes: attributesData,
          p_variants: variantsData,
        }
      );

      if (updateError) throw updateError;

      // REFRESH PRODUCTS
      const refreshedProducts = await fetchProducts();
      applyFetchedProducts(refreshedProducts);

      setMainImageFile(null);
      setAdditionalImageFiles([]);
      setShowEditModal(false);
      setEditingProduct(null);

      alert("Product updated successfully!");
    } catch (err) {
      console.error("SAVE PRODUCT ERROR:", err);

      setError(err.message || "Could not update product.");

      alert(
        `Could not update product.\n\n${err.message || "Unknown error"}`
      );
    } finally {
      setSaving(false);
      setUploadingImages(false);
    }
  }

  // ==========================================
  // DELETE PRODUCT
  // ==========================================

  async function handleDelete(product) {
    const confirmed = window.confirm(
      `Are you sure you want to delete "${product.name_en}"?`
    );

    if (!confirmed) return;

    try {
      setError("");

      const { error: imagesDeleteError } = await supabase
        .from("product_images")
        .delete()
        .eq("product_id", product.id);

      if (imagesDeleteError) throw imagesDeleteError;

      const { error: deleteError } = await supabase
        .from("products")
        .delete()
        .eq("id", product.id);

      if (deleteError) throw deleteError;

      setProducts((current) =>
        current.filter((item) => item.id !== product.id)
      );

      alert("Product deleted successfully!");
    } catch (err) {
      console.error("Delete product error:", err);
      setError(err.message || "Could not delete product.");

      alert(
        `Could not delete product:\n\n${err.message}`
      );
    }
  }

  // ==========================================
  // PAGE
  // ==========================================

  return (
    <main className="admin-products-page">
      {/* HEADER */}
      <div className="admin-products-header">
        <div>
          <p>Bridal Home</p>
          <h1>Products</h1>
        </div>

        <button
          type="button"
          onClick={() =>
            (window.location.href = "/admin/products/add")
          }
        >
          + Add Product
        </button>
      </div>

      {/* ERROR */}
      {error && <p className="admin-error">{error}</p>}

      {/* LOADING */}
      {loading && <p>Loading products...</p>}

      {/* EMPTY */}
      {!loading && products.length === 0 && (
        <div className="empty-products">
          <h2>No products yet</h2>
          <p>Start adding products to your store.</p>

          <button
            type="button"
            onClick={() =>
              (window.location.href = "/admin/products/add")
            }
          >
            Add Your First Product
          </button>
        </div>
      )}

      {/* PRODUCTS GRID */}
      {!loading && products.length > 0 && (
        <div className="products-grid">
          {products.map((product) => {
            const images = product.images || [];
            const currentIndex = currentImages[product.id] || 0;

            const currentImage =
              images[currentIndex]?.image_url || product.image_url;

            return (
              <div className="admin-product-card" key={product.id}>
                {/* IMAGE GALLERY */}
                <div className="product-image">
                  {currentImage ? (
                    <div className="ap-gallery">
                      <img
                        className="ap-gallery-img"
                        src={currentImage}
                        alt={product.name_en}
                      />

                      {images.length > 1 && (
                        <>
                          <button
                            type="button"
                            className="ap-arrow ap-arrow-left"
                            onClick={() => previousImage(product)}
                          >
                            ‹
                          </button>

                          <button
                            type="button"
                            className="ap-arrow ap-arrow-right"
                            onClick={() => nextImage(product)}
                          >
                            ›
                          </button>

                          <div className="ap-gallery-count">
                            {currentIndex + 1} / {images.length}
                          </div>
                        </>
                      )}
                    </div>
                  ) : (
                    <div className="no-image">No Image</div>
                  )}
                </div>

                {/* THUMBNAILS */}
                {images.length > 1 && (
                  <div className="ap-thumbs">
                    {images.map((image, index) => (
                      <button
                        type="button"
                        key={image.id}
                        className={`ap-thumb ${
                          currentIndex === index ? "active" : ""
                        }`}
                        onClick={() =>
                          changeProductImage(product.id, index)
                        }
                      >
                        <img src={image.image_url} alt="" />
                      </button>
                    ))}
                  </div>
                )}

                {/* INFO */}
                <div className="product-info">
                  <h2>{product.name_en}</h2>

                  <p className="arabic-name">{product.name_ar}</p>

                  <p className="product-category">
                    {product.categories?.name_en || "No category"}
                  </p>

                  <p className="admin-product-price">
                    {new Intl.NumberFormat("en-US", {
                      style: "currency",
                      currency: "USD",
                    }).format(Number(product.price) || 0)}
                  </p>

                  {/* PRODUCT VARIANTS */}
                  {product.attributes?.length > 0 && (
                    <div className="ap-product-variants">
                      {getProductVariantLabels(product).map(
                        (attribute) => (
                          <div
                            className="ap-product-variant"
                            key={attribute.id}
                          >
                            <span className="ap-variant-label">
                              {attribute.name}:
                            </span>

                            <div className="ap-variant-values">
                              {attribute.values.map((value, index) => (
                                <span key={`${attribute.id}-${index}`}>
                                  {value}
                                </span>
                              ))}
                            </div>
                          </div>
                        )
                      )}
                    </div>
                  )}

                  <p
                    className={`ap-status ${
                      product.available ? "available" : "unavailable"
                    }`}
                  >
                    {product.available
                      ? "✓ Available"
                      : "× Not Available"}
                  </p>

                  {images.length > 0 && (
                    <p className="ap-image-count">
                      📷 {images.length}{" "}
                      {images.length === 1 ? "image" : "images"}
                    </p>
                  )}

                  {/* ACTIONS */}
                  <div className="product-actions">
                    <button
                      type="button"
                      className="edit-product-btn"
                      onClick={() => handleEdit(product)}
                    >
                      ✏️ Edit
                    </button>

                    <button
                      type="button"
                      className="delete-product-btn"
                      onClick={() => handleDelete(product)}
                    >
                      🗑️ Delete
                    </button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* =====================================
          EDIT MODAL
      ====================================== */}

      {showEditModal && (
        <div
          className="edit-modal-overlay"
          onClick={closeEditModal}
        >
          <div
            className="edit-modal"
            onClick={(e) => e.stopPropagation()}
          >
            {/* MODAL HEADER */}
            <div className="edit-modal-header">
              <div>
                <p>Edit Product</p>
                <h2>{editingProduct?.name_en || "Product"}</h2>
              </div>

              <button
                type="button"
                className="close-modal-btn"
                onClick={closeEditModal}
                disabled={saving}
              >
                ×
              </button>
            </div>

            {editLoading || !editingProduct ? (
              <div className="ap-edit-loading">
                Loading product details and variants...
              </div>
            ) : (
              <form
                onSubmit={handleSaveEdit}
                className="edit-product-form"
              >
                {/* PRODUCT NAME ENGLISH */}
                <div className="form-group">
                  <label>Product Name (English)</label>
                  <input
                    type="text"
                    name="name_en"
                    value={editingProduct.name_en}
                    onChange={handleEditChange}
                    required
                  />
                </div>

                {/* PRODUCT NAME ARABIC */}
                <div className="form-group">
                  <label>Product Name (Arabic)</label>
                  <input
                    type="text"
                    name="name_ar"
                    value={editingProduct.name_ar}
                    onChange={handleEditChange}
                    dir="rtl"
                    required
                  />
                </div>

                {/* DESCRIPTION ENGLISH */}
                <div className="form-group">
                  <label>Description (English)</label>
                  <textarea
                    name="description_en"
                    value={editingProduct.description_en}
                    onChange={handleEditChange}
                    rows="3"
                  />
                </div>

                {/* DESCRIPTION ARABIC */}
                <div className="form-group">
                  <label>Description (Arabic)</label>
                  <textarea
                    name="description_ar"
                    value={editingProduct.description_ar}
                    onChange={handleEditChange}
                    rows="3"
                    dir="rtl"
                  />
                </div>

                {/* MAIN IMAGE */}
                <div className="form-group">
                  <label>Main Product Image</label>

                  {mainImageFile ? (
                    <img
                      className="ap-current-img"
                      src={URL.createObjectURL(mainImageFile)}
                      alt="New main product"
                    />
                  ) : editingProduct.image_url ? (
                    <img
                      className="ap-current-img"
                      src={editingProduct.image_url}
                      alt="Current product"
                    />
                  ) : null}

                  <input
                    type="file"
                    accept="image/*"
                    onChange={handleMainImageChange}
                  />

                  {mainImageFile && (
                    <p className="ap-file-note">
                      Selected: {mainImageFile.name}
                    </p>
                  )}
                </div>

                {/* EXISTING ADDITIONAL IMAGES */}
                <div className="form-group">
                  <label>Current Additional Images</label>

                  <div className="ap-existing-images">
                    {(editingProduct.images || [])
                      .filter(
                        (image) =>
                          image.image_url !== editingProduct.image_url
                      )
                      .map((image) => (
                        <div
                          className="ap-existing-image"
                          key={image.id || image.image_url}
                        >
                          <img src={image.image_url} alt="Product" />

                          <button
                            type="button"
                            onClick={() =>
                              removeExistingAdditionalImage(
                                image.image_url
                              )
                            }
                            disabled={saving}
                            title="Remove image"
                          >
                            ×
                          </button>
                        </div>
                      ))}

                    {(editingProduct.images || []).filter(
                      (image) =>
                        image.image_url !== editingProduct.image_url
                    ).length === 0 && (
                      <p className="ap-file-note">
                        No additional images.
                      </p>
                    )}
                  </div>
                </div>

                {/* ADD NEW IMAGES */}
                <div className="form-group">
                  <label>Add Additional Images</label>

                  <input
                    type="file"
                    accept="image/*"
                    multiple
                    onChange={handleAdditionalImagesChange}
                  />

                  <p className="ap-file-note">
                    You can select multiple images from your device.
                  </p>

                  {additionalImageFiles.length > 0 && (
                    <div className="ap-new-previews">
                      {additionalImageFiles.map((file, index) => (
                        <div
                          className="ap-new-preview"
                          key={`${file.name}-${index}`}
                        >
                          <img
                            src={URL.createObjectURL(file)}
                            alt=""
                          />

                          <button
                            type="button"
                            onClick={() =>
                              removeSelectedAdditionalImage(index)
                            }
                          >
                            ×
                          </button>
                        </div>
                      ))}
                    </div>
                  )}
                </div>

                {/* VARIANTS ENABLE / DISABLE */}
                <div className="ap-variant-toggle">
                  <label>
                    <input
                      type="checkbox"
                      checked={editingProduct.enableVariants}
                      onChange={(e) =>
                        toggleVariants(e.target.checked)
                      }
                    />

                    <span>
                      This product has variants (Size, Color, etc.)
                    </span>
                  </label>
                </div>

                {/* NORMAL PRODUCT PRICE */}
                {!editingProduct.enableVariants && (
                  <div className="form-group">
                    <label>Product Price (USD)</label>

                    <input
                      type="number"
                      name="price"
                      value={editingProduct.price}
                      onChange={handleEditChange}
                      placeholder="0.00"
                      step="0.01"
                      min="0"
                      required
                    />
                  </div>
                )}

                {/* VARIANT EDITOR */}
                {editingProduct.enableVariants && (
                  <section className="ap-variant-editor">
                    <div className="ap-variant-section-heading">
                      <div>
                        <p>PRODUCT OPTIONS</p>
                        <h3>Attributes & Variants</h3>
                      </div>

                      <span>
                        {editingProduct.variantDetails.length} combinations
                      </span>
                    </div>

                    {/* ATTRIBUTES */}
                    {editingProduct.attributes.map(
                      (attribute, attributeIndex) => (
                        <div
                          className="ap-attribute-card"
                          key={attribute._key || attribute.id}
                        >
                          <div className="ap-attribute-heading">
                            <h4>Attribute {attributeIndex + 1}</h4>

                            <button
                              type="button"
                              className="ap-remove-text-btn"
                              onClick={() =>
                                removeAttribute(attributeIndex)
                              }
                            >
                              Remove Attribute
                            </button>
                          </div>

                          <div className="ap-attribute-names">
                            <div className="form-group">
                              <label>Attribute Name (English)</label>

                              <input
                                value={attribute.name_en}
                                onChange={(e) =>
                                  handleAttributeChange(
                                    attributeIndex,
                                    "name_en",
                                    e.target.value
                                  )
                                }
                                placeholder="e.g. Color"
                                required
                              />
                            </div>

                            <div className="form-group">
                              <label>Attribute Name (Arabic)</label>

                              <input
                                value={attribute.name_ar}
                                onChange={(e) =>
                                  handleAttributeChange(
                                    attributeIndex,
                                    "name_ar",
                                    e.target.value
                                  )
                                }
                                placeholder="مثلاً: اللون"
                                dir="rtl"
                                required
                              />
                            </div>
                          </div>

                          <div className="ap-values-heading">
                            <span>Attribute Values</span>
                            <span>English / Arabic</span>
                          </div>

                          {attribute.values.map((value, valueIndex) => (
                            <div
                              className="ap-value-row"
                              key={value._key || value.id}
                            >
                              <input
                                value={value.value_en}
                                onChange={(e) =>
                                  handleAttributeValueChange(
                                    attributeIndex,
                                    valueIndex,
                                    "value_en",
                                    e.target.value
                                  )
                                }
                                placeholder="English value"
                                required
                              />

                              <input
                                value={value.value_ar}
                                onChange={(e) =>
                                  handleAttributeValueChange(
                                    attributeIndex,
                                    valueIndex,
                                    "value_ar",
                                    e.target.value
                                  )
                                }
                                placeholder="القيمة بالعربي"
                                dir="rtl"
                                required
                              />

                              <button
                                type="button"
                                className="ap-remove-value-btn"
                                onClick={() =>
                                  removeAttributeValue(
                                    attributeIndex,
                                    valueIndex
                                  )
                                }
                                disabled={attribute.values.length <= 2}
                                title={
                                  attribute.values.length <= 2
                                    ? "At least two values are required"
                                    : "Remove value"
                                }
                              >
                                ×
                              </button>
                            </div>
                          ))}

                          <button
                            type="button"
                            className="ap-add-value-btn"
                            onClick={() =>
                              addAttributeValue(attributeIndex)
                            }
                          >
                            + Add Value
                          </button>
                        </div>
                      )
                    )}

                    <button
                      type="button"
                      className="ap-add-attribute-btn"
                      onClick={addAttribute}
                    >
                      + Add Another Attribute
                    </button>

                    {/* GENERATED VARIANTS */}
                    <div className="ap-variants-list">
                      <div className="ap-variants-list-heading">
                        <div>
                          <p>GENERATED COMBINATIONS</p>
                          <h4>Variant Pricing & Stock</h4>
                        </div>
                      </div>

                      {editingProduct.variantDetails.map(
                        (variant, variantIndex) => {
                          const combinationLabel = variant.values
                            .map(({ attribute_index, value_index }) => {
                              const attribute =
                                editingProduct.attributes[attribute_index];

                              const value =
                                attribute?.values[value_index];

                              return value?.value_en || "Option";
                            })
                            .join(" / ");

                          return (
                            <div
                              className="ap-variant-row"
                              key={variant._key}
                            >
                              <div className="ap-variant-name">
                                <strong>{combinationLabel}</strong>
                                <span>Variant {variantIndex + 1}</span>
                              </div>

                              <div className="ap-variant-fields">
                                <div className="form-group">
                                  <label>Price (USD)</label>

                                  <input
                                    type="number"
                                    value={variant.price}
                                    onChange={(e) =>
                                      handleVariantChange(
                                        variantIndex,
                                        "price",
                                        e.target.value
                                      )
                                    }
                                    min="0"
                                    step="0.01"
                                    placeholder="0.00"
                                    required
                                  />
                                </div>

                                <div className="form-group">
                                  <label>Stock</label>

                                  <input
                                    type="number"
                                    value={variant.stock}
                                    onChange={(e) =>
                                      handleVariantChange(
                                        variantIndex,
                                        "stock",
                                        e.target.value
                                      )
                                    }
                                    min="0"
                                    step="1"
                                    placeholder="0"
                                    required
                                  />
                                </div>

                                <div className="form-group">
                                  <label>SKU</label>

                                  <input
                                    type="text"
                                    value={variant.sku}
                                    onChange={(e) =>
                                      handleVariantChange(
                                        variantIndex,
                                        "sku",
                                        e.target.value
                                      )
                                    }
                                    placeholder="Optional"
                                  />
                                </div>
                              </div>
                            </div>
                          );
                        }
                      )}

                      {editingProduct.variantDetails.length === 0 && (
                        <p className="ap-no-variants">
                          Add attribute values to generate combinations.
                        </p>
                      )}
                    </div>
                  </section>
                )}

                {/* SUBCATEGORY */}
                <div className="form-group">
                  <label>Subcategory</label>

                  <input
                    type="text"
                    name="subcategory"
                    value={editingProduct.subcategory}
                    onChange={handleEditChange}
                    placeholder="cookware"
                  />
                </div>

                {/* AVAILABLE */}
                <div className="available-checkbox">
                  <label>
                    <input
                      type="checkbox"
                      name="available"
                      checked={editingProduct.available}
                      onChange={handleEditChange}
                    />

                    <span>Product is available</span>
                  </label>
                </div>

                {/* BUTTONS */}
                <div className="edit-modal-actions">
                  <button
                    type="button"
                    className="cancel-edit-btn"
                    onClick={closeEditModal}
                    disabled={saving}
                  >
                    Cancel
                  </button>

                  <button
                    type="submit"
                    className="save-edit-btn"
                    disabled={saving}
                  >
                    {uploadingImages
                      ? "Uploading images..."
                      : saving
                      ? "Saving..."
                      : "Save Changes"}
                  </button>
                </div>
              </form>
            )}
          </div>
        </div>
      )}
    </main>
  );
}

export default AdminProducts;
