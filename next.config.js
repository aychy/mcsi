/** @type {import('next').NextConfig} */
const nextConfig = {
  reactStrictMode: true,
  
  // Optimize for memory usage
  experimental: {
    optimizePackageImports: ['framer-motion'],
  },
  
  // Serve images as-is. Resizing them on the server ran Render out of memory,
  // so shrink photos (about 1920px wide, under ~600 KB) before adding them to public/.
  images: {
    unoptimized: true,
  },
  
  // Webpack optimization for memory
  webpack: (config, { dev, isServer }) => {
    if (!dev && !isServer) {
      // Reduce memory usage in production builds
      config.optimization.splitChunks = {
        chunks: 'all',
        cacheGroups: {
          default: {
            minChunks: 1,
            priority: -20,
            reuseExistingChunk: true,
          },
          vendor: {
            test: /[\\/]node_modules[\\/]/,
            name: 'vendors',
            priority: -10,
            chunks: 'all',
          },
        },
      };
    }
    
    // Reduce memory usage during build
    if (!dev) {
      config.optimization.minimize = true;
      config.optimization.sideEffects = false;
    }
    
    return config;
  },
  
  // Output optimization
  output: 'standalone',
  
  // Disable source maps in production to save memory
  productionBrowserSourceMaps: false,
}

module.exports = nextConfig
