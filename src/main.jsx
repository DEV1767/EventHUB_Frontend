import React from 'react'
import ReactDOM from 'react-dom/client'
import App from './App.jsx'
import './index.css'

// Prevent accidental mouse-wheel / trackpad drag changes on focused number inputs across the app
document.addEventListener(
  'wheel',
  () => {
    const active = document.activeElement
    if (active && active.tagName === 'INPUT' && active.type === 'number') {
      active.blur()
    }
  },
  { passive: true }
)

ReactDOM.createRoot(document.getElementById('root')).render(
  <React.StrictMode>
    <App />
  </React.StrictMode>,
)
