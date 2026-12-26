import { useEffect, useRef, useState } from 'react'
import { X } from 'lucide-react'

const AD_DURATION = 6000
const ADS = [
  { image: '/neon-arcade-special-offer.png', alt: 'Special offer: play both games', action: 'PLAY NOW', destination: 'games' },
  { image: '/retro-pixel-arcade-level-up.png', alt: 'Level up and play both arcade games', action: 'PLAY NOW', destination: 'games' },
  { image: '/neon-arcade-hidden-treasures.png', alt: 'Explore the hidden arcade stuffs', action: 'DISCOVER', destination: 'about' },
] as const

export default function AdvertisementCarousel() {
  const [active, setActive] = useState(0)
  const [closed, setClosed] = useState(() => sessionStorage.getItem('pixel-advertisement-closed') === 'true')
  const [transitioning, setTransitioning] = useState(false)
  const transitionTimer = useRef<number | null>(null)

  useEffect(() => {
    if (closed) return
    const timer = window.setInterval(() => {
      setTransitioning(true)
      transitionTimer.current = window.setTimeout(() => {
        setActive(value => (value + 1) % ADS.length)
        setTransitioning(false)
      }, 180)
    }, AD_DURATION)
    return () => {
      window.clearInterval(timer)
      if (transitionTimer.current !== null) window.clearTimeout(transitionTimer.current)
    }
  }, [closed])

  if (closed) return null

  const close = () => {
    sessionStorage.setItem('pixel-advertisement-closed', 'true')
    setClosed(true)
  }

  const activate = () => {
    document.getElementById(ADS[active].destination)?.scrollIntoView({ behavior: 'smooth', block: 'start' })
  }

  return (
    <aside className={`ad-carousel ${transitioning ? 'ad-transitioning' : ''}`} aria-label="Arcade advertisements">
      <div className="ad-crt-lines" />
      <button className="ad-close" onClick={close} aria-label="Close advertisement"><X size={15} /></button>
      <div className="ad-image-wrap">
        <img key={ADS[active].image} src={ADS[active].image} alt={ADS[active].alt} />
        <button className="ad-action" onClick={activate}>{ADS[active].action} <span>››</span></button>
      </div>
      <div className="ad-dots" aria-label={`Advertisement ${active + 1} of ${ADS.length}`}>
        {ADS.map((_, index) => <button key={index} className={index === active ? 'active' : ''} onClick={() => setActive(index)} aria-label={`Show advertisement ${index + 1}`} />)}
      </div>
    </aside>
  )
}
