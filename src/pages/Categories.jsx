
import { useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { useLanguage } from "../context/useLanguage";
import { supabase } from "../lib/supabase";
import "./categories.css";

function Categories() {
  const { language } = useLanguage();

  const [categories, setCategories] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [sortOrder, setSortOrder] = useState("default");

  useEffect(() => {
    let cancelled = false;

    async function loadCategories() {
      const { data, error } = await supabase
        .from("categories")
        .select("id, name_en, name_ar, image_url")
        .order("id", { ascending: true });

      if (cancelled) return;

      if (error) {
        console.error("Error fetching categories:", error);
        setCategories([]);
      } else {
        setCategories(data || []);
      }

      setLoading(false);
    }

    loadCategories();

    return () => {
      cancelled = true;
    };
  }, []);

  const filteredCategories = useMemo(() => {
    let result = categories.filter((category) => {
      const searchValue = search.trim().toLowerCase();

      if (!searchValue) return true;

      return (
        category.name_en?.toLowerCase().includes(searchValue) ||
        category.name_ar?.toLowerCase().includes(searchValue)
      );
    });

    if (sortOrder === "az") {
      result.sort((a, b) =>
        (language === "en" ? a.name_en : a.name_ar || "").localeCompare(
          language === "en" ? b.name_en || "" : b.name_ar || ""
        )
      );
    }

    if (sortOrder === "za") {
      result.sort((a, b) =>
        (language === "en" ? b.name_en : b.name_ar || "").localeCompare(
          language === "en" ? a.name_en || "" : a.name_ar || ""
        )
      );
    }

    return result;
  }, [categories, search, sortOrder, language]);

  function clearFilters() {
    setSearch("");
    setSortOrder("default");
  }

  return (
    <main className="categories-page">
      <div className="page-header">
        <h1>
          {language === "en"
            ? "Explore Our Categories"
            : "اكتشفي أقسامنا"}
        </h1>

        <p>
          {language === "en"
            ? "Find everything you need for your new home."
            : "اكتشفي كل ما تحتاجينه لتجهيز بيتك الجديد."}
        </p>
      </div>

      {!loading && categories.length > 0 && (
        <section className="categories-toolbar">
          <div className="categories-search">
            <span className="search-icon">⌕</span>

            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder={
                language === "en"
                  ? "Search categories..."
                  : "ابحثي عن قسم..."
              }
            />

            {search && (
              <button
                type="button"
                className="clear-search"
                onClick={() => setSearch("")}
                aria-label="Clear search"
              >
                ×
              </button>
            )}
          </div>

          <div className="categories-filter">
            <span>☷</span>

            <select
              value={sortOrder}
              onChange={(e) => setSortOrder(e.target.value)}
              aria-label="Sort categories"
            >
              <option value="default">
                {language === "en" ? "Default order" : "الترتيب الافتراضي"}
              </option>

              <option value="az">
                {language === "en" ? "Name: A to Z" : "الاسم: أ إلى ي"}
              </option>

              <option value="za">
                {language === "en" ? "Name: Z to A" : "الاسم: ي إلى أ"}
              </option>
            </select>
          </div>

          {(search || sortOrder !== "default") && (
            <button
              type="button"
              className="clear-filters"
              onClick={clearFilters}
            >
              {language === "en" ? "Clear filters" : "إزالة الفلاتر"}
            </button>
          )}
        </section>
      )}

      {loading ? (
        <div className="empty-category">
          <p>
            {language === "en"
              ? "Loading categories..."
              : "جاري تحميل الأقسام..."}
          </p>
        </div>
      ) : categories.length === 0 ? (
        <div className="empty-category">
          <p>
            {language === "en"
              ? "No categories found."
              : "لم يتم العثور على أقسام."}
          </p>
        </div>
      ) : filteredCategories.length === 0 ? (
        <div className="empty-category">
          <p>
            {language === "en"
              ? "No matching categories found."
              : "لم يتم العثور على أقسام مطابقة."}
          </p>

          <button
            type="button"
            className="clear-filters"
            onClick={clearFilters}
          >
            {language === "en" ? "Clear search" : "مسح البحث"}
          </button>
        </div>
      ) : (
        <>
          <p className="categories-results">
            {language === "en"
              ? `${filteredCategories.length} categories found`
              : `${filteredCategories.length} أقسام`}
          </p>

          <div className="all-categories-grid">
            {filteredCategories.map((category) => (
              <Link
                key={category.id}
                to={`/category/${category.id}`}
                className="large-category-card"
              >
                <img
                  src={category.image_url}
                  alt={
                    language === "en"
                      ? category.name_en
                      : category.name_ar
                  }
                  onError={(e) => {
                    e.currentTarget.style.display = "none";
                  }}
                />

                <div className="large-category-overlay">
                  <h2>
                    {language === "en"
                      ? category.name_en
                      : category.name_ar}
                  </h2>

                  <span>
                    {language === "en" ? "Explore" : "اكتشفي القسم"}
                  </span>
                </div>
              </Link>
            ))}
          </div>
        </>
      )}
    </main>
  );
}

export default Categories;
