import React, { useEffect, useRef } from 'react';
import * as THREE from 'three';

interface PortalCanvasProps {
  entering: boolean;
}

function detectSoftwareGl(): boolean {
  try {
    const c = document.createElement('canvas');
    const gl = c.getContext('webgl2');
    if (!gl) return true;
    const ext = gl.getExtension('WEBGL_debug_renderer_info');
    const p = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
    const gpu = String(gl.getParameter(p) ?? '');
    gl.getExtension('WEBGL_lose_context')?.loseContext();
    return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
  } catch {
    return true;
  }
}

export const PortalCanvas: React.FC<PortalCanvasProps> = ({ entering }) => {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const enteringRef = useRef(entering);
  enteringRef.current = entering;

  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    const isSw = detectSoftwareGl();
    const renderer = new THREE.WebGLRenderer({
      antialias: !isSw,
      alpha: true,
      powerPreference: 'high-performance',
    });
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.15;
    renderer.setPixelRatio(isSw ? 1 : Math.min(window.devicePixelRatio, 2));
    renderer.setSize(container.clientWidth || window.innerWidth, container.clientHeight || window.innerHeight);
    container.innerHTML = '';
    container.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(
      48,
      (container.clientWidth || window.innerWidth) / Math.max(1, container.clientHeight || window.innerHeight),
      0.1,
      120,
    );
    camera.position.set(0, 0.25, 11.2);

    // Dramatic blue/violet dimensional portal lighting
    scene.add(new THREE.AmbientLight(0x281e46, 1.4));
    const key = new THREE.PointLight(0xa78adb, 28, 35, 1.5);
    key.position.set(0, 0, 3.2);
    scene.add(key);
    const rimL = new THREE.DirectionalLight(0x4b7be8, 1.8);
    rimL.position.set(-8, 4, 5);
    scene.add(rimL);
    const rimR = new THREE.DirectionalLight(0x8e4ce0, 1.8);
    rimR.position.set(8, -2, 5);
    scene.add(rimR);

    const portalGroup = new THREE.Group();
    scene.add(portalGroup);

    // 1. Massive Ancient Stone & Alloy Gateway Frame
    const stoneMat = new THREE.MeshStandardMaterial({
      color: 0x1d1a2e,
      roughness: 0.72,
      metalness: 0.35,
    });
    const alloyMat = new THREE.MeshStandardMaterial({
      color: 0x3b2c5e,
      roughness: 0.32,
      metalness: 0.82,
      emissive: 0x26104a,
      emissiveIntensity: 0.45,
    });

    const outerRing = new THREE.Mesh(new THREE.TorusGeometry(3.85, 0.36, 14, 64), stoneMat);
    portalGroup.add(outerRing);

    const innerTrim = new THREE.Mesh(new THREE.TorusGeometry(3.48, 0.11, 10, 64), alloyMat);
    portalGroup.add(innerTrim);

    // Carved Rune Anchor Segments around the ring
    const runeMat = new THREE.MeshBasicMaterial({
      color: 0xc2a6ff,
      transparent: true,
      opacity: 0.9,
    });
    const anchors: THREE.Mesh[] = [];
    for (let i = 0; i < 16; i += 1) {
      const a = (i / 16) * Math.PI * 2;
      const seg = new THREE.Mesh(
        new THREE.BoxGeometry(i % 2 === 0 ? 0.56 : 0.34, 0.62, 0.54),
        i % 2 === 0 ? alloyMat : stoneMat,
      );
      seg.position.set(Math.cos(a) * 3.85, Math.sin(a) * 3.85, 0.08);
      seg.rotation.z = a + Math.PI / 2;
      portalGroup.add(seg);
      anchors.push(seg);

      const glyph = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.24, 0.06), runeMat);
      glyph.position.set(Math.cos(a) * 3.85, Math.sin(a) * 3.85, 0.38);
      glyph.rotation.z = a + Math.PI / 2;
      portalGroup.add(glyph);
    }

    // 2. Swirling Dimensional Energy Arcs
    const arcGroup = new THREE.Group();
    portalGroup.add(arcGroup);
    const arcColors = [0x6f9bff, 0x7842b5, 0xa78adb];
    const arcs: THREE.Mesh[] = [];
    arcColors.forEach((hex, idx) => {
      const arc = new THREE.Mesh(
        new THREE.TorusGeometry(3.38 - idx * 0.09, 0.045 + idx * 0.012, 8, 64),
        new THREE.MeshBasicMaterial({
          color: hex,
          transparent: true,
          opacity: 0.72 - idx * 0.14,
          depthWrite: false,
        }),
      );
      arcGroup.add(arc);
      arcs.push(arc);
    });

    // Subtle energy halo disc behind the frame edge (leaves center clear for valley panorama!)
    const haloMat = new THREE.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      side: THREE.DoubleSide,
      uniforms: {
        uTime: { value: 0 },
      },
      vertexShader: `
        varying vec2 vUv;
        void main() {
          vUv = uv;
          gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
        }
      `,
      fragmentShader: `
        uniform float uTime;
        varying vec2 vUv;
        void main() {
          vec2 p = vUv * 2.0 - 1.0;
          float d = length(p);
          float swirl = sin(atan(p.y, p.x) * 8.0 + uTime * 2.6 - d * 12.0) * 0.5 + 0.5;
          float edgeGlow = smoothstep(0.62, 0.88, d) * (1.0 - smoothstep(0.88, 1.0, d));
          float ringLine = smoothstep(0.76, 0.83, d) * (1.0 - smoothstep(0.83, 0.89, d));
          vec3 col = mix(vec3(0.32, 0.45, 0.96), vec3(0.68, 0.48, 0.95), swirl);
          float alpha = (edgeGlow * 0.65 + ringLine * 0.85 * swirl);
          gl_FragColor = vec4(col, alpha);
        }
      `,
    });
    const haloDisc = new THREE.Mesh(new THREE.PlaneGeometry(8.4, 8.4), haloMat);
    haloDisc.position.z = 0.02;
    portalGroup.add(haloDisc);

    // 3. Orbiting Floating Stone Monolith Shards around the gateway
    const shards: Array<{ mesh: THREE.Mesh; radius: number; angle: number; speed: number; yOff: number }> = [];
    for (let i = 0; i < 18; i += 1) {
      const m = new THREE.Mesh(
        new THREE.DodecahedronGeometry(0.14 + (i % 3) * 0.09, 0),
        i % 3 === 0 ? alloyMat : stoneMat,
      );
      const rad = 4.6 + (i % 4) * 0.55;
      const angle = (i / 18) * Math.PI * 2;
      const yOff = ((i % 5) - 2) * 0.45;
      m.position.set(Math.cos(angle) * rad, Math.sin(angle) * rad * 0.85 + yOff, -0.5 + (i % 3) * 0.6);
      scene.add(m);
      shards.push({ mesh: m, radius: rad, angle, speed: 0.14 + (i % 3) * 0.05, yOff });
    }

    // 4. Cosmic Energy & Mist Particles
    const pCount = 260;
    const pArr = new Float32Array(pCount * 3);
    for (let i = 0; i < pCount; i += 1) {
      const a = Math.random() * Math.PI * 2;
      const r = 2.6 + Math.random() * 6.5;
      pArr[i * 3] = Math.cos(a) * r;
      pArr[i * 3 + 1] = Math.sin(a) * r * 0.8;
      pArr[i * 3 + 2] = (Math.random() - 0.5) * 9;
    }
    const pGeo = new THREE.BufferGeometry();
    pGeo.setAttribute('position', new THREE.BufferAttribute(pArr, 3));
    const pMat = new THREE.PointsMaterial({
      color: 0xc8b2ff,
      size: 0.085,
      transparent: true,
      opacity: 0.78,
      depthWrite: false,
    });
    const particles = new THREE.Points(pGeo, pMat);
    scene.add(particles);

    let disposed = false;
    let frameId = 0;
    let t = 0;
    let mouseX = 0;
    let mouseY = 0;

    const onMove = (e: MouseEvent) => {
      mouseX = (e.clientX / window.innerWidth - 0.5) * 2;
      mouseY = (e.clientY / window.innerHeight - 0.5) * 2;
    };
    const onResize = () => {
      const w = container.clientWidth || window.innerWidth;
      const h = Math.max(1, container.clientHeight || window.innerHeight);
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
    };
    window.addEventListener('mousemove', onMove);
    window.addEventListener('resize', onResize);

    const schedule = () => {
      if (disposed) return;
      if (isSw) {
        frameId = window.setTimeout(tick, 90);
      } else {
        frameId = requestAnimationFrame(tick);
      }
    };

    const tick = () => {
      if (disposed) return;
      t += isSw ? 0.09 : 0.016;
      haloMat.uniforms.uTime.value = t;

      // Subtle swirling rings
      arcGroup.rotation.z = t * 0.35;
      arcs[1].rotation.z = -t * 0.55;
      arcs[2].rotation.z = t * 0.72;
      particles.rotation.z = t * 0.08;

      shards.forEach((s, idx) => {
        const ang = s.angle + t * s.speed;
        s.mesh.position.x = Math.cos(ang) * s.radius;
        s.mesh.position.y = Math.sin(ang) * s.radius * 0.85 + Math.sin(t + idx) * 0.18;
        s.mesh.rotation.x += 0.01;
        s.mesh.rotation.y += 0.014;
      });

      // Smooth parallax camera drift OR dramatic warp zoom-through into the portal!
      if (enteringRef.current) {
        camera.position.z = THREE.MathUtils.lerp(camera.position.z, 1.4, 0.08);
        portalGroup.scale.setScalar(THREE.MathUtils.lerp(portalGroup.scale.x, 2.2, 0.06));
        key.intensity = THREE.MathUtils.lerp(key.intensity, 65, 0.09);
      } else {
        const tx = mouseX * 0.65;
        const ty = 0.25 - mouseY * 0.4;
        camera.position.x = THREE.MathUtils.lerp(camera.position.x, tx, 0.04);
        camera.position.y = THREE.MathUtils.lerp(camera.position.y, ty, 0.04);
      }
      camera.lookAt(0, 0, 0);

      renderer.render(scene, camera);
      schedule();
    };

    tick();

    return () => {
      disposed = true;
      cancelAnimationFrame(frameId);
      window.clearTimeout(frameId);
      window.removeEventListener('mousemove', onMove);
      window.removeEventListener('resize', onResize);
      renderer.dispose();
    };
  }, []);

  return <div ref={mountRef} className="absolute inset-0 w-full h-full pointer-events-none" />;
};
