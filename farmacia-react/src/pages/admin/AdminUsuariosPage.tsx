import { useCallback, useEffect, useMemo, useState, type FormEvent } from "react";
import {
  activateUser,
  assignUserRole,
  createUser,
  deactivateUser,
  fetchPermissions,
  fetchRoles,
  fetchUsers,
  removeUserRole,
  updateUser,
  type AdminUserRecord,
  type PermissionRecord,
  type RegisterUserPayload,
  type RoleRecord,
  type UpdateUserPayload,
} from "../../api/users";

type CreateForm = {
  nombre_completo: string;
  nombre_usuario: string;
  correo_electronico: string;
  password: string;
  telefono: string;
  activo: boolean;
};

const emptyCreateForm: CreateForm = {
  nombre_completo: "",
  nombre_usuario: "",
  correo_electronico: "",
  password: "",
  telefono: "",
  activo: true,
};

type EditForm = {
  nombre_completo: string;
  correo_electronico: string;
  telefono: string;
};

const emptyEditForm: EditForm = { nombre_completo: "", correo_electronico: "", telefono: "" };

type PasswordStrength = "debil" | "intermedia" | "fuerte";
function getPasswordStrength(password: string): PasswordStrength {
  if (!password || password.length < 8) return "debil";
  const hasLower = /[a-z]/.test(password);
  const hasUpper = /[A-Z]/.test(password);
  const hasNumber = /\d/.test(password);
  const hasSymbol = /[^A-Za-z0-9]/.test(password);
  const categories = [hasLower, hasUpper, hasNumber, hasSymbol].filter(Boolean).length;
  if (password.length >= 10 && categories >= 3) return "fuerte";
  if (password.length >= 8 && categories >= 2) return "intermedia";
  return "debil";
}
function strengthLabel(s: PasswordStrength) { return s === "fuerte" ? "Fuerte" : s === "intermedia" ? "Intermedia" : "Débil"; }
function strengthColor(s: PasswordStrength) { return s === "fuerte" ? "#267345" : s === "intermedia" ? "#b26a00" : "#c62828"; }

function formatDate(value: string | null | undefined) {
  if (!value) return "-";
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return value;
  return d.toLocaleString("es-BO", { year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit" });
}

export function AdminUsuariosPage() {
  const [users, setUsers] = useState<AdminUserRecord[]>([]);
  const [roles, setRoles] = useState<RoleRecord[]>([]);
  const [permissions, setPermissions] = useState<PermissionRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");

  const [createForm, setCreateForm] = useState<CreateForm>(emptyCreateForm);
  const [creating, setCreating] = useState(false);

  const [editingId, setEditingId] = useState<number | null>(null);
  const [editForm, setEditForm] = useState<EditForm>(emptyEditForm);
  const [savingEdit, setSavingEdit] = useState(false);

  const [selectedUserId, setSelectedUserId] = useState<number | null>(null);
  const [roleToAssign, setRoleToAssign] = useState<string>("");
  const [roleBusy, setRoleBusy] = useState(false);

  const loadAll = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const [usersData, rolesData, permsData] = await Promise.all([fetchUsers(), fetchRoles(), fetchPermissions()]);
      setUsers(Array.isArray(usersData) ? usersData : []);
      setRoles(Array.isArray(rolesData) ? rolesData : []);
      setPermissions(Array.isArray(permsData) ? permsData : []);
    } catch (err) {
      setError(err instanceof Error ? err.message : "No se pudieron cargar usuarios/roles.");
      setUsers([]);
      setRoles([]);
      setPermissions([]);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { void loadAll(); }, [loadAll]);

  const selectedUser = useMemo(() => users.find((u) => u.id === selectedUserId) ?? null, [users, selectedUserId]);
  const assignedRoleIds = useMemo(() => new Set((selectedUser?.roles ?? []).map((r) => r.id)), [selectedUser]);

  const passwordStrength = getPasswordStrength(createForm.password);

  async function handleCreate(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError("");
    setMessage("");
    if (getPasswordStrength(createForm.password) === "debil") {
      setError("La contraseña es débil. Usa al menos 8 caracteres y combina letras, números o símbolos.");
      return;
    }
    const payload: RegisterUserPayload = {
      nombre_completo: createForm.nombre_completo.trim(),
      nombre_usuario: createForm.nombre_usuario.trim(),
      password: createForm.password,
      activo: createForm.activo,
    };
    const email = createForm.correo_electronico.trim();
    const tel = createForm.telefono.trim();
    if (email) payload.correo_electronico = email;
    if (tel) payload.telefono = tel;

    setCreating(true);
    try {
      await createUser(payload);
      setMessage("Usuario creado correctamente.");
      setCreateForm(emptyCreateForm);
      await loadAll();
    } catch (err) {
      setError(err instanceof Error ? err.message : "No se pudo crear el usuario.");
    } finally {
      setCreating(false);
    }
  }

  function startEdit(user: AdminUserRecord) {
    setEditingId(user.id);
    setEditForm({
      nombre_completo: user.nombre_completo,
      correo_electronico: user.correo_electronico ?? "",
      telefono: user.telefono ?? "",
    });
    setMessage("");
    setError("");
  }

  async function handleEdit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (editingId === null) return;
    setError("");
    setMessage("");
    const payload: UpdateUserPayload = {
      nombre_completo: editForm.nombre_completo.trim(),
      correo_electronico: editForm.correo_electronico.trim(),
      telefono: editForm.telefono.trim(),
    };
    setSavingEdit(true);
    try {
      await updateUser(editingId, payload);
      setMessage("Usuario actualizado correctamente.");
      setEditingId(null);
      setEditForm(emptyEditForm);
      await loadAll();
    } catch (err) {
      setError(err instanceof Error ? err.message : "No se pudo actualizar el usuario.");
    } finally {
      setSavingEdit(false);
    }
  }

  async function toggleActive(user: AdminUserRecord) {
    setError("");
    setMessage("");
    try {
      if (user.activo) {
        await deactivateUser(user.id);
        setMessage(`Usuario "${user.nombre_usuario}" desactivado.`);
      } else {
        await activateUser(user.id);
        setMessage(`Usuario "${user.nombre_usuario}" activado.`);
      }
      await loadAll();
    } catch (err) {
      setError(err instanceof Error ? err.message : "No se pudo cambiar el estado del usuario.");
    }
  }

  async function handleAssignRole() {
    if (!selectedUser) return;
    const roleId = Number(roleToAssign);
    if (!Number.isInteger(roleId) || roleId <= 0) return;
    setRoleBusy(true);
    setError("");
    setMessage("");
    try {
      await assignUserRole(selectedUser.id, roleId);
      setMessage(`Rol asignado a ${selectedUser.nombre_usuario}.`);
      setRoleToAssign("");
      await loadAll();
    } catch (err) {
      setError(err instanceof Error ? err.message : "No se pudo asignar el rol.");
    } finally {
      setRoleBusy(false);
    }
  }

  async function handleRemoveRole(roleId: number) {
    if (!selectedUser) return;
    setRoleBusy(true);
    setError("");
    setMessage("");
    try {
      await removeUserRole(selectedUser.id, roleId);
      setMessage(`Rol quitado a ${selectedUser.nombre_usuario}.`);
      await loadAll();
    } catch (err) {
      setError(err instanceof Error ? err.message : "No se pudo quitar el rol.");
    } finally {
      setRoleBusy(false);
    }
  }

  return (
    <div className="admin-module">
      <div className="admin-page-heading admin-module-heading">
        <div>
          <p className="eyebrow">Seguridad y acceso</p>
          <h1>Usuarios y roles</h1>
          <p>Gestión real de usuarios administrativos, roles y permisos (datos del backend).</p>
        </div>
        <div className="admin-action-group">
          <button className="button-secondary" type="button" onClick={() => void loadAll()} disabled={loading}>
            {loading ? "Actualizando..." : "Actualizar"}
          </button>
        </div>
      </div>

      {error && <p className="form-status" role="alert">{error}</p>}
      {message && <p className="form-status" role="status">{message}</p>}

      <section className="admin-card" style={{ marginBottom: "1rem" }}>
        <div className="admin-card-heading">
          <div>
            <h2>{editingId === null ? "Crear usuario" : `Editar usuario #${editingId}`}</h2>
            <p>{editingId === null ? "Crea un usuario real (requiere contraseña segura según reglas del sistema)." : "Edita datos básicos (sin cambiar contraseña)."}</p>
          </div>
        </div>

        {editingId === null ? (
          <form className="admin-form-grid" onSubmit={handleCreate}>
            <label>Nombre completo *<input value={createForm.nombre_completo} onChange={(e) => setCreateForm((p) => ({ ...p, nombre_completo: e.target.value }))} required /></label>
            <label>Nombre de usuario *<input value={createForm.nombre_usuario} onChange={(e) => setCreateForm((p) => ({ ...p, nombre_usuario: e.target.value }))} required /></label>
            <label>Correo electrónico<input type="email" value={createForm.correo_electronico} onChange={(e) => setCreateForm((p) => ({ ...p, correo_electronico: e.target.value }))} /></label>
            <label>Teléfono<input value={createForm.telefono} onChange={(e) => setCreateForm((p) => ({ ...p, telefono: e.target.value }))} /></label>
            <label>Contraseña *
              <input type="password" value={createForm.password} onChange={(e) => setCreateForm((p) => ({ ...p, password: e.target.value }))} required minLength={8} autoComplete="new-password" />
              <small style={{ display: "block", marginTop: "0.25rem", color: strengthColor(passwordStrength) }}>
                Fortaleza: {createForm.password ? strengthLabel(passwordStrength) : "Sin evaluar"} (mín. 8 y combinación de letras/números/símbolos)
              </small>
            </label>
            <label className="admin-checkbox-field"><input type="checkbox" checked={createForm.activo} onChange={(e) => setCreateForm((p) => ({ ...p, activo: e.target.checked }))} />Activo</label>
            <div className="admin-action-group" style={{ alignItems: "end" }}>
              <button className="button-primary" type="submit" disabled={creating}>{creating ? "Creando..." : "Crear usuario"}</button>
            </div>
          </form>
        ) : (
          <form className="admin-form-grid" onSubmit={handleEdit}>
            <label>Nombre completo *<input value={editForm.nombre_completo} onChange={(e) => setEditForm((p) => ({ ...p, nombre_completo: e.target.value }))} required /></label>
            <label>Correo electrónico<input type="email" value={editForm.correo_electronico} onChange={(e) => setEditForm((p) => ({ ...p, correo_electronico: e.target.value }))} /></label>
            <label>Teléfono<input value={editForm.telefono} onChange={(e) => setEditForm((p) => ({ ...p, telefono: e.target.value }))} /></label>
            <div className="admin-action-group" style={{ alignItems: "end" }}>
              <button className="button-primary" type="submit" disabled={savingEdit}>{savingEdit ? "Guardando..." : "Guardar cambios"}</button>
              <button className="button-secondary" type="button" onClick={() => { setEditingId(null); setEditForm(emptyEditForm); }}>Cancelar</button>
            </div>
          </form>
        )}
      </section>

      <section className="admin-card" style={{ marginBottom: "1rem" }}>
        <div className="admin-card-heading admin-table-heading">
          <div>
            <h2>Usuarios registrados</h2>
            <p>{users.length} usuario(s).</p>
          </div>
        </div>
        <div className="admin-table-wrap">
          <table className="admin-table">
            <thead><tr><th>ID</th><th>Nombre</th><th>Usuario</th><th>Correo</th><th>Teléfono</th><th>Estado</th><th>Roles</th><th>Último acceso</th><th>Acciones</th></tr></thead>
            <tbody>
              {loading && <tr><td colSpan={9}>Cargando usuarios...</td></tr>}
              {!loading && users.length === 0 && <tr><td colSpan={9}>No hay usuarios para mostrar.</td></tr>}
              {!loading && users.map((u) => (
                <tr key={u.id}>
                  <td>{u.id}</td>
                  <td>{u.nombre_completo}</td>
                  <td>{u.nombre_usuario}</td>
                  <td>{u.correo_electronico || "-"}</td>
                  <td>{u.telefono || "-"}</td>
                  <td><span className="status-pill" style={u.activo ? { background: "#e8f5ed", color: "#267345", border: "1px solid #cfe8d8" } : { background: "#fbe9eb", color: "#9b1c2f", border: "1px solid #f2ccd2" }}>{u.activo ? "Activo" : "Inactivo"}</span></td>
                  <td>{(u.roles ?? []).length > 0 ? (u.roles ?? []).map((r) => r.nombre).join(", ") : "-"}</td>
                  <td>{formatDate(u.ultimo_acceso)}</td>
                  <td>
                    <div className="admin-action-group">
                      <button className="button-secondary" type="button" onClick={() => startEdit(u)}>Editar</button>
                      <button className="button-secondary" type="button" onClick={() => void toggleActive(u)}>{u.activo ? "Desactivar" : "Activar"}</button>
                      <button className="button-secondary" type="button" onClick={() => { setSelectedUserId(u.id); setRoleToAssign(""); }}>Roles</button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      <section className="admin-card" style={{ marginBottom: "1rem" }}>
        <div className="admin-card-heading">
          <div>
            <h2>Asignar / quitar roles</h2>
            <p>{selectedUser ? `Usuario seleccionado: #${selectedUser.id} ${selectedUser.nombre_completo} (${selectedUser.nombre_usuario})` : "Selecciona un usuario en la tabla (botón “Roles”)."}</p>
          </div>
        </div>
        {selectedUser && (
          <>
            <div className="admin-form-grid" style={{ marginBottom: "1rem" }}>
              <label>Rol a asignar
                <select value={roleToAssign} onChange={(e) => setRoleToAssign(e.target.value)}>
                  <option value="">Selecciona un rol</option>
                  {roles.map((r) => (
                    <option key={r.id} value={r.id} disabled={assignedRoleIds.has(r.id)}>
                      {r.nombre}{assignedRoleIds.has(r.id) ? " (ya asignado)" : ""}
                    </option>
                  ))}
                </select>
              </label>
              <div className="admin-action-group" style={{ alignItems: "end" }}>
                <button className="button-primary" type="button" disabled={roleBusy || !roleToAssign} onClick={() => void handleAssignRole()}>Asignar rol</button>
              </div>
            </div>
            <div>
              <strong>Roles asignados:</strong>{" "}
              {(selectedUser.roles ?? []).length === 0 ? (
                <span>Sin roles asignados.</span>
              ) : (
                <div className="admin-action-group" style={{ marginTop: "0.5rem", flexWrap: "wrap" }}>
                  {(selectedUser.roles ?? []).map((r) => (
                    <span key={r.id} className="status-pill" style={{ background: "#f4f5f5", color: "#333", border: "1px solid #ddd", display: "inline-flex", gap: "0.5rem", alignItems: "center" }}>
                      {r.nombre}
                      <button type="button" className="button-secondary" style={{ padding: "0.1rem 0.4rem", minHeight: "auto" }} disabled={roleBusy} onClick={() => void handleRemoveRole(r.id)}>Quitar</button>
                    </span>
                  ))}
                </div>
              )}
            </div>
          </>
        )}
      </section>

      <section className="admin-card">
        <div className="admin-card-heading">
          <div>
            <h2>Catálogo de roles y permisos</h2>
            <p>Consulta real (solo lectura) desde <code>/roles</code> y <code>/roles/permissions</code>.</p>
          </div>
        </div>
        <div className="admin-table-wrap" style={{ marginBottom: "1rem" }}>
          <table className="admin-table">
            <thead><tr><th>ID</th><th>Rol</th><th>Descripción</th><th>Activo</th></tr></thead>
            <tbody>
              {loading && <tr><td colSpan={4}>Cargando roles...</td></tr>}
              {!loading && roles.length === 0 && <tr><td colSpan={4}>No hay roles para mostrar.</td></tr>}
              {!loading && roles.map((r) => (
                <tr key={r.id}><td>{r.id}</td><td>{r.nombre}</td><td>{r.descripcion || "-"}</td><td>{r.activo ? "Sí" : "No"}</td></tr>
              ))}
            </tbody>
          </table>
        </div>
        <div className="admin-table-wrap">
          <table className="admin-table">
            <thead><tr><th>ID</th><th>Código</th><th>Nombre</th><th>Descripción</th></tr></thead>
            <tbody>
              {loading && <tr><td colSpan={4}>Cargando permisos...</td></tr>}
              {!loading && permissions.length === 0 && <tr><td colSpan={4}>No hay permisos para mostrar.</td></tr>}
              {!loading && permissions.map((p) => (
                <tr key={p.id}><td>{p.id}</td><td>{p.codigo}</td><td>{p.nombre}</td><td>{p.descripcion || "-"}</td></tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}
