import { defineConfig, loadEnv } from "vite";
import react from "@vitejs/plugin-react-swc";
import path from "path";

export default defineConfig(({ command, mode }) => {
  // A production bundle must be told where the API and website are; never guess or fall back to localhost.
  if (command === "build") {
    const env = { ...loadEnv(mode, process.cwd(), "VITE_"), ...process.env };
    for (const name of ["VITE_API_URL", "VITE_SITE_URL"]) if (!env[name]) throw new Error(`Set ${name} before building the admin.`);
  }
  return {
    server: { host: "::", port: 8081 },
    plugins: [react()],
    resolve: { alias: { "@": path.resolve(__dirname, "./src") } },
    build: { rollupOptions: { output: { manualChunks: { react: ["react", "react-dom", "react-router-dom"] } } } },
  };
});
