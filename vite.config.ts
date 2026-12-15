import path from "path";
import { fileURLToPath } from "url";
import tailwindcss from "@tailwindcss/vite";
import react from "@vitejs/plugin-react";
import { defineConfig, type Plugin } from "vite";
import { viteSingleFile } from "vite-plugin-singlefile";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

/**
 * GitHub Pages serves the repository root (`main /`) directly in legacy mode,
 * so the built single-file bundle is committed to `index.html`.
 * `template.html` holds the clean Vite source entry for both dev and build.
 */
function templateEntryPlugin(): Plugin {
  return {
    name: "template-entry",
    enforce: "post",
    configureServer(server) {
      server.middlewares.use((req, _res, next) => {
        if (req.url === "/" || req.url === "/index.html") {
          req.url = "/template.html";
        }
        next();
      });
    },
    generateBundle(_options, bundle) {
      const entry = bundle["template.html"];
      if (entry) {
        delete bundle["template.html"];
        entry.fileName = "index.html";
        bundle["index.html"] = entry;
      }
    },
  };
}

export default defineConfig({
  base: "./",
  plugins: [templateEntryPlugin(), react(), tailwindcss(), viteSingleFile()],
  publicDir: false,
  server: {
    host: "0.0.0.0",
    allowedHosts: true,
  },
  build: {
    rollupOptions: {
      input: path.resolve(__dirname, "template.html"),
    },
  },
  resolve: {
    alias: {
      "@": path.resolve(__dirname, "."),
    },
  },
});
