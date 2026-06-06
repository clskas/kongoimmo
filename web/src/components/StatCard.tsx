type Props = {
  label: string;
  value: string;
  color?: string;
};

export function StatCard({ label, value, color = "#D47A00" }: Props) {
  return (
    <div className="rounded-lg bg-[#f8f4ee] p-2.5">
      <div className="text-lg font-bold" style={{ color }}>
        {value}
      </div>
      <div className="mt-0.5 text-[8px] text-gray-500">{label}</div>
    </div>
  );
}
