import { zodResolver } from '@hookform/resolvers/zod';
import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { Link, useNavigate, useSearchParams } from 'react-router';
import { Field, fieldA11y } from '@/components/common/Form';
import { Button } from '@/components/ui/button';
import { Checkbox } from '@/components/ui/checkbox';
import { Input } from '@/components/ui/input';
import { useAuth } from '@/features/auth/AuthProvider';
import { errorMessage } from '@/hooks/useMutationToast';
import { registerSchema, type RegisterForm } from '@/schemas/public';

export default function RegisterPage() {
  const { register: signUp } = useAuth();
  const navigate = useNavigate();
  const [params] = useSearchParams();
  const [serverError, setServerError] = useState<string | null>(null);
  const { register, handleSubmit, watch, setValue, formState: { errors, isSubmitting } } = useForm<RegisterForm>({ resolver: zodResolver(registerSchema) });

  const onSubmit = handleSubmit(async (v) => {
    setServerError(null);
    try {
      await signUp({ firstName: v.firstName, lastName: v.lastName, email: v.email, phone: v.phone, password: v.password });
      const next = params.get('next');
      navigate(next?.startsWith('/portal') ? next : '/portal', { replace: true });
    } catch (e) {
      setServerError(errorMessage(e));
    }
  });

  return (
    <div className="container-page flex min-h-[calc(100dvh-8rem)] items-center justify-center py-10">
      <div className="w-full max-w-lg rounded-3xl border border-line bg-white p-6 shadow-card sm:p-8">
        <h1 className="text-2xl font-bold">Create your resident account</h1>
        <p className="mt-1 text-sm text-muted">Book spaces, manage payments and get support in one place.</p>
        <form onSubmit={onSubmit} className="mt-6 grid gap-4 sm:grid-cols-2" noValidate>
          <Field id="fn" label="First name" required error={errors.firstName?.message}><Input {...register('firstName')} {...fieldA11y('fn', errors.firstName?.message)} autoComplete="given-name" /></Field>
          <Field id="ln" label="Last name" required error={errors.lastName?.message}><Input {...register('lastName')} {...fieldA11y('ln', errors.lastName?.message)} autoComplete="family-name" /></Field>
          <Field id="em" label="Email" required error={errors.email?.message} className="sm:col-span-2"><Input {...register('email')} {...fieldA11y('em', errors.email?.message)} type="email" autoComplete="email" /></Field>
          <Field id="ph" label="Mobile number" required error={errors.phone?.message} className="sm:col-span-2"><Input {...register('phone')} {...fieldA11y('ph', errors.phone?.message)} type="tel" autoComplete="tel" placeholder="+91" /></Field>
          <Field id="pw" label="Password" required error={errors.password?.message} hint="At least 8 characters with a letter and a number"><Input {...register('password')} {...fieldA11y('pw', errors.password?.message)} type="password" autoComplete="new-password" /></Field>
          <Field id="pw2" label="Confirm password" required error={errors.confirmPassword?.message}><Input {...register('confirmPassword')} {...fieldA11y('pw2', errors.confirmPassword?.message)} type="password" autoComplete="new-password" /></Field>
          <div className="sm:col-span-2">
            <label className="flex cursor-pointer items-start gap-3 text-sm text-muted">
              <Checkbox checked={watch('terms') === true} onCheckedChange={(v) => setValue('terms', (v === true) as true, { shouldValidate: true })} className="mt-0.5" />
              I agree to Hostella's terms of use and privacy policy.
            </label>
            {errors.terms && <p role="alert" className="mt-1 text-xs font-medium text-danger-600">{errors.terms.message}</p>}
          </div>
          {serverError && <p role="alert" className="rounded-xl bg-danger-50 p-3 text-sm text-danger-600 sm:col-span-2">{serverError}</p>}
          <Button type="submit" size="lg" className="sm:col-span-2" loading={isSubmitting}>Create account</Button>
        </form>
        <p className="mt-6 text-center text-sm text-muted">Already have an account? <Link to="/login" className="font-semibold text-brand-700 hover:underline">Sign in</Link></p>
      </div>
    </div>
  );
}
