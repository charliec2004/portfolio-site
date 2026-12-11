import { useEffect, useRef } from 'react';

const VERTEX_SHADER = `#version 300 es
in vec2 a_position;

void main() {
  gl_Position = vec4(a_position, 0.0, 1.0);
}`;

const FRAGMENT_SHADER = `#version 300 es
precision highp float;

uniform vec2 u_resolution;
uniform vec2 u_mouse;
uniform float u_mouse_strength;
uniform float u_time;
uniform vec3 u_color;
uniform vec3 u_background;

out vec4 outColor;

float hash(vec2 p) {
  return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453);
}

float valueNoise(vec2 p) {
  vec2 i = floor(p);
  vec2 f = fract(p);
  vec2 u = f * f * (3.0 - 2.0 * f);
  return mix(
    mix(hash(i), hash(i + vec2(1.0, 0.0)), u.x),
    mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), u.x),
    u.y
  );
}

float softDot(vec2 cell, float radius) {
  float distanceToCenter = length(cell);
  float feather = max(fwidth(distanceToCenter) * 1.35, 0.012);
  return 1.0 - smoothstep(radius - feather, radius + feather, distanceToCenter);
}

void main() {
  vec2 uv = gl_FragCoord.xy / u_resolution;
  float aspect = u_resolution.x / max(u_resolution.y, 1.0);

  // The rows widen toward the bottom, giving the field a quiet sense of depth.
  float depth = smoothstep(0.02, 0.98, uv.y);
  float perspective = mix(0.48, 1.12, depth);
  vec2 plane = vec2((uv.x - 0.5) * aspect / perspective, uv.y);

  float drift = u_time * 0.018;
  plane.x += drift;

  float broadPhase = plane.x * 6.4 - u_time * 0.42;
  float broadWave = sin(broadPhase) * 0.035;
  float fineWave = sin(plane.x * 12.0 + u_time * 0.24 + uv.y * 3.0) * 0.012;
  plane.y += (broadWave + fineWave) * mix(0.35, 1.0, depth);

  vec2 mouseDelta = vec2(
    (uv.x - u_mouse.x) * aspect,
    uv.y - u_mouse.y
  );
  float mouseDistance = length(mouseDelta);
  float mouseFalloff = exp(-mouseDistance * mouseDistance * 12.0) * u_mouse_strength;
  float ripple = sin(mouseDistance * 27.0 - u_time * 1.25) * 0.024;
  plane.y += ripple * mouseFalloff;
  plane.x += mouseDelta.x * mouseFalloff * 0.025;

  vec2 density = vec2(34.0, 17.0);
  vec2 grid = plane * density;
  vec2 cell = fract(grid) - 0.5;

  float sizePulse = 0.5 + 0.5 * sin(
    floor(grid.x) * 0.34 +
    floor(grid.y) * 0.21 -
    u_time * 0.5
  );
  // The field has no edge: an elliptical, slowly breathing boundary shrinks
  // the dots to nothing, so the pattern dissolves into the page like halftone.
  // The sides fade only across their outer stretch so most of the width
  // stays full; noise keeps the boundary from reading as a straight line.
  float edgeNoise = valueNoise(vec2(uv.x * 6.0 + u_time * 0.05, uv.y * 2.5)) - 0.5;
  float sideDistance = abs(uv.x - 0.5) * 2.0 + edgeNoise * 0.12;
  float verticalDistance = abs(uv.y - 0.5) * 2.0 + edgeNoise * 0.2;
  float presence =
    (1.0 - smoothstep(0.62, 1.0, sideDistance)) *
    (1.0 - smoothstep(0.5, 1.02, verticalDistance));

  float radius = (mix(0.055, 0.092, depth) + sizePulse * 0.008) * mix(0.15, 1.0, presence);
  float dots = softDot(cell, radius);

  // Wave crests catch a little more light than troughs, which keeps the
  // motion legible on dim screens without raising the whole field.
  float crest = 0.5 + 0.5 * sin(broadPhase);
  float light = mix(0.62, 1.0, crest * crest) * mix(0.78, 1.0, depth);
  float mouseGlow = mouseFalloff * 0.35;
  float alpha = dots * presence * (light + mouseGlow) * 0.52;

  // Render an opaque surface that matches the page. This avoids the
  // browser-specific translucent WebGL compositing paths entirely.
  outColor = vec4(mix(u_background, u_color, alpha), 1.0);
}`;

function createShader(gl, type, source) {
  const shader = gl.createShader(type);
  if (!shader) return null;
  gl.shaderSource(shader, source);
  gl.compileShader(shader);
  return shader;
}

function createProgram(gl) {
  const vertexShader = createShader(gl, gl.VERTEX_SHADER, VERTEX_SHADER);
  const fragmentShader = createShader(gl, gl.FRAGMENT_SHADER, FRAGMENT_SHADER);

  if (!vertexShader || !fragmentShader) {
    if (vertexShader) gl.deleteShader(vertexShader);
    if (fragmentShader) gl.deleteShader(fragmentShader);
    return null;
  }

  const program = gl.createProgram();
  if (!program) {
    gl.deleteShader(vertexShader);
    gl.deleteShader(fragmentShader);
    return null;
  }

  gl.attachShader(program, vertexShader);
  gl.attachShader(program, fragmentShader);
  gl.linkProgram(program);
  gl.deleteShader(vertexShader);
  gl.deleteShader(fragmentShader);

  // Checking LINK_STATUS alone avoids two extra synchronous GPU compile stalls.
  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
    gl.deleteProgram(program);
    return null;
  }

  return program;
}

export default function PointWaveField({ theme }) {
  const canvasRef = useRef(null);
  const rendererRef = useRef(null);
  const themeRef = useRef(theme);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return undefined;

    let cancelled = false;
    let teardown = null;
    let initTimer = null;

    const init = () => {
      initTimer = null;
      if (cancelled) return;

      let gl;
      try {
        gl = canvas.getContext('webgl2', {
          alpha: false,
          antialias: false,
          depth: false,
          powerPreference: 'low-power',
          preserveDrawingBuffer: false,
          stencil: false,
        });
      } catch {
        canvas.hidden = true;
        return;
      }

      if (!gl) {
        canvas.hidden = true;
        return;
      }

      let program;
      try {
        program = createProgram(gl);
      } catch {
        canvas.hidden = true;
        return;
      }

      if (!program) {
        canvas.hidden = true;
        return;
      }

      const positionBuffer = gl.createBuffer();
      gl.bindBuffer(gl.ARRAY_BUFFER, positionBuffer);
      gl.bufferData(
        gl.ARRAY_BUFFER,
        new Float32Array([-1, -1, 3, -1, -1, 3]),
        gl.STATIC_DRAW
      );

      const positionLocation = gl.getAttribLocation(program, 'a_position');
      const resolutionLocation = gl.getUniformLocation(program, 'u_resolution');
      const mouseLocation = gl.getUniformLocation(program, 'u_mouse');
      const mouseStrengthLocation = gl.getUniformLocation(program, 'u_mouse_strength');
      const timeLocation = gl.getUniformLocation(program, 'u_time');
      const colorLocation = gl.getUniformLocation(program, 'u_color');
      const backgroundLocation = gl.getUniformLocation(program, 'u_background');

      gl.useProgram(program);
      gl.enableVertexAttribArray(positionLocation);
      gl.vertexAttribPointer(positionLocation, 2, gl.FLOAT, false, 0, 0);

      const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
      const finePointer = window.matchMedia('(hover: hover) and (pointer: fine)');
      const pointer = {
        currentX: 0.5,
        currentY: 0.5,
        currentStrength: 0,
        targetX: 0.5,
        targetY: 0.5,
        targetStrength: 0,
      };

      let animationFrame = null;
      let isIntersecting = true;
      let isDocumentVisible = !document.hidden;
      let startTime = performance.now();
      let pendingPointer = null;
      let hasSized = false;

      const updateColor = (nextTheme) => {
        if (nextTheme === 'dark') {
          gl.uniform3f(colorLocation, 0.945, 0.945, 0.929);
          gl.uniform3f(backgroundLocation, 0.039, 0.039, 0.039);
        } else {
          gl.uniform3f(colorLocation, 0.039, 0.039, 0.039);
          gl.uniform3f(backgroundLocation, 0.957, 0.957, 0.941);
        }
      };

      const resize = (nextWidth, nextHeight) => {
        let width = nextWidth;
        let height = nextHeight;
        if (width === undefined || height === undefined) {
          const rect = canvas.getBoundingClientRect();
          width = rect.width;
          height = rect.height;
        }
        const maxDpr = window.innerWidth <= 720 ? 1 : 1.35;
        const dpr = Math.min(window.devicePixelRatio || 1, maxDpr);
        const displayWidth = Math.max(1, Math.round(width * dpr));
        const displayHeight = Math.max(1, Math.round(height * dpr));

        if (!hasSized || canvas.width !== displayWidth || canvas.height !== displayHeight) {
          hasSized = true;
          canvas.width = displayWidth;
          canvas.height = displayHeight;
          gl.viewport(0, 0, displayWidth, displayHeight);
          gl.uniform2f(resolutionLocation, displayWidth, displayHeight);
        }
      };

      const draw = (now = performance.now()) => {
        animationFrame = null;
        if (!hasSized) resize();

        // Pointer events can arrive faster than frames. Measure layout only once
        // for the latest position, immediately before it is used.
        if (pendingPointer) {
          const { clientX, clientY } = pendingPointer;
          pendingPointer = null;
          const rect = canvas.getBoundingClientRect();
          const inside = rect.width > 0 && rect.height > 0
            && clientX >= rect.left && clientX <= rect.right
            && clientY >= rect.top && clientY <= rect.bottom;

          pointer.targetStrength = inside ? 1 : 0;
          if (inside) {
            pointer.targetX = (clientX - rect.left) / rect.width;
            pointer.targetY = 1 - ((clientY - rect.top) / rect.height);
          }
        }

        pointer.currentX += (pointer.targetX - pointer.currentX) * 0.08;
        pointer.currentY += (pointer.targetY - pointer.currentY) * 0.08;
        pointer.currentStrength += (
          pointer.targetStrength - pointer.currentStrength
        ) * 0.075;

        // The opaque full-screen triangle overwrites every pixel.
        gl.uniform2f(mouseLocation, pointer.currentX, pointer.currentY);
        gl.uniform1f(mouseStrengthLocation, pointer.currentStrength);
        gl.uniform1f(timeLocation, reducedMotion.matches ? 0 : (now - startTime) / 1000);
        gl.drawArrays(gl.TRIANGLES, 0, 3);

        if (!reducedMotion.matches && isIntersecting && isDocumentVisible) {
          animationFrame = window.requestAnimationFrame(draw);
        }
      };

      const requestDraw = () => {
        if (isIntersecting && isDocumentVisible && animationFrame === null) {
          animationFrame = window.requestAnimationFrame(draw);
        }
      };

      const onPointerMove = (event) => {
        if (reducedMotion.matches || !finePointer.matches
          || !isIntersecting || !isDocumentVisible) return;

        pendingPointer = { clientX: event.clientX, clientY: event.clientY };
        requestDraw();
      };

      const onPointerLeave = () => {
        if (reducedMotion.matches) return;
        pendingPointer = null;
        pointer.targetStrength = 0;
        requestDraw();
      };

      const onVisibilityChange = () => {
        isDocumentVisible = !document.hidden;
        if (isDocumentVisible) {
          startTime = performance.now();
          requestDraw();
        } else if (animationFrame !== null) {
          window.cancelAnimationFrame(animationFrame);
          animationFrame = null;
        }
      };

      const onMotionChange = () => {
        pendingPointer = null;
        pointer.currentStrength = 0;
        pointer.targetStrength = 0;
        requestDraw();
      };

      const onResize = (entries) => {
        const box = Array.isArray(entries) ? entries[0]?.contentRect : null;
        resize(box?.width, box?.height);
        requestDraw();
      };

      const resizeObserver = typeof ResizeObserver === 'function'
        ? new ResizeObserver(onResize)
        : null;
      const intersectionObserver = typeof IntersectionObserver === 'function'
        ? new IntersectionObserver(([entry]) => {
          isIntersecting = entry.isIntersecting;
          if (isIntersecting) {
            if (!hasSized) resize();
            requestDraw();
          } else if (animationFrame !== null) {
            window.cancelAnimationFrame(animationFrame);
            animationFrame = null;
          }
        })
        : null;

      resizeObserver?.observe(canvas);
      intersectionObserver?.observe(canvas);
      window.addEventListener('pointermove', onPointerMove, { passive: true });
      window.addEventListener('resize', onResize, { passive: true });
      document.documentElement.addEventListener('mouseleave', onPointerLeave);
      document.addEventListener('visibilitychange', onVisibilityChange);
      if (typeof reducedMotion.addEventListener === 'function') {
        reducedMotion.addEventListener('change', onMotionChange);
      } else {
        reducedMotion.addListener?.(onMotionChange);
      }

      rendererRef.current = (nextTheme) => {
        updateColor(nextTheme);
        // Paint the new colors now, in the same frame as the rest of the page,
        // so a theme crossfade never shows the canvas a frame behind.
        if (animationFrame !== null) {
          window.cancelAnimationFrame(animationFrame);
          animationFrame = null;
        }
        if (isIntersecting && isDocumentVisible) draw();
      };
      updateColor(themeRef.current);
      if (!resizeObserver) resize();
      requestDraw();

      teardown = () => {
        rendererRef.current = null;
        if (animationFrame !== null) window.cancelAnimationFrame(animationFrame);
        resizeObserver?.disconnect();
        intersectionObserver?.disconnect();
        window.removeEventListener('pointermove', onPointerMove);
        window.removeEventListener('resize', onResize);
        document.documentElement.removeEventListener('mouseleave', onPointerLeave);
        document.removeEventListener('visibilitychange', onVisibilityChange);
        if (typeof reducedMotion.removeEventListener === 'function') {
          reducedMotion.removeEventListener('change', onMotionChange);
        } else {
          reducedMotion.removeListener?.(onMotionChange);
        }
        gl.deleteBuffer(positionBuffer);
        gl.deleteProgram(program);
        // Leaving the homepage drops the canvas; free its GPU context now so
        // repeated page switches never pile up contexts awaiting collection.
        gl.getExtension('WEBGL_lose_context')?.loseContext();
      };
    };

    // Defer WebGL2 context creation and shader compilation until after first
    // paint so initial hydration stays responsive.
    const initFrame = window.requestAnimationFrame(() => {
      initTimer = window.setTimeout(init, 0);
    });

    return () => {
      cancelled = true;
      window.cancelAnimationFrame(initFrame);
      if (initTimer !== null) window.clearTimeout(initTimer);
      teardown?.();
    };
  }, []);

  // Theme changes only update uniforms; retain the compiled shaders and buffer.
  useEffect(() => {
    themeRef.current = theme;
    rendererRef.current?.(theme);
  }, [theme]);

  return (
    <div className="point-wave-field" aria-hidden="true">
      <canvas ref={canvasRef} />
    </div>
  );
}
