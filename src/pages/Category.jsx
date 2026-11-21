
import { useEffect, useMemo, useState } from "react";
import { useParams } from "react-router-dom";
import { useLanguage } from "../context/useLanguage";
import ProductCard from "../components/ProductCard";
import { supabase } from "../lib/supabase";

function Category() {
  const { categoryId } = useParams();
  const { language } = useLanguage();
  const isEnglish = language === "en";

  const [category, setCategory] = useState(null);
  const [products, setProducts] = useState([]);
  const [loading, setLoading] = useState(true);

  const [selectedSubcategory, setSelectedSubcategory] =
    useState("all");

  // SEARCH AND FILTER STATES
  const [search, setSearch] = useState("");
  const [availability, setAvailability] = useState("all");
  const [minPrice, setMinPrice] = useState("");
  const [maxPrice, setMaxPrice] = useState("");
  const [sortOrder, setSortOrder] = useState("default");

  const categorySubcategories = {
    Kitchen: [
      "cookware",
      "dinnerware",
      "storage",
      "coffee",
      "serving",
    ],
    Bedroom: ["bed-linen", "storage", "decor"],
    Bathroom: ["towels", "storage", "decor"],
    "Living Room": ["furniture", "decor", "storage"],
    Cleaning: ["cleaning-tools", "storage"],
    Hospitality: [
      "serving",
      "coffee",
      "dinnerware",
      "storage",
    ],
  };

  // LOAD CATEGORY AND PRODUCTS
  useEffect(() => {
    let cancelled = false;

    async function loadCategoryAndProducts() {
      if (!categoryId) {
        setCategory(null);
        setProducts([]);
        setLoading(false);
        return;
      }

      setLoading(true);

      try {
        const {
          data: categoryData,
          error: categoryError,
        } = await supabase
          .from("categories")
          .select("id, name_en, name_ar, image_url")
          .eq("id", categoryId)
          .maybeSingle();

        if (cancelled) return;

        if (categoryError || !categoryData) {
          console.error("Category error:", categoryError);
          setCategory(null);
          setProducts([]);
          return;
        }

        setCategory(categoryData);

        const {
          data: productsData,
          error: productsError,
        } = await supabase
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
            created_at
          `)
          .eq("category_id", categoryData.id)
          .order("created_at", { ascending: false });

        if (cancelled) return;

        if (productsError) {
          console.error("Category products error:", productsError);
          setProducts([]);
        } else {
          setProducts(productsData || []);
        }
      } catch (error) {
        if (!cancelled) {
          console.error("CATEGORY FETCH ERROR:", error);
          setCategory(null);
          setProducts([]);
        }
      } finally {
        if (!cancelled) {
          setLoading(false);
        }
      }
    }

    loadCategoryAndProducts();

    return () => {
      cancelled = true;
    };
  }, [categoryId]);

  const subcategories =
    categorySubcategories[category?.name_en] || [];

  // SEARCH + FILTER + SORT
  const filteredProducts = useMemo(() => {
    let result = products.filter((product) => {
      // SEARCH IN BOTH LANGUAGES
      const searchValue = search.trim().toLowerCase();

      const matchesSearch =
        !searchValue ||
        product.name_en?.toLowerCase().includes(searchValue) ||
        product.name_ar?.toLowerCase().includes(searchValue) ||
        product.description_en?.toLowerCase().includes(searchValue) ||
        product.description_ar?.toLowerCase().includes(searchValue);

      // SUBCATEGORY FILTER
      const matchesSubcategory =
        selectedSubcategory === "all" ||
        product.subcategory === selectedSubcategory;

      // AVAILABILITY FILTER
      const matchesAvailability =
        availability === "all" ||
        (availability === "available" && product.available === true) ||
        (availability === "unavailable" && product.available === false);

      // PRICE FILTER
      const price = Number(product.price || 0);

      const matchesMinPrice =
        minPrice === "" || price >= Number(minPrice);

      const matchesMaxPrice =
        maxPrice === "" || price <= Number(maxPrice);

      return (
        matchesSearch &&
        matchesSubcategory &&
        matchesAvailability &&
        matchesMinPrice &&
        matchesMaxPrice
      );
    });

    // SORTING
    if (sortOrder === "price-low") {
      result.sort(
        (a, b) => Number(a.price || 0) - Number(b.price || 0)
      );
    } else if (sortOrder === "price-high") {
      result.sort(
        (a, b) => Number(b.price || 0) - Number(a.price || 0)
      );
    } else if (sortOrder === "name-az") {
      result.sort((a, b) =>
        (a.name_en || "").localeCompare(b.name_en || "")
      );
    } else if (sortOrder === "name-za") {
      result.sort((a, b) =>
        (b.name_en || "").localeCompare(a.name_en || "")
      );
    }

    return result;
  }, [
    products,
    search,
    selectedSubcategory,
    availability,
    minPrice,
    maxPrice,
    sortOrder,
  ]);

  // CLEAR ALL FILTERS
  function clearFilters() {
    setSearch("");
    setSelectedSubcategory("all");
    setAvailability("all");
    setMinPrice("");
    setMaxPrice("");
    setSortOrder("default");
  }

  const hasActiveFilters =
    search.trim() !== "" ||
    selectedSubcategory !== "all" ||
    availability !== "all" ||
    minPrice !== "" ||
    maxPrice !== "" ||
    sortOrder !== "default";

  if (!loading && !category) {
    return (
      <main>
        <div className="empty-category">
          <p>
            {isEnglish
              ? "Category Not Found"
              : "القسم غير موجود"}
          </p>
        </div>
      </main>
    );
  }

  return (
    <main className="category-products-page">
      {/* PAGE HEADER */}
      <div className="category-page-header">
        <h1>
          {loading
            ? isEnglish
              ? "Loading..."
              : "جاري التحميل..."
            : isEnglish
              ? category?.name_en
              : category?.name_ar}
        </h1>

        {!loading && (
          <p>
            {isEnglish
              ? "Discover our collection."
              : "اكتشفي مجموعتنا من المنتجات."}
          </p>
        )}
      </div>

      {!loading && category && (
        <>
          {/* SEARCH BAR */}
          <section className="product-search-filter-section">
            <div className="product-search-box">
              <span className="product-search-icon">⌕</span>

              <input
                type="search"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder={
                  isEnglish
                    ? "Search for a product..."
                    : "ابحثي عن منتج..."
                }
              />

              {search && (
                <button
                  type="button"
                  className="product-search-clear"
                  onClick={() => setSearch("")}
                  aria-label={isEnglish ? "Clear search" : "مسح البحث"}
                >
                  ×
                </button>
              )}
            </div>

            {/* FILTERS */}
            <div className="product-filters-row">
              <div className="product-filter-control">
                <label htmlFor="availability-filter">
                  {isEnglish ? "Availability" : "التوفر"}
                </label>

                <select
                  id="availability-filter"
                  value={availability}
                  onChange={(e) => setAvailability(e.target.value)}
                >
                  <option value="all">
                    {isEnglish ? "All Products" : "كل المنتجات"}
                  </option>
                  <option value="available">
                    {isEnglish ? "Available" : "متوفر"}
                  </option>
                  <option value="unavailable">
                    {isEnglish ? "Out of Stock" : "غير متوفر"}
                  </option>
                </select>
              </div>

              <div className="product-filter-control">
                <label htmlFor="sort-filter">
                  {isEnglish ? "Sort By" : "ترتيب حسب"}
                </label>

                <select
                  id="sort-filter"
                  value={sortOrder}
                  onChange={(e) => setSortOrder(e.target.value)}
                >
                  <option value="default">
                    {isEnglish ? "Default" : "الافتراضي"}
                  </option>
                  <option value="price-low">
                    {isEnglish ? "Price: Low to High" : "السعر: من الأقل للأعلى"}
                  </option>
                  <option value="price-high">
                    {isEnglish ? "Price: High to Low" : "السعر: من الأعلى للأقل"}
                  </option>
                  <option value="name-az">
                    {isEnglish ? "Name: A to Z" : "الاسم: A إلى Z"}
                  </option>
                  <option value="name-za">
                    {isEnglish ? "Name: Z to A" : "الاسم: Z إلى A"}
                  </option>
                </select>
              </div>

              <div className="product-price-filter">
                <label>{isEnglish ? "Price Range (USD)" : "نطاق السعر (دولار)"}</label>

                <div className="price-inputs">
                  <input
                    type="number"
                    min="0"
                    placeholder={isEnglish ? "Min $" : "من $"}
                    value={minPrice}
                    onChange={(e) => setMinPrice(e.target.value)}
                  />

                  <span>—</span>

                  <input
                    type="number"
                    min="0"
                    placeholder={isEnglish ? "Max $" : "إلى $"}
                    value={maxPrice}
                    onChange={(e) => setMaxPrice(e.target.value)}
                  />
                </div>
              </div>

              {hasActiveFilters && (
                <button
                  type="button"
                  className="product-clear-filters"
                  onClick={clearFilters}
                >
                  {isEnglish ? "Clear Filters" : "مسح الفلاتر"}
                  <span> ×</span>
                </button>
              )}
            </div>
          </section>

          {/* SUBCATEGORY FILTERS */}
          {subcategories.length > 0 && (
            <div className="subcategory-filters">
              <button
                type="button"
                className={
                  selectedSubcategory === "all" ? "active" : ""
                }
                onClick={() => setSelectedSubcategory("all")}
              >
                {isEnglish ? "All" : "الكل"}
              </button>

              {subcategories.map((subcategory) => (
                <button
                  type="button"
                  key={subcategory}
                  className={
                    selectedSubcategory === subcategory
                      ? "active"
                      : ""
                  }
                  onClick={() => setSelectedSubcategory(subcategory)}
                >
                  {getSubcategoryName(subcategory, language)}
                </button>
              ))}
            </div>
          )}
        </>
      )}

      {/* PRODUCTS */}
      {loading ? (
        <div className="empty-category">
          <p>
            {isEnglish
              ? "Loading products..."
              : "جاري تحميل المنتجات..."}
          </p>
        </div>
      ) : filteredProducts.length > 0 ? (
        <>
          <div className="products-results-count">
            {isEnglish
              ? `${filteredProducts.length} products found`
              : `${filteredProducts.length} منتجات`}
          </div>

          <div className="category-products-grid">
            {filteredProducts.map((product) => (
              <ProductCard
                key={product.id}
                product={product}
              />
            ))}
          </div>
        </>
      ) : (
        <div className="empty-category">
          <p>
            {isEnglish
              ? "No products match your search or filters."
              : "لم يتم العثور على منتجات مطابقة للبحث أو الفلاتر."}
          </p>

          {hasActiveFilters && (
            <button
              type="button"
              className="product-clear-filters"
              onClick={clearFilters}
            >
              {isEnglish ? "Clear Filters" : "مسح الفلاتر"}
            </button>
          )}
        </div>
      )}
    </main>
  );
}

function getSubcategoryName(subcategory, language) {
  const names = {
    cookware: {
      en: "Cookware",
      ar: "الطناجر والمقالي",
    },
    dinnerware: {
      en: "Dinnerware",
      ar: "أطقم السفرة",
    },
    storage: {
      en: "Storage",
      ar: "التخزين والتنظيم",
    },
    coffee: {
      en: "Coffee",
      ar: "القهوة",
    },
    towels: {
      en: "Towels",
      ar: "المناشف",
    },
    "bed-linen": {
      en: "Bed Linen",
      ar: "أغطية السرير",
    },
    furniture: {
      en: "Furniture",
      ar: "الأثاث",
    },
    decor: {
      en: "Decor",
      ar: "الديكور",
    },
    "cleaning-tools": {
      en: "Cleaning Tools",
      ar: "أدوات التنظيف",
    },
    serving: {
      en: "Serving",
      ar: "التقديم",
    },
  };

  return names[subcategory]?.[language] || subcategory;
}

export default Category;
