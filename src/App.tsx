import { useEffect, useState } from 'react'
import { ScrollTrigger } from 'gsap/ScrollTrigger'
import { Loader } from './components/Loader'
import { InkDefs } from './components/Art'
import { Hero, Nav } from './components/Hero'
import { Showcase } from './components/Showcase'
import { Curtain, Footer, ScrollBar } from './components/Sections'

export default function App() {
  const [ready, setReady] = useState(false)

  useEffect(() => {
    document.fonts.ready.then(() => ScrollTrigger.refresh())
  }, [])

  return (
    <>
      <Loader onDone={() => setReady(true)} />
      <InkDefs />
      <div className="grain" />
      <Nav />
      <ScrollBar />
      <main>
        <Hero ready={ready} />
        <Showcase />
      </main>
      <Footer />
      <Curtain target="#estudio" />
    </>
  )
}
