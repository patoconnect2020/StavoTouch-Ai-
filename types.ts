export interface Message {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  timestamp: number;
}

export interface DesignStyle {
  id: string;
  name: string;
  description: string;
  icon: string;
}

export interface FurnitureModel {
  id: string;
  name: string;
  category: string;
  glbUrl: string;
  thumbnail: string;
}

export interface PlacedFurniture extends FurnitureModel {
  instanceId: string;
  position: { x: number; y: number };
  scale: number;
  rotation: number;
}

export interface ShoppableItem {
  title: string;
  uri: string;
}

export interface DesignState {
  originalImage: string | null;
  generatedImage: string | null;
  currentStyle: string;
  isGenerating: boolean;
  messages: Message[];
  shoppableLinks: ShoppableItem[];
}

export interface SavedDesign extends DesignState {
  id: string;
  name: string;
  savedAt: number;
}