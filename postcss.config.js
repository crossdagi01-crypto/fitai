// Disable all worker/thread-based processing for CSS on Windows + Node v25
process.env.TAILWIND_DISABLE_WORKER_THREADS = 'true';
process.env.POSTCSS_NO_WORKER = 'true';

module.exports = {
  plugins: {
    '@tailwindcss/postcss': {
      workerThreads: false
    }
  }
};
