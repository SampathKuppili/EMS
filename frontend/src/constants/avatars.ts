/**
 * Dynamic Preset Avatars Configuration
 *
 * Fully automated local avatar discovery!
 * Drop any image file into EITHER of these folders:
 *
 * 1. `frontend/src/assets/avatars/`  <-- (Vite bundles and optimizes automatically)
 * 2. `frontend/public/avatars/`      <-- (Direct public static assets)
 *
 * Vite will instantly detect new files, hot-reload in development,
 * and display only your local avatar images without any online dependencies.
 */

// 1. Dynamically scan src/assets/avatars/
const srcAssetsModules = import.meta.glob<{ default: string }>(
  '../assets/avatars/*.{png,jpg,jpeg,webp,svg,PNG,JPG,JPEG,WEBP,SVG}',
  { eager: true }
);

const srcAvatars: string[] = Object.values(srcAssetsModules)
  .map((mod) => (typeof mod === 'string' ? mod : mod?.default))
  .filter(Boolean);

// 2. Dynamically scan public/avatars/
const publicModules = import.meta.glob(
  '../../public/avatars/*.{png,jpg,jpeg,webp,svg,PNG,JPG,JPEG,WEBP,SVG}',
  { eager: true }
);

const publicAvatars: string[] = Object.keys(publicModules)
  .map((filePath) => {
    const filename = filePath.split('/').pop();
    return filename ? `/avatars/${filename}` : '';
  })
  .filter(Boolean);

// Combine and deduplicate local avatar images from both folders
const allLocalAvatars = [...srcAvatars, ...publicAvatars];

export const PRESET_AVATARS: string[] = Array.from(new Set(allLocalAvatars));
