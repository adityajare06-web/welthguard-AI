import { useEffect, useRef } from 'react'

export function SatinShaderCanvas() {
  const canvasRef = useRef<HTMLCanvasElement>(null)

  useEffect(() => {
    const canvas = canvasRef.current
    if (!canvas) return
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return

    const gl = canvas.getContext('webgl', { alpha: true, antialias: false })
    if (!gl) return

    const vsSource = `
      attribute vec2 a_pos;
      void main() {
        gl_Position = vec4(a_pos, 0.0, 1.0);
      }
    `

    const fsSource = `
      precision mediump float;
      uniform vec2 u_res;
      uniform float u_time;

      void main() {
        vec2 uv = gl_FragCoord.xy / u_res.xy;
        vec2 p = uv * 2.0 - 1.0;
        p.x *= u_res.x / max(1.0, u_res.y);

        float t = u_time * 0.18;
        float w1 = sin(p.x * 2.1 + t + sin(p.y * 1.7 - t * 0.7));
        float w2 = cos(p.y * 2.4 - t * 0.8 + cos(p.x * 1.4 + t * 0.5));
        float satin = smoothstep(-0.9, 1.1, (w1 + w2) * 0.5);

        // Deep warm obsidian base with subtle silver-emerald silk sheen
        vec3 base = vec3(0.025, 0.027, 0.033);
        vec3 sheen = vec3(0.085, 0.115, 0.105);
        vec3 highlight = vec3(0.14, 0.15, 0.17);

        float ridge = pow(max(0.0, satin), 3.0);
        vec3 col = mix(base, sheen, satin * 0.55) + highlight * ridge * 0.25;

        // Soft vignette
        float vig = 1.0 - smoothstep(0.45, 1.55, length(p * 0.75));
        gl_FragColor = vec4(col * (0.45 + 0.55 * vig), 0.72);
      }
    `

    const compile = (type: number, src: string) => {
      const sh = gl.createShader(type)
      if (!sh) return null
      gl.shaderSource(sh, src)
      gl.compileShader(sh)
      return sh
    }

    const vs = compile(gl.VERTEX_SHADER, vsSource)
    const fs = compile(gl.FRAGMENT_SHADER, fsSource)
    if (!vs || !fs) return

    const prog = gl.createProgram()
    if (!prog) return
    gl.attachShader(prog, vs)
    gl.attachShader(prog, fs)
    gl.linkProgram(prog)
    gl.useProgram(prog)

    const buf = gl.createBuffer()
    gl.bindBuffer(gl.ARRAY_BUFFER, buf)
    gl.bufferData(
      gl.ARRAY_BUFFER,
      new Float32Array([-1, -1, 1, -1, -1, 1, -1, 1, 1, -1, 1, 1]),
      gl.STATIC_DRAW
    )

    const loc = gl.getAttribLocation(prog, 'a_pos')
    gl.enableVertexAttribArray(loc)
    gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0)

    const uRes = gl.getUniformLocation(prog, 'u_res')
    const uTime = gl.getUniformLocation(prog, 'u_time')

    const resize = () => {
      const dpr = Math.min(1.5, window.devicePixelRatio || 1)
      canvas.width = Math.floor(window.innerWidth * dpr)
      canvas.height = Math.floor(window.innerHeight * dpr)
      gl.viewport(0, 0, canvas.width, canvas.height)
    }
    resize()
    window.addEventListener('resize', resize, { passive: true })

    let raf = 0
    const start = performance.now()
    const render = (now: number) => {
      gl.uniform2f(uRes, canvas.width, canvas.height)
      gl.uniform1f(uTime, (now - start) / 1000)
      gl.drawArrays(gl.TRIANGLES, 0, 6)
      raf = requestAnimationFrame(render)
    }
    raf = requestAnimationFrame(render)

    return () => {
      cancelAnimationFrame(raf)
      window.removeEventListener('resize', resize)
    }
  }, [])

  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      className="fixed inset-0 -z-20 w-full h-full pointer-events-none select-none [.light_&]:opacity-10"
    />
  )
}
