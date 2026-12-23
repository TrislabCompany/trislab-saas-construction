import { useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { Lock, Plus, ShieldCheck, Trash2, Users } from "lucide-react";
import { Badge, Button } from "@trislabcompany/framework-ui";
import { ConfirmDialog } from "@/components/confirm-dialog";
import { FormPage, FormSection, SelectField, TextAreaField, TextField, useTried } from "@/components/form-kit";
import { EntityPageHeader } from "@/components/list";
import { DataList, DataRow, EmptyState } from "@/components/list-kit";
import { useAuth } from "@/auth/use-auth";
import { apiFetch, ApiRequestError } from "@/lib/api-client";
import { NotFoundPage } from "@/pages/not-found";
import { PermissionTree } from "@/pages/access/permission-tree";
import { LEAVES } from "@/lib/permissions";

// The roles of the firm. A role is a list of permissions chosen from the fixed tree (module, feature, component, read
// or write); nobody makes a permission, a person makes any number of roles. A role is given to a group, and everybody
// in the group holds it. The owner's role is part of the product: it always holds everything and cannot be deleted.

type RoleDto = { id: string; name: string; description: string; permissions: string[]; isSystem: boolean; rowScope: "all" | "assigned" };
type GroupDto = { id: string; name: string; memberCount: number; roleIds: string[] };

const ROLES = ["identity", "roles"] as const;
const GROUPS = ["identity", "groups"] as const;

const fetchRoles = async () => (await apiFetch<{ items: RoleDto[] }>("/api/v1/identity/roles?PageSize=100")).items;
const fetchGroups = async () => (await apiFetch<GroupDto[]>("/api/v1/identity/groups")) ?? [];

const messageOf = (error: unknown, fallback: string) => (error instanceof ApiRequestError && error.message ? error.message : fallback);

export function RolesPage() {
  const { t } = useTranslation("access");
  const roles = useQuery({ queryKey: ROLES, queryFn: fetchRoles });
  const groups = useQuery({ queryKey: GROUPS, queryFn: fetchGroups });
  const list = roles.data ?? [];

  const add = (
    <Button asChild className="min-h-[var(--control-h)] w-full sm:w-auto">
      <Link to="/identity/roles/new">
        <Plus aria-hidden="true" />
        {t("roles.new")}
      </Link>
    </Button>
  );

  return (
    <div className="space-y-6">
      <EntityPageHeader icon={ShieldCheck} title={t("roles.title")} description={t("roles.description")}>
        {add}
      </EntityPageHeader>
      {roles.isSuccess && list.length === 0 ? (
        <EmptyState title={t("roles.empty.title")} hint={t("roles.empty.hint")} action={add} />
      ) : (
        <DataList>
          {list.map((r) => {
            const held = r.permissions.filter((p) => LEAVES.some((l) => l.name === p)).length;
            const used = (groups.data ?? []).filter((g) => g.roleIds.includes(r.id)).length;
            return (
              <DataRow
                key={r.id}
                to={`/identity/roles/${r.id}`}
                title={r.name}
                badge={
                  r.isSystem ? (
                    <Badge variant="info">
                      <Lock aria-hidden="true" className="mr-1 size-3.5" />
                      {t("roles.builtin")}
                    </Badge>
                  ) : r.rowScope === "assigned" ? (
                    <Badge variant="outline">{t("roles.rowScope.assigned")}</Badge>
                  ) : undefined
                }
                meta={r.description || t("roles.noDescription")}
                aside={
                  <span className="block text-sm text-muted-foreground">
                    <span className="block">{t("roles.permissionsCount", { count: held })}</span>
                    <span className="block">{t("roles.groupsCount", { count: used })}</span>
                  </span>
                }
              />
            );
          })}
        </DataList>
      )}
    </div>
  );
}

export function RoleFormPage() {
  const { t } = useTranslation("access");
  const navigate = useNavigate();
  const client = useQueryClient();
  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [rowScope, setRowScope] = useState<"all" | "assigned">("assigned");
  const [taken, setTaken] = useState(false);
  const { tried, attempt } = useTried();
  const create = useMutation({
    mutationFn: (input: { name: string; description: string; rowScope?: "all" | "assigned" }) => apiFetch<RoleDto>("/api/v1/identity/roles", { method: "POST", body: JSON.stringify(input) }),
    onSuccess: async (role) => {
      await client.invalidateQueries({ queryKey: ROLES });
      toast.success(t("role.created", { name: role.name }));
      navigate(`/identity/roles/${role.id}`);
    },
    onError: (error) => {
      if (error instanceof ApiRequestError && error.status === 409) setTaken(true);
      else toast.error(messageOf(error, t("role.failed")));
    },
  });

  return (
    <FormPage
      title={t("role.new.title")}
      description={t("role.new.description")}
      backTo="/identity/roles"
      backLabel={t("role.back")}
      submitLabel={t("role.create")}
      onSubmit={() => {
        attempt();
        if (name.trim() === "") return false;
        setTaken(false);
        create.mutate({ name: name.trim(), description: description.trim(), rowScope });
      }}
    >
      <FormSection title={t("role.details")}>
        <TextField
          label={t("role.name")}
          hint={t("role.nameHint")}
          required
          autoFocus
          value={name}
          onChange={(v) => {
            setName(v);
            setTaken(false);
          }}
          error={(tried && name.trim() === "" && t("role.nameRequired")) || (taken && t("role.nameTaken"))}
        />
        <TextAreaField label={t("role.descriptionLabel")} hint={t("role.descriptionHint")} value={description} onChange={setDescription} />
        <SelectField
          label={t("role.rowScope")}
          hint={t("role.rowScopeHint")}
          value={rowScope}
          onChange={(v) => setRowScope(v === "all" ? "all" : "assigned")}
          options={[
            { id: "assigned", label: t("role.rowScope.assigned") },
            { id: "all", label: t("role.rowScope.all") },
          ]}
        />
      </FormSection>
    </FormPage>
  );
}

export function RoleDetailPage() {
  const { roleId = "" } = useParams();
  const { t } = useTranslation("access");
  const navigate = useNavigate();
  const client = useQueryClient();
  const { refreshPermissions } = useAuth();
  const roles = useQuery({ queryKey: ROLES, queryFn: fetchRoles });
  const groups = useQuery({ queryKey: GROUPS, queryFn: fetchGroups });
  const role = roles.data?.find((r) => r.id === roleId);

  if (roles.isSuccess && !role) return <NotFoundPage />;
  if (!role) return null;
  // The form is keyed by the role, so opening another role starts its fields again.
  return (
    <RoleEditor
      key={role.id}
      role={role}
      usedBy={(groups.data ?? []).filter((g) => g.roleIds.includes(role.id))}
      onSaved={async () => {
        await client.invalidateQueries({ queryKey: ROLES });
        await client.invalidateQueries({ queryKey: GROUPS });
        // The signed-in person may hold this role: what they may open, and the role named under their name, change at once.
        await client.invalidateQueries({ queryKey: ["identity", "my-roles"] });
        await refreshPermissions();
      }}
      onDeleted={async () => {
        await client.invalidateQueries({ queryKey: ROLES });
        await client.invalidateQueries({ queryKey: GROUPS });
        await client.invalidateQueries({ queryKey: ["identity", "my-roles"] });
        await refreshPermissions();
        toast.success(t("role.deleted", { name: role.name }));
        navigate("/identity/roles");
      }}
    />
  );
}

function RoleEditor({ role, usedBy, onSaved, onDeleted }: { role: RoleDto; usedBy: GroupDto[]; onSaved: () => Promise<void>; onDeleted: () => Promise<void> }) {
  const { t } = useTranslation("access");
  const builtin = role.isSystem;
  const [name, setName] = useState(role.name);
  const [description, setDescription] = useState(role.description);
  const [rowScope, setRowScope] = useState<"all" | "assigned">(role.rowScope);
  const [selected, setSelected] = useState<Set<string>>(() => new Set(role.permissions));
  const [taken, setTaken] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const { tried, attempt } = useTried();
  const dirty = [...selected].sort().join("|") !== [...role.permissions].sort().join("|");

  const saveDetails = useMutation({
    mutationFn: (input: { name: string; description: string; rowScope?: "all" | "assigned" }) => apiFetch<RoleDto>("/api/v1/identity/roles", { method: "POST", body: JSON.stringify({ id: role.id, ...input }) }),
    onSuccess: async () => {
      await onSaved();
      toast.success(t("role.detailsSaved"));
    },
    onError: (error) => {
      if (error instanceof ApiRequestError && error.status === 409) setTaken(true);
      else toast.error(messageOf(error, t("role.failed")));
    },
  });
  const savePermissions = useMutation({
    mutationFn: (permissions: string[]) => apiFetch<void>(`/api/v1/identity/${role.id}/permissions`, { method: "PUT", body: JSON.stringify({ permissions }) }),
    onSuccess: async () => {
      await onSaved();
      toast.success(t("role.permissionsSaved"));
    },
    onError: (error) => toast.error(messageOf(error, t("role.failed"))),
  });
  const remove = useMutation({
    mutationFn: () => apiFetch<void>(`/api/v1/identity/roles/${role.id}`, { method: "DELETE" }),
    onSuccess: onDeleted,
    onError: (error) => toast.error(messageOf(error, t("role.failed"))),
  });

  return (
    <div className="space-y-8">
      <EntityPageHeader icon={ShieldCheck} title={role.name} description={builtin ? t("role.builtinNote") : t("role.description")}>
        <Button asChild variant="outline" className="min-h-[var(--control-h)] w-full sm:w-auto">
          <Link to="/identity/roles">{t("role.back")}</Link>
        </Button>
      </EntityPageHeader>

      {!builtin && (
        <section aria-labelledby="role-details" className="space-y-4">
          <h2 id="role-details" className="font-display text-xl font-semibold">
            {t("role.details")}
          </h2>
          <div className="max-w-xl space-y-4">
            <TextField
              label={t("role.name")}
              required
              value={name}
              onChange={(v) => {
                setName(v);
                setTaken(false);
              }}
              error={(tried && name.trim() === "" && t("role.nameRequired")) || (taken && t("role.nameTaken"))}
            />
            <TextAreaField label={t("role.descriptionLabel")} value={description} onChange={setDescription} />
            <SelectField
              label={t("role.rowScope")}
              hint={t("role.rowScopeHint")}
              value={rowScope}
              onChange={(v) => setRowScope(v === "all" ? "all" : "assigned")}
              options={[
                { id: "assigned", label: t("role.rowScope.assigned") },
                { id: "all", label: t("role.rowScope.all") },
              ]}
            />
            <Button
              className="min-h-[var(--control-h)]"
              disabled={saveDetails.isPending}
              onClick={() => {
                attempt();
                if (name.trim() === "") return;
                saveDetails.mutate({ name: name.trim(), description: description.trim(), rowScope });
              }}
            >
              {t("role.saveDetails")}
            </Button>
          </div>
        </section>
      )}

      <section aria-labelledby="role-permissions" className="space-y-4">
        <div>
          <h2 id="role-permissions" className="font-display text-xl font-semibold">
            {t("role.permissions.title")}
          </h2>
          <p className="mt-1 max-w-3xl text-muted-foreground">{builtin ? t("role.builtinNote") : t("role.permissions.hint")}</p>
        </div>
        <PermissionTree selected={selected} onChange={setSelected} disabled={builtin} />
        {!builtin && (
          <div className="flex flex-wrap items-center gap-3">
            <Button className="min-h-[var(--control-h)]" disabled={!dirty || savePermissions.isPending} onClick={() => savePermissions.mutate([...selected])}>
              {t("role.savePermissions")}
            </Button>
            {dirty && (
              <Button variant="outline" className="min-h-[var(--control-h)]" onClick={() => setSelected(new Set(role.permissions))}>
                {t("role.discard")}
              </Button>
            )}
          </div>
        )}
      </section>

      <section aria-labelledby="role-groups" className="space-y-3">
        <h2 id="role-groups" className="font-display text-xl font-semibold">
          {t("role.usedBy")}
        </h2>
        {usedBy.length === 0 ? (
          <p className="text-muted-foreground">{t("role.usedByNone")}</p>
        ) : (
          <DataList>
            {usedBy.map((g) => (
              <DataRow key={g.id} to={`/identity/groups/${g.id}`} title={g.name} meta={<span className="inline-flex items-center gap-1.5"><Users className="size-4" aria-hidden="true" />{t("role.groupMembers", { count: g.memberCount })}</span>} />
            ))}
          </DataList>
        )}
      </section>

      {!builtin && (
        <section className="space-y-3 border-t border-border pt-6">
          <Button variant="destructive" className="min-h-[var(--control-h)]" onClick={() => setConfirmDelete(true)}>
            <Trash2 aria-hidden="true" />
            {t("role.delete")}
          </Button>
          <ConfirmDialog
            open={confirmDelete}
            onOpenChange={setConfirmDelete}
            title={t("role.deleteTitle", { name: role.name })}
            description={usedBy.length > 0 ? t("role.deleteUsed", { count: usedBy.length }) : t("role.deleteBody")}
            confirmLabel={t("role.delete")}
            onConfirm={() => remove.mutate()}
          />
        </section>
      )}
    </div>
  );
}
