import { sculptureCopy as copy } from '../config/experience.js';
import { createPostcard } from '../graphics/export.js';
import { finalSculpture, frontPose } from '../graphics/shape.js';
import { captureGesture } from '../interaction/pointer.js';

/** @typedef {import('../core/state.js').Snapshot} Snapshot */
/** @typedef {{yaw: number, pitch: number}} ViewAngle */

/**
 * @param {ReturnType<typeof import('./view.js').createView>} view
 * @param {ReturnType<typeof import('../graphics/stage.js').createStage>} stage
 * @param {{snapshot: () => Snapshot, enabled: () => boolean, signal: AbortSignal,
 * owner: import('../interaction/pointer.js').PointerOwner}} context
 */
export function createGallery(view, stage, { snapshot, enabled, signal, owner }) {
  const { orbit } = view.art;
  const { save, openImage, svgDownload } = view.controls;
  /** @type {ViewAngle} */
  let angle = { yaw: 0, pitch: 0 };
  /** @type {{x: number, y: number, angle: ViewAngle} | null} */
  let drag = null;
  /** @type {string | null} */
  let download = null;
  let exporting = false;
  let visit = 0;

  /** @param {ViewAngle} [position] */
  function paint(position = angle) {
    if (!enabled()) return;
    stage.apply({ ...finalSculpture(snapshot()), pose: { ...frontPose, ...position } });
  }
  /** @param {number} yaw @param {number} pitch */
  function limited(yaw, pitch) {
    return { yaw: Math.max(-35, Math.min(35, yaw)), pitch: Math.max(-15, Math.min(15, pitch)) };
  }
  /** @param {import('../interaction/pointer.js').Point} point */
  function positionAt(point) {
    return drag ? limited(drag.angle.yaw + (point.x - drag.x) * 115, drag.angle.pitch + (point.y - drag.y) * 68) : angle;
  }
  const cancel = captureGesture(orbit, {
    start({ x, y }) { if (enabled()) drag = { x, y, angle }; },
    move(point) { if (drag) paint(positionAt(point)); },
    end(point) {
      if (!drag) return;
      angle = positionAt(point);
      drag = null;
      paint();
    },
    cancel() { drag = null; paint(); },
  }, signal, owner);
  orbit.addEventListener('keydown', (event) => {
    if (!enabled() || event.altKey || event.ctrlKey || event.metaKey || event.shiftKey) return;
    const key = event.key;
    if (key !== 'ArrowLeft' && key !== 'ArrowRight' && key !== 'ArrowUp' && key !== 'ArrowDown') return;
    event.preventDefault();
    cancel();
    angle = limited(angle.yaw + (key === 'ArrowRight' ? 5 : key === 'ArrowLeft' ? -5 : 0),
      angle.pitch + (key === 'ArrowDown' ? 5 : key === 'ArrowUp' ? -5 : 0));
    paint();
  }, { signal });

  function releaseDownload() {
    if (download) URL.revokeObjectURL(download);
    download = null;
    for (const link of [openImage, svgDownload]) {
      link.hidden = true;
      link.removeAttribute('href');
    }
    view.postalNotice.textContent = '';
  }

  save.addEventListener('click', async () => {
    if (!enabled() || exporting) return;
    cancel();
    exporting = true;
    save.disabled = true;
    const current = visit;
    releaseDownload();
    view.postalNotice.textContent = copy.preparing;
    try {
      const model = finalSculpture(snapshot());
      const result = await createPostcard(model, stage.copyFrame(model));
      if (signal.aborted || current !== visit) return;
      download = URL.createObjectURL(result.blob);
      if (result.format === 'svg') {
        svgDownload.href = download;
        svgDownload.download = result.filename;
        svgDownload.hidden = false;
        view.postalNotice.textContent = copy.svgExport;
      } else {
        openImage.href = download;
        openImage.hidden = false;
        view.postalNotice.textContent = '';
        const link = document.createElement('a');
        link.href = download;
        link.download = result.filename;
        document.body.append(link);
        link.click();
        link.remove();
      }
    } catch {
      if (!signal.aborted && current === visit) view.postalNotice.textContent = copy.exportFailed;
    } finally {
      exporting = false;
      save.disabled = false;
    }
  }, { signal });

  return {
    paint, cancel,
    leave() {
      visit++;
      cancel();
      angle = { yaw: 0, pitch: 0 };
      releaseDownload();
    },
  };
}
