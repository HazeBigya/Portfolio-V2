import { reactRouter } from "@react-router/dev/vite";
import tailwindcss from "@tailwindcss/vite";
import { defineConfig } from "vite";
import tsconfigPaths from "vite-tsconfig-paths";

export default defineConfig({
  plugins: [tailwindcss(), reactRouter(), tsconfigPaths()],
  resolve: { dedupe: ["react", "react-dom"] },
  // Bundled up front, so the first visit after an install does not load two
  // copies of React (which shows up as "Cannot read properties of null").
  // A production build must not reload the page open in development.
  server: { watch: { ignored: ["**/build/**"] } },
  optimizeDeps: {
    include: ["react", "react-dom", "framer-motion", "lucide-react", "three", "lenis", "three/examples/jsm/environments/RoomEnvironment.js", "three/examples/jsm/geometries/RoundedBoxGeometry.js"],
  },
});
