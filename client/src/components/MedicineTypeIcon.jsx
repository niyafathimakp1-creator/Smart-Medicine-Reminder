import { Bandage, Droplets, FlaskConical, Package, Pill, Syringe, Tablets, Wind } from 'lucide-react';

const TYPE_ICONS = {
  tablet: Pill,
  capsule: Tablets,
  syrup: FlaskConical,
  drops: Droplets,
  injection: Syringe,
  inhaler: Wind,
  ointment: Bandage,
  other: Package,
};

export function MedicineTypeIcon({ type, className = 'h-4 w-4' }) {
  const Icon = TYPE_ICONS[type] || Package;
  return <Icon className={className} aria-hidden="true" />;
}
