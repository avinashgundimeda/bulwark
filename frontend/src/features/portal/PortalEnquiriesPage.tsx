import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { MessageSquare, Send, UserCheck } from 'lucide-react';
import { EnquiryStatusBadge, formatRelativeDate } from '../../components/shared/VerdictBadge';
import { Badge, Button, Surface, Textarea } from '../../components/ui/Primitives';
import { useAuth } from '../../context/AuthContext';
import { apiRequest } from '../../services/api';
import { usePortalData } from './usePortalData';

export const PortalEnquiriesPage: React.FC = () => {
  const { notify } = useAuth();
  const { data, loading, error, reload } = usePortalData();
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [replyText, setReplyText] = useState('');
  const [sending, setSending] = useState(false);

  if (loading) return <Surface className="p-8 text-[13px] text-[var(--color-text-muted)]">Loading enquiries…</Surface>;
  if (error || !data) return <Surface className="p-6 text-[13px] text-[var(--color-blocker)]">{error}</Surface>;

  const { enquiries } = data;
  const active = enquiries.find((e) => e.id === selectedId) ?? enquiries[0] ?? null;

  const handleReply = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!active || !replyText.trim()) return;
    setSending(true);
    try {
      await apiRequest(`/api/portal/enquiries/${active.id}/reply`, {
        method: 'POST',
        body: JSON.stringify({ message: replyText }),
      });
      setReplyText('');
      notify({ tone: 'success', title: 'Reply sent' });
      await reload();
    } catch (err) {
      notify({ tone: 'error', title: err instanceof Error ? err.message : 'Unable to send reply.' });
    } finally {
      setSending(false);
    }
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-[22px] font-semibold tracking-tight">My enquiries</h1>
          <p className="mt-1 text-[13.5px] text-[var(--color-text-secondary)]">
            Track consultation requests, ask follow-up questions, and view responses from the Bulwark team.
          </p>
        </div>
        <Link to="/portal/talk-to-expert">
          <Button size="sm">
            <UserCheck className="w-3.5 h-3.5" />
            New consultation request
          </Button>
        </Link>
      </div>

      {enquiries.length === 0 ? (
        <Surface className="p-10 text-center space-y-3">
          <MessageSquare className="w-8 h-8 text-[var(--color-text-muted)] mx-auto" />
          <p className="text-[14px] font-medium">No enquiries yet</p>
          <p className="text-[12.5px] text-[var(--color-text-secondary)]">
            Need security guidance before submitting a website? Start a consultation with our team.
          </p>
          <Link to="/portal/talk-to-expert" className="inline-block pt-1">
            <Button size="sm">Talk to an expert</Button>
          </Link>
        </Surface>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
          <Surface className="lg:col-span-5 divide-y divide-[var(--color-border)] overflow-hidden">
            {enquiries.map((enq) => {
              const isSelected = active?.id === enq.id;
              return (
                <button
                  key={enq.id}
                  type="button"
                  onClick={() => setSelectedId(enq.id)}
                  className={`w-full text-left p-4 cursor-pointer block ${
                    isSelected
                      ? 'bg-[var(--color-brand-subtle)]/65 border-l-2 border-l-[var(--color-brand)]'
                      : 'hover:bg-[var(--color-surface-inset)]'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2 mb-1">
                    <span className="font-mono text-[11.5px] text-[var(--color-text-muted)]">{enq.enquiryCode}</span>
                    <EnquiryStatusBadge status={enq.status} />
                  </div>
                  <div className="text-[13.5px] font-semibold text-[var(--color-text-primary)]">{enq.subject}</div>
                  <div className="mt-1 text-[12px] text-[var(--color-text-secondary)]">
                    {enq.category} · {formatRelativeDate(enq.updatedAt)}
                  </div>
                </button>
              );
            })}
          </Surface>

          {active && (
            <Surface className="lg:col-span-7 p-6 space-y-5">
              <div className="flex flex-wrap items-start justify-between gap-3 pb-4 border-b border-[var(--color-border)]">
                <div>
                  <div className="flex items-center gap-2">
                    <span className="font-mono text-[12px] text-[var(--color-text-muted)]">{active.enquiryCode}</span>
                    <EnquiryStatusBadge status={active.status} />
                    <Badge tone="neutral">{active.category}</Badge>
                  </div>
                  <h2 className="mt-1.5 text-[17px] font-semibold text-[var(--color-text-primary)]">
                    {active.subject}
                  </h2>
                  <p className="text-[12px] text-[var(--color-text-muted)] mt-0.5">
                    Assigned to: {active.assignedTo || 'Bulwark Team'} · Preferred contact: {active.preferredContact}
                    {active.preferredTime ? ` (${active.preferredTime})` : ''}
                  </p>
                </div>
              </div>

              {/* Conversation Thread */}
              <div className="space-y-3 max-h-[380px] overflow-y-auto pr-1">
                {active.messages.map((msg) => {
                  const isStaff = msg.senderRole === 'admin';
                  return (
                    <div
                      key={msg.id}
                      className={`p-3.5 rounded-[var(--radius-lg)] border text-[13px] ${
                        isStaff
                          ? 'bg-[var(--color-brand-subtle)]/50 border-[var(--color-brand-border)]'
                          : 'bg-[var(--color-surface-inset)] border-[var(--color-border)]'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2 text-[11.5px] mb-1">
                        <span className="font-semibold text-[var(--color-text-primary)]">
                          {msg.senderName} {isStaff ? '(Bulwark Team)' : '(You)'}
                        </span>
                        <span className="text-[var(--color-text-muted)]">{formatRelativeDate(msg.createdAt)}</span>
                      </div>
                      <p className="text-[var(--color-text-primary)] leading-relaxed whitespace-pre-wrap">{msg.body}</p>
                    </div>
                  );
                })}
              </div>

              {active.status !== 'closed' && (
                <form onSubmit={handleReply} className="pt-3 border-t border-[var(--color-border)] space-y-3">
                  <Textarea
                    label="Reply to Bulwark team"
                    rows={3}
                    placeholder="Add context or respond to our team’s message…"
                    value={replyText}
                    onChange={(e) => setReplyText(e.target.value)}
                    required
                  />
                  <div className="flex justify-end">
                    <Button type="submit" size="sm" loading={sending}>
                      <Send className="w-3.5 h-3.5" />
                      Send reply
                    </Button>
                  </div>
                </form>
              )}
            </Surface>
          )}
        </div>
      )}
    </div>
  );
};
