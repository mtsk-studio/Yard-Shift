import { mkdirSync } from 'node:fs'
mkdirSync('work', { recursive: true })
import { chromium } from 'playwright'
import { createServer } from 'vite'
import { writeFile } from 'node:fs/promises'
const serve = await createServer({ server: { port: 5472, host: '127.0.0.1', hmr: false }, logLevel: 'error' })
await serve.listen()
const b = await chromium.launch({
  executablePath: process.env.BROWSER_EXE || undefined,
  args: !process.env.BROWSER_EXE
    ? ['--enable-unsafe-swiftshader']
    : [
        '--use-angle=d3d11',
        '--ignore-gpu-blocklist',
        '--enable-gpu',
        '--disable-features=Vulkan',
        '--disable-brave-update',
        '--no-first-run',
      ],
})
const results = []
try {
  for (const mobile of [false, true]) {
    const p = await b.newPage({
      viewport: mobile ? { width: 844, height: 390 } : { width: 1440, height: 900 },
      hasTouch: mobile,
      isMobile: mobile,
      deviceScaleFactor: mobile ? 2 : 1,
    })
    p.on('pageerror', (err) => console.error(err))
    await p.goto(serve.resolvedUrls.local[0])
    await p.waitForFunction(() => globalThis.yard?.s)
    await p.waitForTimeout(600)
    for (const [n, quality] of [
      [0, 'Auto'],
      [10, 'Auto'],
      [22, 'Auto'],
      [8, 'Auto'],
      [26, 'Auto'],
      [0, 'Low'],
    ]) {
      const data = await p.evaluate(
        async ({ n, quality }) => {
          const y = window.yard,
            v = y.view,
            r = v.renderer,
            g = r.getContext(),
            a = g.getExtension('WEBGL_debug_renderer_info')
          const gpu = g.getParameter(a.UNMASKED_RENDERER_WEBGL)
          const t = performance.now()
          v.opt.quality = quality
          v.resize()
          await y.start(y.all[n])
          const cold = performance.now() - t
          await new Promise((ready) => requestAnimationFrame(() => requestAnimationFrame(ready)))
          const frames = [],
            long = []
          const obs = new PerformanceObserver((l) => long.push(...l.getEntries().map((e) => e.duration)))
          obs.observe({ entryTypes: ['longtask'] })
          let first = 0,
            last = 0,
            draws = [],
            res
          y.keys[n === 10 ? 'KeyA' : 'KeyW'] = 1
          await new Promise((resolve) => {
            function frame(t) {
              if (!first) first = t
              if (last - first > 600 && last) frames.push(t - last)
              if (t - first > 2700) y.keys[n === 10 ? 'KeyA' : 'KeyW'] = 0
              last = t
              draws.push(r.info.render.calls)
              if (t - first > 4750) resolve()
              else requestAnimationFrame(frame)
            }
            requestAnimationFrame(frame)
          })
          obs.disconnect()
          frames.sort((a, b) => a - b)
          const q = (f) => Number(frames[Math.floor(f * frames.length)]?.toFixed(1))
          return {
            gpu,
            machine: y.s.m.name,
            quality,
            profile: v.mobile ? 'emulated landscape 844x390 @2' : 'desktop 1440x900',
            buffer: [g.drawingBufferWidth, g.drawingBufferHeight],
            loadMs: Math.round(cold),
            samples: frames.length,
            p50ms: q(0.5),
            p95ms: q(0.95),
            fps: +((1000 * frames.length) / frames.reduce((a, c) => a + c, 0)).toFixed(1),
            longTasks: long,
            drawCalls: Math.max(...draws),
            triangles: r.info.render.triangles,
            memory: r.info.memory,
          }
        },
        { n, quality },
      )
      console.log(JSON.stringify(data))
      results.push(data)
      await writeFile('work/perf.json', JSON.stringify(results, null, 2))
    }
    await p.close()
  }
} finally {
  await b.close()
  await serve.close()
}
