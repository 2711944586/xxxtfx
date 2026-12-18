import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';

const cells = [
  [0, 1, 8, 7, 6],
  [1, 2, 9, 8],
  [2, 3, 10, 9],
  [8, 9, 10, 5, 7],
  [3, 4, 11, 5, 10],
];
const cuts = [
  [0, 0], [.22, 0], [.515, 0], [.84, 0], [1, 0], [.865, 1],
  [0, 1], [.34, 1], [.385, .72], [.48, .62], [.716, .49], [1, 1],
];
const clamp = THREE.MathUtils.clamp;
const duration = 720;
const stagger = 28;
const motionTime = duration + cells.length * stagger;

function glassShape(vertices, inset, radius) {
  const points = vertices.map((point, index) => {
    const previous = vertices.at(index - 1);
    const next = vertices[(index + 1) % vertices.length];
    const incoming = point.clone().sub(previous).normalize();
    const outgoing = next.clone().sub(point).normalize();
    const left = new THREE.Vector2(incoming.y, -incoming.x);
    const right = new THREE.Vector2(outgoing.y, -outgoing.x);
    return point.clone().addScaledVector(left.clone().add(right), inset / (1 + left.dot(right)));
  });
  const shape = new THREE.Shape();
  points.forEach((point, index) => {
    const previous = points.at(index - 1);
    const next = points[(index + 1) % points.length];
    const distance = Math.min(radius, point.distanceTo(previous) * .32, point.distanceTo(next) * .32);
    const start = previous.clone().sub(point).setLength(distance).add(point);
    const end = next.clone().sub(point).setLength(distance).add(point);
    if (!index) shape.moveTo(start.x, start.y);
    else shape.lineTo(start.x, start.y);
    shape.quadraticCurveTo(point.x, point.y, end.x, end.y);
  });
  shape.closePath();
  return shape;
}

function printTexture(panelWidth, panelHeight, scale) {
  const page = document.createElement('canvas');
  page.width = Math.round(panelWidth * 1.5);
  page.height = Math.round(panelHeight * 1.5);
  const context = page.getContext('2d');
  context.scale(1.5, 1.5);
  const x = panelWidth * .18;
  const y = panelHeight * .65;
  context.strokeStyle = 'rgba(198, 203, 233, .18)';
  context.lineWidth = .65;
  for (let radius = 30 * scale; radius < 205 * scale; radius += 5 * scale) {
    context.beginPath();
    context.arc(x, y, radius, Math.PI * .75, Math.PI * 2.28);
    context.stroke();
  }
  context.fillStyle = 'rgba(227, 224, 247, .3)';
  for (let index = 0; index < 36; index++) {
    const angle = index * Math.PI / 18;
    context.fillRect(x + Math.cos(angle) * 211 * scale, y + Math.sin(angle) * 211 * scale, 1.2, 1.2);
  }
  const texture = new THREE.CanvasTexture(page);
  texture.colorSpace = THREE.SRGBColorSpace;
  return texture;
}

export function mountAuthGlass(host) {
  const renderer = new THREE.WebGLRenderer({ alpha: true, antialias: true, powerPreference: 'low-power' });
  renderer.setClearColor(0x050507, 0);
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.17;

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(30, 1, 1, 26000);
  const slab = new THREE.Group();
  scene.add(slab);
  const generator = new THREE.PMREMGenerator(renderer);
  const room = new RoomEnvironment();
  const environment = generator.fromScene(room, .028);
  scene.environment = environment.texture;
  scene.environmentIntensity = .42;
  room.dispose();
  generator.dispose();

  const key = new THREE.DirectionalLight(0xe8e5ff, 2.1);
  key.position.set(-600, 520, 760);
  const edge = new THREE.DirectionalLight(0x879bd8, .7);
  edge.position.set(540, -240, 90);
  scene.add(key, edge);

  const glowPoint = { value: new THREE.Vector3() };
  const glowAmount = { value: 0 };
  const glowSize = { value: 220 };
  const raycaster = new THREE.Raycaster();
  const pointer = new THREE.Vector2();
  const hit = new THREE.Vector3();
  const tiltTarget = new THREE.Euler();
  const printMaterial = new THREE.MeshBasicMaterial({
    transparent: true, depthWrite: false, toneMapped: false, polygonOffset: true, polygonOffsetFactor: -1,
  });
  const parts = Array.from({ length: 6 }, (_, index) => {
    const material = new THREE.MeshPhysicalMaterial({
      color: 0x17171b, metalness: .26, roughness: .36, clearcoat: .7, clearcoatRoughness: .12,
      specularIntensity: .7, iridescence: .55, iridescenceIOR: 1.3,
      iridescenceThicknessRange: [250, 650], envMapIntensity: 1,
    });
    material.onBeforeCompile = shader => {
      Object.assign(shader.uniforms, { glowPoint, glowAmount, glowSize });
      shader.vertexShader = 'varying vec3 glassWorld;\n' + shader.vertexShader.replace(
        '#include <worldpos_vertex>',
        '#include <worldpos_vertex>\nglassWorld = (modelMatrix * vec4(transformed, 1.0)).xyz;',
      );
      shader.fragmentShader = 'varying vec3 glassWorld;\nuniform vec3 glowPoint;\nuniform float glowAmount, glowSize;\n'
        + shader.fragmentShader.replace('#include <emissivemap_fragment>',
          '#include <emissivemap_fragment>\nfloat d = distance(glassWorld, glowPoint) / glowSize;\n'
          + 'totalEmissiveRadiance += vec3(.42, .37, .62) * .16 * glowAmount * exp(-1.6 * d * d);');
    };
    const group = new THREE.Group();
    const surface = new THREE.Mesh(new THREE.BufferGeometry(), material);
    const rim = new THREE.LineLoop(new THREE.BufferGeometry(),
      new THREE.LineBasicMaterial({ color: 0xb9c2da, transparent: true, opacity: .32 }));
    const print = index ? new THREE.Mesh(new THREE.BufferGeometry(), printMaterial) : null;
    group.add(surface, rim);
    if (print) group.add(print);
    slab.add(group);
    return { group, surface, rim, print, center: new THREE.Vector2(), lift: 0, speed: 0 };
  });
  const surfaces = parts.map(part => part.surface);
  let width, height, blockWidth, panelHeight, panelTop, navHeight, scale;
  let bounds, frame, lastTime = 0, lastCut = -Infinity;
  let pointerInside = false;
  let transition = { start: performance.now(), exit: false };
  let resolveExit;
  let disposed = false;

  function replaceGeometry(object, geometry) {
    object.geometry.dispose();
    object.geometry = geometry;
  }

  function cut(part, vertices, inset) {
    const depth = 13 * scale;
    part.center.set(0, 0);
    for (const vertex of vertices) part.center.add(vertex);
    part.center.divideScalar(vertices.length);
    const shape = glassShape(vertices.map(vertex => vertex.clone().sub(part.center)), inset, 20 * scale);
    const extrusion = new THREE.ExtrudeGeometry(shape, {
      depth, bevelEnabled: true, bevelThickness: 2.6 * scale, bevelSize: 2.6 * scale,
      bevelSegments: 3, steps: 1, curveSegments: 4,
    });
    extrusion.translate(0, 0, -depth);
    replaceGeometry(part.surface, extrusion);
    const rim = shape.getPoints(4).map(point => new THREE.Vector3(point.x, point.y, 2.64 * scale));
    replaceGeometry(part.rim, new THREE.BufferGeometry().setFromPoints(rim));
    if (!part.print) return;
    const geometry = new THREE.ShapeGeometry(shape, 4);
    const { position, uv } = geometry.attributes;
    for (let index = 0; index < position.count; index++) {
      const x = position.getX(index) + part.center.x;
      const y = position.getY(index) + part.center.y;
      uv.setXY(index, .5 + x / blockWidth, 1 - (height / 2 - panelTop - y) / panelHeight);
    }
    part.print.position.z = 2.68 * scale;
    replaceGeometry(part.print, geometry);
  }

  function rebuild(time, hovered) {
    const portrait = width < 650;
    const px = (pointer.x * width / 2 + blockWidth / 2) / blockWidth;
    const py = (height / 2 - pointer.y * height / 2 - panelTop) / panelHeight;
    const vertices = cuts.map(([x, y], index) => {
      if (![0, 4, 6, 11].includes(index)) {
        const inner = y > 0 && y < 1;
        x += Math.sin(time * (.31 + index * .031) + index * 1.16) * .018;
        if (inner) y += Math.sin(time * .44 + index * .81) * .035;
        const dx = x - (portrait ? py : px);
        const dy = y - (portrait ? 1 - px : py);
        const distance = Math.hypot(dx, dy);
        if (hovered && distance > .01 && distance < .6) {
          const push = (.6 - distance) * .057 / distance * glowAmount.value;
          x += dx * push;
          if (inner) y += dy * push;
        }
      }
      const [u, v] = portrait ? [1 - y, x] : [x, y];
      return new THREE.Vector2((u - .5) * blockWidth, height / 2 - panelTop - v * panelHeight);
    });
    cells.forEach((indices, index) => cut(parts[index + 1], indices.map(key => vertices[key]), 7 * scale));
  }

  function resize() {
    bounds = host.getBoundingClientRect();
    width = Math.max(1, bounds.width);
    height = Math.max(1, bounds.height);
    const marginX = width < 650 ? 16 : width * .055;
    const marginY = width < 650 ? 16 : height * .085;
    const blockHeight = height - marginY * 2;
    blockWidth = width - marginX * 2;
    scale = blockWidth / 1730;
    navHeight = blockHeight * .108;
    panelTop = marginY + navHeight + 14;
    panelHeight = Math.max(1, height - panelTop - marginY);
    camera.aspect = width / height;
    camera.position.z = height / (2 * Math.tan(THREE.MathUtils.degToRad(15)));
    camera.updateProjectionMatrix();
    renderer.setPixelRatio(Math.min(devicePixelRatio || 1, 2));
    renderer.setSize(width, height);
    const x = blockWidth / 2;
    const top = height / 2 - marginY;
    cut(parts[0], [[-x, top], [x, top], [x, top - navHeight], [-x, top - navHeight]]
      .map(([x, y]) => new THREE.Vector2(x, y)), 0);
    printMaterial.map?.dispose();
    printMaterial.map = printTexture(blockWidth, panelHeight, scale);
    printMaterial.needsUpdate = true;
    rebuild(performance.now() / 1000, false);
    lastCut = -Infinity;
  }

  function move(event) {
    if (event.pointerType === 'touch' || transition?.exit) return;
    const x = (event.clientX - bounds.left) / width;
    const y = (event.clientY - bounds.top) / height;
    pointerInside = x >= 0 && x <= 1 && y >= 0 && y <= 1;
    pointer.set(x * 2 - 1, 1 - y * 2);
  }

  function leave() { pointerInside = false; }

  function animate(time) {
    if (disposed || document.hidden) return;
    const dt = Math.min(.045, (time - (lastTime || time)) / 1000);
    lastTime = time;
    if (pointerInside) tiltTarget.set(pointer.y * .096 + .014, pointer.x * .122 - .021, 0);
    else tiltTarget.set(0, 0, 0);
    const follow = 1 - Math.exp(-dt * 5);
    slab.rotation.x += (tiltTarget.x - slab.rotation.x) * follow;
    slab.rotation.y += (tiltTarget.y - slab.rotation.y) * follow;
    let hover;
    if (pointerInside && !transition) {
      raycaster.setFromCamera(pointer, camera);
      hover = raycaster.intersectObjects(surfaces, false)[0];
      if (hover) hit.copy(hover.point);
    }
    glowPoint.value.lerp(hit, follow);
    glowAmount.value += (Number(Boolean(hover)) - glowAmount.value) * follow;
    glowSize.value = 300 * scale;
    if (!transition && time - lastCut >= 22) {
      lastCut = time;
      rebuild(time / 1000, hover);
    }
    const elapsed = transition ? time - transition.start : 0;
    parts.forEach((part, index) => {
      const active = hover?.object === part.surface;
      const difference = Number(active) - part.lift;
      part.speed += (170 * difference - 19 * part.speed) * dt;
      part.lift += part.speed * dt;
      const lift = clamp(part.lift, 0, 1.08);
      let fly = 0;
      if (transition) {
        const progress = clamp((elapsed - index * stagger) / duration, 0, 1);
        fly = transition.exit ? progress ** 3
          : -2.70158 * (progress - 1) ** 3 - 1.70158 * (progress - 1) ** 2;
      }
      const direction = part.center.x < 0 ? -1 : 1;
      part.group.position.set(part.center.x + direction * width * .8 * fly,
        part.center.y - (height * .35 + height * .65 * fly) * fly,
        lift * (index ? 50 : 32) * scale + (420 + 72 * index) * scale * fly);
      const tipX = clamp((hit.y - part.center.y) * -.0016, -.24, .24);
      const tipY = clamp((hit.x - part.center.x) * .0016, -.24, .24);
      part.group.rotation.set(tipX * lift + fly * (2.1 + index * .23), tipY * lift + fly * direction * 2.3, fly * direction * .5);
      part.surface.material.iridescence = .55 + .45 * Math.min(lift, 1);
      part.surface.material.envMapIntensity = 1 + .9 * lift;
      part.rim.material.opacity = .32 + lift * .4;
    });
    renderer.render(scene, camera);
    if (transition && elapsed >= motionTime) {
      const exiting = transition.exit;
      transition = null;
      if (exiting) {
        resolveExit?.();
        return;
      }
    }
    frame = requestAnimationFrame(animate);
  }

  const observer = new ResizeObserver(resize);
  function visibility() {
    cancelAnimationFrame(frame);
    if (document.hidden && transition?.exit) {
      resolveExit?.();
    } else if (!document.hidden && !disposed) {
      lastTime = 0;
      frame = requestAnimationFrame(animate);
    }
  }

  function destroy() {
    if (disposed) return;
    disposed = true;
    resolveExit?.();
    cancelAnimationFrame(frame);
    observer.disconnect();
    window.removeEventListener('pointermove', move);
    window.removeEventListener('blur', leave);
    document.documentElement.removeEventListener('pointerleave', leave);
    document.removeEventListener('visibilitychange', visibility);
    scene.traverse(object => {
      object.geometry?.dispose();
      if (object.material && object.material !== printMaterial) object.material.dispose();
    });
    printMaterial.map?.dispose();
    printMaterial.dispose();
    environment.dispose();
    renderer.dispose();
    renderer.domElement.remove();
  }

  renderer.domElement.addEventListener('webglcontextlost', destroy, { once: true });
  try {
    resize();
    host.append(renderer.domElement);
    observer.observe(host);
    window.addEventListener('pointermove', move, { passive: true });
    window.addEventListener('blur', leave);
    document.documentElement.addEventListener('pointerleave', leave);
    document.addEventListener('visibilitychange', visibility);
    frame = requestAnimationFrame(animate);
  } catch (error) {
    destroy();
    throw error;
  }

  return {
    exit() {
      if (disposed || document.hidden) return Promise.resolve();
      pointerInside = false;
      transition = { start: performance.now(), exit: true };
      return new Promise(resolve => { resolveExit = resolve; });
    },
    destroy,
  };
}
