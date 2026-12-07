import { FlaskConical } from 'lucide-react';

export function DevModeBanner() {
  return (
    <div className="flex items-center justify-center gap-2 bg-warning-50 px-4 py-1.5 text-center text-xs font-medium text-warning-600" role="status">
      <FlaskConical className="size-3.5 shrink-0" />
      Development mode — sample data and simulated operations. Nothing here is a real booking, payment or verification.
    </div>
  );
}
