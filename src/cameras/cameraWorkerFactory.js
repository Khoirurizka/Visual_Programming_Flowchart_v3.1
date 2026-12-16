export const createCameraWorker = () => new Worker(new URL('./cameraStream.worker.js', import.meta.url));
