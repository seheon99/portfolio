/* global process */
const staticExport = process.env.STATIC_EXPORT === "1";

/** @type {import('next').NextConfig} */
const nextConfig = {
  // GitHub Pages builds set STATIC_EXPORT=1 to emit a fully static site to `out/`.
  // Other builds (the container image kept for manual rollback) stay a normal server build.
  ...(staticExport && { output: "export" }),
  // The default image optimizer needs a server, so the static site serves images as-is.
  images: {
    unoptimized: staticExport,
  },
};

export default nextConfig;
