import React, { useEffect, useState } from 'react';
import { Send } from 'lucide-react';
import { EnquiryStatusBadge, formatRelativeDate } from '../../components/shared/VerdictBadge';
import { Badge, Button, Input, Select, Surface, Textarea } from '../../components/ui/Primitives';
import { useAuth } from '../../context/AuthContext';
import { apiRequest } from '../../services/api';
import { useAdminData } from './useAdminData';
import type { EnquiryStatus } from '../../types/bulwark';

export const AdminEnquiriesPage: React.FC = () => {
  const { notify } = useAuth();
  const { data, loading, error, reload } = useAdminData();
  const [selectedId, setSelectedId] = useState<string | null>(null);

  const [status, setStatus] = useState<EnquiryStatus>('submitted');
  const [category, setCategory] = useState('');
  const [assignedTo, setAssignedTo] = useState('');
  const [internalNotes, setInternalNotes] = useState('');
  const [replyBody, setReplyBody] = useState('');
  const [saving, setSaving] = useState(false);

  const enquiries = data?.enquiries ?? [];
  const staff = (data?.teamMembers ?? []).filter((m) => m.isStaffAssignee);
  const selected = enquiries.find((e) => e.id === selectedId) ?? enquiries[0] ?? null;

  useEffect(() => {
    if (!selected) return;
    setStatus(selected.status);
    setCategory(selected.category);
    setAssignedTo(selected.assignedTo || '');
    setInternalNotes(selected.internalNotes || '');
  }, [selected]);

  if (loading) return <Surface className="p-8 text-[13px] text-[var(--color-text-muted)]">Loading enquiries…</Surface>;
  if (error || !data) return <Surface className="p-6 text-[13px] text-[var(--color-blocker)]">{error}</Surface>;

  const handleSaveMeta = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selected) return;
    setSaving(true);
    try {
      await apiRequest(`/api/admin/enquiries/${selected.id}`, {
        method: 'PATCH',
        body: JSON.stringify({ status, category, assignedTo, internalNotes }),
      });
      notify({ tone: 'success', title: `Updated ${selected.enquiryCode}` });
      await reload();
    } catch (err) {
      notify({ tone: 'error', title: err instanceof Error ? err.message : 'Unable to update enquiry.' });
    } finally {
      setSaving(false);
    }
  };

  const handleReply = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selected || !replyBody.trim()) return;
    try {
      await apiRequest(`/api/admin/enquiries/${selected.id}/reply`, {
        method: 'POST',
        body: JSON.stringify({ message: replyBody, nextStatus: 'awaiting_response' }),
      });
      setReplyBody('');
      notify({ tone: 'success', title: 'Response sent to customer' });
      await reload();
    } catch (err) {
      notify({ tone: 'error', title: err instanceof Error ? err.message : 'Unable to send reply.' });
    }
  };

  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-[22px] font-semibold tracking-tight">Customer enquiries</h1>
        <p className="mt-1 text-[13.5px] text-[var(--color-text-secondary)]">
          Includes both public Contact Us submissions and portal Talk to an Expert consultations.
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
        <Surface className="lg:col-span-5 divide-y divide-[var(--color-border)] overflow-hidden">
          {enquiries.map((enq) => {
            const active = selected?.id === enq.id;
            return (
              <button
                key={enq.id}
                type="button"
                onClick={() => setSelectedId(enq.id)}
                className={`w-full text-left p-4 cursor-pointer block ${
                  active
                    ? 'bg-[var(--color-brand-subtle)]/65 border-l-2 border-l-[var(--color-brand)]'
                    : 'hover:bg-[var(--color-surface-inset)]'
                }`}
              >
                <div className="flex items-center justify-between gap-2 mb-1">
                  <span className="font-mono text-[11.5px] text-[var(--color-text-muted)]">{enq.enquiryCode}</span>
                  <EnquiryStatusBadge status={enq.status} />
                </div>
                <div className="text-[13.5px] font-semibold">{enq.subject}</div>
                <div className="text-[12px] text-[var(--color-text-secondary)] mt-0.5">
                  {enq.name} ({enq.email}) · {enq.category}
                </div>
              </button>
            );
          })}
        </Surface>

        {selected && (
          <Surface className="lg:col-span-7 p-6 space-y-5">
            <div className="pb-4 border-b border-[var(--color-border)] space-y-1">
              <div className="flex items-center gap-2 flex-wrap">
                <span className="font-mono text-[12px] text-[var(--color-text-muted)]">{selected.enquiryCode}</span>
                <EnquiryStatusBadge status={selected.status} />
                <Badge tone="neutral">{selected.userId ? 'Registered customer' : 'Public visitor'}</Badge>
              </div>
              <h2 className="text-[18px] font-semibold">{selected.subject}</h2>
              <p className="text-[12.5px] text-[var(--color-text-secondary)]">
                From {selected.name} ({selected.email})
                {selected.company ? ` · ${selected.company}` : ''} · Preferred: {selected.preferredContact}
                {selected.preferredTime ? ` (${selected.preferredTime})` : ''}
              </p>
            </div>

            {/* Thread */}
            <div className="space-y-2.5 max-h-[280px] overflow-y-auto pr-1">
              {selected.messages.map((m) => (
                <div
                  key={m.id}
                  className={`p-3 rounded-[var(--radius-md)] border text-[13px] ${
                    m.senderRole === 'admin'
                      ? 'bg-[var(--color-brand-subtle)]/50 border-[var(--color-brand-border)]'
                      : 'bg-[var(--color-surface-inset)] border-[var(--color-border)]'
                  }`}
                >
                  <div className="flex justify-between text-[11.5px] text-[var(--color-text-muted)] mb-1">
                    <span className="font-semibold text-[var(--color-text-primary)]">{m.senderName}</span>
                    <span>{formatRelativeDate(m.createdAt)}</span>
                  </div>
                  <p className="whitespace-pre-wrap">{m.body}</p>
                </div>
              ))}
            </div>

            {/* Reply Form */}
            <form onSubmit={handleReply} className="space-y-2.5 pt-3 border-t border-[var(--color-border)]">
              <Textarea
                label="Respond to customer"
                rows={3}
                placeholder="Write your reply (visible in customer’s My Enquiries tab)…"
                value={replyBody}
                onChange={(e) => setReplyBody(e.target.value)}
                required
              />
              <div className="flex justify-end">
                <Button type="submit" size="sm">
                  <Send className="w-3.5 h-3.5" />
                  Send response
                </Button>
              </div>
            </form>

            {/* Admin Workflow & Internal Notes */}
            <form onSubmit={handleSaveMeta} className="space-y-3.5 pt-4 border-t border-[var(--color-border)]">
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <Select label="Status" value={status} onChange={(e) => setStatus(e.target.value as EnquiryStatus)}>
                  <option value="submitted">Submitted</option>
                  <option value="under_review">Under review</option>
                  <option value="awaiting_response">Awaiting response</option>
                  <option value="in_discussion">In discussion</option>
                  <option value="resolved">Resolved</option>
                  <option value="closed">Closed</option>
                </Select>
                <Input label="Category" value={category} onChange={(e) => setCategory(e.target.value)} />
                <Select label="Assignee" value={assignedTo} onChange={(e) => setAssignedTo(e.target.value)}>
                  <option value="">Unassigned</option>
                  {staff.map((m) => (
                    <option key={m.id} value={m.name}>
                      {m.name}
                    </option>
                  ))}
                </Select>
              </div>
              <Textarea
                label="Internal notes (private to Bulwark admins)"
                rows={2}
                value={internalNotes}
                onChange={(e) => setInternalNotes(e.target.value)}
              />
              <div className="flex justify-end">
                <Button type="submit" variant="secondary" size="sm" loading={saving}>
                  Update enquiry status & notes
                </Button>
              </div>
            </form>
          </Surface>
        )}
      </div>
    </div>
  );
};
