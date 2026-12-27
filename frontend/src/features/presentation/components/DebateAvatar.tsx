import { useEffect, useRef, useState, type RefObject } from 'react';
import type { DebateSpeechCue } from '../hooks/useDebateSpeech';

const WIDTH = 1536;
const HEIGHT = 512;

const vertexSource = `
attribute vec2 a_position;
varying vec2 v_uv;
void main() {
  v_uv = vec2((a_position.x + 1.0) * 0.5, (1.0 - a_position.y) * 0.5);
  gl_Position = vec4(a_position, 0.0, 1.0);
}
`;

// The panoramic neutral texture and speaking portrait share the same person.
// The facial rig uses portrait coordinates and maps them into the wider scene.
const fragmentSource = `
precision mediump float;
varying vec2 v_uv;
uniform sampler2D u_neutral;
uniform sampler2D u_talking;
uniform vec3 u_pose;
uniform float u_blink;
uniform float u_mouth;
uniform float u_round;
uniform float u_breath;

const vec2 size = vec2(1024.0, 768.0);
const vec2 panoramaSize = vec2(2172.0, 724.0);
const vec2 portraitAnchor = vec2(521.0, 410.0);
const vec2 panoramaAnchor = vec2(1096.0, 360.0);
const vec2 portraitScale = vec2(0.89, 0.88);

vec2 toPanorama(vec2 portraitPoint) {
  return (portraitPoint - portraitAnchor) * portraitScale + panoramaAnchor;
}

float influence(vec2 position, vec2 center, vec2 radius) {
  return 1.0 - smoothstep(0.55, 1.15, length((position - center) / radius));
}

vec2 blinkEye(vec2 position, vec2 center) {
  float horizontal = 1.0 - smoothstep(17.0, 34.0, abs(position.x - center.x));
  float strength = horizontal * u_blink;
  float offset = position.y - center.y;
  float distance = abs(offset);
  float aperture = mix(9.0, 0.5, strength);
  if (distance < 24.0) {
    float expanded = distance < aperture
      ? distance / aperture * 9.0
      : 9.0 + (distance - aperture) / (24.0 - aperture) * 15.0;
    position.y = center.y + sign(offset) * expanded;
  }
  return position;
}

void main() {
  vec2 pixel = (v_uv * panoramaSize - panoramaAnchor) / portraitScale + portraitAnchor;
  float head = influence(pixel, vec2(520.0, 263.0), vec2(256.0, 296.0));
  float shoulder = influence(pixel, vec2(525.0, 690.0), vec2(452.0, 268.0));

  vec2 pivot = vec2(520.0, 475.0);
  vec2 relative = pixel - pivot;
  float angle = u_pose.z * head;
  float cosine = cos(angle);
  float sine = sin(angle);
  vec2 position = pivot + mat2(cosine, -sine, sine, cosine) * relative;
  position -= u_pose.xy * head;
  position.y -= u_breath * shoulder;

  position = blinkEye(position, vec2(456.0, 270.0));
  position = blinkEye(position, vec2(583.0, 270.0));

  vec2 center = vec2(521.0, 420.0);
  float mouthRegion = influence(position, center, vec2(128.0, 94.0));
  float lowerJaw = smoothstep(400.0, 445.0, position.y) * mouthRegion;
  vec2 neutralPosition = position;
  vec2 talkingPosition = position;
  neutralPosition.y -= u_mouth * (2.0 * mouthRegion + 13.0 * lowerJaw);
  talkingPosition.y += (1.0 - u_mouth) * (2.0 * mouthRegion + 13.0 * lowerJaw);
  talkingPosition.x += (position.x - center.x) * u_round * 0.13 * mouthRegion;

  vec4 neutral = texture2D(u_neutral, toPanorama(neutralPosition) / panoramaSize);
  vec4 talking = texture2D(u_talking, talkingPosition / size);
  gl_FragColor = mix(neutral, talking, u_mouth * mouthRegion);
}
`;

function createShader(gl: WebGLRenderingContext, type: number, source: string) {
  const shader = gl.createShader(type);
  if (!shader) return null;
  gl.shaderSource(shader, source);
  gl.compileShader(shader);
  if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) {
    gl.deleteShader(shader);
    return null;
  }
  return shader;
}

function createTexture(gl: WebGLRenderingContext, image: HTMLImageElement, unit: number) {
  const texture = gl.createTexture();
  gl.activeTexture(gl.TEXTURE0 + unit);
  gl.bindTexture(gl.TEXTURE_2D, texture);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
  gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, image);
  return texture;
}

function loadImage(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const image = new Image();
    image.onload = () => resolve(image);
    image.onerror = reject;
    image.src = src;
  });
}

function mouthExpression(now: number, cue: DebateSpeechCue | null) {
  const elapsed = cue ? Math.max(0, (now - cue.at) / 1000) : 1;
  const vowel = cue?.word.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase() ?? '';
  const rounded = /[ou]/.test(vowel);
  const opening = /[aeo]/.test(vowel) ? 1 : 0.72;
  // Word boundaries pace the syllable. Voices with no boundary events still
  // receive a smooth, variable articulation envelope while playback is active.
  const pulse =
    elapsed < 0.38
      ? Math.sin(Math.PI * Math.min(1, elapsed / 0.38))
      : Math.abs(Math.sin((elapsed - 0.38) * 10.8)) ** 1.6;
  return { opening: 0.12 + pulse * opening * 0.88, rounded: rounded ? 1 : 0 };
}

interface DebateAvatarProps {
  speaking: boolean;
  listening: boolean;
  thinking: boolean;
  speechCue: RefObject<DebateSpeechCue | null>;
}

export function DebateAvatar({ speaking, listening, thinking, speechCue }: DebateAvatarProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const mode = useRef({ speaking, listening, thinking });
  mode.current = { speaking, listening, thinking };
  const [ready, setReady] = useState(false);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const gl = canvas.getContext('webgl', { alpha: false, antialias: false });
    if (!gl) return;

    const program = gl.createProgram();
    const vertex = createShader(gl, gl.VERTEX_SHADER, vertexSource);
    const fragment = createShader(gl, gl.FRAGMENT_SHADER, fragmentSource);
    if (!program || !vertex || !fragment) return;
    gl.attachShader(program, vertex);
    gl.attachShader(program, fragment);
    gl.linkProgram(program);
    if (!gl.getProgramParameter(program, gl.LINK_STATUS)) return;

    // biome-ignore lint/correctness/useHookAtTopLevel: WebGL method, not a React hook.
    gl.useProgram(program);
    gl.viewport(0, 0, canvas.width, canvas.height);
    const buffer = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW);
    const position = gl.getAttribLocation(program, 'a_position');
    gl.enableVertexAttribArray(position);
    gl.vertexAttribPointer(position, 2, gl.FLOAT, false, 0, 0);

    const pose = gl.getUniformLocation(program, 'u_pose');
    const blink = gl.getUniformLocation(program, 'u_blink');
    const mouth = gl.getUniformLocation(program, 'u_mouth');
    const round = gl.getUniformLocation(program, 'u_round');
    const breath = gl.getUniformLocation(program, 'u_breath');

    let textures: (WebGLTexture | null)[] = [];
    let frame = 0;
    let disposed = false;
    let start = 0;
    let nextBlink = 2.3;
    let mouthOpening = 0;
    let mouthRound = 0;
    const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    function render(now: number) {
      if (disposed || !gl) return;
      if (!start) start = now;
      const time = (now - start) / 1000;
      const { speaking: talking, listening: hearing, thinking: considering } = mode.current;

      if (time > nextBlink + 0.2) nextBlink = time + 2.6 + Math.sin(time * 0.7) * 1.1;
      const blinkPhase = (time - nextBlink) / 0.2;
      const eyelid = blinkPhase >= 0 && blinkPhase <= 1 ? Math.sin(blinkPhase * Math.PI) : 0;
      const expression = talking
        ? mouthExpression(now, speechCue.current)
        : { opening: 0, rounded: 0 };
      mouthOpening += (expression.opening - mouthOpening) * 0.3;
      mouthRound += (expression.rounded - mouthRound) * 0.24;

      const gesture = hearing ? Math.sin(time * 1.9) * 4 : talking ? Math.sin(time * 2.1) * 6 : 0;
      const headX = Math.sin(time * 0.78) * 5 + (considering ? -4 : 0);
      const headY = Math.sin(time * 1.08) * 3 + gesture;
      const tilt = Math.sin(time * 0.54) * 0.021 + (considering ? 0.013 : 0);
      gl.uniform3f(
        pose,
        reducedMotion ? 0 : headX,
        reducedMotion ? 0 : headY,
        reducedMotion ? 0 : tilt,
      );
      gl.uniform1f(blink, reducedMotion ? 0 : eyelid);
      gl.uniform1f(mouth, mouthOpening);
      gl.uniform1f(round, mouthRound);
      gl.uniform1f(breath, reducedMotion ? 0 : Math.sin(time * 1.45) * 2.5);
      gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
      frame = requestAnimationFrame(render);
    }

    Promise.all([
      loadImage('/debate-avatar-panorama.webp'),
      loadImage('/debate-avatar-speaking.webp'),
    ])
      .then(([neutral, talking]) => {
        if (disposed) return;
        textures = [createTexture(gl, neutral, 0), createTexture(gl, talking, 1)];
        gl.uniform1i(gl.getUniformLocation(program, 'u_neutral'), 0);
        gl.uniform1i(gl.getUniformLocation(program, 'u_talking'), 1);
        setReady(true);
        frame = requestAnimationFrame(render);
      })
      .catch(() => {});

    return () => {
      disposed = true;
      cancelAnimationFrame(frame);
      textures.forEach((texture) => gl.deleteTexture(texture));
      gl.deleteBuffer(buffer);
      gl.deleteShader(vertex);
      gl.deleteShader(fragment);
      gl.deleteProgram(program);
    };
  }, [speechCue]);

  return (
    <div className="absolute inset-0">
      {!ready && (
        <img
          src="/debate-avatar-panorama.webp"
          alt=""
          className="absolute inset-0 size-full object-cover object-center motion-safe:animate-[debate-avatar-idle_4s_ease-in-out_infinite]"
        />
      )}
      <canvas
        ref={canvasRef}
        width={WIDTH}
        height={HEIGHT}
        role="img"
        aria-label="Nhân vật đối thủ AI người Việt đang chuyển động"
        className={`absolute inset-0 size-full object-cover object-center ${ready ? 'opacity-100' : 'opacity-0'}`}
        data-animation-ready={ready}
      />
    </div>
  );
}
