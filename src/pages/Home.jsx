
import { useEffect, useState } from "react";
import { Link } from "react-router-dom";

import Hero from "../components/Hero";
import CategoryCard from "../components/CategoryCard";
import SectionTitle from "../components/SectionTitle";
import ProductCard from "../components/ProductCard";

import { useLanguage } from "../context/useLanguage";
import { supabase } from "../lib/supabase";

function Home() {
  const { t, language } = useLanguage();

  const [categories, setCategories] = useState([]);
  const [products, setProducts] = useState([]);

  const [loadingCategories, setLoadingCategories] = useState(true);
  const [loadingProducts, setLoadingProducts] = useState(true);

  useEffect(() => {
    let cancelled = false;

    async function loadHomeData() {
      // Fetch categories and products together
      const [categoriesResult, productsResult] = await Promise.all([
        supabase
          .from("categories")
          .select("id, name_en, name_ar, image_url")
          .order("id", { ascending: true }),

        supabase
          .from("products")
          .select("*"),
      ]);

      if (cancelled) return;

      // Handle categories
      if (categoriesResult.error) {
        console.error(
          "Customer categories error:",
          categoriesResult.error
        );
        setCategories([]);
      } else {
        console.log("Customer categories:", categoriesResult.data);
        setCategories(categoriesResult.data || []);
      }

      setLoadingCategories(false);

      // Handle products
      if (productsResult.error) {
        console.error(
          "Customer products error:",
          productsResult.error
        );
        setProducts([]);
      } else {
        console.log("All products from Supabase:", productsResult.data);
        setProducts(productsResult.data || []);
      }

      setLoadingProducts(false);
    }

    loadHomeData().catch((error) => {
      if (cancelled) return;

      console.error("Unexpected home data error:", error);

      setCategories([]);
      setProducts([]);
      setLoadingCategories(false);
      setLoadingProducts(false);
    });

    return () => {
      cancelled = true;
    };
  }, []);

  // Format category data for CategoryCard
  function formatCategory(category) {
    return {
      ...category,
      name: {
        en: category.name_en || "",
        ar: category.name_ar || "",
      },
      image: category.image_url || "",
      image_url: category.image_url || "",
    };
  }

  const isArabic = language === "ar";

  return (
    <main>
      {/* Hero Section */}
      <section id="home">
        <Hero />
      </section>

      {/* Categories Section */}
      <section id="categories" className="categories-section">
        <SectionTitle
          title={t.categories.title}
          subtitle={t.categories.subtitle}
        />

        {loadingCategories ? (
          <p className="section-message">
            {isArabic
              ? "جاري تحميل الأقسام..."
              : "Loading categories..."}
          </p>
        ) : categories.length === 0 ? (
          <p className="section-message">
            {isArabic
              ? "لا توجد أقسام متاحة."
              : "No categories available."}
          </p>
        ) : (
          <div className="categories-grid">
            {categories.map((category) => (
              <CategoryCard
                key={category.id}
                category={formatCategory(category)}
              />
            ))}
          </div>
        )}
      </section>

      {/* Featured Products Section */}
      <section id="products" className="featured-products-section">
        <SectionTitle
          title={t.products?.title || "Featured Products"}
          subtitle={
            t.products?.subtitle || "Discover our latest products"
          }
        />

        {loadingProducts ? (
          <p className="section-message">
            {isArabic
              ? "جاري تحميل المنتجات..."
              : "Loading products..."}
          </p>
        ) : products.length === 0 ? (
          <p className="section-message">
            {isArabic
              ? "لا توجد منتجات متاحة."
              : "No products available."
          }
          </p>
        ) : (
          <div className="products-grid">
            {products.slice(0, 6).map((product) => (
              <ProductCard
                key={product.id}
                product={product}
              />
            ))}
          </div>
        )}
      </section>

      {/* Checklist Banner */}
      <section id="checklist" className="checklist-banner">
        <div className="checklist-content">
          <span>💍</span>

          <h2>{t.checklist.title}</h2>

          <p>{t.checklist.subtitle}</p>

          <Link to="/checklist" className="checklist-button">
            {t.checklist.button}
          </Link>
        </div>
      </section>
    </main>
  );
}

export default Home;
