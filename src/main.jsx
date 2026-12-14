// src/main.jsx
import React from "react";
import ReactDOM from "react-dom/client";
import App from "./App";

import { BrowserRouter as Router } from "react-router-dom";
import { AuthProvider } from "./contexts/AuthContext";
import { ThemeProvider } from "./contexts/ThemeContext";
import { UserProvider } from "./contexts/UserContext";

import "./index.css";
import "./theme.css";
import "./vip/vip-themes.css";
import "./shop/shop-themes.css";
import { applyVipTheme, savedVipTheme } from "./vip/levels";
import "./styles/AppMobile.css";

// Apply the saved VIP app theme before the first paint, so it doesn't flash.
applyVipTheme(savedVipTheme());

const root = ReactDOM.createRoot(document.getElementById("root"));
root.render(
  <React.StrictMode>
    <Router>
      <AuthProvider>
        <ThemeProvider>
          <UserProvider>
            <App />
          </UserProvider>
        </ThemeProvider>
      </AuthProvider>
    </Router>
  </React.StrictMode>
);
