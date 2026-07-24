/** @type {import('next').NextConfig} */
const nextConfig = {
  // サムネイルは元サイトのURLをそのまま参照する（保存・複製はしない）
  images: { unoptimized: true },
};

export default nextConfig;
