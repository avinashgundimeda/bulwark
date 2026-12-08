import React, { useState } from 'react';
import { Plus, Trash2 } from 'lucide-react';
import { Badge, Button, Input, Surface, Textarea } from '../../components/ui/Primitives';
import { useAuth } from '../../context/AuthContext';
import { apiRequest } from '../../services/api';
import { useAdminData } from './useAdminData';

export const AdminTeamPage: React.FC = () => {
  const { notify } = useAuth();
  const { data, loading, error, reload } = useAdminData();

  const [name, setName] = useState('');
  const [roleTitle, setRoleTitle] = useState('');
  const [specialty, setSpecialty] = useState('');
  const [bio, setBio] = useState('');
  const [isPublic, setIsPublic] = useState(false);
  const [isStaffAssignee, setIsStaffAssignee] = useState(true);
  const [adding, setAdding] = useState(false);

  if (loading) return <Surface className="p-8 text-[13px] text-[var(--color-text-muted)]">Loading team…</Surface>;
  if (error || !data) return <Surface className="p-6 text-[13px] text-[var(--color-blocker)]">{error}</Surface>;

  const handleAdd = async (e: React.FormEvent) => {
    e.preventDefault();
    setAdding(true);
    try {
      await apiRequest('/api/admin/team', {
        method: 'POST',
        body: JSON.stringify({ name, roleTitle, specialty, bio, isPublic, isStaffAssignee }),
      });
      setName('');
      setRoleTitle('');
      setSpecialty('');
      setBio('');
      setIsPublic(false);
      notify({ tone: 'success', title: 'Team profile added' });
      await reload();
    } catch (err) {
      notify({ tone: 'error', title: err instanceof Error ? err.message : 'Unable to add team member.' });
    } finally {
      setAdding(false);
    }
  };

  const togglePublic = async (id: string, current: boolean) => {
    await apiRequest(`/api/admin/team/${id}`, {
      method: 'PATCH',
      body: JSON.stringify({ isPublic: !current }),
    });
    notify({ tone: 'info', title: !current ? 'Published to About page' : 'Hidden from public site' });
    await reload();
  };

  const handleDelete = async (id: string) => {
    await apiRequest(`/api/admin/team/${id}`, { method: 'DELETE' });
    notify({ tone: 'info', title: 'Team member removed' });
    await reload();
  };

  return (
    <div className="space-y-6 max-w-[960px]">
      <div>
        <h1 className="text-[22px] font-semibold tracking-tight">Team management</h1>
        <p className="mt-1 text-[13.5px] text-[var(--color-text-secondary)]">
          Manage internal assessment assignees and optionally publish verified team profiles to the public About page.
          Only profiles marked public are visible to visitors.
        </p>
      </div>

      <Surface className="p-6">
        <h2 className="text-[15px] font-semibold mb-4">Add team member</h2>
        <form onSubmit={handleAdd} className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5">
            <Input label="Name" value={name} onChange={(e) => setName(e.target.value)} required />
            <Input label="Role / title" value={roleTitle} onChange={(e) => setRoleTitle(e.target.value)} required />
            <Input
              label="Specialty (optional)"
              placeholder="e.g. API & Auth Security"
              value={specialty}
              onChange={(e) => setSpecialty(e.target.value)}
            />
          </div>
          <Textarea
            label="Short bio (optional)"
            rows={2}
            value={bio}
            onChange={(e) => setBio(e.target.value)}
          />
          <div className="flex flex-wrap items-center gap-6">
            <label className="flex items-center gap-2 text-[13px] cursor-pointer">
              <input type="checkbox" checked={isPublic} onChange={(e) => setIsPublic(e.target.checked)} />
              <span>Show on public About & Team page</span>
            </label>
            <label className="flex items-center gap-2 text-[13px] cursor-pointer">
              <input
                type="checkbox"
                checked={isStaffAssignee}
                onChange={(e) => setIsStaffAssignee(e.target.checked)}
              />
              <span>Available for assessment / enquiry assignment</span>
            </label>
          </div>
          <Button type="submit" size="sm" loading={adding}>
            <Plus className="w-3.5 h-3.5" />
            Add team member
          </Button>
        </form>
      </Surface>

      <Surface className="divide-y divide-[var(--color-border)]">
        {data.teamMembers.map((m) => (
          <div key={m.id} className="p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <div className="flex items-center gap-2 flex-wrap">
                <span className="text-[14.5px] font-semibold">{m.name}</span>
                <Badge tone={m.isPublic ? 'verified' : 'neutral'}>
                  {m.isPublic ? 'Public on website' : 'Internal only'}
                </Badge>
                {m.specialty && <Badge tone="brand">{m.specialty}</Badge>}
              </div>
              <div className="text-[13px] text-[var(--color-text-secondary)]">{m.roleTitle}</div>
              {m.bio && <p className="mt-1 text-[12.5px] text-[var(--color-text-muted)]">{m.bio}</p>}
            </div>

            <div className="flex items-center gap-2 shrink-0">
              <Button size="sm" variant="secondary" onClick={() => togglePublic(m.id, Boolean(m.isPublic))}>
                {m.isPublic ? 'Make internal only' : 'Publish to website'}
              </Button>
              <button
                type="button"
                onClick={() => handleDelete(m.id)}
                aria-label={`Remove ${m.name}`}
                className="p-1.5 rounded-[var(--radius-md)] text-[var(--color-text-muted)] hover:text-[var(--color-blocker)] cursor-pointer"
              >
                <Trash2 className="w-4 h-4" />
              </button>
            </div>
          </div>
        ))}
      </Surface>
    </div>
  );
};
