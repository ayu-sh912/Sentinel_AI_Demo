import React, { useRef, useEffect } from 'react';
import * as THREE from 'three';

export default function SecurityGlobe({ globalRisk }) {
  const mountRef = useRef(null);
  const riskRef = useRef(globalRisk);

  useEffect(() => { riskRef.current = globalRisk; }, [globalRisk]);

  useEffect(() => {
    const mount = mountRef.current;
    if (!mount) return;

    const w = mount.clientWidth || 300;
    const h = mount.clientHeight || 320;

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(60, w / h, 0.1, 100);
    camera.position.z = 4;

    const renderer = new THREE.WebGLRenderer({ alpha: true, antialias: true });
    renderer.setPixelRatio(window.devicePixelRatio);
    renderer.setSize(w, h);
    renderer.setClearColor(0x000000, 0);
    mount.appendChild(renderer.domElement);

    // ── Atmosphere Glow Ring ──
    const ringGeo = new THREE.TorusGeometry(1.8, 0.015, 16, 120);
    const ringMat = new THREE.MeshBasicMaterial({ color: 0x00ff87, transparent: true, opacity: 0.6 });
    const ring1 = new THREE.Mesh(ringGeo, ringMat);
    ring1.rotation.x = Math.PI / 2;
    scene.add(ring1);

    const ring2 = new THREE.Mesh(
      new THREE.TorusGeometry(1.6, 0.008, 16, 120),
      new THREE.MeshBasicMaterial({ color: 0x00d4ff, transparent: true, opacity: 0.4 })
    );
    ring2.rotation.x = Math.PI / 3;
    scene.add(ring2);

    // ── Wireframe Globe ──
    const sphereGeo = new THREE.SphereGeometry(1.5, 28, 28);
    const sphereMat = new THREE.MeshBasicMaterial({
      color: 0x00ff87, wireframe: true, transparent: true, opacity: 0.25
    });
    const sphere = new THREE.Mesh(sphereGeo, sphereMat);
    scene.add(sphere);

    // ── Inner Core ──
    const coreMat = new THREE.MeshPhongMaterial({
      color: 0x0d1627,
      emissive: 0x001a0d,
      shininess: 80,
      transparent: true,
      opacity: 0.98
    });
    const core = new THREE.Mesh(new THREE.SphereGeometry(1.45, 32, 32), coreMat);
    scene.add(core);

    // ── Lights ──
    const amb = new THREE.AmbientLight(0x001a0d, 0.5);
    scene.add(amb);
    const ptLight = new THREE.PointLight(0x00ff87, 2, 8);
    ptLight.position.set(3, 3, 3);
    scene.add(ptLight);
    const ptLight2 = new THREE.PointLight(0x00d4ff, 1, 8);
    ptLight2.position.set(-3, -1, 2);
    scene.add(ptLight2);

    // ── Floating Particles (attack nodes) ──
    const particleCount = 200;
    const positions = new Float32Array(particleCount * 3);
    const velocities = [];
    for (let i = 0; i < particleCount; i++) {
      const theta = Math.random() * Math.PI * 2;
      const phi = Math.acos(2 * Math.random() - 1);
      const r = 1.5 + Math.random() * 1.5;
      positions[i * 3] = r * Math.sin(phi) * Math.cos(theta);
      positions[i * 3 + 1] = r * Math.sin(phi) * Math.sin(theta);
      positions[i * 3 + 2] = r * Math.cos(phi);
      velocities.push({ speed: 0.002 + Math.random() * 0.003, phase: Math.random() * Math.PI * 2 });
    }
    const partGeo = new THREE.BufferGeometry();
    partGeo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    const partMat = new THREE.PointsMaterial({
      color: 0x00ff87, size: 0.04, transparent: true, opacity: 0.7,
      blending: THREE.AdditiveBlending, depthWrite: false
    });
    const particles = new THREE.Points(partGeo, partMat);
    scene.add(particles);

    // ── Scan Line ──
    const scanGeo = new THREE.TorusGeometry(1.5, 0.003, 8, 80);
    const scanMat = new THREE.MeshBasicMaterial({ color: 0x00ffaa, transparent: true, opacity: 0.9 });
    const scanLine = new THREE.Mesh(scanGeo, scanMat);
    scene.add(scanLine);

    let animId;
    let t = 0;

    const animate = () => {
      animId = requestAnimationFrame(animate);
      t += 0.01;
      const risk = riskRef.current;
      const intensity = Math.min(risk / 100, 1);

      // Color transition based on risk
      const color = new THREE.Color();
      if (intensity > 0.5) color.setHex(0xff3366);
      else if (intensity > 0.25) color.setHex(0xffaa00);
      else color.setHex(0x00ff87);

      sphereMat.color.lerp(color, 0.05);
      ringMat.color.lerp(color, 0.05);
      partMat.color.lerp(color, 0.05);
      ptLight.color.lerp(color, 0.05);

      // Rotation
      sphere.rotation.y += 0.004 + intensity * 0.015;
      sphere.rotation.x += 0.001;
      particles.rotation.y -= 0.002;
      particles.rotation.x = Math.sin(t * 0.3) * 0.1;

      // Rings
      ring1.rotation.z += 0.005 + intensity * 0.01;
      ring2.rotation.y += 0.008;

      // Scan line sweep
      scanLine.rotation.x = t * 0.8;
      scanMat.opacity = 0.5 + 0.4 * Math.sin(t * 3);

      // Pulsing core on high risk
      if (intensity > 0.5) {
        core.scale.setScalar(1 + 0.02 * Math.sin(t * 10));
      } else {
        core.scale.setScalar(1);
      }

      renderer.render(scene, camera);
    };

    animate();

    const onResize = () => {
      if (!mount) return;
      const nw = mount.clientWidth;
      const nh = mount.clientHeight;
      renderer.setSize(nw, nh);
      camera.aspect = nw / nh;
      camera.updateProjectionMatrix();
    };
    window.addEventListener('resize', onResize);

    return () => {
      window.removeEventListener('resize', onResize);
      cancelAnimationFrame(animId);
      if (mount && renderer.domElement.parentNode === mount) {
        mount.removeChild(renderer.domElement);
      }
      renderer.dispose();
      sphereGeo.dispose(); sphereMat.dispose();
      partGeo.dispose(); partMat.dispose();
      ringGeo.dispose(); ringMat.dispose();
    };
  }, []);

  return <div ref={mountRef} style={{ width: '100%', height: '100%' }} />;
}
