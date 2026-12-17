import type { NextConfig } from "next";
const ep = (process.env.NEXT_PUBLIC_APPWRITE_ENDPOINT || "https://fra.cloud.appwrite.io/v1").replace(/\/$/, ""); const demo = process.env.DEMO_MODE === "true" || !(process.env.NEXT_PUBLIC_APPWRITE_PROJECT_ID || process.env.APPWRITE_SITE_PROJECT_ID);
const projet = process.env.NEXT_PUBLIC_APPWRITE_PROJECT_ID || process.env.APPWRITE_SITE_PROJECT_ID; const base = projet ? new URL(ep).origin : ""; const hote = projet ? new URL(ep).hostname : ""; const chemin = new URL(ep).pathname.replace(/\/$/, ""); const dev = process.env.NODE_ENV === "development";
const csp = ["default-src 'self'", `script-src 'self' 'unsafe-inline'${dev ? " 'unsafe-eval'" : ""}`, "style-src 'self' 'unsafe-inline'", `img-src 'self' data: blob: ${base}`, `media-src 'self' blob: ${base}`, `connect-src 'self' ${base}${dev ? " ws:" : ""}`, "font-src 'self'", "frame-src https://www.instagram.com", "frame-ancestors 'self'", "base-uri 'self'", "form-action 'self'", "object-src 'none'"].join("; ");
const config: NextConfig = {
  poweredByHeader: false,
  env: { NEXT_PUBLIC_IMG_OPT: "1" },
  images: { formats: ["image/avif", "image/webp"], deviceSizes: [640, 1080, 1920], imageSizes: [], qualities: [75], localPatterns: [{ pathname: "/api/demo-media/**" }, { pathname: "/matieres/**" }, { pathname: "/film/**" }], remotePatterns: hote ? [{ protocol: "https", hostname: hote, pathname: `${chemin}/storage/buckets/medias/files/**` }] : [] },
  /** Dès qu'un projet Appwrite est connu (site ou démonstration en ligne), les vidéos de /film viennent de son stockage. */
  async redirects() { return !projet ? [] : [{ source: "/film/:f([a-z0-9-]+\\.mp4)", destination: `${ep}/storage/buckets/medias/files/:f/view?project=${projet}`, permanent: false }]; },
  async headers() {
    return [{ source: "/:path*", headers: [{ key: "Content-Security-Policy", value: csp }, { key: "X-Content-Type-Options", value: "nosniff" }, { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" }, { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=()" }, { key: "Strict-Transport-Security", value: "max-age=31536000" }, ...(demo ? [{ key: "X-Robots-Tag", value: "noindex, nofollow, noarchive" }] : [])] },
      { source: "/matieres/:f*", headers: [{ key: "Cache-Control", value: "public, max-age=31536000, immutable" }] }];
  },
};
export default config;
