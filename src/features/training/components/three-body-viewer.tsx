'use client';

import React, { useRef, useEffect, useState } from 'react';
import * as THREE from 'three';
import { OBJLoader } from 'three/examples/jsm/loaders/OBJLoader.js';
import { Icons } from '@/components/icons';

interface ThreeBodyViewerProps {
  primaryMuscles?: string[];
  secondaryMuscles?: string[];
}

// Helper to classify vertices into muscle groups based on OBJ model coordinates
function getVertexMuscles(x: number, y: number, z: number): string[] {
  const muscles: string[] = [];
  const absX = Math.abs(x);

  // Upper vs Lower body split
  if (y > 33) {
    // Torso vs Arms split
    if (absX < 5.0) {
      // Torso
      if (y >= 46 && y <= 58) {
        if (z > 1.5) {
          muscles.push('Chest');
        } else if (z < -1.2) {
          muscles.push('Upper Back', 'Lats');
          if (y > 54) muscles.push('Traps');
        }
      } else if (y < 46) {
        if (z > 1.5) {
          muscles.push('Abs');
        } else if (z < -1.2) {
          muscles.push('Lower Back');
        } else {
          muscles.push('Obliques');
        }
      } else if (y > 58) {
        if (z < -0.5) {
          muscles.push('Traps');
        }
      }
    } else {
      // Shoulders / Arms
      if (y >= 50 && y <= 62) {
        if (z > 1.0) {
          muscles.push('Front Delt');
        } else if (z < -1.0) {
          muscles.push('Rear Delt');
        } else {
          muscles.push('Mid Delt');
        }
      } else if (y >= 35 && y < 50) {
        if (z > 0.5) {
          muscles.push('Biceps');
        } else {
          muscles.push('Triceps');
        }
      } else if (y >= 20 && y < 35) {
        muscles.push('Forearms');
      }
    }
  } else {
    // Lower body (Legs / Glutes)
    if (absX < 6.0) {
      if (y >= 27 && y <= 33) {
        if (z < -1.0) {
          muscles.push('Glutes');
        } else if (z > 1.0) {
          muscles.push('Abs');
        }
      } else if (y >= 12 && y < 27) {
        if (z > 0.3) {
          muscles.push('Quads');
        } else {
          muscles.push('Hamstrings');
        }
      } else if (y < 12) {
        if (z < -0.3) {
          muscles.push('Calves');
        }
      }
    }
  }

  return muscles;
}

export default function ThreeBodyViewer({
  primaryMuscles = [],
  secondaryMuscles = []
}: ThreeBodyViewerProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const geometryRef = useRef<THREE.BufferGeometry | null>(null);
  const fitDistanceRef = useRef(95);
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
    zoomTarget: 95,
    zoomCurrent: 95
  });

  const updateColors = () => {
    const geometry = geometryRef.current;
    if (!geometry) return;

    const positions = geometry.attributes.position.array;
    const colors: number[] = [];

    const colorPrimary = new THREE.Color(0x00f0ff); // Neon Cyan
    const colorSecondary = new THREE.Color(0xd946ef); // Neon Purple
    const colorInactive = new THREE.Color(0x1b1f38); // Dark slate blue

    for (let i = 0; i < positions.length; i += 3) {
      const x = positions[i];
      const y = positions[i + 1];
      const z = positions[i + 2];

      const vertexMuscles = getVertexMuscles(x, y, z);

      const isPrimary = vertexMuscles.some((vm) =>
        primaryMuscles.some((pm) => pm.toLowerCase().trim() === vm.toLowerCase().trim())
      );
      const isSecondary = vertexMuscles.some((vm) =>
        secondaryMuscles.some((sm) => sm.toLowerCase().trim() === vm.toLowerCase().trim())
      );

      let color = colorInactive;
      if (isPrimary) {
        color = colorPrimary;
      } else if (isSecondary) {
        color = colorSecondary;
      }

      colors.push(color.r, color.g, color.b);
    }

    geometry.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
    geometry.attributes.color.needsUpdate = true;
  };

  // Synchronize stateRef with state
  useEffect(() => {
    stateRef.current.autoRotate = autoRotate;
  }, [autoRotate]);

  const primKey = primaryMuscles.join(',');
  const secKey = secondaryMuscles.join(',');

  useEffect(() => {
    if (geometryRef.current) {
      updateColors();
    }
  }, [primKey, secKey]);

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
    camera.position.set(0, 0, 95);
    stateRef.current.camera = camera;

    // Create Renderer
    const renderer = new THREE.WebGLRenderer({
      canvas,
      alpha: true,
      antialias: true
    });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    renderer.setSize(container.clientWidth, container.clientHeight);
    stateRef.current.renderer = renderer;

    const gridHelper = new THREE.GridHelper(100, 20, 0x4f8ef7, 0x1a1a2e);
    gridHelper.position.y = -35;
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

            const wireframeGeometry = new THREE.WireframeGeometry(mesh.geometry);

            // Calculate model size to fit in camera view dynamically
            wireframeGeometry.computeBoundingBox();
            const bbox = wireframeGeometry.boundingBox || new THREE.Box3();
            const size = new THREE.Vector3();
            bbox.getSize(size);

            const fovRad = (camera.fov * Math.PI) / 180;
            const fitHeightDistance = (size.y * 1.15) / (2 * Math.tan(fovRad / 2));
            const fitWidthDistance = (size.x * 1.15) / (2 * Math.tan(fovRad / 2) * camera.aspect);
            const fitDistance = Math.max(fitHeightDistance, fitWidthDistance);

            fitDistanceRef.current = fitDistance;
            stateRef.current.zoomTarget = fitDistance;
            stateRef.current.zoomCurrent = fitDistance;
            camera.position.z = fitDistance;

            const wireframeMaterial = new THREE.LineBasicMaterial({
              vertexColors: true,
              transparent: true,
              opacity: 0.85,
              blending: THREE.AdditiveBlending
            });

            const wireframe = new THREE.LineSegments(wireframeGeometry, wireframeMaterial);

            // Shift model position down by 36 units to center it perfectly at (0,0,0)
            wireframe.scale.set(1.0, 1.0, 1.0);
            wireframe.position.set(0, -36, 0);

            stateRef.current.model = wireframe;
            geometryRef.current = wireframeGeometry;

            updateColors();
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

    // Animation Loop
    let lastTime = 0;
    const animate = (time: number) => {
      animationFrameId = requestAnimationFrame(animate);

      const delta = (time - lastTime) / 1000;
      lastTime = time;

      const state = stateRef.current;
      if (state.camera) {
        state.zoomCurrent += (state.zoomTarget - state.zoomCurrent) * 0.1;
        state.camera.position.z = state.zoomCurrent;
      }

      if (state.model) {
        if (state.autoRotate && !state.isDragging) {
          state.model.rotation.y += 0.4 * delta;
        }
      }

      renderer.render(scene, camera);
    };

    animate(0);

    // Interaction Handlers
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

      stateRef.current.model.rotation.y += deltaMove.x * 0.007;
      stateRef.current.model.rotation.x += deltaMove.y * 0.007;

      stateRef.current.previousMousePosition = { x: e.clientX, y: e.clientY };
    };

    const handleMouseUp = () => {
      stateRef.current.isDragging = false;
    };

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

    canvas.addEventListener('mousedown', handleMouseDown);
    window.addEventListener('mousemove', handleMouseMove);
    window.addEventListener('mouseup', handleMouseUp);
    canvas.addEventListener('touchstart', handleTouchStart, { passive: true });
    window.addEventListener('touchmove', handleTouchMove, { passive: true });
    window.addEventListener('touchend', handleTouchEnd);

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

  const zoomIn = () => {
    stateRef.current.zoomTarget = Math.max(30, stateRef.current.zoomTarget - 12);
  };

  const zoomOut = () => {
    stateRef.current.zoomTarget = Math.min(160, stateRef.current.zoomTarget + 12);
  };

  const resetView = () => {
    stateRef.current.zoomTarget = fitDistanceRef.current;
    if (stateRef.current.model) {
      stateRef.current.model.rotation.set(0, 0, 0);
    }
  };

  return (
    <div
      ref={containerRef}
      className='relative w-full h-[360px] md:h-[420px] rounded-xl overflow-hidden border border-white/5 bg-gradient-to-br from-black/40 via-[#0B0D17]/60 to-black/40 backdrop-blur-md flex items-center justify-center cursor-grab active:cursor-grabbing group select-none'
    >
      <div className='absolute inset-0 pointer-events-none border border-cyan-500/10 rounded-xl' />
      <div className='absolute top-2 left-2 pointer-events-none flex flex-col gap-1 text-[9px] font-mono tracking-wider text-cyan-400/40 uppercase'>
        <div className='flex items-center gap-1.5'>
          <span className='w-1.5 h-1.5 rounded-full bg-cyan-400 animate-pulse' />
          <span>Biometric Scanner v4.2</span>
        </div>
        <div>Scale: 1.000</div>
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

      {loading && (
        <div className='absolute inset-0 z-10 flex flex-col items-center justify-center gap-3 bg-black/60 backdrop-blur-sm pointer-events-none'>
          <div className='relative w-16 h-16 flex items-center justify-center'>
            <div className='absolute inset-0 rounded-full border-t-2 border-b-2 border-cyan-400 animate-spin' />
            <div className='absolute inset-2 rounded-full border-r-2 border-l-2 border-purple-500 animate-spin-reverse' />
            <span className='text-[10px] font-mono text-cyan-400 font-bold'>{progress}%</span>
          </div>
          <span className='text-xs font-mono text-cyan-400/80 tracking-widest uppercase animate-pulse'>
            CALIBRATING HOLOGRAPHIC MESH...
          </span>
        </div>
      )}

      <canvas ref={canvasRef} className='w-full h-full block' />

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

      <div className='absolute inset-0 pointer-events-none bg-[linear-gradient(rgba(18,16,16,0)_50%,rgba(0,0,0,0.25)_50%),linear-gradient(90deg,rgba(255,0,0,0.06),rgba(0,255,0,0.02),rgba(0,0,255,0.06))] bg-[length:100%_4px,3px_100%] opacity-40' />
    </div>
  );
}
