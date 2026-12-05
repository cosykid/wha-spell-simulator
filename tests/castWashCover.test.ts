/**
 * The wash painter's bookkeeping between the tracers and the GPU: the cover
 * that says which part of the page a paint touches, the quad batch a pass is
 * drawn from, and how fine a sum's image is drawn.
 *
 * The cover's one promise is that it only errs wide. A pixel a shape can be
 * read at always has its tile marked, or the compositor would cut the picture
 * off at a tile's square edge. That promise is what is pinned here.
 */

import assert from 'node:assert/strict';
import test from 'node:test';
import * as THREE from 'three';

import { MAX_RUNS, TILE_PX, WashCover } from '../src/lib/cast/volume/wash/cover.js';
import {
	framePage,
	PAGE_EDGE,
	STRIKE_DRAWN,
	strikeDrawn
} from '../src/lib/cast/volume/wash/page.js';
import { QuadBatch } from '../src/lib/cast/volume/wash/quads.js';
import { sumScale } from '../src/lib/cast/volume/wash/sums.js';

/** Pixels to one seal unit on the test pages. */
const PX_PER_UNIT = 64;

/**
 * A page of the given size seen from straight overhead, with seal space as the
 * world. A seal point `(x, y)` lands `PX_PER_UNIT` pixels a unit from the
 * page's centre, so a test can say in pixels where a shape is.
 */
function overhead(width: number, height: number, pxPerUnit = PX_PER_UNIT) {
	const halfX = width / pxPerUnit / 2;
	const halfY = height / pxPerUnit / 2;
	const camera = new THREE.OrthographicCamera(-halfX, halfX, halfY, -halfY, 0.1, 100);
	camera.position.set(0, 0, 10);
	camera.updateMatrixWorld(true);
	const sealWorld = new THREE.Matrix4();
	const page = framePage(camera, sealWorld, width, height);
	const cover = new WashCover();
	cover.open(page, camera, sealWorld);
	return {
		cover,
		page,
		toPx: (x: number, y: number) => [width / 2 + x * pxPerUnit, height / 2 + y * pxPerUnit]
	};
}

/** The cover's runs after closing it, as `[first column, one past the last, row]`. */
function runsOf(cover: WashCover): number[][] {
	const count = cover.close();
	return Array.from({ length: count }, (_, run) =>
		Array.from(cover.runs.subarray(run * 3, run * 3 + 3))
	);
}

/** True when the pixel lies in a tile one of the runs holds. */
function holds(runs: number[][], px: number, py: number): boolean {
	const col = Math.floor(px / TILE_PX);
	const row = Math.floor(py / TILE_PX);
	return runs.some(([first, end, at]) => at === row && col >= first && col < end);
}

test('a bare page hands the compositor nothing to draw', () => {
	const { cover } = overhead(256, 256);
	assert.equal(cover.close(), 0);
});

test('the page frame reads the seal centre, its scale and its squash off the camera', () => {
	const { page } = overhead(256, 128);
	assert.deepEqual([page.centerX, page.centerY], [128, 64]);
	assert.ok(Math.abs(page.pxPerUnit - PX_PER_UNIT) < 1e-6);
	// Seen from straight overhead a ground circle is not squashed at all.
	assert.ok(Math.abs(page.squash - 1) < 1e-6);
});

test('a square marks the tiles its box touches and no others', () => {
	const { cover } = overhead(256, 256);
	// Pixels 112 to 144 on both axes, which straddles the tiles 3 and 4.
	cover.square(0, 0, 0, 0.25, 0);
	assert.deepEqual(runsOf(cover), [
		[3, 5, 3],
		[3, 5, 4]
	]);
});

test('a margin pushes a mark out by that many pixels', () => {
	const { cover } = overhead(256, 256);
	// Pixels 92 to 164 once pushed out, which reaches the tiles 2 and 5.
	cover.square(0, 0, 0, 0.25, 20);
	assert.deepEqual(
		runsOf(cover),
		[2, 3, 4, 5].map((row) => [2, 6, row])
	);
});

test('a mark is opened afresh by every paint', () => {
	const { cover, page } = overhead(256, 256);
	cover.square(0, 0, 0, 0.25, 0);
	const camera = new THREE.OrthographicCamera(-2, 2, 2, -2, 0.1, 100);
	camera.position.set(0, 0, 10);
	camera.updateMatrixWorld(true);
	cover.open(page, camera, new THREE.Matrix4());
	assert.equal(cover.close(), 0);
});

test('every corner of a dab on the slant lies in a marked tile', () => {
	const { cover, toPx } = overhead(512, 512);
	const head = [1.3, 0.9, 0];
	const tail = [-0.6, -1.1, 0];
	const reach = 0.4;
	cover.segment(head, tail, 0, reach, 0);
	const runs = runsOf(cover);
	// The quad the dab's vertex program draws: `reach` past both ends, `reach`
	// to either side.
	const len = Math.hypot(head[0] - tail[0], head[1] - tail[1]);
	const dir = [(head[0] - tail[0]) / len, (head[1] - tail[1]) / len];
	for (const along of [-reach, len + reach]) {
		for (const side of [-reach, reach]) {
			const [px, py] = toPx(
				tail[0] + dir[0] * along - dir[1] * side,
				tail[1] + dir[1] * along + dir[0] * side
			);
			assert.ok(holds(runs, px, py), `corner at ${px.toFixed(1)}, ${py.toFixed(1)}`);
		}
	}
});

test('a ribbon covers the whole curve through its places, swing and width included', () => {
	const { cover, toPx } = overhead(512, 512);
	// A hairpin: the curve through these swings well past the turn.
	const places = [-2, -1, 0, 0, -1, 0, 2, -1, 0, 2.4, 0, 0, 2, 1, 0, 0, 1, 0, -2, 1, 0];
	const count = places.length / 3;
	const half = 0.1;
	cover.ribbon(places, 0, count, half, 0);
	const runs = runsOf(cover);
	const at = (index: number, axis: number) =>
		places[Math.min(Math.max(index, 0), count - 1) * 3 + axis];
	for (let span = 0; span < count - 1; span += 1) {
		for (let f = 0; f <= 1; f += 0.05) {
			// The curve the stroke's vertex program draws through four places.
			const point = [0, 1].map((axis) => {
				const [a, b, c, d] = [-1, 0, 1, 2].map((step) => at(span + step, axis));
				return (
					0.5 *
					(2 * b +
						(c - a) * f +
						(2 * a - 5 * b + 4 * c - d) * f * f +
						(3 * b - a - 3 * c + d) * f ** 3)
				);
			});
			for (const [dx, dy] of [
				[half, 0],
				[-half, 0],
				[0, half],
				[0, -half]
			]) {
				const [px, py] = toPx(point[0] + dx, point[1] + dy);
				assert.ok(holds(runs, px, py), `span ${span} at ${f.toFixed(2)}`);
			}
		}
	}
});

test('what lies on the paper is marked only where the paper is', () => {
	// The paper ends PAGE_EDGE units out, which is 27 pixels on this page.
	const far = overhead(256, 256, 16);
	far.cover.onPaper(5, 0, 0.5, 0);
	assert.equal(far.cover.close(), 0, 'a patch past the paper edge');

	const wide = overhead(256, 256, 16);
	wide.cover.onPaper(0, 0, 10, 0);
	const edge = PAGE_EDGE * 16;
	const first = Math.floor((128 - edge) / TILE_PX);
	const last = Math.floor((128 + edge) / TILE_PX);
	assert.deepEqual(
		runsOf(wide.cover),
		Array.from({ length: last - first + 1 }, (_, row) => [first, last + 1, first + row]),
		'a patch wider than the paper'
	);
});

test('the whole paper is marked as the round page it is, not as its box', () => {
	const { cover, page } = overhead(512, 512);
	cover.paper(0);
	const runs = runsOf(cover);
	const radius = PAGE_EDGE * page.pxPerUnit;
	const widest = runs.find(([, , row]) => row === Math.floor(page.centerY / TILE_PX));
	const top = runs[runs.length - 1];
	assert.ok(widest && top);
	assert.deepEqual(widest.slice(0, 2), [
		Math.floor((page.centerX - radius) / TILE_PX),
		Math.floor((page.centerX + radius) / TILE_PX) + 1
	]);
	assert.ok(top[1] - top[0] < widest[1] - widest[0], 'the top row is narrower than the middle');
	// Every point of the paper's rim is inside a marked tile.
	for (let turn = 0; turn < 360; turn += 3) {
		const px = page.centerX + radius * Math.cos((turn * Math.PI) / 180) * 0.999;
		const py = page.centerY + radius * Math.sin((turn * Math.PI) / 180) * 0.999;
		assert.ok(holds(runs, px, py), `rim at ${turn} degrees`);
	}
});

test('a shape behind the camera has no box, so the whole page is marked', () => {
	const camera = new THREE.PerspectiveCamera(50, 1, 0.1, 100);
	camera.position.set(0, 0, 5);
	camera.updateMatrixWorld(true);
	const sealWorld = new THREE.Matrix4();
	const cover = new WashCover();
	cover.open(framePage(camera, sealWorld, 128, 96), camera, sealWorld);
	cover.square(0, 0, 9, 0.5, 0);
	assert.deepEqual(
		runsOf(cover),
		[0, 1, 2].map((row) => [0, 4, row])
	);
});

test('a row with more runs than its share folds the rest into its last', () => {
	// Tall enough that every row's share of the runs is one.
	const rows = MAX_RUNS / 2 + 1;
	const { cover } = overhead(256, rows * TILE_PX);
	// Two tiles of the middle row, four bare tiles apart: columns 1 and 6.
	cover.square(-1.25, 0, 0, 0.1, 0);
	cover.square(1.25, 0, 0, 0.1, 0);
	assert.deepEqual(runsOf(cover), [[1, 7, (rows - 1) / 2]]);
});

test('a committed quad carries its own numbers at all four corners', () => {
	const batch = new QuadBatch(3, { iAt: 3, iGlow: 1 });
	batch.of('iAt').set([1, 2, 3], 3);
	batch.of('iGlow')[1] = 7;
	batch.commit(2);
	assert.equal(batch.count, 2);
	assert.deepEqual(batch.geometry.drawRange, { start: 0, count: 12 });
	const at = batch.geometry.getAttribute('iAt').array;
	const glow = batch.geometry.getAttribute('iGlow').array;
	assert.deepEqual(Array.from(at.subarray(12, 24)), [1, 2, 3, 1, 2, 3, 1, 2, 3, 1, 2, 3]);
	assert.deepEqual(Array.from(glow.subarray(4, 8)), [7, 7, 7, 7]);
});

test('each quad of a batch is two triangles through its own four corners', () => {
	const batch = new QuadBatch(2, { iGlow: 1 });
	const index = Array.from(batch.geometry.getIndex()!.array);
	assert.deepEqual(index, [0, 1, 2, 0, 2, 3, 4, 5, 6, 4, 6, 7]);
	const corner = batch.geometry.getAttribute('position');
	const second = [4, 5, 6, 7].map((vertex) => [corner.getX(vertex), corner.getY(vertex)]);
	assert.deepEqual(second, [
		[-1, -1],
		[1, -1],
		[1, 1],
		[-1, 1]
	]);
	assert.equal(batch.count, 0, 'nothing is drawn until quads are committed');
});

test('a sum is drawn as fine as its dabs need and never finer than the page', () => {
	// Wide dabs on a big page: the coarsest image there is.
	assert.equal(sumScale(100, 3), 1 / 8);
	// Dabs a couple of pixels wide: the page's own size.
	assert.equal(sumScale(2, 6), 1);
	// In between it steps by sixteenths, and always keeps the pixels asked for.
	for (const sigmaPx of [7, 12.5, 17.6, 24, 31]) {
		const scale = sumScale(sigmaPx, 6);
		assert.ok(Number.isInteger(scale * 16), `${sigmaPx} gives ${scale}`);
		assert.ok(scale === 1 || scale * sigmaPx >= 6, `${sigmaPx} keeps its six pixels`);
		assert.ok(
			scale * sigmaPx < 6 + sigmaPx / 16 + 1e-9,
			`${sigmaPx} is no finer than a step needs`
		);
	}
});

test('the strike is drawn from a little before it lands to a little after', () => {
	assert.equal(strikeDrawn(0), true);
	assert.equal(strikeDrawn(-STRIKE_DRAWN.before - 0.01), false);
	assert.equal(strikeDrawn(-STRIKE_DRAWN.before + 0.01), true);
	assert.equal(strikeDrawn(STRIKE_DRAWN.after - 0.01), true);
	assert.equal(strikeDrawn(STRIKE_DRAWN.after + 0.01), false);
});
