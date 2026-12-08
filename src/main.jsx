import ReactDOM from 'react-dom/client'
import { HashRouter } from 'react-router-dom'
import App from './App.jsx'
import { CartProvider } from './context/CartContext'
import { FavoritesProvider } from './context/FavoritesContext'
import { ProductsProvider } from './context/ProductsContext'
import { LanguageProvider } from './i18n/LanguageContext.jsx'

// HashRouter, not BrowserRouter: routing lives in the URL hash, so the server
// never has to rewrite unknown paths. That means no 404 on refresh, no
// .htaccess dependency, and the build also runs straight from file://.
//
// LanguageProvider sits outermost: it sets <html lang/dir>, and everything
// below it — including the product catalogue, which carries Arabic fields —
// reads the chosen language from it.
ReactDOM.createRoot(document.getElementById('root')).render(
  <HashRouter>
    <LanguageProvider>
      <ProductsProvider>
        <CartProvider>
          <FavoritesProvider>
            <App />
          </FavoritesProvider>
        </CartProvider>
      </ProductsProvider>
    </LanguageProvider>
  </HashRouter>,
)
