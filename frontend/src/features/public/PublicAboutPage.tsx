import React, { useEffect, useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { ArrowRight, MapPin, ShieldCheck, UserPlus } from 'lucide-react';
import { Badge, Button, Surface } from '../../components/ui/Primitives';
import { usePageMeta } from '../../hooks/usePageMeta';
import { apiRequest } from '../../services/api';
import type { TeamMemberRecord } from '../../types/bulwark';

function getInitials(name: string): string {
  return name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase() ?? '')
    .join('');
}

export const PublicAboutPage: React.FC = () => {
  usePageMeta({
    title: 'About & Team — Bulwark',
    description:
      'Learn why Bulwark was built, our authorized approach to application security, and meet our security team.',
    path: '/about',
  });

  const [members, setMembers] = useState<TeamMemberRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const location = useLocation();

  useEffect(() => {
    apiRequest<{ members: TeamMemberRecord[] }>('/api/public/team')
      .then((data) => setMembers(data.members))
      .catch(() => setMembers([]))
      .finally(() => setLoading(false));
  }, []);

  useEffect(() => {
    if (location.hash === '#team') {
      const el = document.getElementById('team');
      if (el) el.scrollIntoView({ behavior: 'smooth' });
    }
  }, [location.hash, loading]);

  const totalSlots = Math.max(3, members.length);
  const teamSlots: Array<TeamMemberRecord | null> = Array.from(
    { length: totalSlots },
    (_, idx) => members[idx] ?? null,
  );

  return (
    <div className="max-w-[1100px] mx-auto px-4 sm:px-6 py-14 space-y-12">
      <section className="space-y-4">
        <span className="text-[12px] font-mono uppercase tracking-wider text-[var(--color-brand)] font-semibold">
          About Bulwark
        </span>
        <h1 className="text-[32px] font-semibold tracking-tight text-[var(--color-text-primary)]">
          Practical application security before you launch
        </h1>
        <p className="text-[15px] leading-relaxed text-[var(--color-text-secondary)]">
          Modern software is built faster than ever—often by small product teams, agencies, and builders using
          AI-assisted workflows. While shipping speed has increased, security verification frequently gets delayed
          until after an application is already exposed to the public.
        </p>
        <p className="text-[15px] leading-relaxed text-[var(--color-text-secondary)]">
          Bulwark exists to close that gap. Instead of overwhelming developers with generic enterprise checklists or
          unexplained scanner alerts, we focus on the real weaknesses that put applications at risk—database access
          rules, exposed secrets, broken access control, authentication gaps, and edge configuration—paired with clear
          remediation steps and structured retesting.
        </p>
      </section>

      <section className="grid grid-cols-1 md:grid-cols-3 gap-5">
        {[
          {
            title: 'Authorized scope first',
            body: 'We never initiate intrusive checks without explicit owner authorization and clear environment boundaries.',
          },
          {
            title: 'Actionable over abstract',
            body: 'Findings are written in plain language with concrete evidence and practical fixes developers can apply quickly.',
          },
          {
            title: 'Verify every fix',
            body: 'Fixing an issue is only half the workflow—Bulwark pairs remediation guidance with retesting and audit history.',
          },
        ].map((card) => (
          <Surface key={card.title} className="p-5 space-y-2">
            <ShieldCheck className="w-5 h-5 text-[var(--color-brand)]" />
            <h2 className="text-[15px] font-semibold text-[var(--color-text-primary)]">{card.title}</h2>
            <p className="text-[13px] leading-relaxed text-[var(--color-text-secondary)]">{card.body}</p>
          </Surface>
        ))}
      </section>

      {/* Our Team / Experts — 3-slot grid (first populated from verified profile, remaining slots open) */}
      <section id="team" className="space-y-5 pt-4 border-t border-[var(--color-border)]">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3">
          <div>
            <span className="text-[12px] font-mono uppercase tracking-wider text-[var(--color-brand)] font-semibold">
              Our team
            </span>
            <h2 className="mt-1 text-[24px] font-semibold tracking-tight">People behind Bulwark</h2>
            <p className="mt-1 text-[13.5px] text-[var(--color-text-secondary)]">
              Meet our core team. Additional member profiles are published from the administrative team workspace as
              they are finalized.
            </p>
          </div>
          <Link to="/contact?category=Expert+audit" className="shrink-0">
            <Button variant="secondary" size="sm">
              Contact our team
              <ArrowRight className="w-3.5 h-3.5" />
            </Button>
          </Link>
        </div>

        {loading ? (
          <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
            {[1, 2, 3].map((slot) => (
              <Surface key={slot} className="p-6 h-56 animate-pulse bg-[var(--color-surface-muted)]">
                <div />
              </Surface>
            ))}
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
            {teamSlots.map((member, index) =>
              member ? (
                <Surface key={member.id} className="p-6 flex flex-col justify-between gap-4">
                  <div className="space-y-3">
                    <div className="flex items-start justify-between gap-3">
                      <div className="w-12 h-12 rounded-full bg-[var(--color-dark)] text-white flex items-center justify-center text-[15px] font-semibold tracking-tight shrink-0">
                        {getInitials(member.name)}
                      </div>
                      {member.specialty && <Badge tone="brand">{member.specialty}</Badge>}
                    </div>

                    <div>
                      <h3 className="text-[16.5px] font-semibold text-[var(--color-text-primary)]">{member.name}</h3>
                      <p className="mt-1 text-[13px] font-medium text-[var(--color-text-secondary)] leading-snug">
                        {member.roleTitle}
                      </p>
                    </div>
                  </div>

                  {member.bio && (
                    <div className="pt-3 border-t border-[var(--color-border)] flex items-start gap-1.5 text-[12.5px] text-[var(--color-text-muted)]">
                      <MapPin className="w-3.5 h-3.5 shrink-0 mt-0.5" />
                      <span>{member.bio}</span>
                    </div>
                  )}
                </Surface>
              ) : (
                <div
                  key={`empty-slot-${index + 1}`}
                  className="p-6 rounded-[var(--radius-lg)] border border-dashed border-[var(--color-border-strong)] bg-[var(--color-surface-inset)] flex flex-col items-center justify-center text-center min-h-[220px] gap-2.5"
                >
                  <div className="w-12 h-12 rounded-full border border-dashed border-[var(--color-border-strong)] bg-[var(--color-surface)] flex items-center justify-center text-[var(--color-text-muted)]">
                    <UserPlus className="w-5 h-5" />
                  </div>
                  <div className="text-[13.5px] font-medium text-[var(--color-text-secondary)]">
                    Team Member 0{index + 1}
                  </div>
                  <p className="text-[12px] text-[var(--color-text-muted)] max-w-[220px]">
                    Open profile slot — ready to be populated from Admin Team Management.
                  </p>
                </div>
              ),
            )}
          </div>
        )}
      </section>
    </div>
  );
};
