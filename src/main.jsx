import React from "react";
import ReactDOM from "react-dom/client";
import App from "./App";
import "./index.css";

import { LanguageProvider } from "./context/LanguageProvider";
import { BridalListProvider } from "./context/BridalListContext";
import { CartProvider } from "./context/CartProvider";

ReactDOM.createRoot(document.getElementById("root")).render(
  <React.StrictMode>
    <LanguageProvider>
      <BridalListProvider>
        <CartProvider>
          <App />
        </CartProvider>
      </BridalListProvider>
    </LanguageProvider>
  </React.StrictMode>
);