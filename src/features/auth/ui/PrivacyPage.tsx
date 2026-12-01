import { AuthLayout } from './AuthLayout.tsx'

const SECTIONS: { title: string; body: string[] }[] = [
  {
    title: 'Quién trata tus datos',
    body: [
      'Hyvento es quien trata tus datos personales, conforme a la Ley 1581 de 2012 y las normas colombianas de protección de datos.',
    ],
  },
  {
    title: 'Qué datos recogemos',
    body: [
      'Tu correo electrónico, tu nombre, los proyectos que creas en la plataforma y la fecha en que abres WhatsApp desde ella.',
    ],
  },
  {
    title: 'Para qué los usamos',
    body: [
      'Para crear y proteger tu cuenta, guardar tus proyectos, atenderte cuando nos escribes y saber cuándo pasas de la plataforma a la conversación con Hyvento.',
    ],
  },
  {
    title: 'Tus derechos',
    body: [
      'Puedes conocer los datos que tenemos sobre ti, actualizarlos, rectificarlos y pedir que los suprimamos.',
    ],
  },
  {
    title: 'Contacto',
    body: [
      'Para ejercer tus derechos o resolver dudas, escríbenos por WhatsApp o al correo que publique Hyvento.',
    ],
  },
]

/** Personal data notice (Colombia, Ley 1581 de 2012). Draft text: see the notice below. */
export function PrivacyPage() {
  return (
    <AuthLayout title="Privacidad">
      <p
        role="note"
        className="rounded-sm border border-bone/30 px-3 py-2 text-sm text-bone/80"
      >
        Texto PENDIENTE de aprobación por Hyvento.
      </p>
      <div className="mt-8 max-w-[65ch] space-y-8">
        {SECTIONS.map((s) => (
          <section key={s.title}>
            <h2 className="label">{s.title}</h2>
            {s.body.map((p) => (
              <p key={p} className="mt-3 leading-relaxed text-bone/85">
                {p}
              </p>
            ))}
          </section>
        ))}
      </div>
      <p className="mt-10">
        <a
          href="/acceso"
          className="underline underline-offset-4 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-bone"
        >
          Volver a ingresar
        </a>
      </p>
    </AuthLayout>
  )
}
