
import { Link } from "react-router-dom";
import { useLanguage } from "../context/useLanguage";
import "./About.css";

function About() {
  const { language } = useLanguage();
  const isArabic = language === "ar";

  const content = {
    en: {
      eyebrow: "GET TO KNOW US",
      title: "Welcome to the World of Ghaith Home",
      subtitle:
        "Your home deserves beautiful details, thoughtful choices, and a touch of elegance.",
      shop: "Explore Our Collection",
      storyEyebrow: "WHO WE ARE",
      storyTitle: "Our Story",
      story: [
        "At Ghaith Home, our goal is to help you create a beautiful, comfortable, and welcoming home. We believe that every detail matters, and that the right pieces can make every corner feel special.",
        "Our journey started with a passion for carefully selected home essentials, décor, and practical pieces that bring together quality, beauty, and everyday comfort.",
      ],
      galleryEyebrow: "INSPIRED BY BEAUTIFUL LIVING",
      galleryTitle: "Details Make the Difference",
      galleryDescription:
        "From the smallest accessories to the most special home essentials, every detail brings warmth and personality to your space.",
      whyEyebrow: "YOUR EXPERIENCE MATTERS",
      whyTitle: "Why Choose Ghaith Home?",
      reasons: [
        {
          icon: "✧",
          title: "Carefully Packed Orders",
          description:
            "Every order is handled with care and packed securely to help your items arrive safely.",
        },
        {
          icon: "⌂",
          title: "Delivery Across Lebanon",
          description:
            "Wherever you are in Lebanon, we work to bring your order right to your doorstep.",
        },
        {
          icon: "♡",
          title: "Fast Delivery",
          description:
            "Your order is expected to arrive within 2–3 working days.",
        },
      ],
      noticeTitle: "A Note Before You Order",
      notice:
        "We always do our best to offer carefully selected products and the best possible service. Since product availability may change, please contact us to confirm any details, exchanges, or replacements before placing your order.",
      contactEyebrow: "WE'RE ALWAYS HERE",
      contactTitle: "We're Here to Help!",
      contactDescription:
        "Have a question about a product, need help with your order, or want to ask about anything else? We'd love to hear from you.",
      whatsapp: "Chat on WhatsApp",
      instagram: "Follow us on Instagram",
    },

    ar: {
      eyebrow: "تعرّفوا علينا",
      title: "أهلاً بك في عالم غيث هوم",
      subtitle:
        "لأن بيتك يستحق أجمل التفاصيل، والخيارات المدروسة، ولمسة من الأناقة.",
      shop: "اكتشف تشكيلتنا",
      storyEyebrow: "من نحن",
      storyTitle: "قصتنا",
      story: [
        "هدفنا الأساسي في غيث هوم هو مساعدتك على تحويل بيتك إلى مساحة جميلة، مرتبة ومريحة. نؤمن أن كل تفصيل صغير بيصنع فرق، وأن القطع المناسبة بتعطي كل زاوية من بيتك طابعاً مميزاً ودافئاً.",
        "بدأت قصتنا من شغفنا بتقديم تشكيلة مختارة بعناية من الأدوات المنزلية والديكورات والقطع العملية التي تجمع بين الجودة العالية والذوق الراقي لتناسب كل زاوية في بيتك.",
      ],
      galleryEyebrow: "إلهام من جمال التفاصيل",
      galleryTitle: "تفاصيل تصنع الفرق",
      galleryDescription:
        "من أصغر الإكسسوارات إلى أجمل المستلزمات المنزلية، كل تفصيل بيضيف لمسة دفء وشخصية مميزة لبيتك.",
      whyEyebrow: "تجربتك تهمنا",
      whyTitle: "ليه تختار غيث هوم؟",
      reasons: [
        {
          icon: "✧",
          title: "تغليف آمن بعناية",
          description:
            "كل طلبك منتهتم فيه بكل تفاصيله، وقطعك بتتغلّف بطريقة آمنة ومتينة لتوصلك سالمة.",
        },
        {
          icon: "⌂",
          title: "دليفري لكل لبنان",
          description: "وين ما كنت بلبنان، طلبك بيوصلك لباب بيتك!",
        },
        {
          icon: "♡",
          title: "سرعة بالتوصيل",
          description: "طلبك بيوصلك خلال 2 إلى 3 أيام عمل.",
        },
      ],
      noticeTitle: "ملاحظة هامة قبل الطلب",
      notice:
        "حرصاً منا على تقديم أفضل خدمة وتأمين منتجات مختارة بعناية لكل زبائننا، ولأن بعض المنتجات قد يتغيّر توافرها، منرجو منكم التواصل معنا للتأكد من التفاصيل أو الاستفسار عن التبديل أو الاسترجاع قبل تأكيد الأوردر.",
      contactEyebrow: "نحن دائماً بقربك",
      contactTitle: "نحنا هون لمساعدتك!",
      contactDescription:
        "عندك أي سؤال؟ حابب تستفسر عن منتج معين، أو بدك تتأكد من طلبك؟ نحنا دائماً بخدمتك ويسعدنا الرد عليك.",
      whatsapp: "تواصل معنا عبر واتساب",
      instagram: "تابعنا على إنستغرام",
    },
  };

  const t = isArabic ? content.ar : content.en;

  return (
    <main
      className={`about-page ${isArabic ? "about-rtl" : "about-ltr"}`}
      dir={isArabic ? "rtl" : "ltr"}
    >
      {/* HERO */}
      <section className="about-hero">
        <div className="about-hero-content">
          <span className="about-eyebrow">{t.eyebrow}</span>

          <h1>{t.title}</h1>

          <p>{t.subtitle}</p>

          <Link to="/categories" className="about-main-button">
            {t.shop}
            <span aria-hidden="true"> ↗</span>
          </Link>

          <div className="about-hero-caption">
            <span>✧</span>
            {isArabic
              ? "تفاصيل صغيرة، فرق كبير"
              : "Little Details, Big Difference"}
          </div>
        </div>

        <div className="about-hero-image">
          <img
            src="/image/about-hero.jpeg"
            alt={isArabic ? "ديكور منزل أنيق" : "Elegant cozy living room"}
          />
          
        </div>
      </section>

      {/* STORY */}
      <section className="about-story-section">
        <div className="about-story-image">
          <img
            src="/image/about-story.jpeg"
            alt={isArabic ? "تفاصيل وديكورات منزلية" : "Beautiful home decorations"}
          />
          <span className="about-image-heart">♡</span>
        </div>

        <div className="about-story-content">
          <span className="about-eyebrow">{t.storyEyebrow}</span>
          <h2>{t.storyTitle}</h2>
          <span className="about-heading-line" />

          {t.story.map((paragraph, index) => (
            <p key={index}>{paragraph}</p>
          ))}

          <div className="about-story-signature">
            Ghaith Home <span>♡</span>
          </div>
        </div>
      </section>

      {/* TWO EXTRA IMAGES */}
      <section className="about-gallery-section">
        <div className="about-section-heading">
          <span className="about-eyebrow">{t.galleryEyebrow}</span>
          <h2>{t.galleryTitle}</h2>
          <span className="about-heading-line" />
          <p>{t.galleryDescription}</p>
        </div>

        <div className="about-gallery-grid">
          <div className="about-gallery-card about-gallery-first">
            <img
              src="/image/about-detail-1.jpeg"
              alt={isArabic ? "إكسسوارات منزلية أنيقة" : "Elegant home accessories"}
            />
            <span>{isArabic ? "جمال كل تفصيل" : "BEAUTY IN EVERY DETAIL"}</span>
          </div>

          <div className="about-gallery-card about-gallery-second">
            <img
              src="/image/about-detail-2.jpeg"
              alt={isArabic ? "مستلزمات وديكورات منزلية" : "Home essentials and décor"}
            />
            <span>{isArabic ? "لمسة من الأناقة" : "A TOUCH OF ELEGANCE"}</span>
          </div>
        </div>
      </section>

      {/* WHY CHOOSE US */}
      <section className="about-reasons-section">
        <div className="about-section-heading">
          <span className="about-eyebrow">{t.whyEyebrow}</span>
          <h2>{t.whyTitle}</h2>
          <span className="about-heading-line" />
        </div>

        <div className="about-reasons-grid">
          {t.reasons.map((reason, index) => (
            <article className="about-reason-card" key={index}>
              <div className="about-reason-icon">{reason.icon}</div>
              <h3>{reason.title}</h3>
              <p>{reason.description}</p>
            </article>
          ))}
        </div>
      </section>

      {/* NOTICE */}
      <section className="about-notice">
        <div className="about-notice-icon">!</div>
        <div>
          <h2>{t.noticeTitle}</h2>
          <p>{t.notice}</p>
        </div>
        <span className="about-notice-decoration">✧</span>
      </section>

      {/* CONTACT */}
      <section className="about-contact-section">
        <span className="about-eyebrow">{t.contactEyebrow}</span>
        <h2>{t.contactTitle}</h2>
        <p>{t.contactDescription}</p>

        <div className="about-contact-actions">
          <a
            href="https://wa.me/96171523197"
            target="_blank"
            rel="noreferrer"
            className="about-contact-button about-whatsapp"
          >
            <span>♡</span>
            {t.whatsapp}
          </a>

          <a
            href="https://www.instagram.com/ghaith._.home/"
            target="_blank"
            rel="noreferrer"
            className="about-contact-button about-instagram"
          >
            <span>◎</span>
            {t.instagram}
          </a>
        </div>

        <div className="about-contact-footer">
          GHAITH HOME <span>✧</span> DETAILS MAKE THE DIFFERENCE
        </div>
      </section>
    </main>
  );
}

export default About;
