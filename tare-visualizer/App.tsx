
import React, { useState, useCallback, useMemo } from 'react';
import { DndContext, closestCenter, PointerSensor, useSensor, useSensors } from '@dnd-kit/core';
import { arrayMove, SortableContext, verticalListSortingStrategy } from '@dnd-kit/sortable';
import { Layer, LayerType, BlendMode, AudioAnalysisData, ImageLayerSettings, ParticleLayerSettings, LayerSettings, GlobalSettings, ScriptLayerSettings, LangtonsAntLayerSettings, Vibe, UserVideoLayerSettings, BackgroundLayerSettings, TextLayerSettings, TextPreset, ImageSlot, HtmlLayerSettings, ScriptSlot, CustomTextLayerSettings, FontFamily, DvdLayerSettings } from './types';
import ControlPanel from './components/ControlPanel';
import VisualizerStack from './visualizers/VisualizerStack';
import useAudioAnalysis from './hooks/useAudioAnalysis';
import useBpm from './hooks/useBpm';
import { StartScreen } from './components/StartScreen';
import { getVibeSettings, VIBES } from './services/vibeService';
import { produce } from 'https://esm.sh/immer@10.0.3';
import { IMAGE_REPOS, listFiles, VIDEO_REPOS } from './services/githubService';
import { WEBPAGE_PRESETS, BLEND_MODES, ANT_RULES, TEXT_PRESETS, PARTICLE_BEHAVIORS, CUSTOM_TEXT_FONTS } from './constants';

const VOXEL_LANDSCAPE_SLOT: ScriptSlot = {
    id: 'script-slot-voxel-landscape',
    prompt: "Synthwave Canyon Accelerator",
    jsContent: `
// --- Start Simplex Noise ---
// https://github.com/jwagner/simplex-noise.js
const G2 = (3.0 - Math.sqrt(3.0)) / 6.0;
const G3 = 1.0 / 6.0;
const F2 = 0.5 * (Math.sqrt(3.0) - 1.0);
const F3 = 1.0 / 3.0;
class SimplexNoise {
    constructor(random = Math.random) {
        this.p = new Uint8Array(256);
        for (let i = 0; i < 256; i++) this.p[i] = i;
        let n = 256;
        while (n > 1) {
            n--;
            const k = Math.floor((n + 1) * random());
            const temp = this.p[n];
            this.p[n] = this.p[k];
            this.p[k] = temp;
        }
        this.perm = new Uint8Array(512);
        this.permMod12 = new Uint8Array(512);
        for (let i = 0; i < 512; i++) {
            this.perm[i] = this.p[i & 255];
            this.permMod12[i] = this.perm[i] % 12;
        }
    }
    
    noise3D(xin, yin, zin) {
        let n0, n1, n2, n3;
        const s = (xin + yin + zin) * F3;
        const i = Math.floor(xin + s);
        const j = Math.floor(yin + s);
        const k = Math.floor(zin + s);
        const t = (i + j + k) * G3;
        const X0 = i - t;
        const Y0 = j - t;
        const Z0 = k - t;
        const x0 = xin - X0;
        const y0 = yin - Y0;
        const z0 = zin - Z0;

        let i1, j1, k1, i2, j2, k2;
        if (x0 >= y0) {
            if (y0 >= z0) { i1 = 1; j1 = 0; k1 = 0; i2 = 1; j2 = 1; k2 = 0; }
            else if (x0 >= z0) { i1 = 1; j1 = 0; k1 = 0; i2 = 1; j2 = 0; k2 = 1; }
            else { i1 = 0; j1 = 0; k1 = 1; i2 = 1; j2 = 0; k2 = 1; }
        } else {
            if (y0 < z0) { i1 = 0; j1 = 0; k1 = 1; i2 = 0; j2 = 1; k2 = 1; }
            else if (x0 < z0) { i1 = 0; j1 = 1; k1 = 0; i2 = 0; j2 = 1; k2 = 1; }
            else { i1 = 0; j1 = 1; k1 = 0; i2 = 1; j2 = 1; k2 = 0; }
        }

        const x1 = x0 - i1 + G3;
        const y1 = y0 - j1 + G3;
        const z1 = z0 - k1 + G3;
        const x2 = x0 - i2 + 2.0 * G3;
        const y2 = y0 - j2 + 2.0 * G3;
        const z2 = z0 - k2 + 2.0 * G3;
        const x3 = x0 - 1.0 + 3.0 * G3;
        const y3 = y0 - 1.0 + 3.0 * G3;
        const z3 = z0 - 1.0 + 3.0 * G3;

        const ii = i & 255;
        const jj = j & 255;
        const kk = k & 255;
        
        let t0 = 0.6 - x0 * x0 - y0 * y0 - z0 * z0;
        if (t0 < 0) n0 = 0.0;
        else { t0 *= t0; n0 = t0 * t0 * this.grad(this.perm[ii + this.perm[jj + this.perm[kk]]], x0, y0, z0); }

        let t1 = 0.6 - x1 * x1 - y1 * y1 - z1 * z1;
        if (t1 < 0) n1 = 0.0;
        else { t1 *= t1; n1 = t1 * t1 * this.grad(this.perm[ii + i1 + this.perm[jj + j1 + this.perm[kk + k1]]], x1, y1, z1); }
        
        let t2 = 0.6 - x2 * x2 - y2 * y2 - z2 * z2;
        if (t2 < 0) n2 = 0.0;
        else { t2 *= t2; n2 = t2 * t2 * this.grad(this.perm[ii + i2 + this.perm[jj + j2 + this.perm[kk + k2]]], x2, y2, z2); }
        
        let t3 = 0.6 - x3 * x3 - y3 * y3 - z3 * z3;
        if (t3 < 0) n3 = 0.0;
        else { t3 *= t3; n3 = t3 * t3 * this.grad(this.perm[ii + 1 + this.perm[jj + 1 + this.perm[kk + 1]]], x3, y3, z3); }

        return 32.0 * (n0 + n1 + n2 + n3);
    }
    
    grad(hash, x, y, z) {
        const h = hash & 15;
        const u = h < 8 ? x : y;
        const v = h < 4 ? y : h === 12 || h === 14 ? x : z;
        return ((h & 1) === 0 ? u : -u) + ((h & 2) === 0 ? v : -v);
    }
}
// --- End Simplex Noise ---

try {
    if (!state.initialized) {
        state.noise = new SimplexNoise();
        state.zOffset = 0;
        state.weights = [0, 0, 0, 0];
        state.sunAngle = 0;
        state.initialized = true;
    }

    const { amplitude, pitch, curvature, scroll_speed, grid_spacing, num_octaves, sun_size, fov, zoom_offset } = params;
    const { low, mid, high, overall } = audioData;

    // --- Update state ---
    const decayFactor = 0.98; // Simple per-frame decay
    state.weights[0] = Math.max(state.weights[0] * decayFactor, low);
    state.weights[1] = Math.max(state.weights[1] * decayFactor, mid);
    state.weights[2] = Math.max(state.weights[2] * decayFactor, high);
    state.weights[3] = Math.max(state.weights[3] * decayFactor, overall);

    state.zOffset += (scroll_speed * (1 + overall * 0.5));
    state.sunAngle -= 0.0005 * (1 + sun_size / 200);

    // --- Projection and helpers ---
    const project = (x, y, z) => {
        const effectiveZ = z - zoom_offset;
        const denominator = fov + effectiveZ;
        if (denominator <= 0) return { x: 0, y: 0, scale: -1 };
        const scale = fov / denominator;
        return {
            x: x * scale + width / 2,
            y: y * scale + height / 2,
            scale: scale
        };
    };

    const interpolateColor = (colors, t) => {
        t = t % 1.0;
        if (t < 0) t += 1.0;
        const n = colors.length;
        const t_scaled = t * n;
        const idx = Math.floor(t_scaled) % n;
        const t_local = t_scaled - idx;
        const c1 = colors[idx];
        const c2 = colors[(idx + 1) % n];
        const r = Math.floor((1 - t_local) * c1[0] + t_local * c2[0]);
        const g = Math.floor((1 - t_local) * c1[1] + t_local * c2[1]);
        const b = Math.floor((1 - t_local) * c1[2] + t_local * c2[2]);
        return \`rgb(\${r},\${g},\${b})\`;
    };

    const heightFn = (x_world, z_world) => {
        const x_norm = x_world / width;
        const z_norm = z_world / width; // Use width for consistent scaling
        let noiseVal = 0;
        for (let i = 0; i < num_octaves; i++) {
            const scale = Math.pow(2, i + 1);
            const octave = Math.abs(state.noise.noise3D(x_norm * scale, z_norm * scale, time * 0.0001 + i));
            noiseVal += octave * state.weights[i] * Math.pow(0.5, i);
        }
        // Dampen height at the sides to create a valley/canyon feel
        const dampen = Math.cos(x_norm * Math.PI) * 0.5 + 0.5;
        return amplitude * noiseVal * dampen - (amplitude / 3);
    };

    // --- Drawing ---
    ctx.fillStyle = 'black';
    ctx.fillRect(0,0,width,height);
    ctx.globalAlpha = transition.progress;

    // Draw Sun
    const sunZ = 800;
    const sunY = -200 + Math.cos(state.sunAngle * 2) * 50;
    const sunX = Math.sin(state.sunAngle) * width * 1.5;
    const sunProj = project(sunX, sunY, sunZ);
    if(sunProj.scale > 0) {
        const sunRadius = sun_size * sunProj.scale;
        const sunGrad = ctx.createRadialGradient(sunProj.x, sunProj.y, 0, sunProj.x, sunProj.y, sunRadius);
        sunGrad.addColorStop(0, interpolateColor([[255, 94, 0], [255, 42, 100]], time * 0.0002));
        sunGrad.addColorStop(0.7, interpolateColor([[255, 42, 100], [180, 0, 255]], time * 0.0002));
        sunGrad.addColorStop(1, 'rgba(180, 0, 255, 0)');
        ctx.fillStyle = sunGrad;
        ctx.beginPath();
        ctx.arc(sunProj.x, sunProj.y, sunRadius, 0, Math.PI * 2);
        ctx.fill();
    }
    
    // Draw Terrain
    const depth = 80;
    const gridPoints = [];
    // Generate grid points
    for (let z = 0; z < depth; z++) {
        const row = [];
        const z_world_base = z * grid_spacing + state.zOffset;
        for (let x = -width * 1.5; x < width * 1.5; x += grid_spacing) {
            // Apply curvature to z based on x position
            const x_norm_curved = x / (width * 1.5);
            const z_world = z_world_base + curvature * Math.pow(x_norm_curved, 2) * 2000;
            const y_world = heightFn(x, z_world);
            const p_3d = {x_3d: x, y_3d: y_world, z_3d: z * 10};
            row.push(p_3d);
        }
        gridPoints.push(row);
    }

    const pitchFactor = (height / 2) * pitch;
    // Draw grid from back to front
    for (let z = depth - 2; z >= 0; z--) {
        for (let x = 0; x < gridPoints[z].length - 1; x++) {
            const p1_3d = gridPoints[z][x];
            const p2_3d = gridPoints[z][x+1];
            const p3_3d = gridPoints[z+1][x];
            
            const p1 = project(p1_3d.x_3d, p1_3d.y_3d, p1_3d.z_3d);
            const p2 = project(p2_3d.x_3d, p2_3d.y_3d, p2_3d.z_3d);
            const p3 = project(p3_3d.x_3d, p3_3d.y_3d, p3_3d.z_3d);

            // Apply pitch adjustment after projection
            p1.y += pitchFactor * (1 - z / depth);
            p2.y += pitchFactor * (1 - z / depth);
            p3.y += pitchFactor * (1 - (z + 1) / depth);

            if(p1.scale > 0 && p2.scale > 0 && p3.scale > 0) {
                const y_norm = (p1_3d.y_3d + amplitude / 3) / amplitude;
                const color = interpolateColor([[25, 214, 252], [255, 20, 147], [232, 103, 23]], y_norm);
                ctx.strokeStyle = color;
                ctx.lineWidth = p1.scale * 1.5;
                
                // Draw horizontal line
                ctx.beginPath();
                ctx.moveTo(p1.x, p1.y);
                ctx.lineTo(p2.x, p2.y);
                ctx.stroke();

                // Draw vertical line
                ctx.beginPath();
                ctx.moveTo(p1.x, p1.y);
                ctx.lineTo(p3.x, p3.y);
                ctx.stroke();
            }
        }
    }
    
    ctx.globalAlpha = 1;
} catch(e) { console.error('Error in custom script:', e); }
`,
    params: [
        { name: 'amplitude', description: 'Max height of the terrain.', value: 150, min: 20, max: 400, step: 1 },
        { name: 'pitch', description: 'Adjusts the vertical pitch of the landscape.', value: 0, min: -1.2, max: 1.2, step: 0.01 },
        { name: 'curvature', description: 'Bends the landscape into a U-shape.', value: 0, min: -1.5, max: 1.5, step: 0.01 },
        { name: 'scroll_speed', description: 'How fast the terrain scrolls forward.', value: 20, min: 0, max: 100, step: 1 },
        { name: 'grid_spacing', description: 'Resolution of the terrain grid.', value: 25, min: 5, max: 50, step: 1 },
        { name: 'num_octaves', description: 'Number of noise layers for detail.', value: 4, min: 1, max: 4, step: 1 },
        { name: 'sun_size', description: 'The size of the sun.', value: 64, min: 10, max: 800, step: 1 },
        { name: 'fov', description: 'Field of view. Narrows or widens the perspective.', value: 250, min: 50, max: 500, step: 1 },
        { name: 'zoom_offset', description: 'Move the camera forward or backward.', value: 0, min: -400, max: 400, step: 1 },
    ]
};

const PROJECTION_PLAY_SLOT: ScriptSlot = {
    id: 'script-slot-projection-1',
    prompt: "Umbral Projector",
    jsContent: `
try {
    if (!state.blocks) {
        state.blocks = [];
        state.sun = { x: width / 2, y: 100 };
        state.groundY = height * 0.8;
        const createBlocks = (count) => {
            state.blocks = [];
            for (let i = 0; i < count; i++) {
                state.blocks.push({
                    x: Math.random() * width,
                    y: state.groundY * 0.4 + Math.random() * state.groundY * 0.3,
                    w: 10 + Math.random() * 40,
                    h: 20 + Math.random() * 80,
                    vx: (Math.random() - 0.5) * params.block_speed,
                    vy: (Math.random() - 0.5) * params.block_speed * 0.2,
                });
            }
        };
        createBlocks(params.block_count);
        state.createBlocks = createBlocks;
    }

    if (params.block_count !== state.blocks.length) {
        state.createBlocks(params.block_count);
    }
    
    // Update sun position based on a slow circular path for ambient motion
    state.sun.x = width / 2 + Math.sin(time / 4000) * (width / 4);
    state.sun.y = height * 0.2 + Math.cos(time / 5000) * (height / 10);


    const project = (x_pos, y_pos) => {
        if (y_pos >= state.sun.y) {
             return x_pos > state.sun.x ? width + 1000 : -1000;
        }
        const t = (state.groundY - state.sun.y) / (y_pos - state.sun.y);
        return state.sun.x + (x_pos - state.sun.x) * t;
    };

    // Draw horizon line
    ctx.strokeStyle = \`rgba(255, 255, 255, \${transition.progress * 0.3})\`;
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(0, state.groundY);
    ctx.lineTo(width, state.groundY);
    ctx.stroke();

    state.blocks.forEach(block => {
        block.x += block.vx;
        block.y += block.vy;
        if (block.x > width + block.w) block.x = -block.w;
        if (block.x < -block.w) block.x = width + block.w;
        if (block.y > state.groundY || block.y < block.h + 50) block.vy *= -1;
    
        const top_y = block.y - block.h;
        const left_x = block.x - block.w / 2;
        const right_x = block.x + block.w / 2;

        const shadow_top_left = project(left_x, top_y);
        const shadow_top_right = project(right_x, top_y);
        const shadow_bottom_left = project(left_x, block.y);
        const shadow_bottom_right = project(right_x, block.y);

        ctx.fillStyle = \`rgba(0, 0, 0, \${transition.progress * 0.5})\`;
        ctx.beginPath();
        ctx.moveTo(shadow_top_left, state.groundY);
        ctx.lineTo(shadow_top_right, state.groundY);
        ctx.lineTo(shadow_bottom_right, state.groundY);
        ctx.lineTo(shadow_bottom_left, state.groundY);
        ctx.closePath();
        ctx.fill();

        if (params.show_rays > 0.5) {
            ctx.strokeStyle = \`rgba(255, 255, 255, \${transition.progress * 0.08})\`;
            ctx.lineWidth = 0.5;
            ctx.setLineDash([2, 3]);
            ctx.beginPath();
            ctx.moveTo(state.sun.x, state.sun.y); ctx.lineTo(left_x, top_y);
            ctx.moveTo(state.sun.x, state.sun.y); ctx.lineTo(right_x, top_y);
            ctx.stroke();
            ctx.setLineDash([]);
        }

        ctx.fillStyle = \`rgba(255, 255, 255, \${transition.progress * 0.9})\`;
        ctx.fillRect(left_x, top_y, block.w, block.h);
    });

    ctx.fillStyle = \`rgba(255, 255, 220, \${transition.progress})\`;
    ctx.beginPath();
    ctx.arc(state.sun.x, state.sun.y, 10, 0, Math.PI * 2);
    ctx.fill();

} catch (e) { console.error('Error in custom script:', e); }`,
    params: [
        { name: 'block_count', description: 'Number of floating blocks.', value: 8, min: 1, max: 20, step: 1 },
        { name: 'block_speed', description: 'Horizontal speed of blocks.', value: 0.5, min: 0, max: 2, step: 0.1 },
        { name: 'show_rays', description: 'Show projection lines from the sun.', value: 1, min: 0, max: 1, step: 1 },
    ]
};

const CRYSTAL_GROWTH_SLOT: ScriptSlot = {
    id: 'script-slot-crystal-1',
    prompt: "Crystalline Accretion",
    jsContent: `
try {
    const cellSize = 8;

    if (!state.grid) {
        state.cols = Math.ceil(width / cellSize);
        state.rows = Math.ceil(height / cellSize);
        state.grid = Array(state.cols).fill(null).map(() => Array(state.rows).fill(0));
        
        // Initial seeds
        state.grid[Math.floor(state.cols/2)][Math.floor(state.rows/2)] = 1;
        if (state.cols > 4 && state.rows > 4) {
            state.grid[Math.floor(state.cols/4)][Math.floor(state.rows/4)] = 1;
            state.grid[Math.floor(state.cols*3/4)][Math.floor(state.rows*3/4)] = 1;
        }
    }
    
    const getNeighbors = (x, y) => {
        let count = 0;
        for (let i = -1; i <= 1; i++) {
            for (let j = -1; j <= 1; j++) {
                if (i === 0 && j === 0) continue;
                const nx = (x + i + state.cols) % state.cols;
                const ny = (y + j + state.rows) % state.rows;
                if (state.grid[nx] && state.grid[nx][ny]) count++;
            }
        }
        return count;
    };

    if (transition.type === 'intro' || transition.type === 'loop') {
        ctx.globalAlpha = transition.progress;

        for(let i = 0; i < params.growth_speed; i++) {
            const nextGrid = state.grid.map(arr => arr.slice());
            const x = Math.floor(Math.random() * state.cols);
            const y = Math.floor(Math.random() * state.rows);

            const neighbors = getNeighbors(x, y);
            if (state.grid[x][y] === 0 && (neighbors > 0 && neighbors < 4) && Math.random() > params.noise_factor) {
                nextGrid[x][y] = 1 + (neighbors % 3);
            } else if (state.grid[x][y] > 0 && (neighbors > 5 || neighbors < 1) && Math.random() < params.noise_factor) {
                nextGrid[x][y] = 0;
            }
            state.grid = nextGrid;
        }
        
        for (let x = 0; x < state.cols; x++) {
            for (let y = 0; y < state.rows; y++) {
                if (state.grid[x][y] > 0) {
                    const hue = (params.hue_start + (x / state.cols) * params.hue_variance) % 360;
                    const lightness = 50 + (y / state.rows) * 20;
                    const saturation = 70 + (state.grid[x][y] * 10);
                    ctx.fillStyle = \`hsl(\${hue}, \${saturation}%, \${lightness}%)\`;
                    ctx.fillRect(x * cellSize, y * cellSize, cellSize, cellSize);
                }
            }
        }
        ctx.globalAlpha = 1;
    }
} catch (e) { console.error('Error in custom script:', e); }`,
    params: [
        { name: 'growth_speed', description: 'Simulation steps per frame.', value: 10, min: 1, max: 100, step: 1 },
        { name: 'noise_factor', description: 'Randomness in growth/decay.', value: 0.5, min: 0.01, max: 0.99, step: 0.01 },
        { name: 'hue_start', description: 'Base color hue for the crystals.', value: 180, min: 0, max: 360, step: 1 },
        { name: 'hue_variance', description: 'How much color shifts across the screen.', value: 60, min: 0, max: 180, step: 1 }
    ]
};

const INITIAL_LAYERS: Layer[] = [
  {
    id: 'layer-background',
    name: "Background",
    type: LayerType.BACKGROUND,
    opacity: 1,
    blendMode: BlendMode.NORMAL,
    visible: true,
    audioReactivity: 0.5,
    settings: {
      type: LayerType.BACKGROUND,
      color1: '#0d0212',
      color2: '#0b213b',
      color3: '#32103a',
      gradientAngle: 45,
      noiseAmount: 0.05,
      vignetteStrength: 0.5,
      scanLinesStrength: 0,
      vignetteShape: 'circle',
    } as BackgroundLayerSettings,
  },
  {
    id: 'layer-script',
    name: 'Script',
    type: LayerType.SCRIPT,
    opacity: 1.0,
    blendMode: BlendMode.SCREEN,
    visible: true,
    audioReactivity: 1.0,
    settings: {
        type: LayerType.SCRIPT,
        scriptSlots: [VOXEL_LANDSCAPE_SLOT, PROJECTION_PLAY_SLOT, CRYSTAL_GROWTH_SLOT],
        activeSlotIndex: 0,
    } as ScriptLayerSettings,
  },
  {
    id: 'layer-image',
    name: 'Image',
    type: LayerType.IMAGE,
    opacity: 0.7,
    blendMode: BlendMode.NORMAL,
    visible: true,
    audioReactivity: 1.0,
    settings: {
        type: LayerType.IMAGE,
        slots: [
            { id: 'slot-1', url: 'https://wwjd-wav.github.io/vis-imgs-jp/wwjd-img/mexico%20headless%20jesus%20statue.png', source: 'user', query: '', repo: 'vis-imgs-jp', hue: 0, contrast: 100, saturate: 100, blur: 0, zoom: 1, panX: 0, panY: 0, mirror: false, pixelation: 0 },
            { id: 'slot-2', url: '', source: 'user', query: '', repo: IMAGE_REPOS[0], hue: 0, contrast: 100, saturate: 100, blur: 0, zoom: 1, panX: 0, panY: 0, mirror: false, pixelation: 0 },
            { id: 'slot-3', url: 'https://picsum.photos/seed/fractal/1920/1080', source: 'stock', query: 'fractal', repo: '', hue: 45, contrast: 100, saturate: 100, blur: 0, zoom: 1, panX: 0, panY: 0, mirror: false, pixelation: 0 },
            { id: 'slot-4', url: 'https://picsum.photos/seed/water/1920/1080', source: 'stock', query: 'water ripple', repo: '', hue: 135, contrast: 100, saturate: 100, blur: 0, zoom: 1, panX: 0, panY: 0, mirror: false, pixelation: 0 }
        ],
        layout: 'single',
        spacing: 0,
        activeSlotIndex: 0,
    } as ImageLayerSettings,
  },
  {
    id: 'layer-user-video',
    name: 'Video',
    type: LayerType.USER_VIDEO,
    opacity: 0.7,
    blendMode: BlendMode.SCREEN,
    visible: true,
    audioReactivity: 1.0,
    settings: {
      type: LayerType.USER_VIDEO,
      repo: 'vis-vids-wwjd',
      url: 'https://wwjd-wav.github.io/vis-vids-wwjd/energy_field.mp4',
      speed: 1,
      zoom: 1,
      panX: 0,
      panY: 0,
    } as UserVideoLayerSettings
  },
  {
    id: 'layer-particle',
    name: 'Particles',
    type: LayerType.PARTICLE,
    opacity: 0.5,
    blendMode: BlendMode.SCREEN,
    visible: false,
    audioReactivity: 1.0,
    settings: {
      type: LayerType.PARTICLE,
      behavior: 'Spray',
      spawnRate: 4,
      lifespan: 100,
      gravity: 0.05,
      size: 3,
      sizeVariance: 2,
      trail: 0.1,
      color: '#ffdd00',
      colorFromAudio: false,
      shape: 'circle',
      bounce: false,
      perlinStrength: 0.5,
      connectParticles: false,
    } as ParticleLayerSettings,
  },
  {
    id: 'layer-text',
    name: 'Text',
    type: LayerType.TEXT,
    opacity: 0.8,
    blendMode: BlendMode.DIFFERENCE,
    visible: false,
    audioReactivity: 1.0,
    settings: {
        type: LayerType.TEXT,
        preset: TextPreset.DEV_PANEL,
        fontSize: 10,
        color: '#FFFFFF',
        glitchFactor: 0.01,
    } as TextLayerSettings
  },
  {
    id: 'layer-html',
    name: "Online",
    type: LayerType.HTML,
    opacity: 1,
    blendMode: BlendMode.NORMAL,
    visible: false,
    audioReactivity: 0.0,
    settings: {
      type: LayerType.HTML,
      url: WEBPAGE_PRESETS[0].url,
      isMapMode: false,
      lat: 48.8566, // Paris
      lon: 2.3522,
      zoom: 13,
    } as HtmlLayerSettings,
  },
  {
    id: 'layer-custom-text',
    name: 'Custom Text',
    type: LayerType.CUSTOM_TEXT,
    opacity: 1,
    blendMode: BlendMode.NORMAL,
    visible: false,
    audioReactivity: 0.5,
    settings: {
      type: LayerType.CUSTOM_TEXT,
      text: 'dance',
      fontSize: 80,
      structuralIntegrity: 1,
      gravitationalAnomaly: 0,
      temporalEchoes: 0.1,
      fluidDynamics: 0,
      color: '#FFFFFF',
      fontFamily: FontFamily.MANROPE,
    } as CustomTextLayerSettings,
  },
];

const INITIAL_GLOBAL_SETTINGS: GlobalSettings = {
    bpm: 120,
    driftSpeed: 0.2,
    bpmMode: 'auto',
    vibe: 'Default',
    gain: 1.0,
    lowMidThreshold: 0.15,
    midHighThreshold: 0.4,
    audioReactivityEnabled: true,
}

const App: React.FC = () => {
  const [layers, setLayers] = useState<Layer[]>(() => JSON.parse(JSON.stringify(INITIAL_LAYERS)));
  const [globalSettings, setGlobalSettings] = useState<GlobalSettings>(INITIAL_GLOBAL_SETTINGS);
  const [selectedLayerId, setSelectedLayerId] = useState<string | null>(INITIAL_LAYERS[1].id);
  const [isAudioReady, setIsAudioReady] = useState(false);
  const [isCalibrating, setIsCalibrating] = useState(false);
  const [isBurning, setIsBurning] = useState(false);
  const [dvdLayerEvent, setDvdLayerEvent] = useState<'corner' | null>(null);

  const updateGlobalSettings = useCallback((newSettings: Partial<GlobalSettings>) => {
      setGlobalSettings(prev => ({...prev, ...newSettings}));
  }, []);

  const { audioData, startAudio, calibrate } = useAudioAnalysis({
    ...globalSettings,
    enabled: globalSettings.audioReactivityEnabled,
  }, updateGlobalSettings);
  
  const { tap } = useBpm(globalSettings.bpm, (newBpm) => updateGlobalSettings({ bpm: newBpm, bpmMode: 'locked' }));
  
  const activeBpm = useMemo(() => {
    return globalSettings.bpmMode === 'auto' && audioData.detectedBpm > 0 ? audioData.detectedBpm : globalSettings.bpm;
  }, [globalSettings.bpmMode, globalSettings.bpm, audioData.detectedBpm]);

  const handleStart = async () => {
    try {
      await startAudio();
      setIsAudioReady(true);
    } catch (err) {
      console.error("Failed to start audio:", err);
      alert("Could not access microphone. Please check permissions and try again.");
    }
  };

  const handleTareAudio = useCallback(async () => {
    setIsCalibrating(true);
    await calibrate();
    setIsCalibrating(false);
  }, [calibrate]);

  const updateLayer = useCallback((id: string, newSettings: Partial<Layer>) => {
    setLayers(prev => prev.map(l => (l.id === id ? { ...l, ...newSettings } : l)));
  }, []);

  const updateLayerSettings = useCallback(<T extends LayerSettings,>(id: string, newSettings: Partial<T>) => {
    setLayers(prev =>
        produce(prev, draft => {
            const layer = draft.find(l => l.id === id);
            if (layer) {
                Object.assign(layer.settings, newSettings);
            }
        })
    );
  }, []);

    const toggleAntLayer = useCallback(() => {
        setLayers(produce(draft => {
            let antLayer = draft.find(l => l.type === LayerType.ANT);
            if (antLayer) {
                antLayer.visible = !antLayer.visible;
                if(antLayer.visible) {
                  setSelectedLayerId(antLayer.id);
                }
            } else {
                const newAntLayer: Layer = {
                    id: 'layer-ant',
                    name: "Langton's Ant",
                    type: LayerType.ANT,
                    opacity: 1,
                    blendMode: BlendMode.NORMAL,
                    visible: true,
                    audioReactivity: 1.0,
                    settings: {
                      type: LayerType.ANT,
                      speed: 20,
                      antCount: 1,
                      rule: 'RL',
                    } as LangtonsAntLayerSettings,
                };
                draft.push(newAntLayer);
                setSelectedLayerId(newAntLayer.id);
            }
        }));
    }, []);

    const toggleDvdLayer = useCallback(() => {
        setLayers(produce(draft => {
            let dvdLayer = draft.find(l => l.type === LayerType.DVD);
            if (dvdLayer) {
                dvdLayer.visible = !dvdLayer.visible;
                if(dvdLayer.visible) {
                  setSelectedLayerId(dvdLayer.id);
                }
            } else {
                const newDvdLayer: Layer = {
                    id: 'layer-dvd',
                    name: "DVD Screensaver",
                    type: LayerType.DVD,
                    opacity: 1,
                    blendMode: BlendMode.DIFFERENCE,
                    visible: true,
                    audioReactivity: 0.2,
                    settings: {
                      type: LayerType.DVD,
                      speed: 1,
                      chaos: 0,
                      scale: 1,
                      changeColorOnHit: true,
                    } as DvdLayerSettings,
                };
                draft.push(newDvdLayer);
                setSelectedLayerId(newDvdLayer.id);
            }
        }));
    }, []);

    const handleDvdCornerHit = useCallback(() => {
        setDvdLayerEvent('corner');
        setTimeout(() => setDvdLayerEvent(null), 100);
    }, []);

    const handleBurnItAll = useCallback(() => {
        if (isBurning) return;
        setIsBurning(true);
        setTimeout(() => {
            setIsBurning(false);
            setLayers(produce(draft => {
                // Hide ALL layers, including background
                draft.forEach(l => {
                    l.visible = false;
                });
            }));
        }, 2500); // Effect duration in ms
    }, [isBurning]);

  const handleResetAll = useCallback(() => {
      setLayers(JSON.parse(JSON.stringify(INITIAL_LAYERS)));
      setGlobalSettings(INITIAL_GLOBAL_SETTINGS);
      setSelectedLayerId(INITIAL_LAYERS[1].id);
  }, []);

    const handleResetAudioReactivity = useCallback(() => {
        setLayers(produce(draft => {
            draft.forEach(l => {
                l.audioReactivity = l.type === LayerType.BACKGROUND ? 0.5 : 1.0;
            });
        }));
    }, []);


  const handleVibeChange = useCallback((vibe: Vibe) => {
    const vibeSettings = getVibeSettings(vibe);
    setGlobalSettings(prev => ({...prev, ...vibeSettings.global, vibe}));
    
    setLayers(prevLayers => 
        produce(prevLayers, draft => {
            draft.forEach(layer => {
                if (layer.type === LayerType.SCRIPT) {
                    return; // Per user request, do not apply vibe changes to the script layer
                }
                const vibeLayerSettings = vibeSettings.layers[layer.type];
                if (vibeLayerSettings) {
                    if (layer.type === LayerType.IMAGE) {
                        const { visible, ...otherLayerProps } = vibeLayerSettings.layer as Partial<Layer>;
                        Object.assign(layer, otherLayerProps);
                    } else {
                        Object.assign(layer, vibeLayerSettings.layer);
                    }
                    Object.assign(layer.settings, vibeLayerSettings.settings);
                }
            });
        })
    );
  }, []);
  
  const handleVibeShift = useCallback(async () => {
    updateGlobalSettings({ vibe: 'Default' });
    
    const randomWords = ['dance', 'flow', 'vibe', 'dream', 'echo', 'glitch', 'drift', 'space', 'love', 'destroy'];
    const layerProbs = {
        [LayerType.IMAGE]: 0.8,
        [LayerType.USER_VIDEO]: 0.7,
        [LayerType.PARTICLE]: 0.7,
        [LayerType.SCRIPT]: 0.3,
        [LayerType.ANT]: 0.4,
        [LayerType.TEXT]: 0.4,
        [LayerType.HTML]: 0.2,
        [LayerType.CUSTOM_TEXT]: 0.5,
        [LayerType.DVD]: 0.2,
    };
    
    let randomUserImage: { url: string; repo: string } | null = null;
    try {
        const randomRepo = IMAGE_REPOS[Math.floor(Math.random() * IMAGE_REPOS.length)];
        const userImages = await listFiles(randomRepo, 'image');
        if (userImages.length > 0) {
            randomUserImage = {
                url: userImages[Math.floor(Math.random() * userImages.length)],
                repo: randomRepo,
            };
        }
    } catch (e) { console.error("Could not fetch user images for randomizing", e); }
    
    setLayers(produce(draft => {
        let visibleLayerTypes: LayerType[] = [];
        draft.forEach(layer => {
            if (layer.type !== LayerType.BACKGROUND) {
                const isVisible = Math.random() < (layerProbs[layer.type as LayerType] ?? 0.5);
                layer.visible = isVisible;
                if (isVisible) visibleLayerTypes.push(layer.type);
            }
        });

        if (visibleLayerTypes.includes(LayerType.HTML)) {
            const scriptLayer = draft.find(l => l.type === LayerType.SCRIPT);
            if (scriptLayer) scriptLayer.visible = false;
            const videoLayer = draft.find(l => l.type === LayerType.USER_VIDEO);
            if (videoLayer) videoLayer.visible = false;
        }

        let visibleCount = draft.filter(l => l.visible && l.type !== LayerType.BACKGROUND).length;
        const disablePriority = [LayerType.HTML, LayerType.TEXT, LayerType.ANT, LayerType.SCRIPT, LayerType.DVD];
        while (visibleCount > 4) {
            const layerToDisable = draft.find(l => disablePriority.includes(l.type) && l.visible)
                || draft.find(l => l.visible && l.type !== LayerType.BACKGROUND);
            if (layerToDisable) {
                layerToDisable.visible = false;
                visibleCount--;
            } else {
                break;
            }
        }
        
        const baseHue = Math.random() * 360;
        const randomHslColor = (hueOffset = 0, sat = 70, light = 50) => `hsl(${(baseHue + hueOffset + (Math.random() - 0.5) * 60) % 360}, ${sat}%, ${light}%)`;
        const randomHexColor = () => '#' + Math.floor(Math.random()*16777215).toString(16).padStart(6, '0');

        draft.forEach(layer => {
            if (layer.type !== LayerType.BACKGROUND) {
                layer.opacity = parseFloat((0.4 + Math.random() * 0.6).toFixed(2));
            }
            if (layer.type !== LayerType.BACKGROUND && layer.type !== LayerType.HTML) {
                layer.blendMode = BLEND_MODES[Math.floor(Math.random() * BLEND_MODES.length)];
            }

            switch (layer.settings.type) {
                case LayerType.BACKGROUND: {
                    const settings = layer.settings as BackgroundLayerSettings;
                    settings.color1 = randomHslColor(0, 80, 10);
                    settings.color2 = randomHslColor(20, 70, 20);
                    settings.color3 = randomHslColor(-20, 75, 15);
                    settings.gradientAngle = Math.random() * 360;
                    settings.noiseAmount = Math.random() * 0.5;
                    settings.vignetteStrength = Math.random() * 5;
                    settings.vignetteShape = Math.random() > 0.5 ? 'circle' : 'square';
                    settings.scanLinesStrength = Math.random() > 0.7 ? Math.random() * 2 : 0;
                    break;
                }
                case LayerType.IMAGE: {
                    const settings = layer.settings as ImageLayerSettings;
                    settings.layout = (['single', 'grid2x2', 'grid1x2'] as const)[Math.floor(Math.random() * 3)];
                    if (settings.layout === 'single') settings.activeSlotIndex = Math.floor(Math.random() * settings.slots.length);
                    else settings.activeSlotIndex = null;
                    
                    if (randomUserImage && Math.random() < 0.5) {
                        const slotToChange = settings.slots[Math.floor(Math.random() * settings.slots.length)];
                        slotToChange.url = randomUserImage.url;
                        slotToChange.repo = randomUserImage.repo;
                        slotToChange.source = 'user';
                    }

                    settings.slots.forEach(slot => {
                        slot.hue = Math.random() * 360;
                        slot.contrast = 50 + Math.random() * 150;
                        slot.saturate = 50 + Math.random() * 150;
                        slot.blur = Math.random() > 0.5 ? Math.random() * 10 : 0;
                        slot.zoom = 0.8 + Math.random() * 2;
                        slot.panX = Math.random() * 2 - 1;
                        slot.panY = Math.random() * 2 - 1;
                        slot.mirror = Math.random() > 0.5;
                        slot.pixelation = Math.random() > 0.7 ? Math.random() * 64 : 0;
                    });
                    break;
                }
                case LayerType.USER_VIDEO: {
                    const settings = layer.settings as UserVideoLayerSettings;
                    settings.speed = 0.2 + Math.random() * 2.8;
                    settings.zoom = 0.5 + Math.random() * 4.5;
                    settings.panX = Math.random() * 2 - 1;
                    settings.panY = Math.random() * 2 - 1;
                    const randomRepo = VIDEO_REPOS[Math.floor(Math.random() * VIDEO_REPOS.length)];
                    settings.repo = randomRepo;
                    // Note: Cannot easily get video list here, so we don't change the URL.
                    break;
                }
                case LayerType.PARTICLE: {
                    const settings = layer.settings as ParticleLayerSettings;
                    settings.behavior = PARTICLE_BEHAVIORS[Math.floor(Math.random() * PARTICLE_BEHAVIORS.length)];
                    settings.size = 1 + Math.random() * 19;
                    settings.sizeVariance = Math.random() * 20;
                    settings.trail = Math.random();
                    settings.color = randomHexColor();
                    settings.colorFromAudio = Math.random() > 0.5;
                    settings.shape = Math.random() > 0.5 ? 'circle' : 'square';
                    settings.perlinStrength = Math.random() * 10;
                    settings.connectParticles = Math.random() > 0.5;
                    break;
                }
                case LayerType.SCRIPT: {
                    const settings = layer.settings as ScriptLayerSettings;
                    if (settings.scriptSlots.length > 0) {
                        settings.activeSlotIndex = Math.floor(Math.random() * settings.scriptSlots.length);
                        settings.scriptSlots.forEach(slot => {
                            if (slot.params) {
                                slot.params.forEach(param => {
                                    const range = param.max - param.min;
                                    const randomValue = param.min + Math.random() * range;
                                    param.value = Math.round(randomValue / param.step) * param.step;
                                });
                            }
                        });
                    }
                    break;
                }
                case LayerType.ANT: {
                    const settings = layer.settings as LangtonsAntLayerSettings;
                    settings.rule = Object.values(ANT_RULES)[Math.floor(Math.random() * Object.values(ANT_RULES).length)];
                    settings.speed = Math.floor(1 + Math.random() * 99);
                    settings.antCount = Math.floor(1 + Math.random() * 10);
                    break;
                }
                case LayerType.DVD: {
                    const settings = layer.settings as DvdLayerSettings;
                    settings.chaos = Math.random();
                    settings.speed = 0.5 + Math.random() * 4;
                    settings.scale = 0.5 + Math.random();
                    settings.changeColorOnHit = Math.random() > 0.3;
                    break;
                }
                case LayerType.TEXT: {
                    const settings = layer.settings as TextLayerSettings;
                    settings.preset = TEXT_PRESETS[Math.floor(Math.random() * TEXT_PRESETS.length)];
                    settings.fontSize = Math.floor(8 + Math.random() * 40);
                    settings.color = randomHexColor();
                    break;
                }
                case LayerType.CUSTOM_TEXT: {
                    const settings = layer.settings as CustomTextLayerSettings;
                    settings.text = randomWords[Math.floor(Math.random() * randomWords.length)];
                    settings.fontFamily = CUSTOM_TEXT_FONTS[Math.floor(Math.random() * CUSTOM_TEXT_FONTS.length)];
                    settings.fontSize = 40 + Math.random() * 100;
                    settings.structuralIntegrity = Math.random();
                    settings.gravitationalAnomaly = Math.random() * 2 - 1;
                    settings.temporalEchoes = Math.random();
                    settings.fluidDynamics = Math.random();
                    settings.color = randomHexColor();
                    break;
                }
                 case LayerType.HTML: {
                    const settings = layer.settings as HtmlLayerSettings;
                    if (WEBPAGE_PRESETS.length > 0) {
                        settings.url = WEBPAGE_PRESETS[Math.floor(Math.random() * WEBPAGE_PRESETS.length)].url;
                    }
                    break;
                }
            }
        });

        const finalVisibleLayers = draft.filter(l => l.visible && l.type !== LayerType.BACKGROUND);
        if (finalVisibleLayers.length === 0 && draft.length > 1) {
            const layerToEnable = draft.find(l => l.type === LayerType.IMAGE || l.type === LayerType.PARTICLE) 
                || draft.find(l => l.type !== LayerType.BACKGROUND);
            if (layerToEnable) {
                layerToEnable.visible = true;
            }
        }
    }));
  }, [updateGlobalSettings]);

  const sensors = useSensors(useSensor(PointerSensor));

  const handleDragEnd = (event: any) => {
    const {active, over} = event;
    if (active.id !== over.id) {
      const oldIndex = layers.findIndex(item => item.id === active.id);
      const newIndex = layers.findIndex(item => item.id === over.id);
      
      // Prevent dragging the background layer
      if (layers[oldIndex].type === LayerType.BACKGROUND || layers[newIndex].type === LayerType.BACKGROUND) {
        return;
      }

      setLayers((items) => arrayMove(items, oldIndex, newIndex));
    }
  };
  
  const selectedLayer = useMemo(() => layers.find(l => l.id === selectedLayerId) || null, [layers, selectedLayerId]);
  
  if (!isAudioReady) {
    return <StartScreen onStart={handleStart} />;
  }
  
  // Pass the live, analyzed BPM down in `audioData` for display purposes.
  // Pass the mode-dependent `activeBpm` in `globalSettings` for sync purposes.
  const finalAudioData = audioData;
  const finalGlobalSettings = { ...globalSettings, bpm: activeBpm };
  
  const sortableLayers = layers.filter(l => l.type !== LayerType.BACKGROUND);

  return (
    <div className="bg-[var(--bg-color)] text-[var(--text-color)] font-sans h-screen w-screen flex overflow-hidden">
      <div className="flex-grow relative bg-black">
        <VisualizerStack
          layers={layers}
          audioData={finalAudioData}
          globalSettings={finalGlobalSettings}
          isBurning={isBurning}
          onUpdateLayerSettings={updateLayerSettings}
          dvdLayerEvent={dvdLayerEvent}
          selectedLayer={selectedLayer}
        />
      </div>
      <DndContext sensors={sensors} collisionDetection={closestCenter} onDragEnd={handleDragEnd}>
        <SortableContext items={sortableLayers.map(l => l.id)} strategy={verticalListSortingStrategy}>
          <ControlPanel
            layers={layers}
            selectedLayer={selectedLayer}
            globalSettings={finalGlobalSettings}
            onUpdateGlobalSettings={updateGlobalSettings}
            onVibeChange={handleVibeChange}
            onVibeShift={handleVibeShift}
            bpmControl={{ bpm: activeBpm, tap }}
            onSelectLayer={setSelectedLayerId}
            onUpdateLayer={updateLayer}
            onUpdateLayerSettings={updateLayerSettings}
            audioData={finalAudioData}
            onToggleAntLayer={toggleAntLayer}
            onToggleDvdLayer={toggleDvdLayer}
            onDvdCornerHit={handleDvdCornerHit}
            onTareAudio={handleTareAudio}
            isCalibrating={isCalibrating}
            onBurnItAll={handleBurnItAll}
            onResetAudioReactivity={handleResetAudioReactivity}
            onResetAll={handleResetAll}
          />
        </SortableContext>
      </DndContext>
    </div>
  );
};

export default App;
