
import { useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import { supabase } from "../lib/supabase";

function buildCombinations(attributes) {
  if (!attributes.length) return [];

  let combinations = [[]];

  attributes.forEach((attribute, attributeIndex) => {
    const values = attribute.values || [];

    combinations = combinations.flatMap((combination) =>
      values.map((_, valueIndex) => [
        ...combination,
        {
          attribute_index: attributeIndex,
          value_index: valueIndex,
        },
      ])
    );
  });

  return combinations;
}

function getCombinationKey(values) {
  return values
    .map((item) => `${item.attribute_index}-${item.value_index}`)
    .join("_");
}

function AddProduct() {
  const navigate = useNavigate();

  const [categories, setCategories] = useState([]);
  const [subcategories, setSubcategories] = useState([]);

  const [loading, setLoading] = useState(false);
  const [loadingCategories, setLoadingCategories] = useState(true);
  const [error, setError] = useState("");

  const [form, setForm] = useState({
    name_en: "",
    name_ar: "",
    description_en: "",
    description_ar: "",
    price: "",
    category_id: "",
    subcategory: "",
    available: true,
  });

  // Images
  const [images, setImages] = useState([]);

  // Variants
  const [enableVariants, setEnableVariants] = useState(false);

  const [attributes, setAttributes] = useState([]);

  // Each combination has its own price, stock and SKU.
  const [variantDetails, setVariantDetails] = useState({});

  const subcategoryOptions = {
    kitchen: [
      { value: "cookware", en: "Cookware", ar: "الطناجر والمقالي" },
      { value: "dinnerware", en: "Dinnerware", ar: "أطقم السفرة" },
      { value: "storage", en: "Storage", ar: "التخزين والتنظيم" },
      { value: "coffee", en: "Coffee", ar: "القهوة" },
      { value: "serving", en: "Serving", ar: "التقديم" },
    ],

    bedroom: [
      { value: "bed-linen", en: "Bed Linen", ar: "أغطية السرير" },
      { value: "storage", en: "Storage", ar: "التخزين والتنظيم" },
      { value: "decor", en: "Decor", ar: "الديكور" },
    ],

    bathroom: [
      { value: "towels", en: "Towels", ar: "المناشف" },
      { value: "storage", en: "Storage", ar: "التخزين والتنظيم" },
      { value: "decor", en: "Decor", ar: "الديكور" },
    ],

    "living-room": [
      { value: "furniture", en: "Furniture", ar: "الأثاث" },
      { value: "decor", en: "Decor", ar: "الديكور" },
      { value: "storage", en: "Storage", ar: "التخزين والتنظيم" },
    ],

    cleaning: [
      { value: "cleaning-tools", en: "Cleaning Tools", ar: "أدوات التنظيف" },
      { value: "storage", en: "Storage", ar: "التخزين والتنظيم" },
    ],

    hospitality: [
      { value: "serving", en: "Serving", ar: "التقديم" },
      { value: "coffee", en: "Coffee", ar: "القهوة" },
      { value: "dinnerware", en: "Dinnerware", ar: "أطقم السفرة" },
      { value: "storage", en: "Storage", ar: "التخزين والتنظيم" },
    ],
  };

  // Generated combinations
  const combinations = useMemo(
    () => buildCombinations(attributes),
    [attributes]
  );

  // Keep existing combination details when attributes change.
 const currentVariantDetails = useMemo(() => {
  const updated = {};

  combinations.forEach((combination) => {
    const key = getCombinationKey(combination);

    updated[key] = variantDetails[key] || {
      price: "",
      stock: "0",
      sku: "",
    };
  });

  return updated;
}, [combinations, variantDetails]);

  // Fetch categories
  useEffect(() => {
    async function fetchCategories() {
      setLoadingCategories(true);

      const { data, error } = await supabase
        .from("categories")
        .select("id, name_en, name_ar")
        .order("name_en");

      if (error) {
        console.error("Categories error:", error);
        setError("Could not load categories.");
      } else {
        setCategories(data || []);
      }

      setLoadingCategories(false);
    }

    fetchCategories();
  }, []);

  // Normal input change
  function handleChange(e) {
    const { name, value, type, checked } = e.target;

    setForm((previous) => ({
      ...previous,
      [name]: type === "checkbox" ? checked : value,
    }));
  }

  // Category change
  function handleCategoryChange(e) {
    const categoryId = e.target.value;

    setForm((previous) => ({
      ...previous,
      category_id: categoryId,
      subcategory: "",
    }));

    if (!categoryId) {
      setSubcategories([]);
      return;
    }

    const selectedCategory = categories.find(
      (category) => String(category.id) === String(categoryId)
    );

    if (!selectedCategory) {
      setSubcategories([]);
      return;
    }

    const categoryKey = selectedCategory.name_en
      .toLowerCase()
      .trim()
      .replace(/\s+/g, "-");

    setSubcategories(subcategoryOptions[categoryKey] || []);
  }

  // Images
  function handleImageChange(e) {
    const files = Array.from(e.target.files || []);

    if (!files.length) return;

    setImages((previous) => [...previous, ...files]);

    e.target.value = "";
  }

  function removeImage(indexToRemove) {
    setImages((previous) =>
      previous.filter((_, index) => index !== indexToRemove)
    );
  }

  // Add attribute
  function addAttribute() {
    setAttributes((previous) => [
      ...previous,
      {
        name_en: "",
        name_ar: "",
        values: [
          { value_en: "", value_ar: "" },
          { value_en: "", value_ar: "" },
        ],
      },
    ]);
  }

  // Remove attribute
  function removeAttribute(attributeIndex) {
    setAttributes((previous) =>
      previous.filter((_, index) => index !== attributeIndex)
    );
  }

  // Update attribute name
  function updateAttribute(attributeIndex, field, value) {
    setAttributes((previous) =>
      previous.map((attribute, index) =>
        index === attributeIndex
          ? { ...attribute, [field]: value }
          : attribute
      )
    );
  }

  // Add value to attribute
  function addAttributeValue(attributeIndex) {
    setAttributes((previous) =>
      previous.map((attribute, index) =>
        index === attributeIndex
          ? {
              ...attribute,
              values: [
                ...attribute.values,
                { value_en: "", value_ar: "" },
              ],
            }
          : attribute
      )
    );
  }

  // Remove value from attribute
  function removeAttributeValue(attributeIndex, valueIndex) {
    setAttributes((previous) =>
      previous.map((attribute, index) =>
        index === attributeIndex
          ? {
              ...attribute,
              values: attribute.values.filter(
                (_, currentIndex) => currentIndex !== valueIndex
              ),
            }
          : attribute
      )
    );
  }

  // Update attribute value
  function updateAttributeValue(
    attributeIndex,
    valueIndex,
    field,
    value
  ) {
    setAttributes((previous) =>
      previous.map((attribute, index) =>
        index === attributeIndex
          ? {
              ...attribute,
              values: attribute.values.map((item, currentIndex) =>
                currentIndex === valueIndex
                  ? { ...item, [field]: value }
                  : item
              ),
            }
          : attribute
      )
    );
  }

  // Update combination price, stock or SKU
  function updateVariantDetail(key, field, value) {
    setVariantDetails((previous) => ({
      ...previous,
      [key]: {
        ...previous[key],
        [field]: value,
      },
    }));
  }

  // Validate form
  function validateForm() {
    if (!images.length) {
      return "Please choose at least one product image.";
    }

    if (!form.name_en.trim() || !form.name_ar.trim()) {
      return "Please enter the product name in both languages.";
    }

    if (!form.category_id) {
      return "Please select a category.";
    }

    if (!enableVariants) {
      const productPrice = Number(form.price);

      if (
        form.price === "" ||
        !Number.isFinite(productPrice) ||
        productPrice <= 0
      ) {
        return "Please enter a valid price greater than 0 USD.";
      }

      return "";
    }

    if (!attributes.length) {
      return "Please add at least one product attribute.";
    }

    for (let i = 0; i < attributes.length; i++) {
      const attribute = attributes[i];

      if (!attribute.name_en.trim() || !attribute.name_ar.trim()) {
        return `Please complete the names of attribute ${i + 1}.`;
      }

      if (attribute.values.length < 2) {
        return `Attribute "${attribute.name_en}" must have at least 2 values.`;
      }

      for (let j = 0; j < attribute.values.length; j++) {
        const value = attribute.values[j];

        if (!value.value_en.trim() || !value.value_ar.trim()) {
          return `Please complete all values of "${attribute.name_en}".`;
        }
      }

      const englishValues = attribute.values.map((value) =>
        value.value_en.trim().toLowerCase()
      );

      if (new Set(englishValues).size !== englishValues.length) {
        return `Duplicate values found in "${attribute.name_en}".`;
      }
    }

    const englishAttributeNames = attributes.map((attribute) =>
      attribute.name_en.trim().toLowerCase()
    );

    if (new Set(englishAttributeNames).size !== englishAttributeNames.length) {
      return "Attribute names must be unique.";
    }

    if (!combinations.length) {
      return "Please add valid attribute values.";
    }

    for (const combination of combinations) {
      const key = getCombinationKey(combination);
      const details = currentVariantDetails[key];

      if (
        !details ||
        details.price === "" ||
        !Number.isFinite(Number(details.price)) ||
        Number(details.price) < 0
      ) {
        return "Please enter a valid price for every variant.";
      }

      if (
        details.stock === "" ||
        !Number.isInteger(Number(details.stock)) ||
        Number(details.stock) < 0
      ) {
        return "Please enter a valid stock quantity for every variant.";
      }
    }

    return "";
  }

  // Submit
  async function handleSubmit(e) {
    e.preventDefault();

    setError("");

    const validationError = validateForm();

    if (validationError) {
      setError(validationError);
      return;
    }

    setLoading(true);

    const uploadedPaths = [];

    try {
      // 1. Upload all images
      const uploadedImages = [];

      for (const image of images) {
        const fileExtension = image.name
          .split(".")
          .pop()
          ?.toLowerCase();

        const fileName = `${crypto.randomUUID()}.${fileExtension}`;
        const filePath = `products/${fileName}`;

        const { error: uploadError } = await supabase.storage
          .from("product-images")
          .upload(filePath, image, {
            cacheControl: "3600",
            upsert: false,
          });

        if (uploadError) {
          throw uploadError;
        }

        uploadedPaths.push(filePath);

        const { data: imageData } = supabase.storage
          .from("product-images")
          .getPublicUrl(filePath);

        const imageUrl = imageData?.publicUrl;

        if (!imageUrl) {
          throw new Error("Could not create image URL.");
        }

        uploadedImages.push(imageUrl);
      }

      if (!uploadedImages.length) {
        throw new Error("No images were uploaded.");
      }

      // 2. Prepare product information
      const productData = {
        name_en: form.name_en.trim(),
        name_ar: form.name_ar.trim(),
        description_en: form.description_en.trim(),
        description_ar: form.description_ar.trim(),
        price: enableVariants ? null : Number(form.price),
        category_id: Number(form.category_id),
        subcategory: form.subcategory || null,
        image_url: uploadedImages[0],
        available: form.available,
      };

      // 3. Prepare attributes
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

      // 4. Prepare combinations
   const variantsData = enableVariants
  ? combinations.map((combination) => {
      const key = getCombinationKey(combination);
      const details = currentVariantDetails[key] || {};

      return {
        price: Number(details.price),
        stock: Number(details.stock),
        sku: (details.sku || "").trim() || null,
        values: combination,
      };
    })
  : [];

      // 5. Save everything through one database function
      const { data: newProductId, error: saveError } =
        await supabase.rpc("admin_create_product_with_variants", {
          p_product: productData,
          p_images: uploadedImages,
          p_attributes: attributesData,
          p_variants: variantsData,
        });

      if (saveError) {
        throw saveError;
      }

      if (!newProductId) {
        throw new Error("Product was not created.");
      }

      // 6. Success
      navigate("/admin/products");
    } catch (err) {
      console.error("Add product error:", err);

      // Remove uploaded Storage files if database saving failed.
      if (uploadedPaths.length) {
        const { error: cleanupError } = await supabase.storage
          .from("product-images")
          .remove(uploadedPaths);

        if (cleanupError) {
          console.error("Image cleanup error:", cleanupError);
        }
      }

      setError(err.message || "Something went wrong.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <main>
      <div className="add-product-container">
        {/* HEADER */}
        <div className="add-product-header">
          <div>
            <p>Bridal Home</p>
            <h1>Add Product</h1>
          </div>

          <button
            type="button"
            onClick={() => navigate("/admin/products")}
          >
            ← Back
          </button>
        </div>

        <form className="product-form" onSubmit={handleSubmit}>
          {/* PRODUCT IMAGES */}
          <section className="form-section">
            <h2>Product Images</h2>

            <p>
              Select one or multiple images. The first image will be the
              main product image.
            </p>

            <input
              type="file"
              accept="image/*"
              multiple
              onChange={handleImageChange}
              required={images.length === 0}
            />

            {images.length > 0 && (
              <div className="selected-images">
                <p>
                  {images.length} image
                  {images.length !== 1 ? "s" : ""} selected
                </p>

                <div className="selected-images-list">
                  {images.map((image, index) => (
                    <div
                      key={`${image.name}-${index}`}
                      className="selected-image-item"
                    >
                      <div className="image-preview-wrapper">
                        <img
                          src={URL.createObjectURL(image)}
                          alt={`Preview ${index + 1}`}
                        />

                        {index === 0 && (
                          <span className="main-image-badge">
                            Main Image
                          </span>
                        )}

                        <button
                          type="button"
                          className="remove-image-button"
                          onClick={() => removeImage(index)}
                        >
                          ×
                        </button>
                      </div>

                      <p>{image.name}</p>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </section>

          {/* PRODUCT INFORMATION */}
          <section className="form-section">
            <h2>Product Information</h2>

            <label htmlFor="name_en">English Name</label>

            <input
              id="name_en"
              type="text"
              name="name_en"
              value={form.name_en}
              onChange={handleChange}
              placeholder="Example: 12 Piece Cookware Set"
              required
            />

            <label htmlFor="name_ar">Arabic Name</label>

            <input
              id="name_ar"
              type="text"
              name="name_ar"
              value={form.name_ar}
              onChange={handleChange}
              placeholder="مثال: طقم طناجر 12 قطعة"
              dir="rtl"
              required
            />
          </section>

          {/* DESCRIPTION */}
          <section className="form-section">
            <h2>Description</h2>

            <label htmlFor="description_en">
              English Description
            </label>

            <textarea
              id="description_en"
              name="description_en"
              value={form.description_en}
              onChange={handleChange}
              placeholder="Describe the product..."
              rows="5"
            />

            <label htmlFor="description_ar">
              Arabic Description
            </label>

            <textarea
              id="description_ar"
              name="description_ar"
              value={form.description_ar}
              onChange={handleChange}
              placeholder="اكتبي تفاصيل المنتج..."
              dir="rtl"
              rows="5"
            />
          </section>

          {/* PRICING + CATEGORY */}
          <section className="form-section">
            <h2>Pricing & Category</h2>

            {!enableVariants && (
              <>
                <label htmlFor="price">Price (USD)</label>

                <input
                  id="price"
                  type="number"
                  name="price"
                  value={form.price}
                  onChange={handleChange}
                  placeholder="Example: 25.00"
                  min="0.01"
                  step="0.01"
                  required
                />
              </>
            )}

            <label htmlFor="category_id">Category</label>

            {loadingCategories ? (
              <p>Loading categories...</p>
            ) : (
              <select
                id="category_id"
                name="category_id"
                value={form.category_id}
                onChange={handleCategoryChange}
                required
              >
                <option value="">Select category</option>

                {categories.map((category) => (
                  <option key={category.id} value={category.id}>
                    {category.name_en} — {category.name_ar}
                  </option>
                ))}
              </select>
            )}

            <label htmlFor="subcategory">
              Subcategory (Optional)
            </label>

            <select
              id="subcategory"
              name="subcategory"
              value={form.subcategory}
              onChange={handleChange}
              disabled={!form.category_id || subcategories.length === 0}
            >
              <option value="">
                {!form.category_id
                  ? "Select category first"
                  : subcategories.length === 0
                  ? "No subcategories available"
                  : "Select subcategory (Optional)"}
              </option>

              {subcategories.map((subcategory) => (
                <option key={subcategory.value} value={subcategory.value}>
                  {subcategory.en} — {subcategory.ar}
                </option>
              ))}
            </select>
          </section>

          {/* AVAILABILITY */}
          <section className="form-section">
            <label className="checkbox-label">
              <input
                type="checkbox"
                name="available"
                checked={form.available}
                onChange={handleChange}
              />

              Product is available
            </label>
          </section>

          {/* VARIANTS TOGGLE */}
          <section className="form-section">
            <h2>Product Variants</h2>

            <p>
              Enable this if the product has different sizes, materials,
              colors or other options.
            </p>

            <label className="checkbox-label">
              <input
                type="checkbox"
                checked={enableVariants}
                onChange={(e) => {
                  setEnableVariants(e.target.checked);
                  setError("");
                }}
              />

              This product has variants
            </label>
          </section>

          {/* DYNAMIC ATTRIBUTES */}
          {enableVariants && (
            <>
              <section className="form-section">
                <h2>Attributes & Options</h2>

                <p>
                  Add any attributes you need. Every attribute needs at
                  least two values.
                </p>

                {attributes.map((attribute, attributeIndex) => (
                  <div
                    key={attributeIndex}
                    className="variant-attribute"
                  >
                    <div className="variant-attribute-header">
                      <h3>Attribute {attributeIndex + 1}</h3>

                      <button
                        type="button"
                        onClick={() => removeAttribute(attributeIndex)}
                      >
                        Remove Attribute
                      </button>
                    </div>

                    <label>
                      Attribute Name (English)
                    </label>

                    <input
                      type="text"
                      value={attribute.name_en}
                      onChange={(e) =>
                        updateAttribute(
                          attributeIndex,
                          "name_en",
                          e.target.value
                        )
                      }
                      placeholder="Example: Size"
                    />

                    <label>
                      Attribute Name (Arabic)
                    </label>

                    <input
                      type="text"
                      dir="rtl"
                      value={attribute.name_ar}
                      onChange={(e) =>
                        updateAttribute(
                          attributeIndex,
                          "name_ar",
                          e.target.value
                        )
                      }
                      placeholder="مثال: الحجم"
                    />

                    <h4>Attribute Values</h4>

                    {attribute.values.map((value, valueIndex) => (
                      <div
                        key={valueIndex}
                        className="variant-value"
                      >
                        <label>
                          Value {valueIndex + 1} (English)
                        </label>

                        <input
                          type="text"
                          value={value.value_en}
                          onChange={(e) =>
                            updateAttributeValue(
                              attributeIndex,
                              valueIndex,
                              "value_en",
                              e.target.value
                            )
                          }
                          placeholder="Example: Small"
                        />

                        <label>
                          Value {valueIndex + 1} (Arabic)
                        </label>

                        <input
                          type="text"
                          dir="rtl"
                          value={value.value_ar}
                          onChange={(e) =>
                            updateAttributeValue(
                              attributeIndex,
                              valueIndex,
                              "value_ar",
                              e.target.value
                            )
                          }
                          placeholder="مثال: صغير"
                        />

                        {attribute.values.length > 2 && (
                          <button
                            type="button"
                            onClick={() =>
                              removeAttributeValue(
                                attributeIndex,
                                valueIndex
                              )
                            }
                          >
                            Remove Value
                          </button>
                        )}
                      </div>
                    ))}

                    <button
                      type="button"
                      onClick={() => addAttributeValue(attributeIndex)}
                    >
                      + Add Value
                    </button>
                  </div>
                ))}

                <button type="button" onClick={addAttribute}>
                  + Add Attribute
                </button>
              </section>

              {/* GENERATED VARIANTS */}
              <section className="form-section">
                <h2>Variant Combinations</h2>

                <p>
                  {combinations.length} combination
                  {combinations.length !== 1 ? "s" : ""} generated.
                  Set the price and stock for each one.
                </p>

                {combinations.length > 0 && (
                  <div className="variant-combinations">
                    {combinations.map((combination) => {
                      const key = getCombinationKey(combination);
                      const details = variantDetails[key] || {};

                      return (
                        <div
                          key={key}
                          className="variant-combination"
                        >
                          <h3>
                            {combination
                              .map((selection) => {
                                const attribute =
                                  attributes[selection.attribute_index];

                                const value =
                                  attribute.values[selection.value_index];

                                return `${attribute.name_en}: ${value.value_en}`;
                              })
                              .join(" / ")}
                          </h3>

                          <p dir="rtl">
                            {combination
                              .map((selection) => {
                                const attribute =
                                  attributes[selection.attribute_index];

                                const value =
                                  attribute.values[selection.value_index];

                                return `${attribute.name_ar}: ${value.value_ar}`;
                              })
                              .join(" / ")}
                          </p>

                          <label>
                            Price (USD)
                          </label>

                          <input
                            type="number"
                            min="0"
                            step="0.01"
                            value={details.price ?? ""}
                            onChange={(e) =>
                              updateVariantDetail(
                                key,
                                "price",
                                e.target.value
                              )
                            }
                            placeholder="Example: 25.00"
                          />

                          <label>
                            Stock Quantity
                          </label>

                          <input
                            type="number"
                            min="0"
                            step="1"
                            value={details.stock ?? "0"}
                            onChange={(e) =>
                              updateVariantDetail(
                                key,
                                "stock",
                                e.target.value
                              )
                            }
                            placeholder="Example: 10"
                          />

                          <label>
                            SKU (Optional)
                          </label>

                          <input
                            type="text"
                            value={details.sku ?? ""}
                            onChange={(e) =>
                              updateVariantDetail(
                                key,
                                "sku",
                                e.target.value
                              )
                            }
                            placeholder="Example: POT-SM-STEEL"
                          />
                        </div>
                      );
                    })}
                  </div>
                )}
              </section>
            </>
          )}

          {/* ERROR */}
          {error && (
            <div className="admin-error">
              {error}
            </div>
          )}

          {/* SAVE */}
          <button
            className="save-product-button"
            type="submit"
            disabled={loading || loadingCategories}
          >
            {loading ? "Saving Product..." : "Save Product"}
          </button>
        </form>
      </div>
    </main>
  );
}

export default AddProduct;
