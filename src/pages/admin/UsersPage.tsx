import { zodResolver } from '@hookform/resolvers/zod';
import { Check, Minus, Pencil, Plus } from 'lucide-react';
import { useState } from 'react';
import { Controller, useForm } from 'react-hook-form';
import { DataTable, type Column } from '@/components/common/DataTable';
import { Field, fieldA11y } from '@/components/common/Form';
import { PageHeader } from '@/components/common/PageHeader';
import { StatusBadge } from '@/components/common/StatusBadge';
import { SearchInput, Toolbar } from '@/components/common/Toolbar';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Checkbox } from '@/components/ui/checkbox';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Input, NativeSelect } from '@/components/ui/input';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Table, TBody, TD, TH, THead, TR } from '@/components/ui/table';
import { PERMISSIONS, ROLE_LABELS, ROLE_PERMISSIONS, STAFF_ROLES } from '@/config/permissions';
import { useAuth } from '@/features/auth/AuthProvider';
import { usePartners } from '@/features/partners/queries';
import { useProperties } from '@/features/properties/queries';
import { useUsers } from '@/features/users/queries';
import { useAction } from '@/hooks/useMutationToast';
import { useUrlState } from '@/hooks/useUrlState';
import { userSchema, type UserForm } from '@/schemas/admin';
import { api } from '@/services';
import { qk } from '@/services/queryKeys';
import type { Role, User } from '@/types';
import { formatRelative } from '@/utils/format';

const ASSIGNABLE: Role[] = [...STAFF_ROLES, 'PARTNER_USER'];

function UserDialog({ user, open, onOpenChange }: { user?: User; open: boolean; onOpenChange: (v: boolean) => void }) {
  const partners = usePartners({ size: 100 }, open);
  const props = useProperties({ size: 100, sort: 'name,asc' }, open);
  const { register, handleSubmit, watch, control, formState: { errors } } = useForm<UserForm>({
    resolver: zodResolver(userSchema),
    values: { name: user?.name ?? '', email: user?.email ?? '', phone: user?.phone ?? '', role: user?.role ?? 'SALES_EXECUTIVE', status: user?.status ?? 'INVITED', partnerId: user?.partnerId ?? '', propertyIds: user?.propertyIds ?? [] },
  });
  const role = watch('role');
  const save = useAction((v: UserForm) => {
    const input = { ...v, phone: v.phone || undefined, partnerId: v.role === 'PARTNER_USER' ? v.partnerId : undefined, propertyIds: v.role === 'PROPERTY_MANAGER' ? v.propertyIds : undefined };
    return user ? api.users.update(user.id, input) : api.users.create(input);
  }, { success: user ? 'User updated' : 'User invited', invalidate: [qk.users, qk.employees], onSuccess: () => onOpenChange(false) });
  const e = errors;
  return (
    <Dialog open={open} onOpenChange={onOpenChange}><DialogContent className="sm:max-w-xl">
      <DialogHeader><DialogTitle>{user ? `Edit ${user.name}` : 'Invite user'}</DialogTitle><DialogDescription>New users receive an invitation from the authentication service to set their own password. Passwords are never entered here.</DialogDescription></DialogHeader>
      <form className="grid gap-4 sm:grid-cols-2" noValidate onSubmit={handleSubmit((v) => save.mutate(v))}>
        <Field id="u-n" label="Name" error={e.name?.message} required><Input {...register('name')} {...fieldA11y('u-n', e.name?.message)} /></Field>
        <Field id="u-e" label="Email" error={e.email?.message} required><Input type="email" disabled={!!user} {...register('email')} {...fieldA11y('u-e', e.email?.message)} /></Field>
        <Field id="u-p" label="Phone" error={e.phone?.message}><Input type="tel" {...register('phone')} {...fieldA11y('u-p', e.phone?.message)} /></Field>
        <Field id="u-r" label="Role" required><NativeSelect id="u-r" {...register('role')} options={ASSIGNABLE.map((r) => ({ value: r, label: ROLE_LABELS[r] }))} /></Field>
        <Field id="u-s" label="Status" required><NativeSelect id="u-s" {...register('status')} options={[{ value: 'INVITED', label: 'Invited' }, { value: 'ACTIVE', label: 'Active' }, { value: 'DISABLED', label: 'Disabled' }]} /></Field>
        {role === 'PARTNER_USER' && <Field id="u-pt" label="Partner" required error={e.partnerId?.message}><NativeSelect {...register('partnerId')} {...fieldA11y('u-pt', e.partnerId?.message)} placeholder="Choose partner" options={(partners.data?.content ?? []).map((p) => ({ value: p.id, label: p.displayName }))} /></Field>}
        {role === 'PROPERTY_MANAGER' && (
          <Controller control={control} name="propertyIds" render={({ field }) => (
            <fieldset className="sm:col-span-2"><legend className="mb-2 text-sm font-medium">Property scope <span className="font-normal text-muted">(empty = all)</span></legend>
              <div className="grid max-h-48 gap-1.5 overflow-y-auto rounded-xl border border-line p-3 sm:grid-cols-2">{(props.data?.content ?? []).map((p) => (
                <label key={p.id} className="flex items-center gap-2 text-sm"><Checkbox checked={field.value.includes(p.id)} onCheckedChange={(c) => field.onChange(c ? [...field.value, p.id] : field.value.filter((x) => x !== p.id))} />{p.name}</label>
              ))}</div>
            </fieldset>
          )} />
        )}
        <div className="flex justify-end gap-2 sm:col-span-2"><Button type="button" variant="secondary" onClick={() => onOpenChange(false)}>Cancel</Button><Button type="submit" loading={save.isPending}>{user ? 'Save' : 'Send invitation'}</Button></div>
      </form>
    </DialogContent></Dialog>
  );
}

function RolesMatrix() {
  const roles = STAFF_ROLES;
  const groups = [...new Set(PERMISSIONS.map((p) => p.split(':')[0]!))];
  return (
    <Card className="overflow-hidden">
      <p className="border-b border-line bg-warning-50 px-4 py-2.5 text-xs text-warning-600">This matrix controls what the interface shows. The backend must enforce the same rules on every request; hiding a button is not security.</p>
      <div className="overflow-x-auto">
        <Table>
          <THead><TR><TH className="sticky left-0 bg-white">Permission</TH>{roles.map((r) => <TH key={r} className="text-center whitespace-nowrap">{ROLE_LABELS[r]}</TH>)}</TR></THead>
          <TBody>{groups.flatMap((g) => PERMISSIONS.filter((p) => p.startsWith(`${g}:`)).map((p) => (
            <TR key={p}><TD className="sticky left-0 bg-white font-mono text-xs">{p}</TD>{roles.map((r) => <TD key={r} className="text-center">{ROLE_PERMISSIONS[r].includes(p) ? <Check className="mx-auto size-4 text-success-600" aria-label="Allowed" /> : <Minus className="mx-auto size-4 text-navy-200" aria-label="Not allowed" />}</TD>)}</TR>
          )))}</TBody>
        </Table>
      </div>
      <p className="px-4 py-3 text-xs text-muted">Partner users only see their own partner's data in the Partner Portal; customers only see their own records in the Resident Portal.</p>
    </Card>
  );
}

const DEFAULTS = { tab: 'users', q: '', role: '', sort: 'name,asc' };

export default function UsersPage() {
  const { can, user: me } = useAuth();
  const [f, set, page] = useUrlState(DEFAULTS);
  const [dialog, setDialog] = useState<{ open: boolean; user?: User }>({ open: false });
  const { data, isLoading, error, refetch } = useUsers({ q: f.q || undefined, role: (f.role || undefined) as Role | undefined, sort: f.sort, page, size: 20 });
  const columns: Column<User>[] = [
    { key: 'n', header: 'User', primary: true, sortKey: 'name', cell: (u) => <div><p className="font-medium">{u.name} {u.id === me?.id && <Badge>You</Badge>}</p><p className="text-xs text-muted">{u.email}</p></div> },
    { key: 'r', header: 'Role', cell: (u) => <Badge tone="navy">{ROLE_LABELS[u.role]}</Badge> },
    { key: 's', header: 'Status', cell: (u) => <StatusBadge status={u.status} /> },
    { key: 'l', header: 'Last login', hideOnMobile: true, cell: (u) => (u.lastLoginAt ? formatRelative(u.lastLoginAt) : '—') },
    { key: 'a', header: '', cell: (u) => (can('users:write') && u.role !== 'CUSTOMER' ? <Button size="icon" variant="ghost" aria-label={`Edit ${u.name}`} onClick={() => setDialog({ open: true, user: u })}><Pencil /></Button> : null) },
  ];
  return (
    <div>
      <PageHeader title="Users & Roles" description="Staff and partner accounts. Residents register through the website." actions={can('users:write') ? <Button onClick={() => setDialog({ open: true })}><Plus /> Invite user</Button> : undefined} />
      <Tabs value={f.tab} onValueChange={(tab) => set({ tab })}>
        <TabsList><TabsTrigger value="users">Users</TabsTrigger><TabsTrigger value="roles">Roles & permissions</TabsTrigger></TabsList>
        <TabsContent value="users">
          <Toolbar>
            <SearchInput value={f.q} onChange={(q) => set({ q })} placeholder="Search users" className="w-full sm:w-64" />
            <NativeSelect aria-label="Role" className="sm:w-48" value={f.role} onChange={(e) => set({ role: e.target.value })} placeholder="All roles" options={(Object.keys(ROLE_LABELS) as Role[]).map((r) => ({ value: r, label: ROLE_LABELS[r] }))} />
          </Toolbar>
          <DataTable columns={columns} data={data} isLoading={isLoading} error={error} onRetry={() => refetch()} rowKey={(u) => u.id} sort={f.sort} onSortChange={(sort) => set({ sort })} onPageChange={(p) => set({ page: p })} empty={{ title: 'No users found' }} />
        </TabsContent>
        <TabsContent value="roles"><RolesMatrix /></TabsContent>
      </Tabs>
      {dialog.open && <UserDialog user={dialog.user} open={dialog.open} onOpenChange={(open) => setDialog((d) => ({ ...d, open }))} />}
    </div>
  );
}
