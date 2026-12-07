import { zodResolver } from '@hookform/resolvers/zod';
import { FlaskConical } from 'lucide-react';
import { useEffect, useState } from 'react';
import { useForm } from 'react-hook-form';
import { Link, Navigate, useNavigate, useSearchParams } from 'react-router';
import { Field, fieldA11y } from '@/components/common/Form';
import { Logo } from '@/components/common/Logo';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { env } from '@/config/env';
import { homePathFor, ROLE_LABELS } from '@/config/permissions';
import { useAuth } from '@/features/auth/AuthProvider';
import { errorMessage } from '@/hooks/useMutationToast';
import { loginSchema, type LoginForm } from '@/schemas/public';
import type { Role } from '@/types';

type Demo = { id: string; name: string; email: string; role: Role };

/** Only follow internal redirects that belong to the user's own area. */
function safeNext(next: string | null, role: Role): string {
  const home = homePathFor(role);
  if (!next || !next.startsWith('/') || next.startsWith('//')) return home;
  if (next.startsWith('/admin') || next.startsWith('/portal') || next.startsWith('/partner')) return next.startsWith(home) ? next : home;
  return next;
}

export default function LoginPage() {
  const { user, login } = useAuth();
  const navigate = useNavigate();
  const [params] = useSearchParams();
  const [serverError, setServerError] = useState<string | null>(null);
  const [demo, setDemo] = useState<Demo[]>([]);
  const { register, handleSubmit, setValue, formState: { errors, isSubmitting } } = useForm<LoginForm>({ resolver: zodResolver(loginSchema), defaultValues: { email: '', password: '' } });

  useEffect(() => {
    if (!env.useMocks) return;
    import('@/services/mock/auth.mock').then((m) => setDemo(m.listDemoAccounts()));
  }, []);

  if (user) return <Navigate to={safeNext(params.get('next'), user.role)} replace />;

  const onSubmit = handleSubmit(async (v) => {
    setServerError(null);
    try {
      const u = await login(v);
      navigate(safeNext(params.get('next'), u.role), { replace: true });
    } catch (e) {
      setServerError(errorMessage(e));
    }
  });

  return (
    <div className="container-page grid min-h-[calc(100dvh-8rem)] items-center gap-10 py-10 lg:grid-cols-2">
      <div className="mx-auto w-full max-w-md">
        <div className="text-[15px]"><Logo /></div>
        <h1 className="mt-8 text-3xl font-bold">Welcome back</h1>
        <p className="mt-1 text-muted">Sign in to your resident, partner or staff account.</p>
        <form onSubmit={onSubmit} className="mt-8 space-y-4" noValidate>
          <Field id="email" label="Email" error={errors.email?.message}><Input {...register('email')} {...fieldA11y('email', errors.email?.message)} type="email" autoComplete="email" /></Field>
          <Field id="password" label="Password" error={errors.password?.message}><Input {...register('password')} {...fieldA11y('password', errors.password?.message)} type="password" autoComplete="current-password" /></Field>
          {serverError && <p role="alert" className="rounded-xl bg-danger-50 p-3 text-sm text-danger-600">{serverError}</p>}
          <Button type="submit" size="lg" className="w-full" loading={isSubmitting}>Sign in</Button>
        </form>
        <p className="mt-6 text-center text-sm text-muted">New to Hostella? <Link to={`/register${params.get('next') ? `?next=${encodeURIComponent(params.get('next')!)}` : ''}`} className="font-semibold text-brand-700 hover:underline">Create a resident account</Link></p>
      </div>

      {env.useMocks ? (
        <div className="rounded-3xl border border-warning-500/30 bg-warning-50 p-6">
          <p className="flex items-center gap-2 font-semibold text-warning-600"><FlaskConical className="size-4" /> Development mode — demo accounts</p>
          <p className="mt-1 text-sm text-muted">Pick an account to fill the form. Passwords are <b>not checked</b> in mock mode and are never stored. Real authentication happens on the Spring Boot backend.</p>
          <ul className="mt-4 grid gap-2 sm:grid-cols-2">
            {demo.map((d) => (
              <li key={d.id}>
                <button type="button" className="w-full cursor-pointer rounded-xl border border-line bg-white p-3 text-left hover:border-brand-400 hover:shadow-card" onClick={() => { setValue('email', d.email); setValue('password', 'demo'); }}>
                  <span className="block text-sm font-semibold text-navy-900">{ROLE_LABELS[d.role]}</span>
                  <span className="block truncate text-xs text-muted">{d.name} · {d.email}</span>
                </button>
              </li>
            ))}
          </ul>
        </div>
      ) : (
        <div className="brand-pattern hidden rounded-3xl p-10 text-white lg:block">
          <p className="text-2xl font-bold text-white">One Team. One Standard. One Experience.</p>
          <p className="mt-3 text-navy-100">Residents, partners and the Hostella team, on one platform.</p>
        </div>
      )}
    </div>
  );
}
