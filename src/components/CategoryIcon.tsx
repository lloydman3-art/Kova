import {
  ShoppingBag,
  Utensils,
  Wine,
  Fuel,
  Tag,
  CircleDot,
  ArrowDownLeft,
} from 'lucide-react';
import type { CategoryId } from '../types/kova';

export function CategoryIcon({
  category,
  size = 16,
}: {
  category: CategoryId | 'Entrée';
  size?: number;
}) {
  switch (category) {
    case 'Entrée':
      return <ArrowDownLeft size={size} />;
    case 'Courses / Jour':
      return <ShoppingBag size={size} />;
    case 'Resto / Bouffe':
      return <Utensils size={size} />;
    case 'Sorties':
      return <Wine size={size} />;
    case 'Essence / Transport':
      return <Fuel size={size} />;
    case 'Achats':
      return <Tag size={size} />;
    default:
      return <CircleDot size={size} />;
  }
}
