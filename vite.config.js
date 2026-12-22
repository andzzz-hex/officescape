export default {
  base: './',
  build: {
    // index.html = the 2D game, y2k.html = Office Escape 2000 (3D)
    rollupOptions: { input: { main: 'index.html', y2k: 'y2k.html' } },
    chunkSizeWarningLimit: 1600,
  },
};
