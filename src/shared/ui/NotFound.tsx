export function NotFound() {
  return (
    <main className="grid min-h-screen place-items-center bg-coal px-6 text-center text-bone">
      <div>
        <p className="label text-mute">404</p>
        <h1 className="display-narrow my-4 text-5xl">No encontramos esa página</h1>
        <a href="/" className="btn">
          Volver al inicio
        </a>
      </div>
    </main>
  )
}
