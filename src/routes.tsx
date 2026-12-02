import { lazy, Suspense } from 'react'
import { Route, Switch } from 'wouter'

// Two worlds, two chunks: the landing never pulls the app and vice versa.
const App = lazy(() => import('./App.tsx'))
const Print = lazy(() => import('./components/Print.tsx').then((m) => ({ default: m.Print })))
const Pitch = lazy(() => import('./components/Pitch.tsx').then((m) => ({ default: m.Pitch })))
const AppRoot = lazy(() => import('./app/AppRoot.tsx'))

// `?imprimir` shows the print sheets for the stand, `?pitch` the presentation
function Landing() {
  const params = new URLSearchParams(location.search)
  return params.has('imprimir') ? <Print /> : params.has('pitch') ? <Pitch /> : <App />
}

export function Routes() {
  return (
    <Suspense fallback={<div className="min-h-screen bg-coal" />}>
      <Switch>
        <Route path="/" component={Landing} />
        <Route component={AppRoot} />
      </Switch>
    </Suspense>
  )
}
