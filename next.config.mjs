/** @type {import('next').NextConfig} */
const nextConfig = {
  // Emit a fully static site to `out/` for GitHub Pages.
  output: "export",
  // Static export has no image optimizer, so images are served as-is.
  images: {
    unoptimized: true,
  },
};

export default nextConfig;
