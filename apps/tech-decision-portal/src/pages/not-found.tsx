import { Link } from 'react-router-dom';
import { Button } from '@/components/ui/button';
import { Home, ArrowLeft, Search } from 'lucide-react';

export default function NotFoundPage() {
  return (
    <div className="flex flex-col items-center justify-center min-h-[60vh] p-8 text-center">
      <div className="size-24 rounded-full bg-muted flex items-center justify-center mb-6">
        <Search className="size-12 text-muted-foreground" />
      </div>
      <h1 className="text-4xl font-bold mb-3" style={{ fontFamily: 'var(--font-display)' }}>
        Page Not Found
      </h1>
      <p className="text-muted-foreground text-lg mb-8 max-w-md">
        The page you're looking for doesn't exist or has been moved. Let's get you back on track.
      </p>
      <div className="flex gap-4">
        <Button asChild variant="outline">
          <Link to="/" className="gap-2">
            <ArrowLeft className="size-4" />
            Go Back
          </Link>
        </Button>
        <Button asChild>
          <Link to="/" className="gap-2">
            <Home className="size-4" />
            Dashboard
          </Link>
        </Button>
      </div>
    </div>
  );
}
