import {Box3, Group, Mesh, PerspectiveCamera, Vector3} from 'three';

export type LandmarkBounds = {halfHeight: number; radius: number};
const viewDirection = new Vector3(.65, .27, 1).normalize();
const viewRight = new Vector3().crossVectors(new Vector3(0, 1, 0), viewDirection).normalize();
const viewUp = new Vector3().crossVectors(viewDirection, viewRight).normalize();

export function centerLandmark(model: Group): LandmarkBounds {
  const box = new Box3().setFromObject(model);
  model.position.sub(box.getCenter(new Vector3()));
  model.updateMatrixWorld(true);
  const point = new Vector3();
  let radius = 0;
  model.traverse(object => {
    if (!(object instanceof Mesh)) return;
    const positions = object.geometry.getAttribute('position');
    for (let i = 0; i < positions.count; i++) {
      point.fromBufferAttribute(positions, i).applyMatrix4(object.matrixWorld);
      radius = Math.max(radius, Math.hypot(point.x, point.z));
    }
  });
  return {halfHeight: (box.max.y - box.min.y) / 2, radius};
}

export function fitLandmarkCamera(camera: PerspectiveCamera, aspect: number, bounds: LandmarkBounds) {
  const vertical = Math.tan(camera.fov * Math.PI / 360) * .94;
  const horizontal = vertical * aspect;
  let distance = 0;
  // Fit an upright cylinder, keeping the entire silhouette inside the frame
  // at every yaw angle rather than only at the initial orientation.
  for (const [axis, tangent] of [[viewUp, vertical], [viewRight, horizontal]] as const) {
    for (const sign of [-1, 1]) {
      const normal = viewDirection.clone().addScaledVector(axis, sign / tangent);
      distance = Math.max(distance, bounds.halfHeight * Math.abs(normal.y) + bounds.radius * Math.hypot(normal.x, normal.z));
    }
  }
  camera.aspect = aspect;
  camera.position.copy(viewDirection).multiplyScalar(distance);
  camera.lookAt(0, 0, 0);
  camera.updateProjectionMatrix();
}
