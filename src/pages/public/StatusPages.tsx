import { Link, isRouteErrorResponse, useRouteError } from 'react-router';
import { Button } from '@/components/ui/button';

function Status({ code, title, text }: { code: string; title: string; text: string }) {
  return (
    <div className="container-page flex min-h-[60vh] flex-col items-center justify-center py-16 text-center">
      <p className="text-6xl font-extrabold text-brand-600">{code}</p>
      <h1 className="mt-4 text-2xl font-bold">{title}</h1>
      <p className="mt-2 max-w-md text-muted">{text}</p>
      <div className="mt-6 flex gap-2"><Button asChild><Link to="/">Go home</Link></Button><Button asChild variant="secondary"><Link to="/spaces">Explore spaces</Link></Button></div>
    </div>
  );
}

export function NotFoundPage() {
  return <Status code="404" title="Page not found" text="The page you are looking for doesn't exist or has moved." />;
}

export function ForbiddenPage() {
  return <Status code="403" title="No access" text="Your role doesn't include access to this area. Contact an administrator if you need it." />;
}

export function RouteErrorPage() {
  const err = useRouteError();
  if (isRouteErrorResponse(err) && err.status === 404) return <NotFoundPage />;
  return <Status code="Oops" title="Something went wrong" text="An unexpected error occurred while loading this page. Please try again." />;
}
