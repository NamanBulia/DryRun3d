import react from "@vitejs/plugin-react";
import { defineConfig } from "vite";
import { fileURLToPath } from "node:url";

export default defineConfig({
  plugins: [react()],

  build: {
    rolldownOptions: {
      input: {
        home: fileURLToPath(
          new URL("./index.html", import.meta.url)
        ),

        playground: fileURLToPath(
          new URL("./playground.html", import.meta.url)
        ),
      },
    },
  },
});