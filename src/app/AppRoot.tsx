import { Route, Switch } from 'wouter'
import { AccessPage } from '../features/auth/ui/AccessPage.tsx'
import { PrivacyPage } from '../features/auth/ui/PrivacyPage.tsx'
import { ResetPage } from '../features/auth/ui/ResetPage.tsx'
import { VerifyPage } from '../features/auth/ui/VerifyPage.tsx'
import { Editor } from '../features/builder/Editor.tsx'
import { ProjectsPage } from '../features/projects/ui/ProjectsPage.tsx'
import { NotFound } from '../shared/ui/NotFound.tsx'

// Composition root of the app: providers will be mounted here.
export default function AppRoot() {
  return (
    <Switch>
      <Route path="/acceso" component={AccessPage} />
      <Route path="/verificar" component={VerifyPage} />
      <Route path="/restablecer" component={ResetPage} />
      <Route path="/privacidad" component={PrivacyPage} />
      <Route path="/app" component={ProjectsPage} />
      <Route path="/app/p/:id">{(params) => <Editor id={params.id} />}</Route>
      <Route component={NotFound} />
    </Switch>
  )
}
