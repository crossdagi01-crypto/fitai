'use client';

import React, { useRef, useEffect, useState } from 'react';
import * as THREE from 'three';
import { OBJLoader } from 'three/examples/jsm/loaders/OBJLoader.js';
import { Icons } from '@/components/icons';

interface ThreeBodyViewerProps {
  primaryMuscles?: string[];
  secondaryMuscles?: string[];
}

export default function ThreeBodyViewer({
  primaryMuscles = [],
  secondaryMuscles = []
}: ThreeBodyViewerProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [loading, setLoading] = useState(true);
  const [progress, setProgress] = useState(0);
  const [autoRotate, setAutoRotate] = useState(true);

  // Keep references to access inside event handlers & animate loop
  const stateRef = useRef({
    model: null as THREE.LineSegments | null,
    camera: null as THREE.PerspectiveCamera | null,
    renderer: null as THREE.WebGLRenderer | null,
    scene: null as THREE.Scene | null,
    isDragging: false,
    previousMousePosition: { x: 0, y: 0 },
    autoRotate: true,
    zoomTarget: 80,
    zoomCurrent: 80
  });

  // Synchronize stateRef with state
  useEffect(() => {
    stateRef.current.autoRotate = autoRotate;
  }, [autoRotate]);

  useEffect(() => {
    if (!canvasRef.current || !containerRef.current) return;

    const canvas = canvasRef.current;
    const container = containerRef.current;

    // Create Scene
    const scene = new THREE.Scene();
    stateRef.current.scene = scene;

    // Create Camera
    const camera = new THREE.PerspectiveCamera(
      45,
      container.clientWidth / container.clientHeight,
      0.1,
      500
    );
    // Position camera slightly offset to center the body nicely
    camera.position.set(0, 20, 80);
    stateRef.current.camera = camera;

    // Create Renderer with transparency (alpha: true) for the premium overlay feel
    const renderer = new THREE.WebGLRenderer({
      canvas,
      alpha: true,
      antialias: true
    });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    renderer.setSize(container.clientWidth, container.clientHeight);
    stateRef.current.renderer = renderer;

    // Grid / HUD helper elements
    const gridHelper = new THREE.GridHelper(100, 20, 0x4f8ef7, 0x1a1a2e);
    gridHelper.position.y = -35;
    // Fade the grid to be extremely subtle
    if (Array.isArray(gridHelper.material)) {
      gridHelper.material.forEach((mat) => {
        mat.transparent = true;
        mat.opacity = 0.15;
      });
    } else {
      gridHelper.material.transparent = true;
      gridHelper.material.opacity = 0.15;
    }
    scene.add(gridHelper);

    // Loader
    let animationFrameId: number;
    const objLoader = new OBJLoader();

    objLoader.load(
      '/body.obj',
      (object) => {
        object.traverse((child) => {
          if ((child as THREE.Mesh).isMesh) {
            const mesh = child as THREE.Mesh;

            // Create wireframe geometry from the mesh
            const wireframeGeometry = new THREE.WireframeGeometry(mesh.geometry);

            // Assign gradient colors to vertices
            const positions = wireframeGeometry.attributes.position.array;
            const colors: number[] = [];

            // Premium futuristic color palette matching dark luxury theme
            const color1 = new THREE.Color(0x00ffff); // Neon Cyan (Top)
            const color2 = new THREE.Color(0x7b5ea7); // Royal Purple (Middle)
            const color3 = new THREE.Color(0xff1493); // Pink / Magenta (Bottom)

            // Calculate bounding box to normalize gradient correctly
            wireframeGeometry.computeBoundingBox();
            const bbox = wireframeGeometry.boundingBox || new THREE.Box3();
            const minY = bbox.min.y;
            const maxY = bbox.max.y;
            const heightRange = maxY - minY || 1;

            for (let i = 0; i < positions.length; i += 3) {
              const y = positions[i + 1];

              // Normalize height position to [0, 1]
              const t = (y - minY) / heightRange;

              const color = new THREE.Color();
              if (t > 0.5) {
                // Upper body: Lerp from Purple (middle) to Cyan (top)
                const factor = (t - 0.5) * 2;
                color.lerpColors(color2, color1, factor);
              } else {
                // Lower body: Lerp from Pink (bottom) to Purple (middle)
                const factor = t * 2;
                color.lerpColors(color3, color2, factor);
              }

              colors.push(color.r, color.g, color.b);
              colors.push(color.r, color.g, color.b);
              colors.push(color.r, color.g, color.b);
            }

            wireframeGeometry.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));

            // Custom emissive material that respects vertex colors
            const wireframeMaterial = new THREE.LineBasicMaterial({
              vertexColors: true,
              transparent: true,
              opacity: 0.85,
              blending: THREE.AdditiveBlending // Makes colors pop and glow against dark background
            });

            const wireframe = new THREE.LineSegments(wireframeGeometry, wireframeMaterial);

            // Center the model in the view
            wireframe.scale.set(1.1, 1.1, 1.1);
            wireframe.position.set(0, -10, 0);

            stateRef.current.model = wireframe;
            scene.add(wireframe);
            setLoading(false);
          }
        });
      },
      (xhr) => {
        if (xhr.total > 0) {
          setProgress(Math.round((xhr.loaded / xhr.total) * 100));
        }
      },
      (error) => {
        console.error('An error occurred while loading the 3D model:', error);
        setLoading(false);
      }
    );

    // Dynamic zoom interpolation & rotation animation loop
    let lastTime = 0;
    const animate = (time: number) => {
      animationFrameId = requestAnimationFrame(animate);

      const delta = (time - lastTime) / 1000;
      lastTime = time;

      // Handle smooth camera zoom matching zoomTarget
      const state = stateRef.current;
      if (state.camera) {
        state.zoomCurrent += (state.zoomTarget - state.zoomCurrent) * 0.1;
        state.camera.position.z = state.zoomCurrent;
      }

      // Handle automatic idle rotation
      if (state.model) {
        if (state.autoRotate && !state.isDragging) {
          state.model.rotation.y += 0.4 * delta; // Elegant slow spin
        }
      }

      renderer.render(scene, camera);
    };

    animate(0);

    // Mouse and touch interaction for drag-to-rotate
    const handleMouseDown = (e: MouseEvent) => {
      stateRef.current.isDragging = true;
      stateRef.current.previousMousePosition = { x: e.clientX, y: e.clientY };
    };

    const handleMouseMove = (e: MouseEvent) => {
      if (!stateRef.current.isDragging || !stateRef.current.model) return;

      const deltaMove = {
        x: e.clientX - stateRef.current.previousMousePosition.x,
        y: e.clientY - stateRef.current.previousMousePosition.y
      };

      // Rotate model on x and y axes
      stateRef.current.model.rotation.y += deltaMove.x * 0.007;
      stateRef.current.model.rotation.x += deltaMove.y * 0.007;

      stateRef.current.previousMousePosition = { x: e.clientX, y: e.clientY };
    };

    const handleMouseUp = () => {
      stateRef.current.isDragging = false;
    };

    // Touch event handlers for mobile devices
    const handleTouchStart = (e: TouchEvent) => {
      if (e.touches.length === 1) {
        stateRef.current.isDragging = true;
        stateRef.current.previousMousePosition = {
          x: e.touches[0].clientX,
          y: e.touches[0].clientY
        };
      }
    };

    const handleTouchMove = (e: TouchEvent) => {
      if (!stateRef.current.isDragging || !stateRef.current.model || e.touches.length !== 1) return;

      const deltaMove = {
        x: e.touches[0].clientX - stateRef.current.previousMousePosition.x,
        y: e.touches[0].clientY - stateRef.current.previousMousePosition.y
      };

      stateRef.current.model.rotation.y += deltaMove.x * 0.008;
      stateRef.current.model.rotation.x += deltaMove.y * 0.008;

      stateRef.current.previousMousePosition = {
        x: e.touches[0].clientX,
        y: e.touches[0].clientY
      };
    };

    const handleTouchEnd = () => {
      stateRef.current.isDragging = false;
    };

    // Attach event listeners
    canvas.addEventListener('mousedown', handleMouseDown);
    window.addEventListener('mousemove', handleMouseMove);
    window.addEventListener('mouseup', handleMouseUp);
    canvas.addEventListener('touchstart', handleTouchStart, { passive: true });
    window.addEventListener('touchmove', handleTouchMove, { passive: true });
    window.addEventListener('touchend', handleTouchEnd);

    // Resize Observer for perfect responsiveness
    const resizeObserver = new ResizeObserver((entries) => {
      for (const entry of entries) {
        const { width, height } = entry.contentRect;
        if (stateRef.current.camera && stateRef.current.renderer) {
          stateRef.current.camera.aspect = width / height;
          stateRef.current.camera.updateProjectionMatrix();
          stateRef.current.renderer.setSize(width, height);
        }
      }
    });
    resizeObserver.observe(container);

    // Cleanup resources to prevent WebGL and memory leaks
    return () => {
      cancelAnimationFrame(animationFrameId);
      resizeObserver.disconnect();

      canvas.removeEventListener('mousedown', handleMouseDown);
      window.removeEventListener('mousemove', handleMouseMove);
      window.removeEventListener('mouseup', handleMouseUp);
      canvas.removeEventListener('touchstart', handleTouchStart);
      window.removeEventListener('touchmove', handleTouchMove);
      window.removeEventListener('touchend', handleTouchEnd);

      scene.clear();
      renderer.dispose();
    };
  }, []);

  // UI Control functions
  const zoomIn = () => {
    stateRef.current.zoomTarget = Math.max(40, stateRef.current.zoomTarget - 12);
  };

  const zoomOut = () => {
    stateRef.current.zoomTarget = Math.min(130, stateRef.current.zoomTarget + 12);
  };

  const resetView = () => {
    stateRef.current.zoomTarget = 80;
    if (stateRef.current.model) {
      stateRef.current.model.rotation.set(0, 0, 0);
    }
  };

  return (
    <div
      ref={containerRef}
      className='relative w-full h-[360px] md:h-[420px] rounded-xl overflow-hidden border border-white/5 bg-gradient-to-br from-black/40 via-[#0B0D17]/60 to-black/40 backdrop-blur-md flex items-center justify-center cursor-grab active:cursor-grabbing group select-none'
    >
      {/* High-tech overlay borders & scanning lines */}
      <div className='absolute inset-0 pointer-events-none border border-cyan-500/10 rounded-xl' />
      <div className='absolute top-2 left-2 pointer-events-none flex flex-col gap-1 text-[9px] font-mono tracking-wider text-cyan-400/40 uppercase'>
        <div className='flex items-center gap-1.5'>
          <span className='w-1.5 h-1.5 rounded-full bg-cyan-400 animate-pulse' />
          <span>Biometric Scanner v4.2</span>
        </div>
        <div>Scale: 1.100</div>
        <div>WebGL Context Active</div>
      </div>

      <div className='absolute top-2 right-2 pointer-events-none flex flex-col items-end gap-1 text-[9px] font-mono tracking-wider text-purple-400/40 uppercase'>
        {primaryMuscles.length > 0 && (
          <div className='flex items-center gap-1'>
            <Icons.activity className='w-3 h-3 text-pink-500 animate-pulse' />
            <span>Target: {primaryMuscles.join(', ')}</span>
          </div>
        )}
      </div>

      {/* Loading state */}
      {loading && (
        <div className='absolute inset-0 z-10 flex flex-col items-center justify-center gap-3 bg-black/60 backdrop-blur-sm pointer-events-none'>
          <div className='relative w-16 h-16 flex items-center justify-center'>
            {/* Outer spinning neon glow ring */}
            <div className='absolute inset-0 rounded-full border-t-2 border-b-2 border-cyan-400 animate-spin' />
            <div className='absolute inset-2 rounded-full border-r-2 border-l-2 border-purple-500 animate-spin-reverse' />
            <span className='text-[10px] font-mono text-cyan-400 font-bold'>{progress}%</span>
          </div>
          <span className='text-xs font-mono text-cyan-400/80 tracking-widest uppercase animate-pulse'>
            CALIBRATING HOLOGRAPHIC MESH...
          </span>
        </div>
      )}

      {/* Interactive WebGL Canvas */}
      <canvas ref={canvasRef} className='w-full h-full block' />

      {/* HUD Controller buttons at the bottom */}
      <div className='absolute bottom-3 left-1/2 -translate-x-1/2 flex items-center gap-2 px-3 py-1.5 rounded-full bg-black/50 border border-white/5 backdrop-blur-md opacity-40 group-hover:opacity-100 transition-opacity duration-300'>
        <button
          onClick={zoomIn}
          title='Zoom In'
          className='p-1 rounded-md text-cyan-400/80 hover:text-cyan-400 hover:bg-white/5 active:scale-95 transition-all duration-200'
        >
          <Icons.zoomIn className='w-4 h-4' />
        </button>
        <button
          onClick={zoomOut}
          title='Zoom Out'
          className='p-1 rounded-md text-cyan-400/80 hover:text-cyan-400 hover:bg-white/5 active:scale-95 transition-all duration-200'
        >
          <Icons.zoomOut className='w-4 h-4' />
        </button>
        <button
          onClick={() => setAutoRotate(!autoRotate)}
          title={autoRotate ? 'Pause Auto-Rotation' : 'Start Auto-Rotation'}
          className={`p-1 rounded-md active:scale-95 transition-all duration-200 ${
            autoRotate
              ? 'text-purple-400 hover:text-purple-300'
              : 'text-zinc-500 hover:text-zinc-400'
          }`}
        >
          <Icons.rotate className={`w-4 h-4 ${autoRotate ? 'animate-spin-slow' : ''}`} />
        </button>
        <div className='w-px h-4 bg-white/10' />
        <button
          onClick={resetView}
          title='Reset View'
          className='p-1 rounded-md text-cyan-400/80 hover:text-cyan-400 hover:bg-white/5 active:scale-95 transition-all duration-200'
        >
          <Icons.refresh className='w-4 h-4' />
        </button>
      </div>

      {/* Scanline premium aesthetic effect overlay */}
      <div className='absolute inset-0 pointer-events-none bg-[linear-gradient(rgba(18,16,16,0)_50%,rgba(0,0,0,0.25)_50%),linear-gradient(90deg,rgba(255,0,0,0.06),rgba(0,255,0,0.02),rgba(0,0,255,0.06))] bg-[length:100%_4px,3px_100%] opacity-40' />
    </div>
  );
}
