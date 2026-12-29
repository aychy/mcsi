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
  
  // Send www to the main address. The Masjidal prayer times key only works on mcofsi.org.
  async redirects() {
    const has = [{ type: 'host', value: 'www.mcofsi.org' }];
    return [
      // The homepage needs its own rule: OpenNext leaves an empty :path* unfilled.
      { source: '/', has, destination: 'https://mcofsi.org/', permanent: true },
      {
        source: '/:path+',
        has,
        destination: 'https://mcofsi.org/:path+',
        permanent: true,
      },
    ];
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
