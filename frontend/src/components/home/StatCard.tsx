interface StatCardProps {
  value: string | number;
  label: string;
  icon: React.ReactNode;
}

export default function StatCard({ value, label, icon }: StatCardProps) {
  return (
    <div className="relative bg-gradient-to-br from-card to-card border border-border/50 rounded-2xl p-6 shadow-lg hover:shadow-xl transition-shadow overflow-hidden">
      {/* Gradient top highlight */}
      <div className="absolute top-0 left-0 right-0 h-1 bg-gradient-to-r from-purple-500/40 via-pink-500/40 to-purple-500/40" />
      <div className="inline-flex items-center justify-center w-12 h-12 rounded-xl bg-gradient-to-br from-purple-500/10 to-pink-500/10 text-purple-400 mb-4">
        {icon}
      </div>
      <div className="text-3xl font-bold text-foreground">{value}</div>
      <div className="text-muted-foreground text-sm mt-1">{label}</div>
    </div>
  );
}
