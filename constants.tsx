import { DesignStyle, FurnitureModel } from './types';

export const DESIGN_STYLES: DesignStyle[] = [
  { id: 'mid-century', name: 'Mid-Century', description: 'Clean lines, organic shapes', icon: '🛋️' },
  { id: 'scandinavian', name: 'Scandinavian', description: 'Minimalist and functional', icon: '❄️' },
  { id: 'industrial', name: 'Industrial', description: 'Raw materials and exposed pipes', icon: '🏭' },
  { id: 'minimalist', name: 'Minimalist', description: 'Simple, uncluttered space', icon: '✨' },
  { id: 'bohemian', name: 'Bohemian', description: 'Eclectic and earthy vibes', icon: '🌿' },
  { id: 'japandi', name: 'Japandi', description: 'Japanese and Scandi fusion', icon: '🎋' },
  { id: 'modern-farmhouse', name: 'Farmhouse', description: 'Rustic yet modern', icon: '🏠' },
  { id: 'art-deco', name: 'Art Deco', description: 'Glamorous and geometric', icon: '💎' },
  { id: 'coastal', name: 'Coastal', description: 'Breezy, light, and airy', icon: '🏖️' },
  { id: 'traditional', name: 'Traditional', description: 'Classic and timeless', icon: '🏛️' },
  { id: 'maximalist', name: 'Maximalist', description: 'Bold, vibrant, and expressive', icon: '🎨' },
  { id: 'rustic', name: 'Rustic', description: 'Raw, natural, and cozy', icon: '🪵' },
  { id: 'wabi-sabi', name: 'Wabi-Sabi', description: 'Beauty in imperfection and age', icon: '🍵' },
  { id: 'cyberpunk', name: 'Cyberpunk', description: 'High-tech neon and dark metals', icon: '🕹️' },
  { id: 'mediterranean', name: 'Mediterranean', description: 'Warm terracotta and blue accents', icon: '🏺' },
  { id: 'tropical', name: 'Tropical', description: 'Exotic plants and airy textures', icon: '🌴' },
  { id: 'bauhaus', name: 'Bauhaus', description: 'Functional art and primary tones', icon: '📐' },
  { id: 'gamer-room', name: 'Gamer Room', description: 'RGB lighting, immersive tech, and ergonomic setups', icon: '🎮' },
  { id: 'web-developer', name: 'Web Dev Space', description: 'Multi-monitor setup, mechanical keyboards, and productivity-focused ergonomics', icon: '💻' },
  { id: 'modern-kitchen', name: 'Modern Kitchen', description: 'State-of-the-art appliances, marble islands, and sleek minimalist cabinetry', icon: '🍳' },
  { id: 'makeup-studio', name: 'Makeup Studio', description: 'Professional vanity lighting, marble surfaces, and organized beauty storage', icon: '💄' },
];

export const FURNITURE_LIBRARY: FurnitureModel[] = [
  {
    id: 'chair-01',
    name: 'Modern Accent Chair',
    category: 'Seating',
    glbUrl: 'https://modelviewer.dev/shared-assets/models/Chair.glb',
    thumbnail: '🪑'
  },
  {
    id: 'plant-01',
    name: 'Potted Monstera',
    category: 'Decor',
    glbUrl: 'https://modelviewer.dev/shared-assets/models/PottedPlant.glb',
    thumbnail: '🪴'
  },
  {
    id: 'sculpture-01',
    name: 'Abstract Sculpture',
    category: 'Decor',
    glbUrl: 'https://modelviewer.dev/shared-assets/models/Astronaut.glb',
    thumbnail: '🗿'
  },
  {
    id: 'lamp-01',
    name: 'Minimalist Floor Lamp',
    category: 'Lighting',
    glbUrl: 'https://modelviewer.dev/shared-assets/models/RobotExpressive.glb',
    thumbnail: '💡'
  }
];