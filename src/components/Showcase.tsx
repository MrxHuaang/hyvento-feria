import { useEffect, useRef, useState } from 'react'
import gsap from 'gsap'
import { ScrollTrigger } from 'gsap/ScrollTrigger'
import { useGSAP } from '@gsap/react'
import { ArrowRight } from '@phosphor-icons/react'
import { MiniSite } from './MiniSite'
import { defaults } from './Blocks'
import { Scratches, Woodcut, inkStill, type ObjectName } from './Art'
import { GENERIC_IDS, getBusiness, templateBlocks, type BusinessId, type GenericId, type ModuleId, type SectionId, type StudioState } from '../lib/config'
import { lenis, reducedMotion } from '../lib/scroll'

gsap.registerPlugin(ScrollTrigger)

/**
 * Pieces that paint real controls are left out by type, not by luck: the bookings module
 * and the FAQ block render <button>, and so does the café template. The showcase must hold
 * nothing a visitor can operate, in any state of the rotation.
 */
type ShowBusiness = Exclude<BusinessId, 'cafeteria'>
type ShowBlock = Exclude<SectionId | GenericId, 'reservas' | 'faq'>

const isGeneric = (t: ShowBlock): t is Exclude<GenericId, 'faq'> => (GENERIC_IDS as string[]).includes(t)

function sample(business: ShowBusiness, extra: ShowBlock[], modules: ModuleId[], radius: StudioState['radius'], logoPreset: number): StudioState {
  const b = getBusiness(business)
  return {
    business,
    name: '',
    tagline: '',
    brand: b.brand,
    mode: b.mode,
    font: b.font,
    radius,
    align: 'izquierda',
    photo: 0,
    filter: 'natural',
    scale: 1,
    logoPreset,
    logo: null,
    modules,
    blocks: [...templateBlocks(business), ...extra.map((type) => ({ uid: type, type, props: isGeneric(type) ? defaults(type, b, b.defaultName) : undefined }))],
  }
}

/** The pages the showcase builds, one after another. */
export const SAMPLES: StudioState[] = [
  sample('restaurante', ['catalogo', 'resenas', 'ubicacion'], ['whatsapp', 'promo'], 'recto', 0),
  sample('barberia', ['galeria', 'cifras', 'pagos'], ['ia'], 'recto', 3),
  sample('gimnasio', ['puntos', 'cinta', 'domicilios'], ['whatsapp', 'idiomas'], 'suave', 5),
  sample('pasteleria', ['catalogo', 'equipo', 'boletin'], ['promo'], 'pildora', 6),
]

export const ROTATE_MS = 6000

const STEPS: [ObjectName, string][] = [
  ['llave', 'Elige la plataforma'],
  ['tijeras', 'Arrastra los componentes'],
  ['campana', 'Envía tu idea a Hyvento'],
]

const IDLE = { id: '', label: '', n: 0 }

/**
 * Public showcase of the builder. It only shows: the frames build sample pages on their own,
 * and the one way in is the link to /app. Building needs a verified account.
 */
export function Showcase() {
  const root = useRef<HTMLElement>(null)
  const stage = useRef<HTMLDivElement>(null)
  const [n, setN] = useState(0)
  const [seen, setSeen] = useState(false)
  const [visible, setVisible] = useState(false)
  const [log, setLog] = useState('')
  const still = reducedMotion()

  const index = n % SAMPLES.length
  const state = SAMPLES[index]
  const b = getBusiness(state.business)
  // 0 keeps the wireframes until the stage is first on screen; every turn replays the build
  const buildKey = seen ? n + 1 : 0

  useEffect(() => {
    const io = new IntersectionObserver(([e]) => {
      setVisible(e.isIntersecting)
      if (e.isIntersecting) setSeen(true)
    }, { threshold: 0.2 })
    io.observe(stage.current!)
    return () => io.disconnect()
  }, [])

  // Rotation runs only while the stage is on screen, and never with reduced motion
  useEffect(() => {
    if (!visible || still) return
    const id = window.setInterval(() => setN((k) => k + 1), ROTATE_MS)
    return () => window.clearInterval(id)
  }, [visible, still])

  // Magnet, from above only: resting with the section just below the top glides it into place,
  // so the curtain always finishes parting. Scrolling on past it is never pulled back.
  useEffect(() => {
    if (!lenis) return
    const l = lenis
    let timer = 0
    const check = () => {
      const top = root.current?.getBoundingClientRect().top ?? 0
      if (top > 2 && top < window.innerHeight * 0.45) l.scrollTo(root.current!, { duration: 0.9 })
    }
    const onScroll = () => {
      window.clearTimeout(timer)
      timer = window.setTimeout(check, 140)
    }
    l.on('scroll', onScroll)
    return () => {
      l.off('scroll', onScroll)
      window.clearTimeout(timer)
    }
  }, [])

  useGSAP(
    () => {
      if (still) return
      const scrollTrigger = { trigger: root.current, start: 'top 55%' }
      gsap.from('.sc-in', { y: 40, autoAlpha: 0, duration: 1, ease: 'expo.out', stagger: 0.08, scrollTrigger })
      gsap.from('.frame-in', { y: 90, autoAlpha: 0, duration: 1.3, ease: 'expo.out', stagger: 0.15, scrollTrigger })
      gsap.from('.sc-step', { clipPath: 'inset(0 100% 0 0)', duration: 1.1, ease: 'expo.inOut', stagger: 0.14, scrollTrigger: { trigger: '.sc-steps', start: 'top 85%' } })
    },
    { scope: root },
  )

  return (
    <section ref={root} id="estudio" aria-labelledby="estudio-title" className="relative overflow-hidden border-t border-line bg-coal lg:grid lg:min-h-[100dvh] lg:grid-cols-[minmax(400px,480px)_1fr] lg:grid-rows-[auto_1fr]">
      {/* ------------------------------------------------ What and for whom */}
      <div className="px-5 pt-24 lg:border-r lg:border-line lg:px-10 lg:pt-[104px]">
        <p className="sc-in label text-mute">El constructor de Hyvento</p>
        <h2 id="estudio-title" className="sc-in display-narrow mt-4 max-w-[15ch] text-[clamp(2.7rem,12vw,3.6rem)] lg:text-[clamp(2.8rem,3.6vw,3.9rem)]">
          Arma tu aplicación web, de escritorio o móvil con piezas reales
        </h2>
        <p className="sc-in mt-5 max-w-[36ch] text-[15px] leading-relaxed text-mute lg:text-[16px]">Para quien tiene un negocio o una idea y aún no sabe explicarla a un desarrollador.</p>
      </div>

      {/* ------------------------------------------------ Stage: shows only, nothing inside can be reached */}
      <div className="relative mt-12 bg-coal-2 px-5 pt-4 pb-8 lg:col-start-2 lg:row-span-2 lg:row-start-1 lg:mt-0 lg:flex lg:flex-col lg:px-8 lg:pt-[84px]">
        <p className="sr-only">Demostración animada: una página de muestra se arma sola, bloque por bloque, dentro de un navegador y de un teléfono, y cada pocos segundos cambia por otra.</p>
        <div ref={stage} inert aria-hidden="true" data-sample={index} className="flex flex-col lg:min-h-0 lg:flex-1">
          <p key={log} className="label flex min-w-0 items-center gap-2.5 pb-3 text-mute [animation:rise_0.5s_var(--ease-out-expo)]">
            <span className="h-1.5 w-1.5 shrink-0 bg-[#2f7bff] [animation:blink_1.2s_ease-in-out_infinite]" />
            <span className="truncate">
              {b.label} · {log ? `Montando ${log.toLowerCase()}` : 'Página lista'}
            </span>
          </p>

          <div className="relative mx-auto h-[min(540px,140vw)] w-[min(262px,68vw)] lg:mx-0 lg:h-auto lg:min-h-[440px] lg:w-auto lg:flex-1">
            {/* Browser frame, laptop and up */}
            <div className="absolute inset-y-0 left-0 hidden w-[calc(100%-120px)] flex-col lg:flex">
              <Scratches className="frame-in h-4 w-full shrink-0 text-bone/80" />
              <div className="frame-in flex min-h-0 flex-1 flex-col border-[4px] border-bone bg-coal">
                <div className="flex h-10 shrink-0 items-center gap-4 border-b border-line px-4">
                  <div className="flex gap-1.5">
                    {[0, 1, 2].map((i) => (
                      <span key={i} className="h-2.5 w-2.5 rounded-full border border-bone/50" />
                    ))}
                  </div>
                  <div className="flex-1 truncate text-center text-[12px] text-mute">
                    <span className="text-bone">tuidea</span>.hyvento.co
                  </div>
                  <div className="w-12" />
                </div>
                <div className="min-h-0 flex-1">
                  <MiniSite key={n} state={state} buildKey={buildKey} focus={IDLE} onStep={setLog} />
                </div>
              </div>
            </div>

            {/* Phone: alone on small screens, in front of the browser on large ones */}
            <div className="absolute inset-0 lg:inset-auto lg:right-0 lg:bottom-0 lg:h-[min(88%,540px)] lg:w-[262px]">
              <div className="frame-in h-full overflow-hidden rounded-[38px] border-[4px] border-bone bg-coal p-[5px] shadow-[0_40px_80px_rgb(0_0_0/0.6)]">
                <div className="h-full overflow-hidden rounded-[29px]">
                  <MiniSite key={n} state={state} buildKey={buildKey} focus={IDLE} />
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* ------------------------------------------------ How it works, and the way in */}
      <div className="px-5 pt-12 pb-[14dvh] lg:border-r lg:border-line lg:px-10 lg:pt-8 lg:pb-10">
        <h3 className="sc-in label text-mute">Cómo se usa</h3>
        <ol className="sc-steps mt-4 border-b border-line">
          {STEPS.map(([object, text], i) => (
            <li key={text} className="sc-step flex items-center gap-4 border-t border-line py-3.5">
              <span className="w-11 shrink-0 text-bone" style={inkStill}>
                <Woodcut name={object} className="w-full" />
              </span>
              <span className="label w-6 shrink-0 text-mute tabular-nums">0{i + 1}</span>
              <span className="deco text-[1.15rem] !leading-[1.1] lg:text-[1.3rem]">{text}</span>
            </li>
          ))}
        </ol>
        <a href="/app" className="sc-in btn btn-solid mt-8 justify-between lg:mt-6 max-sm:w-full">
          Crear mi proyecto
          <ArrowRight size={16} weight="bold" />
        </a>
      </div>
    </section>
  )
}
