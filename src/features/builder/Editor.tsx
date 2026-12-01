export function Editor({ id }: { id: string }) {
  return (
    <main className="grid min-h-screen place-items-center bg-coal px-6 text-bone">
      <h1 className="display-narrow text-5xl" data-testid="editor">
        Editor · {id}
      </h1>
    </main>
  )
}
