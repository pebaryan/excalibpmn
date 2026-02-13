import BpmnJS from 'bpmn-js/dist/bpmn-viewer.production.min.js';
import rough from 'roughjs/bin/rough';

const fileInput = document.getElementById('file-input');
const dropzone = document.getElementById('dropzone');
const sampleBtn = document.getElementById('sample-btn');
const statusEl = document.getElementById('status');
const viewerEl = document.getElementById('viewer');

const viewer = new BpmnJS({
  container: viewerEl
});

function setStatus(message, isError = false) {
  statusEl.textContent = message;
  statusEl.dataset.error = isError ? 'true' : 'false';
}

function readFileText(file) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error('Could not read file.'));
    reader.onload = () => resolve(String(reader.result));
    reader.readAsText(file);
  });
}

function copyAttr(source, target, name) {
  const value = source.getAttribute(name);
  if (value !== null) {
    target.setAttribute(name, value);
  }
}

function createRoughNode(rc, shape, stroke, fill) {
  const strokeWidth = Math.max(Number(shape.getAttribute('stroke-width') || 1.6), 1.4);
  const roughness = Number(shape.getAttribute('data-roughness') || 1.7);

  const options = {
    stroke,
    strokeWidth,
    roughness,
    bowing: 1.4,
    fill,
    fillStyle: fill && fill !== 'none' ? 'hachure' : 'solid',
    fillWeight: 0.7,
    hachureGap: 7,
    preserveVertices: true,
    seed: 67
  };

  const tag = shape.tagName.toLowerCase();
  if (tag === 'rect') {
    const x = Number(shape.getAttribute('x') || 0);
    const y = Number(shape.getAttribute('y') || 0);
    const width = Number(shape.getAttribute('width') || 0);
    const height = Number(shape.getAttribute('height') || 0);
    const result = rc.rectangle(x, y, width, height, options);
    copyAttr(shape, result, 'transform');
    return result;
  }

  if (tag === 'circle') {
    const cx = Number(shape.getAttribute('cx') || 0);
    const cy = Number(shape.getAttribute('cy') || 0);
    const r = Number(shape.getAttribute('r') || 0);
    const result = rc.circle(cx, cy, r * 2, options);
    copyAttr(shape, result, 'transform');
    return result;
  }

  if (tag === 'ellipse') {
    const cx = Number(shape.getAttribute('cx') || 0);
    const cy = Number(shape.getAttribute('cy') || 0);
    const rx = Number(shape.getAttribute('rx') || 0);
    const ry = Number(shape.getAttribute('ry') || 0);
    const result = rc.ellipse(cx, cy, rx * 2, ry * 2, options);
    copyAttr(shape, result, 'transform');
    return result;
  }

  if (tag === 'polygon' || tag === 'polyline') {
    const points = (shape.getAttribute('points') || '')
      .trim()
      .split(/\s+/)
      .map((pair) => pair.split(',').map(Number))
      .filter(([x, y]) => Number.isFinite(x) && Number.isFinite(y));

    if (!points.length) {
      return null;
    }

    const result = rc.polygon(points, options);
    copyAttr(shape, result, 'transform');
    return result;
  }

  if (tag === 'line') {
    const x1 = Number(shape.getAttribute('x1') || 0);
    const y1 = Number(shape.getAttribute('y1') || 0);
    const x2 = Number(shape.getAttribute('x2') || 0);
    const y2 = Number(shape.getAttribute('y2') || 0);
    const result = rc.line(x1, y1, x2, y2, options);
    copyAttr(shape, result, 'transform');
    return result;
  }

  if (tag === 'path') {
    const d = shape.getAttribute('d');
    if (!d) {
      return null;
    }
    const result = rc.path(d, options);
    copyAttr(shape, result, 'transform');
    return result;
  }

  return null;
}

function applySketchStyle() {
  const svg = viewerEl.querySelector('svg');
  if (!svg) {
    return;
  }

  const rc = rough.svg(svg);
  const shapeSelector = [
    '.djs-visual path',
    '.djs-visual rect',
    '.djs-visual circle',
    '.djs-visual ellipse',
    '.djs-visual polygon',
    '.djs-visual polyline',
    '.djs-visual line'
  ].join(',');

  const shapes = svg.querySelectorAll(shapeSelector);

  for (const shape of shapes) {
    const className = shape.getAttribute('class') || '';
    if (
      className.includes('djs-hit') ||
      className.includes('djs-outline') ||
      shape.closest('.djs-label')
    ) {
      continue;
    }

    const originalOpacity = shape.style.opacity;
    const stroke =
      shape.getAttribute('stroke') && shape.getAttribute('stroke') !== 'none'
        ? shape.getAttribute('stroke')
        : '#2b2b2b';

    const fillAttr = shape.getAttribute('fill');
    const fill = fillAttr && fillAttr !== 'none' ? fillAttr : 'none';

    const node = createRoughNode(rc, shape, stroke, fill);
    if (!node) {
      continue;
    }

    node.classList.add('sketch-clone');
    copyAttr(shape, node, 'transform');

    shape.parentNode.insertBefore(node, shape.nextSibling);
    shape.style.opacity = originalOpacity || '0.18';
    shape.style.strokeLinecap = 'round';
    shape.style.strokeLinejoin = 'round';
  }
}

function clearSketchStyle() {
  const svg = viewerEl.querySelector('svg');
  if (!svg) {
    return;
  }

  const clones = svg.querySelectorAll('.sketch-clone');
  for (const clone of clones) {
    clone.remove();
  }

  const originals = svg.querySelectorAll('.djs-visual path, .djs-visual rect, .djs-visual circle, .djs-visual ellipse, .djs-visual polygon, .djs-visual polyline, .djs-visual line');
  for (const shape of originals) {
    shape.style.opacity = '';
    shape.style.strokeLinecap = '';
    shape.style.strokeLinejoin = '';
  }
}

async function renderXml(xml, sourceLabel = 'file') {
  try {
    clearSketchStyle();
    await viewer.importXML(xml);
    const canvas = viewer.get('canvas');
    canvas.zoom('fit-viewport', 'auto');
    applySketchStyle();
    setStatus(`Loaded ${sourceLabel}.`);
    dropzone.classList.add('hidden');
  } catch (error) {
    console.error(error);
    setStatus(`Failed to render BPMN: ${error.message}`, true);
  }
}

async function loadFromFile(file) {
  const xml = await readFileText(file);
  await renderXml(xml, file.name);
}

fileInput.addEventListener('change', async (event) => {
  const file = event.target.files?.[0];
  if (!file) {
    return;
  }

  await loadFromFile(file);
  fileInput.value = '';
});

dropzone.addEventListener('dragover', (event) => {
  event.preventDefault();
  dropzone.classList.add('dragging');
});

dropzone.addEventListener('dragleave', () => {
  dropzone.classList.remove('dragging');
});

dropzone.addEventListener('drop', async (event) => {
  event.preventDefault();
  dropzone.classList.remove('dragging');

  const file = event.dataTransfer?.files?.[0];
  if (!file) {
    return;
  }

  await loadFromFile(file);
});

sampleBtn.addEventListener('click', async () => {
  const response = await fetch('/assets/sample.bpmn');
  const xml = await response.text();
  await renderXml(xml, 'sample.bpmn');
});

fetch('/assets/sample.bpmn')
  .then((response) => response.text())
  .then((xml) => renderXml(xml, 'sample.bpmn'))
  .catch((error) => setStatus(`Could not load sample file: ${error.message}`, true));
