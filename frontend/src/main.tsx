import { StrictMode } from 'react'
import { createRoot, hydrateRoot } from 'react-dom/client'
import { BrowserRouter } from 'react-router'
import './styles/index.css'
import App from './App'
import { BlogDataContext, readEmbeddedBlogData } from './lib/blog'

const root = document.getElementById('root')!
const app = (
  <StrictMode>
    <BlogDataContext.Provider value={readEmbeddedBlogData()}>
      <BrowserRouter>
        <App />
      </BrowserRouter>
    </BlogDataContext.Provider>
  </StrictMode>
)

// Pages prérendues : hydratation ; serveur de développement : rendu classique.
if (root.firstElementChild) {
  hydrateRoot(root, app)
} else {
  createRoot(root).render(app)
}
