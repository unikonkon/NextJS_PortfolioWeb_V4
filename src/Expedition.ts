import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { MeshoptDecoder } from 'three/addons/libs/meshopt_decoder.module.js';
import modelUrl from './assets/expedition.glb?url';
import { smooth } from './journeyMath';

// Blender exports indexed, untextured meshes with a baked vertex palette. The four
// skyports share one buffer. Models never need another request when revisiting a chapter.
export async function loadExpedition(signal: AbortSignal) {
  const response = await fetch(modelUrl, { signal });
  if (!response.ok) throw new Error('Could not load expedition models');
  const loader = new GLTFLoader().setMeshoptDecoder(MeshoptDecoder);
  const { scene } = await loader.parseAsync(await response.arrayBuffer(), '');
  const surface = new THREE.MeshStandardMaterial({ vertexColors: true, flatShading: true, roughness: .82 });
  function take(name: string) {
    const mesh = scene.getObjectByName(name) as THREE.Mesh<THREE.BufferGeometry, THREE.MeshStandardMaterial>;
    mesh.removeFromParent();
    mesh.material.dispose();
    mesh.material = surface;
    mesh.castShadow = mesh.receiveShadow = true;
    return mesh;
  }
  const studio = take('Studio'), rotor = take('Rotor'), lab = take('OrbitalLab');
  const port = take('Skyport'), telescope = take('Observatory');
  rotor.position.set(1.96, 3.42, -.19);
  studio.add(rotor);
  return { studio, rotor, port, lab, telescope, surface };
}

// Camera holds its composition during the text, with a small, reversible arc
// between chapters. The passenger's route and the altitude stay independent.
export function shotAt(progress: number, reduced: boolean) {
  const chapter = Math.floor(progress);
  const fraction = progress - chapter;
  const crossing = smooth((fraction - .68) / .32);
  const arc = reduced || chapter > 2 ? 0 : Math.sin(crossing * Math.PI);
  return { crossing, yaw: arc * (chapter === 1 ? -.29 : .24), zoom: 1 + .084 * arc };
}

// Place the opening island in the space reserved by CSS, independent of aspect ratio.
// The transition is driven by scroll distance, so it works in reverse and without autoplay.
export function studioFraming(host: HTMLElement) {
  const rect = document.querySelector<HTMLElement>('.hero-portrait')!.getBoundingClientRect();
  const { top, width, height } = host.getBoundingClientRect();
  const x = rect.left + rect.width / 2;
  const y = rect.top + scrollY - top + rect.height / 2;
  const scale = Math.min(rect.width / 7.35, rect.height / (width <= 800 ? 8.38 : 7.57));
  return { left: -x / scale, right: (width - x) / scale, top: y / scale,
    bottom: (y - height) / scale, scale, transition: Math.max(180, Math.min(height * .58, y + rect.height * .35)) };
}
