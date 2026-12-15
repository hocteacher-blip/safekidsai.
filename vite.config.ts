import tailwind from "@tailwindcss/vite";
import vercel from "./vercel.json" with {type:"json"};
const headers = Object.fromEntries(
  vercel.headers[0].headers.map(({ key, value }) => [key, value]),
);
export default {
  build: { outDir: "dist" },
  plugins: [tailwind()],
  preview: { headers },
};

