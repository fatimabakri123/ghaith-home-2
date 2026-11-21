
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

  const isArabic = language === "ar";

  useEffect(() => {
    let cancelled = false;

    async function loadHomeData() {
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

      if (categoriesResult.error) {
        console.error("Customer categories error:", categoriesResult.error);
        setCategories([]);
      } else {
        setCategories(categoriesResult.data || []);
      }

      setLoadingCategories(false);

      if (productsResult.error) {
        console.error("Customer products error:", productsResult.error);
        setProducts([]);
      } else {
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

  const aboutContent = {
    en: {
      eyebrow: "OUR STORY",
      title: "A Beautiful Home Starts with the Right Details",
      description:
        "At Ghaith Home, we believe every home deserves beauty, comfort, and elegance. That's why we carefully select home essentials and special pieces to make your everyday spaces feel more beautiful.",
      button: "Discover Our Story",
      decoration: "YOUR HOME, OUR PASSION",
    },
    ar: {
      eyebrow: "قصتنا",
      title: "كل بيت جميل بيبدأ بالتفاصيل الصح",
      description:
        "في غيث هوم، منؤمن إن كل بيت بيستحق الجمال والراحة والأناقة. كرمال هيك، منختار بعناية كل ما يحتاجه بيتك من أدوات منزلية وقطع مميزة لتكون كل زاوية فيه أجمل.",
      button: "اكتشف قصتنا",
      decoration: "بيتك، شغفنا",
    },
  };

  const about = isArabic ? aboutContent.ar : aboutContent.en;

  return (
    <main>
      {/* Hero Section */}
      <section id="home">
        <Hero />
      </section>

      {/* About Ghaith Home Preview */}
      <section
        className={`home-about-preview ${isArabic ? "about-preview-rtl" : ""}`}
        dir={isArabic ? "rtl" : "ltr"}
      >
        <div className="home-about-decoration">
          
         <div className="home-about-image">
  <img
    src="/image/ghaith-about.png"
    alt="Ghaith Home interior"
  />
</div>
        </div>

        <div className="home-about-content">
          <span className="home-about-eyebrow">
            {about.eyebrow}
          </span>

          <h2>{about.title}</h2>

          <p>{about.description}</p>

          <Link to="/about" className="home-about-button">
            {about.button}
            <span>{isArabic ? "←" : "→"}</span>
          </Link>
        </div>
      </section>

      {/* Categories Section */}
      <section id="categories" className="categories-section">
        <SectionTitle
          title={t.categories.title}
          subtitle={t.categories.subtitle}
        />

        {loadingCategories ? (
          <p className="section-message">
            {isArabic ? "جاري تحميل الأقسام..." : "Loading categories..."}
          </p>
        ) : categories.length === 0 ? (
          <p className="section-message">
            {isArabic ? "لا توجد أقسام متاحة." : "No categories available."}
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
          subtitle={t.products?.subtitle || "Discover our latest products"}
        />

        {loadingProducts ? (
          <p className="section-message">
            {isArabic ? "جاري تحميل المنتجات..." : "Loading products..."}
          </p>
        ) : products.length === 0 ? (
          <p className="section-message">
            {isArabic ? "لا توجد منتجات متاحة." : "No products available."}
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
