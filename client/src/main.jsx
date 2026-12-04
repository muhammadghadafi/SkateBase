import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import './index.css'
import App from './App.jsx'
import { SpotsProvider } from './store/SpotsContext.jsx'
import { FavoritesProvider } from './store/FavoritesContext.jsx'

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <SpotsProvider>
      <FavoritesProvider>
        <App />
      </FavoritesProvider>
    </SpotsProvider>
  </StrictMode>,
)