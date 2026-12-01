import { Suspense, lazy, useEffect, useRef, useState } from 'react'
import gsap from 'gsap'
import { ScrollTrigger } from 'gsap/ScrollTrigger'
import { useGSAP } from '@gsap/react'
import { ArrowRight } from '@phosphor-icons/react'
import { Woodcut, inkStill, type ObjectName } from './Art'
import { lenis, reducedMotion } from '../lib/scroll'

gsap.registerPlugin(ScrollTrigger)

/**
 * The showcase paints the catalog's own pieces, which are mock-ups: none of them holds a real
 * control (plan.md §4.5), so nothing a visitor can operate ever lands in the DOM. The view and
 * the sample projects load on demand, so they stay out of the landing's first chunk.
 */
const Scene = lazy(async () => {
  const [{ ScreenView }, { SAMPLE_PROJECTS }] = await Promise.all([import('../features/builder/ScreenView'), import('../features/builder/samples')])
  return {
    default: function Scene({ index }: { index: number }) {
      const doc = SAMPLE_PROJECTS[index % SAMPLE_PROJECTS.length]
      return <ScreenView doc={doc} screen={doc.screens[0]} />
    },
  }
})

/** Platform names, in the order of the sample projects. Kept here so the legend needs no deferred code. */
export const PLATFORM_LABELS = ['Web', 'Escritorio', 'Móvil'] as const

/** Stage box of each platform: the phone is narrow, the browser and the window fill the stage. */
const BOX = [
  'w-full h-[min(400px,105vw)] lg:w-full',
  'w-full h-[min(400px,105vw)] lg:w-full',
  'mx-auto h-[min(540px,140vw)] w-[min(262px,68vw)] lg:w-[262px]',
]

export const ROTATE_MS = 6000

const STEPS: [ObjectName, string][] = [
  ['llave', 'Elige la plataforma'],
  ['tijeras', 'Arrastra los componentes'],
  ['campana', 'Envía tu idea a Hyvento'],
]

/**
 * Public showcase of the builder. It only shows: the frames rotate through sample projects on
 * their own, and the one way in is the link to /app. Building needs a verified account.
 */
export function Showcase() {
  const root = useRef<HTMLElement>(null)
  const stage = useRef<HTMLDivElement>(null)
  const [n, setN] = useState(0)
  const [visible, setVisible] = useState(false)
  const still = reducedMotion()

  const index = n % PLATFORM_LABELS.length

  useEffect(() => {
    const io = new IntersectionObserver(([e]) => {
      setVisible(e.isIntersecting)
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
      gsap.from('.frame-in', { y: 90, autoAlpha: 0, duration: 1.3, ease: 'expo.out', scrollTrigger })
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
        <p className="sr-only">Demostración animada: un proyecto de muestra de cada plataforma, web, de escritorio y móvil, se muestra dentro de su marco y cada pocos segundos cambia por otro.</p>
        <p className="label flex items-center gap-4 pb-3 text-mute">
          {PLATFORM_LABELS.map((name, i) => (
            <span key={name} className={i === index ? 'text-bone' : ''}>
              {name}
            </span>
          ))}
        </p>
        <div ref={stage} inert aria-hidden="true" data-sample={index} className="flex flex-col lg:min-h-[420px] lg:flex-1">
          <div key={index} className={`frame-in relative min-w-0 lg:h-[min(62dvh,560px)] lg:min-h-[420px] ${BOX[index]} [animation:rise_0.5s_var(--ease-out-expo)]`}>
            <Suspense fallback={<div className="h-full w-full border-[4px] border-bone/30" />}>
              <Scene index={index} />
            </Suspense>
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
