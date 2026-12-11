import { defineConfig } from "astro/config";

export default defineConfig({
  // the same address as SITE.url in src/lib/site.ts
  site: "https://kinepedia.com",
  trailingSlash: "always",
  vite: {
    // side sessions build in worktrees under .claude/; watching their dist stalls the dev server
    server: { watch: { ignored: ["**/.claude/**"] } },
    // three.js and the add-ons the 3D views import on demand, bundled when the dev server
    // starts; otherwise the first 3D view triggers a re-bundle and its import fails
    optimizeDeps: {
      include: [
        "three",
        "three/examples/jsm/loaders/GLTFLoader.js",
        "three/examples/jsm/controls/OrbitControls.js",
        "three/examples/jsm/environments/RoomEnvironment.js",
        "three/examples/jsm/libs/meshopt_decoder.module.js",
        "three/examples/jsm/renderers/CSS2DRenderer.js",
      ],
    },
  },
});
