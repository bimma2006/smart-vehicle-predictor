export const VEHICLE_PRESET_PHOTOS = [
  {
    id: 'sedan',
    label: 'Modern Sedan',
    url: 'https://images.unsplash.com/photo-1555215695-3004980ad54e?auto=format&fit=crop&w=1200&q=80',
  },
  {
    id: 'suv',
    label: 'Urban SUV',
    url: 'https://images.unsplash.com/photo-1519641471654-76ce0107ad1b?auto=format&fit=crop&w=1200&q=80',
  },
  {
    id: 'hybrid',
    label: 'Eco Hatchback',
    url: 'https://images.unsplash.com/photo-1549399542-7e3f8b79c341?auto=format&fit=crop&w=1200&q=80',
  },
  {
    id: 'coupe',
    label: 'Performance Coupe',
    url: 'https://images.unsplash.com/photo-1503376780353-7e6692767b70?auto=format&fit=crop&w=1200&q=80',
  },
];

export const DEFAULT_VEHICLE_PHOTO = VEHICLE_PRESET_PHOTOS[0].url;

export const AUTH_HERO_PHOTO =
  'https://images.unsplash.com/photo-1492144534655-ae79c964c9d7?auto=format&fit=crop&w=1400&q=80';

export const SERVICE_GARAGE_PHOTO =
  'https://images.unsplash.com/photo-1486262715619-67b85e0b08d3?auto=format&fit=crop&w=1200&q=80';

export const SERVICE_BANNER_PHOTO = SERVICE_GARAGE_PHOTO;

export function getVehiclePhotoUrl(vehicle) {
  const customUrl = vehicle?.photoUrl?.trim();
  if (customUrl) return customUrl;
  return DEFAULT_VEHICLE_PHOTO;
}

export function handleImageFallback(e, fallbackUrl = DEFAULT_VEHICLE_PHOTO) {
  if (e?.currentTarget && e.currentTarget.src !== fallbackUrl) {
    e.currentTarget.src = fallbackUrl;
  }
}
