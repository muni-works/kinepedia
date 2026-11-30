import { defineConfig } from "astro/config";

export default defineConfig({
  site: "https://actuator.wiki",
  trailingSlash: "always",
  vite: {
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
