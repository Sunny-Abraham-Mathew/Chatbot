import { useEffect, useState } from 'react'

const AD_DURATION = 6000

interface Advertisement {
  id: string
  title: string
  description: string
  image: string
  buttonText: string
}

function isAdvertisementList(value: unknown): value is Advertisement[] {
  return Array.isArray(value) && value.every(advertisement =>
    typeof advertisement === 'object'
    && advertisement !== null
    && 'id' in advertisement && typeof advertisement.id === 'string'
    && 'title' in advertisement && typeof advertisement.title === 'string'
    && 'description' in advertisement && typeof advertisement.description === 'string'
    && 'image' in advertisement && typeof advertisement.image === 'string'
    && 'buttonText' in advertisement && typeof advertisement.buttonText === 'string'
  )
}

export default function AdvertisementCarousel() {
  const [advertisements, setAdvertisements] = useState<Advertisement[]>([])
  const [active, setActive] = useState(0)

  useEffect(() => {
    const controller = new AbortController()

    async function loadAdvertisements() {
      try {
        const response = await fetch('/pops', { signal: controller.signal })
        if (!response.ok) {
          throw new Error(`GET /pops failed with status ${response.status}`)
        }

        const result: unknown = await response.json()
        if (!isAdvertisementList(result)) {
          throw new Error('GET /pops returned an invalid advertisement list')
        }
        setAdvertisements(result)
      } catch (error) {
        if (!controller.signal.aborted) {
          console.error('Unable to load arcade advertisements:', error)
        }
      }
    }

    void loadAdvertisements()
    return () => controller.abort()
  }, [])

  useEffect(() => {
    if (advertisements.length === 0) return

    const timer = window.setInterval(() => {
      setActive(index => (index + 1) % advertisements.length)
    }, AD_DURATION)
    return () => window.clearInterval(timer)
  }, [advertisements.length])

  const advertisement = advertisements[active]
  if (!advertisement) return null

  return (
    <aside className="ad-carousel" aria-label={advertisement.title} title={advertisement.description}>
      <div className="ad-crt-lines" />
      <div className="ad-image-wrap" aria-live="off">
        <img key={advertisement.id} src={advertisement.image} alt={`${advertisement.title}: ${advertisement.description}`} />
      </div>
    </aside>
  )
}
