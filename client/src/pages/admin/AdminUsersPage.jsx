import { useEffect, useState } from 'react';
import { Card } from '../../components/ui/Card';
import { Badge } from '../../components/ui/Badge';
import { DataTable } from '../../components/ui/DataTable';
import { SelectDropdown } from '../../components/ui/SelectDropdown';
import { Modal } from '../../components/ui/Modal';
import { InputField } from '../../components/ui/InputField';
import { PrimaryButton, SecondaryButton, DangerButton, TextButton } from '../../components/ui/Button';
import { NetworkError, Skeleton } from '../../components/ui/NetworkError';
import { usersApi } from '../../api/endpoints';
import { useToast } from '../../context/ToastContext';
import { getErrorMessage } from '../../utils/constants';

const ROLES = [
  { value: 'VET_EXPERT', label: 'Vet Expert' },
  { value: 'ADMIN', label: 'Admin' },
];

const INITIAL_FORM = {
  name: '',
  mobile_number: '',
  role: 'VET_EXPERT',
  password: '',
};

export default function AdminUsersPage() {
  const { showToast } = useToast();
  const [users, setUsers] = useState(null);
  const [error, setError] = useState(false);
  const [roleFilter, setRoleFilter] = useState('');
  const [roleModalUser, setRoleModalUser] = useState(null);
  const [newRole, setNewRole] = useState('');

  const [showAddModal, setShowAddModal] = useState(false);
  const [addForm, setAddForm] = useState(INITIAL_FORM);
  const [formErrors, setFormErrors] = useState({});
  const [creating, setCreating] = useState(false);
  const [userToDelete, setUserToDelete] = useState(null);
  const [deleting, setDeleting] = useState(false);

  async function load() {
    setError(false);
    setUsers(null);
    try {
      const { data } = await usersApi.list({ role: roleFilter || undefined });
      const list = Array.isArray(data) ? data : (data?.users || data?.items || []);
      setUsers(list);
    } catch {
      setError(true);
    }
  }

  useEffect(() => {
    load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [roleFilter]);

  const activeAdminsCount = (users || []).filter(
    (x) => x.role === 'ADMIN' && x.active !== false
  ).length;

  async function handleToggleActive(u) {
    if (u.role === 'ADMIN' && u.active !== false && activeAdminsCount <= 1) {
      showToast('Cannot deactivate the only active administrator in the system.', 'error');
      return;
    }
    try {
      if (u.active === false) {
        await usersApi.reactivate(u.mobile_number);
        showToast('User reactivated.', 'success');
      } else {
        await usersApi.deactivate(u.mobile_number);
        showToast('User deactivated.', 'success');
      }
      load();
    } catch (err) {
      showToast(getErrorMessage(err), 'error');
    }
  }

  async function handleRoleChange() {
    if (
      roleModalUser?.role === 'ADMIN' &&
      newRole !== 'ADMIN' &&
      roleModalUser.active !== false &&
      activeAdminsCount <= 1
    ) {
      showToast('Cannot change the role of the only active administrator in the system.', 'error');
      return;
    }
    try {
      await usersApi.setRole(roleModalUser.mobile_number, newRole);
      showToast('Role updated.', 'success');
      setRoleModalUser(null);
      load();
    } catch (err) {
      showToast(getErrorMessage(err), 'error');
    }
  }

  async function handleDeleteUser() {
    if (!userToDelete) return;
    setDeleting(true);
    try {
      await usersApi.delete(userToDelete.mobile_number);
      showToast(`User ${userToDelete.name} permanently deleted.`, 'success');
      setUserToDelete(null);
      load();
    } catch (err) {
      showToast(getErrorMessage(err, 'Failed to delete user.'), 'error');
    } finally {
      setDeleting(false);
    }
  }

  async function handleCreateUser() {
    const errors = {};
    if (!addForm.name.trim()) errors.name = 'Name is required';
    if (!addForm.mobile_number.trim()) {
      errors.mobile_number = 'Mobile number is required';
    } else {
      const clean = addForm.mobile_number.trim();
      if (!/^\d{10}$/.test(clean) && !/^\+[1-9]\d{6,14}$/.test(clean)) {
        errors.mobile_number = 'Enter a valid 10-digit number or E.164 format (+91...)';
      }
    }
    if (!addForm.password || addForm.password.length < 6) {
      errors.password = 'Password must be at least 6 characters';
    }
    if (Object.keys(errors).length > 0) {
      setFormErrors(errors);
      return;
    }
    setFormErrors({});
    setCreating(true);
    try {
      await usersApi.create(addForm);
      showToast('User created successfully.', 'success');
      setShowAddModal(false);
      setAddForm(INITIAL_FORM);
      load();
    } catch (err) {
      showToast(getErrorMessage(err), 'error');
    } finally {
      setCreating(false);
    }
  }

  if (error) return <NetworkError onRetry={load} />;

  return (
    <div>
      <div className="page-title-row flex-between" style={{ flexWrap: 'wrap', gap: '12px' }}>
        <h1>User Management</h1>
        <div style={{ display: 'flex', gap: '12px', alignItems: 'center' }}>
          <SelectDropdown
            options={[{ value: '', label: 'All roles' }, ...ROLES]}
            value={roleFilter}
            onChange={setRoleFilter}
            searchable={false}
            className="muted"
          />
          <PrimaryButton onClick={() => setShowAddModal(true)}>
            + Add User
          </PrimaryButton>
        </div>
      </div>

      {users === null && (
        <Card>
          <Skeleton height={20} />
        </Card>
      )}

      {users && (
        <Card>
          <DataTable
            columns={[
              { key: 'name', label: 'Name', sortable: true },
              { key: 'mobile_number', label: 'Mobile' },
              { key: 'role', label: 'Role', render: (r) => <Badge type={r.role}>{r.role}</Badge> },
              { key: 'active', label: 'Status', render: (r) => <Badge type={r.active === false ? 'inactive' : 'active'}>{r.active === false ? 'Deactivated' : 'Active'}</Badge> },
              {
                key: 'actions',
                label: '',
                render: (r) => (
                  <div className="card-row">
                    <TextButton
                      type="button"
                      onClick={() => {
                        setRoleModalUser(r);
                        setNewRole(r.role);
                      }}
                    >
                      Change Role
                    </TextButton>
                    {r.role === 'ADMIN' && r.active !== false && activeAdminsCount <= 1 ? (
                      <span
                        className="muted"
                        style={{ fontSize: 13, cursor: 'not-allowed', color: '#94a3b8' }}
                        title="Cannot deactivate the only active administrator"
                      >
                        Deactivate (Protected)
                      </span>
                    ) : (
                      <>
                        <TextButton
                          type="button"
                          onClick={() => handleToggleActive(r)}
                          style={{ color: r.active === false ? 'var(--success)' : 'var(--error)' }}
                        >
                          {r.active === false ? 'Reactivate' : 'Deactivate'}
                        </TextButton>
                        <TextButton
                          type="button"
                          onClick={() => setUserToDelete(r)}
                          style={{ color: '#dc2626', marginLeft: 6 }}
                        >
                          Delete
                        </TextButton>
                      </>
                    )}
                  </div>
                ),
              },
            ]}
            rows={users}
            renderMobileCard={(r) => (
              <Card>
                <div className="flex-between">
                  <strong>{r.name}</strong>
                  <Badge type={r.role}>{r.role}</Badge>
                </div>
                <p className="muted">{r.mobile_number}</p>
                <div className="card-row">
                  <TextButton type="button" onClick={() => { setRoleModalUser(r); setNewRole(r.role); }}>
                    Change Role
                  </TextButton>
                  {r.role === 'ADMIN' && r.active !== false && activeAdminsCount <= 1 ? (
                    <span className="muted" style={{ fontSize: 13, cursor: 'not-allowed', color: '#94a3b8' }}>
                      Deactivate (Protected)
                    </span>
                  ) : (
                    <>
                      <TextButton type="button" onClick={() => handleToggleActive(r)}>
                        {r.active === false ? 'Reactivate' : 'Deactivate'}
                      </TextButton>
                      <TextButton
                        type="button"
                        onClick={() => setUserToDelete(r)}
                        style={{ color: '#dc2626' }}
                      >
                        Delete
                      </TextButton>
                    </>
                  )}
                </div>
              </Card>
            )}
          />
        </Card>
      )}

      {roleModalUser && (
        <Modal
          title={`Change role · ${roleModalUser.name}`}
          onClose={() => setRoleModalUser(null)}
          footer={
            <>
              <SecondaryButton onClick={() => setRoleModalUser(null)}>Cancel</SecondaryButton>
              <PrimaryButton
                onClick={handleRoleChange}
                disabled={
                  roleModalUser.role === 'ADMIN' &&
                  newRole !== 'ADMIN' &&
                  roleModalUser.active !== false &&
                  activeAdminsCount <= 1
                }
              >
                Save
              </PrimaryButton>
            </>
          }
        >
          <SelectDropdown label="Role" options={ROLES} searchable={false} value={newRole} onChange={setNewRole} />
          {roleModalUser.role === 'ADMIN' && roleModalUser.active !== false && activeAdminsCount <= 1 && (
            <p className="muted" style={{ fontSize: 12, marginTop: 10, color: '#b45309' }}>
              Note: This is currently the only active Administrator. You cannot change this role until another user is assigned as Administrator.
            </p>
          )}
        </Modal>
      )}

      {showAddModal && (
        <Modal
          title="Add Staff User"
          onClose={() => {
            setShowAddModal(false);
            setAddForm(INITIAL_FORM);
            setFormErrors({});
          }}
          footer={
            <>
              <SecondaryButton
                onClick={() => {
                  setShowAddModal(false);
                  setAddForm(INITIAL_FORM);
                  setFormErrors({});
                }}
              >
                Cancel
              </SecondaryButton>
              <PrimaryButton onClick={handleCreateUser} disabled={creating}>
                {creating ? 'Creating...' : 'Create Staff User'}
              </PrimaryButton>
            </>
          }
        >
          <div style={{ display: 'flex', flexDirection: 'column', gap: '14px', minWidth: '320px' }}>
            <p className="muted" style={{ fontSize: 13, margin: '0 0 4px' }}>
              Create an authorized staff account for a Veterinary Expert or Administrator.
            </p>
            <InputField
              label="Full Name *"
              placeholder="Enter full name"
              value={addForm.name}
              onChange={(e) => setAddForm({ ...addForm, name: e.target.value })}
              error={formErrors.name}
              required
            />
            <InputField
              label="Registered Mobile Number *"
              placeholder="Enter 10-digit mobile number"
              value={addForm.mobile_number}
              onChange={(e) => setAddForm({ ...addForm, mobile_number: e.target.value })}
              error={formErrors.mobile_number}
              hint="10-digit Indian mobile number (e.g. 9876543210)"
              required
            />
            <div>
              <label style={{ display: 'block', marginBottom: '6px', fontWeight: 500, fontSize: '0.875rem' }}>
                System Role *
              </label>
              <SelectDropdown
                options={ROLES}
                value={addForm.role}
                onChange={(val) => setAddForm({ ...addForm, role: val })}
                searchable={false}
              />
            </div>
            <InputField
              label="Initial Password *"
              type="password"
              placeholder="Enter password (at least 6 characters)"
              value={addForm.password}
              onChange={(e) => setAddForm({ ...addForm, password: e.target.value })}
              error={formErrors.password}
              required
            />
          </div>
        </Modal>
      )}

      {userToDelete && (
        <Modal
          title={`Delete ${userToDelete.name}?`}
          onClose={() => setUserToDelete(null)}
          footer={
            <>
              <SecondaryButton onClick={() => setUserToDelete(null)}>Cancel</SecondaryButton>
              <DangerButton onClick={handleDeleteUser} disabled={deleting}>
                {deleting ? 'Deleting...' : 'Permanently Delete'}
              </DangerButton>
            </>
          }
        >
          <p>
            Are you sure you want to permanently delete <strong>{userToDelete.name}</strong> ({userToDelete.mobile_number})?
          </p>
          <p className="muted" style={{ fontSize: 13 }}>
            This will permanently remove the account and all session tokens without any trace. This action cannot be undone.
          </p>
        </Modal>
      )}
    </div>
  );
}
