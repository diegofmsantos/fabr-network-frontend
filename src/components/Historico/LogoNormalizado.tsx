"use client"

import { useEffect, useState } from 'react'

const cache: Record<string, string> = {}

/**
 * Recorta a margem transparente do logo e redimensiona pela ÁREA ocupada,
 * para todos os logos terem o mesmo peso visual (hNorm do protótipo).
 */
function normalizar(src: string): Promise<string> {
    if (cache[src]) return Promise.resolve(cache[src])
    return new Promise((ok) => {
        const im = new window.Image()
        im.onload = () => {
            try {
                const S = 256, c = document.createElement('canvas'); c.width = c.height = S
                const x = c.getContext('2d')!
                x.drawImage(im, 0, 0, S, S)
                const d = x.getImageData(0, 0, S, S).data
                let x0 = S, y0 = S, x1 = -1, y1 = -1
                for (let j = 0; j < S; j++) for (let i = 0; i < S; i++) if (d[(j * S + i) * 4 + 3] > 12) { if (i < x0) x0 = i; if (i > x1) x1 = i; if (j < y0) y0 = j; if (j > y1) y1 = j }
                if (x1 < 0) return ok(src)
                const w = x1 - x0 + 1, h = y1 - y0 + 1
                let s = Math.sqrt(0.36 * S * S / (w * h)); s = Math.min(s, 0.9 * S / Math.max(w, h))
                const o = document.createElement('canvas'); o.width = o.height = S
                const ox = o.getContext('2d')!; ox.imageSmoothingQuality = 'high'
                ox.drawImage(c, x0, y0, w, h, (S - w * s) / 2, (S - h * s) / 2, w * s, h * s)
                ok(cache[src] = o.toDataURL('image/png'))
            } catch { ok(src) }
        }
        im.onerror = () => ok(src)
        im.src = src
    })
}

export function LogoNormalizado({ src, alt, className = '', style }: { src: string; alt: string; className?: string; style?: React.CSSProperties }) {
    const [url, setUrl] = useState(cache[src] ?? src)
    useEffect(() => { let vivo = true; normalizar(src).then((u) => { if (vivo) setUrl(u) }); return () => { vivo = false } }, [src])
    // eslint-disable-next-line @next/next/no-img-element
    return <img src={url} alt={alt} width={128} height={128} className={className} style={style} />
}
