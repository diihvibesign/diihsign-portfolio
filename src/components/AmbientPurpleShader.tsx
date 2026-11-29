import { useEffect, useRef } from "react";

interface AmbientPurpleShaderProps {
  theme: "dark" | "light";
}

const VERT_SRC = `
  attribute vec2 aPos;
  varying vec2 vUv;
  void main() {
    vUv = aPos * 0.5 + 0.5;
    gl_Position = vec4(aPos, 0.0, 1.0);
  }
`;

const FRAG_SRC = `
  precision mediump float;
  uniform float uTime;
  uniform vec2 uResolution;
  uniform float uIsDark;
  varying vec2 vUv;

  // Lightweight smooth domain-warped silk flow (zero expensive noise textures)
  float waveField(vec2 p, float t) {
    vec2 q = p;
    q.x += 0.35 * sin(p.y * 2.1 + t * 0.32);
    q.y += 0.35 * cos(p.x * 1.8 - t * 0.26);
    float f = sin(q.x * 2.4 + t * 0.22) * cos(q.y * 2.2 - t * 0.18);
    f += 0.5 * sin((q.x + q.y) * 3.1 - t * 0.28);
    return f * 0.35 + 0.5;
  }

  void main() {
    vec2 uv = vUv;
    float aspect = uResolution.x / max(1.0, uResolution.y);
    vec2 p = (uv - 0.5) * vec2(aspect, 1.0);

    float t = uTime;
    float w1 = waveField(p * 1.15, t);
    float w2 = waveField(p * 1.75 + vec2(1.4, -0.9), -t * 0.75);
    float silk = smoothstep(0.18, 0.88, mix(w1, w2, 0.45));

    // Gentle radial breathing focus so center stays serene and readable
    float rad = length(p * vec2(0.85, 1.05));
    float vignette = smoothstep(1.35, 0.15, rad);
    float ribbonGlow = exp(-pow(p.y + 0.22 * sin(p.x * 1.6 + t * 0.25), 2.0) * 3.2) * 0.42;

    if (uIsDark > 0.5) {
      // Deep obsidian-violet canvas with luminous #7a4df5 silk undertones
      vec3 baseCol = vec3(0.039, 0.024, 0.078);   // #0a0614
      vec3 midViolet = vec3(0.118, 0.067, 0.255); // #1e1141
      vec3 accent = vec3(0.478, 0.302, 0.961);    // #7a4df5

      vec3 col = mix(baseCol, midViolet, silk * (0.55 + 0.45 * vignette));
      col += accent * (ribbonGlow * 0.24 + pow(silk, 3.0) * 0.14) * vignette;
      gl_FragColor = vec4(col, 1.0);
    } else {
      // Soft porcelain-lavender canvas with subtle sunlit violet currents
      vec3 baseCol = vec3(0.961, 0.949, 0.984);   // #f5f2fb
      vec3 softLilac = vec3(0.906, 0.875, 0.976); // #e7dff9
      vec3 accent = vec3(0.478, 0.302, 0.961);    // #7a4df5

      vec3 col = mix(baseCol, softLilac, silk * 0.75);
      col = mix(col, accent, (ribbonGlow * 0.065 + pow(silk, 3.0) * 0.035) * vignette);
      gl_FragColor = vec4(col, 1.0);
    }
  }
`;

function isSoftwareRenderer(): boolean {
  try {
    const c = document.createElement("canvas");
    const gl = c.getContext("webgl");
    if (!gl) return true;
    const ext = gl.getExtension("WEBGL_debug_renderer_info");
    const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
    const gpu = String(gl.getParameter(param) || "");
    gl.getExtension("WEBGL_lose_context")?.loseContext();
    return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
  } catch {
    return true;
  }
}

export function AmbientPurpleShader({ theme }: AmbientPurpleShaderProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const themeRef = useRef(theme);
  themeRef.current = theme;

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const reducedMotion = window.matchMedia(
      "(prefers-reduced-motion: reduce)"
    ).matches;
    if (reducedMotion || isSoftwareRenderer()) {
      return;
    }

    const gl = canvas.getContext("webgl", {
      alpha: false,
      antialias: false,
      depth: false,
      stencil: false,
      powerPreference: "low-power",
      preserveDrawingBuffer: false,
    });
    if (!gl) return;

    const compile = (type: number, src: string) => {
      const sh = gl.createShader(type);
      if (!sh) return null;
      gl.shaderSource(sh, src);
      gl.compileShader(sh);
      if (!gl.getShaderParameter(sh, gl.COMPILE_STATUS)) {
        gl.deleteShader(sh);
        return null;
      }
      return sh;
    };

    const vs = compile(gl.VERTEX_SHADER, VERT_SRC);
    const fs = compile(gl.FRAGMENT_SHADER, FRAG_SRC);
    if (!vs || !fs) return;

    const prog = gl.createProgram();
    if (!prog) return;
    gl.attachShader(prog, vs);
    gl.attachShader(prog, fs);
    gl.linkProgram(prog);
    if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) return;

    gl.useProgram(prog);

    // Single fullscreen triangle covering clip space [-1, 3]
    const buf = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, buf);
    gl.bufferData(
      gl.ARRAY_BUFFER,
      new Float32Array([-1, -1, 3, -1, -1, 3]),
      gl.STATIC_DRAW
    );

    const aPos = gl.getAttribLocation(prog, "aPos");
    gl.enableVertexAttribArray(aPos);
    gl.vertexAttribPointer(aPos, 2, gl.FLOAT, false, 0, 0);

    const uTime = gl.getUniformLocation(prog, "uTime");
    const uResolution = gl.getUniformLocation(prog, "uResolution");
    const uIsDark = gl.getUniformLocation(prog, "uIsDark");

    let w = 1;
    let h = 1;
    let isMobile = window.innerWidth < 768;

    const resize = () => {
      isMobile = window.innerWidth < 768;
      // Smooth low-frequency shader looks identical at 0.6x–0.75x scale with minimal GPU fill rate
      const scale = isMobile ? 0.55 : 0.75;
      w = Math.max(1, Math.floor(window.innerWidth * scale));
      h = Math.max(1, Math.floor(window.innerHeight * scale));
      canvas.width = w;
      canvas.height = h;
      gl.viewport(0, 0, w, h);
    };

    resize();

    let rafId = 0;
    let disposed = false;
    let lastDraw = 0;
    const start = performance.now();

    const draw = (now: number) => {
      if (disposed) return;
      rafId = requestAnimationFrame(draw);
      if (document.hidden) return;

      // Gentle 30fps desktop / 20fps mobile cadence keeps device cool
      const minInterval = isMobile ? 50 : 33;
      if (now - lastDraw < minInterval) return;
      lastDraw = now;

      const elapsed = (now - start) / 1000;
      gl.uniform1f(uTime, elapsed);
      gl.uniform2f(uResolution, w, h);
      gl.uniform1f(uIsDark, themeRef.current === "dark" ? 1.0 : 0.0);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
    };

    rafId = requestAnimationFrame(draw);

    const onResize = () => {
      if (isMobile && Math.abs(window.innerWidth * 0.55 - w) < 4) return;
      resize();
    };
    window.addEventListener("resize", onResize, { passive: true });

    return () => {
      disposed = true;
      cancelAnimationFrame(rafId);
      window.removeEventListener("resize", onResize);
      gl.deleteBuffer(buf);
      gl.deleteProgram(prog);
      gl.deleteShader(vs);
      gl.deleteShader(fs);
    };
  }, []);

  return (
    <div
      aria-hidden="true"
      className="fixed inset-0 z-0 pointer-events-none overflow-hidden"
      style={{
        background:
          theme === "dark"
            ? "radial-gradient(ellipse 90% 70% at 50% 25%, #1d1042 0%, #0d071b 52%, #080412 100%)"
            : "radial-gradient(ellipse 90% 70% at 50% 25%, #ebe4fb 0%, #f4f1fa 55%, #f7f4fc 100%)",
      }}
    >
      <canvas
        ref={canvasRef}
        className="w-full h-full block"
      />
    </div>
  );
}
