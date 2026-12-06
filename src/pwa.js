// Registro del Service Worker (solo en producción, para no interferir con el desarrollo).
export function registerPWA() {
  if (!import.meta.env.PROD || !('serviceWorker' in navigator)) return

  window.addEventListener('load', () => {
    navigator.serviceWorker.register(`${import.meta.env.BASE_URL}sw.js`).catch((err) => {
      console.warn('No se pudo registrar el Service Worker:', err)
    })

    // Pide al navegador que no borre los datos guardados (tareas, hábitos…) por falta de espacio.
    // Es solo una petición: si no se concede, todo sigue funcionando igual.
    navigator.storage?.persist?.().catch(() => {})
  })
}
