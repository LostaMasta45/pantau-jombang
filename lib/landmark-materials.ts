import { Mesh, MeshStandardMaterial, type Object3D } from 'three';

// Sampled from the green tank in public/artwork/ringin-contong.png.
const TANK_GREEN = 0x00703e;

export function applyLandmarkMaterials(root: Object3D) {
  root.traverse(object => {
    // The supplied GLB incorrectly exports this green drum as white.
    // Target the drum by name so white ribs and trim keep their own colors.
    if (!(object instanceof Mesh) || object.name !== 'Green_Corrugated_Tank_Drum') return;
    const materials = Array.isArray(object.material) ? object.material : [object.material];
    for (const material of materials) {
      if (material instanceof MeshStandardMaterial) material.color.setHex(TANK_GREEN);
    }
  });
}
