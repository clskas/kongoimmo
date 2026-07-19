"use client";
import { useCompare } from "@/contexts/CompareContext";

type Props = { propertyId: string };

export function CompareToggle({ propertyId }: Props) {
  const { toggle, has } = useCompare();
  const active = has(propertyId);
  return (
    <button
      onClick={(e) => { e.preventDefault(); e.stopPropagation(); toggle(propertyId); }}
      className={`flex items-center gap-1 rounded-full border px-2 py-0.5 text-[9px] transition-colors ${
        active ? "border-gold bg-gold text-white" : "border-gray-200 text-gray-400 hover:border-gold hover:text-gold"
      }`}
      title={active ? "Retirer de la comparaison" : "Ajouter à la comparaison"}
    >
      ⚖ {active ? "Comparé" : "Comparer"}
    </button>
  );
}
