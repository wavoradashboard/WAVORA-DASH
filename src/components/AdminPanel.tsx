import React, { useState, useEffect } from 'react';
import { createPortal } from 'react-dom';
import { motion } from 'motion/react';
import {
  ShieldCheck,
  Users,
  Disc,
  HelpCircle,
  Sparkles,
  Check,
  X,
  Send,
  DollarSign,
  Save,
  PlusCircle,
  Plus,
  Trash2,
  Award,
  UserCheck,
  Bell,
  Eye,
  Globe,
  FileText,
  Music,
  Calendar,
  Layers,
  Copy,
  Landmark,
  Edit2,
  RefreshCw,
  AlertCircle,
  Tags,
  Search,
  KeyRound,
  ArrowUpRight
} from 'lucide-react';
import {
  User,
  Release,
  SupportQuery,
  OacApplication,
  TrackStatus,
  Plan,
  Notification,
  ArtistProfile,
  PayoutRequest,
  Label
} from '../types';

interface AdminPanelProps {
  currentUser: User;
  users: User[];
  releases: Release[];
  artists: ArtistProfile[];
  labels?: Label[];
  supportQueries: SupportQuery[];
  oacApplications: OacApplication[];
  onApproveUser: (email: string) => void;
  onRejectUser: (email: string) => void;
  onDeleteUser?: (email: string) => Promise<void> | void;
  onCreateUser: (newUser: User) => Promise<{ success: boolean; message: string }>;
  onUpdateReleaseStatus: (releaseId: string, status: TrackStatus, feedback?: string) => void;
  onUpdateRelease?: (releaseId: string, updates: Partial<Release>) => void;
  onDeleteRelease?: (releaseId: string) => Promise<void> | void;
  onReplySupportQuery: (queryId: string, replyText: string) => void;
  onUpdateOacStatus: (oacId: string, status: 'Approved' | 'Rejected') => void;
  onPostRevenue: (email: string, month: string, amount: number, releaseName: string, currency: 'USD' | 'INR') => void;
  onImpersonateUser: (user: User) => void;
  notifications: Notification[];
  onPushNotification: (notif: Notification) => void;
  onDeleteNotification: (id: string) => void;
  onDownloadFile: (path: string) => void;
  onUpdateArtist: (id: string, updates: Partial<ArtistProfile>) => void;
  onUpdateUser: (email: string, updates: Partial<User>) => void;
  onAddLabel?: (label: Label) => Promise<void>;
  onRemoveLabel?: (id: string) => Promise<void>;
  payoutRequests?: PayoutRequest[];
  onUpdatePayoutRequest: (id: string, status: 'Approved' | 'Rejected', feedback?: string) => void;
  onRefreshData?: () => Promise<void>;
  isSyncing?: boolean;
  lastSyncTime?: string;
  dbErrors?: Record<string, string>;
}

type AdminTab =
  | 'releases'
  | 'users'
  | 'oac'
  | 'queries'
  | 'payouts'
  | 'revenue'
  | 'notifications'
  | 'legal'
  | 'labels'
  | 'artists';

function LegalLineManager({
  initialLines,
  title,
  onSave
}: {
  initialLines: string[];
  title: string;
  onSave: (lines: string[]) => void;
}) {
  const [lines, setLines] = useState<string[]>(initialLines || []);
  const [newLine, setNewLine] = useState('');
  const [isSaving, setIsSaving] = useState(false);

  useEffect(() => {
    setLines(initialLines || []);
  }, [initialLines]);

  const handleAdd = () => {
    if (newLine.trim()) {
      setLines([...lines, newLine.trim()]);
      setNewLine('');
    }
  };

  const handleRemove = (index: number) => {
    setLines(lines.filter((_, i) => i !== index));
  };

  const handleSave = () => {
    setIsSaving(true);
    onSave(lines);
    setTimeout(() => setIsSaving(false), 1500);
  };

  return (
    <div className="space-y-2 flex-1 min-w-0 bg-black/40 p-3 rounded-xl border border-white/10">
      <div className="flex justify-between items-center gap-2">
        <span className="text-[10px] text-gray-400 uppercase font-black tracking-wider">{title}</span>
        <button
          type="button"
          onClick={handleSave}
          className={`px-2.5 py-1 rounded-md text-[10px] font-black uppercase tracking-tight transition-all cursor-pointer flex items-center gap-1 shrink-0 whitespace-nowrap ${
            isSaving ? 'bg-emerald-500 text-black' : 'bg-[#6366F1] text-black hover:bg-indigo-400'
          }`}
          title="Save all changes"
        >
          {isSaving ? <Check size={12} strokeWidth={3} /> : <Save size={12} strokeWidth={2.5} />}
          <span>{isSaving ? 'Saved' : 'Save Lines'}</span>
        </button>
      </div>

      <div className="space-y-1 max-h-[84px] overflow-y-auto scrollbar-hide pr-1">
        {lines.length === 0 && (
          <span className="text-[10px] text-gray-600 italic block py-1">No custom lines assigned</span>
        )}
        {lines.map((line, i) => (
          <div key={i} className="flex items-center gap-1.5 bg-black/70 border border-white/10 rounded-md px-2 py-1">
            <span className="flex-1 text-[11px] text-gray-300 truncate font-mono">{line}</span>
            <button
              type="button"
              onClick={() => handleRemove(i)}
              className="text-gray-500 hover:text-red-400 transition-colors cursor-pointer shrink-0"
              title="Remove line"
            >
              <X size={12} />
            </button>
          </div>
        ))}
      </div>

      <div className="flex gap-1.5 pt-1">
        <input
          type="text"
          value={newLine}
          onChange={(e) => setNewLine(e.target.value)}
          placeholder="Add authorized line..."
          className="flex-1 min-w-0 bg-black border border-white/10 rounded-lg px-2.5 py-1.5 text-[11px] text-gray-200 focus:outline-none focus:border-[#6366F1] transition-all"
          onKeyDown={(e) => {
            if (e.key === 'Enter') {
              e.preventDefault();
              handleAdd();
            }
          }}
        />
        <button
          type="button"
          onClick={handleAdd}
          className="px-2.5 py-1.5 bg-white/10 hover:bg-white/20 text-white rounded-lg transition-all cursor-pointer flex items-center justify-center shrink-0"
          title="Add to list"
        >
          <Plus size={14} strokeWidth={2.5} />
        </button>
      </div>
    </div>
  );
}

export default function AdminPanel({
  users,
  releases,
  artists,
  labels = [],
  supportQueries,
  oacApplications,
  onApproveUser,
  onRejectUser,
  onDeleteUser,
  onCreateUser,
  onUpdateReleaseStatus,
  onUpdateRelease,
  onDeleteRelease,
  onReplySupportQuery,
  onUpdateOacStatus,
  onPostRevenue,
  onImpersonateUser,
  notifications,
  onPushNotification,
  onDeleteNotification,
  onDownloadFile,
  onUpdateUser,
  onAddLabel,
  onRemoveLabel,
  payoutRequests = [],
  onUpdatePayoutRequest,
  onRefreshData,
  isSyncing = false,
  lastSyncTime,
  dbErrors = {}
}: AdminPanelProps) {
  const [activeTab, setActiveTab] = useState<AdminTab>('releases');
  const [inspectRelease, setInspectRelease] = useState<Release | null>(null);
  const [editingTrackIsrcMap, setEditingTrackIsrcMap] = useState<Record<string, string>>({});

  // Section-level filters & search
  const [releaseStageFilter, setReleaseStageFilter] = useState<'all_pending' | 'stage1' | 'stage2' | 'rejected' | 'archive'>('all_pending');
  const [payoutStatusFilter, setPayoutStatusFilter] = useState<'All' | 'Pending' | 'Approved' | 'Rejected'>('All');
  const [memberSearchQuery, setMemberSearchQuery] = useState('');
  const [legalSearchQuery, setLegalSearchQuery] = useState('');
  const [artistSearchQuery, setArtistSearchQuery] = useState('');
  const [labelSearchQuery, setLabelSearchQuery] = useState('');

  // Inline feedback banner (avoids intrusive browser dialogs)
  const [panelToast, setPanelToast] = useState<{ type: 'info' | 'error'; text: string } | null>(null);
  const [confirmDeleteLabelId, setConfirmDeleteLabelId] = useState<string | null>(null);
  const [confirmDeleteNotifId, setConfirmDeleteNotifId] = useState<string | null>(null);
  const [confirmDeleteReleaseId, setConfirmDeleteReleaseId] = useState<string | null>(null);
  const [deletingReleaseId, setDeletingReleaseId] = useState<string | null>(null);
  const [confirmDeleteUserEmail, setConfirmDeleteUserEmail] = useState<string | null>(null);
  const [deletingUserEmail, setDeletingUserEmail] = useState<string | null>(null);

  useEffect(() => {
    if (!inspectRelease) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setInspectRelease(null);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [inspectRelease]);

  const showToast = (text: string, type: 'info' | 'error' = 'info') => {
    setPanelToast({ type, text });
    setTimeout(() => {
      setPanelToast((prev) => (prev?.text === text ? null : prev));
    }, 3500);
  };

  // Label DB States
  const [adminLabelName, setAdminLabelName] = useState('');
  const [adminLabelTargetEmail, setAdminLabelTargetEmail] = useState('admin@g.g');
  const [adminLabelError, setAdminLabelError] = useState('');
  const [adminLabelSuccess, setAdminLabelSuccess] = useState('');
  const [adminLabelSubmitting, setAdminLabelSubmitting] = useState(false);

  const handleAdminAddLabelSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setAdminLabelError('');
    setAdminLabelSuccess('');

    if (!adminLabelName.trim()) {
      setAdminLabelError('Imprint Label Name cannot be empty.');
      return;
    }

    if (!onAddLabel) {
      setAdminLabelError('Label registration handler not connected.');
      return;
    }

    setAdminLabelSubmitting(true);
    try {
      const newLabel: Label = {
        id: `lbl-${Date.now()}`,
        email: adminLabelTargetEmail,
        name: adminLabelName.trim()
      };
      await onAddLabel(newLabel);
      setAdminLabelSuccess(`"${adminLabelName.trim()}" registered in Label DB.`);
      setAdminLabelName('');
      setTimeout(() => setAdminLabelSuccess(''), 4000);
    } catch (err: any) {
      setAdminLabelError(err?.message || 'Failed to save imprint label.');
    } finally {
      setAdminLabelSubmitting(false);
    }
  };

  // New User Provisioning States
  const [createArtistName, setCreateArtistName] = useState('');
  const [createEmail, setCreateEmail] = useState('');
  const [createPassword, setCreatePassword] = useState('');
  const [createPlan, setCreatePlan] = useState<Plan>('Basic');
  const [createSuccess, setCreateSuccess] = useState('');
  const [createError, setCreateError] = useState('');
  const [createLoading, setCreateLoading] = useState(false);

  // User Password Revision States
  const [editingPasswordUserEmail, setEditingPasswordUserEmail] = useState<string | null>(null);
  const [newPasswordValue, setNewPasswordValue] = useState('');
  const [passwordChangeSuccessEmail, setPasswordChangeSuccessEmail] = useState<string | null>(null);

  const handleAdminChangePassword = async (email: string) => {
    if (!newPasswordValue.trim() || newPasswordValue.trim().length < 6) {
      showToast('Password must be at least 6 characters.', 'error');
      return;
    }

    try {
      await onUpdateUser(email, { password: newPasswordValue.trim() });
      setPasswordChangeSuccessEmail(email);
      setEditingPasswordUserEmail(null);
      setNewPasswordValue('');
      setTimeout(() => {
        setPasswordChangeSuccessEmail(null);
      }, 3000);
    } catch (e) {
      console.error(e);
      showToast('Failed to update user password.', 'error');
    }
  };

  // User Account Lifecycle Edit States
  const [editingLifecycleEmail, setEditingLifecycleEmail] = useState<string | null>(null);
  const [editRegDateValue, setEditRegDateValue] = useState('');
  const [editEndDateValue, setEditEndDateValue] = useState('');
  const [lifecycleUpdateSuccessEmail, setLifecycleUpdateSuccessEmail] = useState<string | null>(null);

  const handleAdminUpdateLifecycle = async (email: string) => {
    try {
      const updates: any = {};

      if (editRegDateValue) {
        updates.registeredAt = new Date(editRegDateValue + 'T12:00:00').toISOString();
      }

      if (editEndDateValue) {
        updates.planEndDate = new Date(editEndDateValue + 'T12:00:00').toISOString();
      } else {
        updates.planEndDate = '';
      }

      await onUpdateUser(email, updates);
      setLifecycleUpdateSuccessEmail(email);
      setEditingLifecycleEmail(null);
      setTimeout(() => {
        setLifecycleUpdateSuccessEmail(null);
      }, 3000);
    } catch (e) {
      console.error(e);
      showToast('Failed to update user account dates.', 'error');
    }
  };

  // Local form states for Posting Revenue
  const [revEmail, setRevEmail] = useState('');
  const [revMonth, setRevMonth] = useState('June 2026');
  const [revAmount, setRevAmount] = useState('');
  const [revRelease, setRevRelease] = useState('');
  const [revCurrency, setRevCurrency] = useState<'USD' | 'INR'>('INR');
  const [revSuccess, setRevSuccess] = useState('');
  const [revError, setRevError] = useState('');

  // Local form states for Pushing Notifications
  const [notifTitle, setNotifTitle] = useState('');
  const [notifMessage, setNotifMessage] = useState('');
  const [notifTargetType, setNotifTargetType] = useState<'Everyone' | 'Plan' | 'Artist'>('Everyone');
  const [notifTargetValue, setNotifTargetValue] = useState('');
  const [notifSeverity, setNotifSeverity] = useState<Notification['severity']>('Info');
  const [notifSuccess, setNotifSuccess] = useState('');

  // Local reply & feedback maps
  const [replyTextMap, setReplyTextMap] = useState<Record<string, string>>({});
  const [releaseFeedbackMap, setReleaseFeedbackMap] = useState<Record<string, string>>({});

  const handleCopy = (text: string, label: string) => {
    if (!text) return;
    navigator.clipboard.writeText(text);
    showToast(`${label} copied to clipboard`);
  };

  const isSystemAdmin = (email: string) => {
    const e = email.toLowerCase();
    return e === 'admin@g.g' || e === 'wavoralive@gmail.com' || e === 'wavoradashboard@gmail.com';
  };

  const pendingUsers = users.filter((u) => !u.isApproved && !isSystemAdmin(u.email));
  const activeUsers = users.filter((u) => u.isApproved && !isSystemAdmin(u.email));

  const submittedReleases = releases.filter((r) => r.status === 'Submitted');
  const approvedReleases = releases.filter((r) => r.status === 'Approved');
  const rejectedReleases = releases.filter((r) => r.status === 'Rejected');
  const processedReleases = releases.filter((r) => r.status === 'Live' || r.status === 'Rejected');

  const handleConfirmDeleteRejected = async (rel: Release) => {
    if (!onDeleteRelease) return;
    setDeletingReleaseId(rel.id);
    try {
      await onDeleteRelease(rel.id);
      setConfirmDeleteReleaseId(null);
      if (inspectRelease?.id === rel.id) {
        setInspectRelease(null);
      }
      showToast(`Deleted "${rel.albumName}" from storage and database.`);
    } catch (e) {
      console.error('Failed to delete rejected release:', e);
      showToast('Failed to delete rejected release.', 'error');
    } finally {
      setDeletingReleaseId(null);
    }
  };

  const handleConfirmDeleteUser = async (user: User) => {
    const deleteFn = onDeleteUser || onRejectUser;
    if (!deleteFn || deletingUserEmail) return;
    setDeletingUserEmail(user.email);
    try {
      await deleteFn(user.email);
      setConfirmDeleteUserEmail(null);
      if (editingLifecycleEmail === user.email) setEditingLifecycleEmail(null);
      if (editingPasswordUserEmail === user.email) setEditingPasswordUserEmail(null);
      showToast(`Deleted user "${user.artistName}" (${user.email}) and their data.`);
    } catch (e) {
      console.error('Failed to delete user:', e);
      showToast('Failed to delete user.', 'error');
    } finally {
      setDeletingUserEmail(null);
    }
  };

  const pendingQueries = supportQueries.filter((q) => q.status === 'Pending');
  const pendingOacs = oacApplications.filter((app) => app.status === 'Pending');
  const pendingPayouts = payoutRequests.filter((p) => p.status === 'Pending');

  const handleRevenueSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setRevSuccess('');
    setRevError('');

    if (!revEmail || !revMonth || !revAmount || !revRelease) {
      setRevError('All revenue ledger fields are required.');
      return;
    }

    const numericAmount = parseFloat(revAmount);
    if (isNaN(numericAmount) || numericAmount <= 0) {
      setRevError('Payout amount must be a positive number.');
      return;
    }

    onPostRevenue(revEmail, revMonth, numericAmount, revRelease, revCurrency);
    setRevAmount('');
    const symbol = revCurrency === 'INR' ? '₹' : '$';
    setRevSuccess(
      `Posted ${symbol}${numericAmount.toFixed(2)} (${revMonth}) to ${revEmail} for "${revRelease}".`
    );
  };

  const handleCreateUserSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setCreateSuccess('');
    setCreateError('');

    if (!createArtistName || !createEmail || !createPassword) {
      setCreateError('Please fill in Artist Name, Email, and Password.');
      return;
    }

    if (createPassword.length < 6) {
      setCreateError('Password must be at least 6 characters long.');
      return;
    }

    setCreateLoading(true);

    const newUser: User = {
      artistName: createArtistName,
      email: createEmail.toLowerCase(),
      password: createPassword,
      plan: createPlan,
      isApproved: true,
      registeredAt: new Date().toISOString()
    };

    try {
      const res = await onCreateUser(newUser);
      if (res.success) {
        setCreateSuccess(res.message);
        setCreateArtistName('');
        setCreateEmail('');
        setCreatePassword('');
        setCreatePlan('Basic');
      } else {
        setCreateError(res.message);
      }
    } catch (err: any) {
      setCreateError(err.message || 'Verification Error during user registration.');
    } finally {
      setCreateLoading(false);
    }
  };

  const handlePushNotificationSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setNotifSuccess('');

    if (!notifTitle.trim() || !notifMessage.trim()) {
      showToast('Notification requires both Title and Message.', 'error');
      return;
    }

    const tValue = notifTargetType === 'Everyone' ? undefined : notifTargetValue;
    if (notifTargetType !== 'Everyone' && !tValue) {
      showToast(`Please choose a target for ${notifTargetType}.`, 'error');
      return;
    }

    const newNotif: Notification = {
      id: `notif-${Date.now()}`,
      title: notifTitle.trim(),
      message: notifMessage.trim(),
      targetType: notifTargetType,
      targetValue: tValue,
      severity: notifSeverity,
      createdAt: new Date().toISOString()
    };

    onPushNotification(newNotif);
    setNotifTitle('');
    setNotifMessage('');
    setNotifSuccess(
      `Dispatched "${newNotif.title}" to ${notifTargetType}${tValue ? ` (${tValue})` : ''}.`
    );
  };

  const handleSaveTrackIsrc = (trackId: string) => {
    if (!inspectRelease || !onUpdateRelease) return;
    const newIsrc = editingTrackIsrcMap[trackId];
    if (newIsrc === undefined) return;

    const updatedTracks = inspectRelease.tracks.map((t) =>
      t.id === trackId ? { ...t, isrc: newIsrc } : t
    );

    setInspectRelease({ ...inspectRelease, tracks: updatedTracks });
    onUpdateRelease(inspectRelease.id, { tracks: updatedTracks });

    setEditingTrackIsrcMap((prev) => {
      const next = { ...prev };
      delete next[trackId];
      return next;
    });
  };

  const currentArtistReleases = releases.filter((r) => r.email === revEmail);

  const navGroups: {
    group: string;
    items: { id: AdminTab; label: string; count: number; icon: React.ComponentType<{ className?: string }> }[];
  }[] = [
    {
      group: 'Queues & Approvals',
      items: [
        {
          id: 'releases',
          label: 'Release Queue',
          count: submittedReleases.length + approvedReleases.length,
          icon: Disc
        },
        {
          id: 'users',
          label: 'Members & Access',
          count: pendingUsers.length,
          icon: Users
        },
        {
          id: 'oac',
          label: 'OAC Requests',
          count: pendingOacs.length,
          icon: Award
        },
        {
          id: 'queries',
          label: 'Support Desk',
          count: pendingQueries.length,
          icon: HelpCircle
        }
      ]
    },
    {
      group: 'Finance & Alerts',
      items: [
        {
          id: 'payouts',
          label: 'Payout Ledger',
          count: pendingPayouts.length,
          icon: Landmark
        },
        {
          id: 'revenue',
          label: 'Post Royalties',
          count: 0,
          icon: DollarSign
        },
        {
          id: 'notifications',
          label: 'Broadcasts',
          count: notifications.length,
          icon: Bell
        }
      ]
    },
    {
      group: 'Catalog & Rights',
      items: [
        {
          id: 'legal',
          label: 'C & P Line Tags',
          count: 0,
          icon: FileText
        },
        {
          id: 'labels',
          label: 'Imprint Labels',
          count: labels.length,
          icon: Tags
        },
        {
          id: 'artists',
          label: 'Artists Directory',
          count: artists.length,
          icon: Layers
        }
      ]
    }
  ];

  const allNavItems = navGroups.flatMap((g) => g.items);

  const renderReleaseCard = (rel: Release, isApprovedStage: boolean) => {
    const specialNote =
      rel.specialRequest || (rel as any).special_request || (rel as any).special_instructions;

    return (
      <div
        key={rel.id}
        className={`bg-black/70 rounded-2xl border overflow-hidden ${
          isApprovedStage ? 'border-blue-500/30' : 'border-white/10'
        }`}
      >
        <div className="grid grid-cols-1 xl:grid-cols-12">
          {/* Left 8 Cols: Cover, Metadata & Tracks */}
          <div className="xl:col-span-8 p-5 space-y-4 border-b xl:border-b-0 xl:border-r border-white/10">
            <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4">
              <div className="flex items-start gap-3.5 min-w-0">
                <img
                  src={
                    rel.coverArtSignedUrl ||
                    rel.coverArtUrl ||
                    'https://images.unsplash.com/photo-1511671782779-c97d3d27a1d4?q=80&w=200&auto=format&fit=crop'
                  }
                  alt={rel.albumName}
                  className="w-16 h-16 rounded-xl object-cover border border-white/10 shrink-0"
                  referrerPolicy="no-referrer"
                />
                <div className="min-w-0">
                  <div className="flex items-center gap-2 flex-wrap">
                    <span className="text-[10px] bg-[#6366F1]/15 text-[#818CF8] font-black px-2 py-0.5 rounded uppercase tracking-wider">
                      {rel.type}
                    </span>
                    <span
                      className={`text-[10px] font-black px-2 py-0.5 rounded uppercase tracking-wider border ${
                        isApprovedStage
                          ? 'bg-blue-950/60 text-blue-300 border-blue-500/30'
                          : 'bg-amber-950/60 text-amber-300 border-amber-500/30'
                      }`}
                    >
                      {isApprovedStage ? 'Stage 2 · Pre-Approved' : 'Stage 1 · Audit'}
                    </span>
                    <span className="text-[10px] text-gray-500 font-mono">
                      {new Date(rel.submittedAt).toLocaleDateString()}
                    </span>
                  </div>

                  <div className="flex items-center gap-1.5 mt-1.5">
                    <h4 className="text-base font-black text-white uppercase tracking-tight truncate">
                      {rel.albumName}
                    </h4>
                    <button
                      type="button"
                      onClick={() => handleCopy(rel.albumName, 'Album Name')}
                      className="p-1 hover:text-[#6366F1] text-gray-500 transition cursor-pointer shrink-0"
                      title="Copy Album Name"
                    >
                      <Copy className="w-3.5 h-3.5" />
                    </button>
                  </div>

                  <p className="text-xs text-gray-400 mt-0.5">
                    <span className="text-white font-semibold">{rel.mainArtistName}</span>
                    <button
                      type="button"
                      onClick={() => handleCopy(rel.mainArtistName, 'Artist Name')}
                      className="inline-flex ml-1 p-0.5 hover:text-[#6366F1] text-gray-500 transition cursor-pointer align-middle"
                      title="Copy Artist Name"
                    >
                      <Copy className="w-3 h-3" />
                    </button>
                    {rel.featureArtists && rel.featureArtists.length > 0 && (
                      <span> · feat. {rel.featureArtists.join(', ')}</span>
                    )}
                    {rel.otherArtists && rel.otherArtists.length > 0 && (
                      <span> · {rel.otherArtists.join(', ')}</span>
                    )}
                  </p>
                </div>
              </div>

              <div className="text-left sm:text-right text-[11px] text-gray-400 font-mono tabular-nums space-y-0.5 shrink-0">
                <div className="text-gray-200 font-bold">Release: {rel.releaseDate}</div>
                <div>
                  {rel.genre || 'Electronic'} {rel.subGenre ? `· ${rel.subGenre}` : ''}
                </div>
                <div>{rel.contentType} Compliance</div>
                {rel.labelName && <div className="text-amber-400 font-bold">{rel.labelName}</div>}
              </div>
            </div>

            {/* Tracklist table */}
            <div className="bg-white/[0.03] rounded-xl border border-white/10 overflow-x-auto scrollbar-hide">
              <table className="w-full text-left text-[11px] text-gray-300 min-w-[540px]">
                <thead>
                  <tr className="border-b border-white/10 text-gray-500 uppercase text-[9px] font-black tracking-wider bg-black/40">
                    <th className="py-2 px-3"># Track</th>
                    <th className="py-2 px-3">Credits</th>
                    <th className="py-2 px-3">ISRC</th>
                    <th className="py-2 px-3 text-center">Explicit</th>
                    <th className="py-2 px-3 text-right">Audio Asset</th>
                  </tr>
                </thead>
                <tbody>
                  {rel.tracks.map((track, i) => (
                    <tr key={track.id} className="border-b border-white/5 last:border-b-0">
                      <td className="py-2 px-3 font-bold text-gray-200">
                        <div className="flex items-center gap-1.5">
                          <span className="font-mono text-gray-500">{i + 1}.</span>
                          <span className="truncate max-w-[160px]">{track.trackName}</span>
                          <button
                            type="button"
                            onClick={() => handleCopy(track.trackName, 'Track Name')}
                            className="p-0.5 hover:text-[#6366F1] text-gray-500 transition cursor-pointer shrink-0"
                          >
                            <Copy className="w-2.5 h-2.5" />
                          </button>
                        </div>
                        <div className="text-[10px] text-gray-500 font-normal">
                          {track.mainArtistName}
                          {track.featureArtists && track.featureArtists.length > 0 && ` (feat. ${track.featureArtists.join(', ')})`}
                        </div>
                      </td>
                      <td className="py-2 px-3 text-gray-400">
                        {track.producer || 'N/A'} / {track.composer || 'N/A'}
                      </td>
                      <td className="py-2 px-3 font-mono text-gray-400 tabular-nums">
                        <div className="flex items-center gap-1">
                          <span>{track.isrc || 'Auto'}</span>
                          {track.isrc && (
                            <button
                              type="button"
                              onClick={() => handleCopy(track.isrc!, 'ISRC')}
                              className="p-0.5 hover:text-[#6366F1] text-gray-500 transition cursor-pointer"
                            >
                              <Copy className="w-2.5 h-2.5" />
                            </button>
                          )}
                        </div>
                      </td>
                      <td className="py-2 px-3 text-center">
                        {track.explicitContent || (track as any).explicit_content ? (
                          <span className="px-1.5 py-0.5 text-[9px] bg-red-950 text-red-400 border border-red-500/20 font-bold rounded">
                            EXPLICIT
                          </span>
                        ) : (
                          <span className="px-1.5 py-0.5 text-[9px] bg-emerald-950/60 text-emerald-400 border border-emerald-500/20 font-bold rounded">
                            CLEAN
                          </span>
                        )}
                      </td>
                      <td className="py-2 px-3 text-right">
                        {track.audioFileName ? (
                          <button
                            type="button"
                            onClick={() => onDownloadFile(track.audioFileName!)}
                            className="px-2.5 py-1 bg-white/5 hover:bg-blue-600/20 text-[10px] text-blue-300 border border-blue-500/30 rounded-lg font-bold cursor-pointer transition uppercase whitespace-nowrap shrink-0"
                          >
                            Get WAV
                          </button>
                        ) : (
                          <span className="text-[10px] text-gray-600">Missing</span>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            {specialNote && (
              <div className="p-3 bg-white/[0.03] rounded-xl border border-[#6366F1]/20 text-xs">
                <span className="text-[#818CF8] font-bold uppercase text-[9px] block tracking-wider">
                  Editorial Pitch Note
                </span>
                <p className="text-gray-300 italic mt-0.5">"{specialNote}"</p>
              </div>
            )}
          </div>

          {/* Right 4 Cols: Reviewer Action Dock */}
          <div className="xl:col-span-4 p-5 bg-white/[0.02] flex flex-col justify-between gap-4">
            <div className="space-y-2.5 text-left">
              <div className="flex items-center justify-between gap-2">
                <span className="text-[10px] font-black uppercase tracking-widest text-gray-400">
                  Reviewer Decision Dock
                </span>
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => rel.coverArtUrl && onDownloadFile(rel.coverArtUrl)}
                    className="px-2 py-1 bg-white/5 hover:bg-white/10 text-[10px] text-blue-300 border border-white/10 rounded-lg font-bold cursor-pointer transition whitespace-nowrap shrink-0"
                    title="Download Cover Artwork"
                  >
                    Cover PNG
                  </button>
                  <button
                    type="button"
                    onClick={() => setInspectRelease(rel)}
                    className="px-2.5 py-1 bg-white/5 hover:bg-white/10 text-[10px] text-gray-200 hover:text-[#818CF8] border border-white/10 rounded-lg font-bold flex items-center gap-1 cursor-pointer transition whitespace-nowrap shrink-0"
                    id={`btn_inspect_release_card_${rel.id}`}
                  >
                    <Eye className="w-3 h-3" /> Full Specs
                  </button>
                </div>
              </div>

              <textarea
                rows={3}
                placeholder="Audit note / rejection feedback (required when rejecting)..."
                className="w-full bg-black border border-white/10 rounded-xl p-2.5 text-xs text-white outline-none focus:border-[#6366F1] resize-none"
                value={releaseFeedbackMap[rel.id] || ''}
                onChange={(e) => {
                  const v = e.target.value;
                  setReleaseFeedbackMap((prev) => ({ ...prev, [rel.id]: v }));
                }}
              />
            </div>

            <div className="space-y-2">
              <button
                type="button"
                onClick={() => onUpdateReleaseStatus(rel.id, 'Live', releaseFeedbackMap[rel.id])}
                className="w-full py-2.5 px-4 bg-[#6366F1] text-black hover:bg-indigo-400 font-black rounded-xl text-xs uppercase tracking-tight flex items-center justify-center gap-1.5 cursor-pointer transition whitespace-nowrap shrink-0"
                id={`btn_approve_release_live_${rel.id}`}
              >
                <UserCheck className="w-4 h-4" /> Ship Live to DSPs
              </button>

              <div className="grid grid-cols-2 gap-2">
                {!isApprovedStage && (
                  <button
                    type="button"
                    onClick={() => onUpdateReleaseStatus(rel.id, 'Approved', releaseFeedbackMap[rel.id])}
                    className="py-2 px-3 bg-blue-600/20 hover:bg-blue-600 text-blue-300 hover:text-white border border-blue-500/30 font-bold rounded-xl text-[11px] uppercase tracking-tight flex items-center justify-center gap-1 cursor-pointer transition whitespace-nowrap shrink-0"
                    id={`btn_approve_release_app_${rel.id}`}
                  >
                    <Check className="w-3.5 h-3.5" /> Pre-Approve
                  </button>
                )}

                <button
                  type="button"
                  onClick={() => {
                    if (!releaseFeedbackMap[rel.id]?.trim()) {
                      showToast('Enter audit comments before rejecting a release.', 'error');
                      return;
                    }
                    onUpdateReleaseStatus(rel.id, 'Rejected', releaseFeedbackMap[rel.id]);
                  }}
                  className={`py-2 px-3 bg-red-950/70 hover:bg-red-900 text-red-300 border border-red-500/25 font-bold rounded-xl text-[11px] uppercase tracking-tight flex items-center justify-center gap-1 cursor-pointer transition whitespace-nowrap shrink-0 ${
                    isApprovedStage ? 'col-span-2' : ''
                  }`}
                  id={`btn_reject_release_${rel.id}`}
                >
                  <X className="w-3.5 h-3.5" /> Reject Release
                </button>
              </div>
            </div>
          </div>
        </div>
      </div>
    );
  };

  return (
    <div className="space-y-5" id="admin_panel_root">
      {/* Compact Command Header */}
      <div
        className="px-5 py-4 bg-white/5 rounded-2xl border border-white/10 flex flex-col lg:flex-row lg:items-center justify-between gap-4"
        id="admin_header_card"
      >
        <div className="space-y-1.5 text-left min-w-0">
          <div className="flex items-center gap-2.5 flex-wrap">
            <ShieldCheck className="w-5 h-5 text-[#6366F1] shrink-0" />
            <h2 className="text-lg font-black text-white uppercase tracking-tight">
              System Administration Suite
            </h2>
            <span className="text-[10px] font-black uppercase tracking-wider text-[#818CF8] bg-[#6366F1]/10 border border-[#6366F1]/25 px-2 py-0.5 rounded-md">
              Master Admin
            </span>
          </div>

          <div className="flex items-center gap-2.5 flex-wrap text-[11px] text-gray-400 font-mono tabular-nums">
            <span>{releases.length} Releases</span>
            <span>·</span>
            <span>{users.length} Users</span>
            <span>·</span>
            <span>{artists.length} Artists</span>
            <span>·</span>
            <span>{payoutRequests.length} Payouts</span>
            {lastSyncTime && (
              <>
                <span>·</span>
                <span className="text-gray-500">Synced {lastSyncTime}</span>
              </>
            )}
          </div>
        </div>

        {/* Urgent Queue Quick-Jump Buttons + Sync Control */}
        <div className="flex items-center gap-2 flex-wrap justify-start lg:justify-end">
          {submittedReleases.length + approvedReleases.length > 0 && (
            <button
              type="button"
              onClick={() => setActiveTab('releases')}
              className="px-3 py-1.5 bg-amber-500/10 hover:bg-amber-500/20 text-amber-300 border border-amber-500/30 rounded-xl text-[11px] font-bold flex items-center gap-1.5 cursor-pointer transition whitespace-nowrap shrink-0 tabular-nums"
            >
              <Disc className="w-3.5 h-3.5" />
              <span>{submittedReleases.length + approvedReleases.length} Releases Pending</span>
            </button>
          )}
          {pendingPayouts.length > 0 && (
            <button
              type="button"
              onClick={() => setActiveTab('payouts')}
              className="px-3 py-1.5 bg-[#6366F1]/15 hover:bg-[#6366F1]/25 text-[#818CF8] border border-[#6366F1]/30 rounded-xl text-[11px] font-bold flex items-center gap-1.5 cursor-pointer transition whitespace-nowrap shrink-0 tabular-nums"
            >
              <Landmark className="w-3.5 h-3.5" />
              <span>{pendingPayouts.length} Payouts</span>
            </button>
          )}
          {pendingQueries.length > 0 && (
            <button
              type="button"
              onClick={() => setActiveTab('queries')}
              className="px-3 py-1.5 bg-white/5 hover:bg-white/10 text-gray-200 border border-white/15 rounded-xl text-[11px] font-bold flex items-center gap-1.5 cursor-pointer transition whitespace-nowrap shrink-0 tabular-nums"
            >
              <HelpCircle className="w-3.5 h-3.5" />
              <span>{pendingQueries.length} Tickets</span>
            </button>
          )}

          {onRefreshData && (
            <button
              type="button"
              onClick={() => onRefreshData()}
              disabled={isSyncing}
              className={`px-3.5 py-1.5 bg-[#6366F1] hover:bg-indigo-400 text-black font-black rounded-xl text-[11px] uppercase tracking-tight flex items-center gap-1.5 transition cursor-pointer whitespace-nowrap shrink-0 ${
                isSyncing ? 'opacity-60 cursor-not-allowed' : ''
              }`}
              id="btn_refresh_supabase"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${isSyncing ? 'animate-spin' : ''}`} />
              <span>{isSyncing ? 'Syncing...' : 'Sync Database'}</span>
            </button>
          )}
        </div>
      </div>

      {/* Inline Toast Feedback */}
      {panelToast && (
        <div
          className={`px-4 py-2.5 rounded-xl border text-xs font-bold flex items-center justify-between gap-2 ${
            panelToast.type === 'error'
              ? 'bg-red-950/60 border-red-500/30 text-red-300'
              : 'bg-[#6366F1]/15 border-[#6366F1]/30 text-[#818CF8]'
          }`}
        >
          <span>{panelToast.text}</span>
          <button type="button" onClick={() => setPanelToast(null)} className="cursor-pointer opacity-70 hover:opacity-100">
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      )}

      {/* Database Warning Banner */}
      {Object.keys(dbErrors).length > 0 && (
        <div className="p-4 bg-amber-950/40 border border-amber-500/30 rounded-2xl text-xs text-amber-200 space-y-1" id="supabase_error_banner">
          <div className="flex items-center gap-2 font-bold text-amber-400">
            <AlertCircle className="w-4 h-4 shrink-0" />
            <span>Database Table Notice: Some tables returned restricted access or missing schema</span>
          </div>
          <div className="text-[11px] text-amber-300/80 pl-6 space-y-0.5">
            {Object.entries(dbErrors).map(([tbl, msg]) => (
              <div key={tbl}>
                <span className="font-mono font-bold uppercase">{tbl}:</span> {msg}
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Mobile Horizontal Quick-Switcher */}
      <div className="flex lg:hidden gap-1.5 overflow-x-auto pb-1 scrollbar-hide" id="admin_tabs_mobile">
        {allNavItems.map((tab) => {
          const Icon = tab.icon;
          const isActive = activeTab === tab.id;
          return (
            <button
              type="button"
              key={tab.id}
              onClick={() => setActiveTab(tab.id)}
              className={`py-2 px-3 text-[11px] font-bold uppercase flex items-center gap-1.5 rounded-xl cursor-pointer transition whitespace-nowrap shrink-0 ${
                isActive
                  ? 'bg-[#6366F1] text-black'
                  : 'bg-white/5 text-gray-400 border border-white/10 hover:text-white'
              }`}
            >
              <Icon className="w-3.5 h-3.5" />
              <span>{tab.label}</span>
              {tab.count > 0 && (
                <span
                  className={`px-1.5 py-0.5 rounded text-[9px] font-black font-mono tabular-nums ${
                    isActive ? 'bg-black text-[#818CF8]' : 'bg-[#6366F1]/20 text-[#818CF8]'
                  }`}
                >
                  {tab.count}
                </span>
              )}
            </button>
          );
        })}
      </div>

      {/* Main 2-Column Command Workspace: Vertical Left Navigation Rail + Right Active Workspace */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
        {/* Left Vertical Navigation Rail */}
        <aside
          className="hidden lg:block lg:col-span-3 bg-white/5 border border-white/10 rounded-2xl p-3 space-y-5 sticky top-4"
          id="admin_tabs_row"
        >
          {navGroups.map((group) => (
            <div key={group.group} className="space-y-1 text-left">
              <div className="px-2.5 py-1 text-[9px] font-black uppercase tracking-widest text-gray-500">
                {group.group}
              </div>
              <div className="space-y-1">
                {group.items.map((tab) => {
                  const Icon = tab.icon;
                  const isActive = activeTab === tab.id;
                  return (
                    <button
                      type="button"
                      key={tab.id}
                      onClick={() => setActiveTab(tab.id)}
                      className={`w-full py-2.5 px-3 text-xs font-bold tracking-tight flex items-center justify-between gap-2 rounded-xl cursor-pointer transition ${
                        isActive
                          ? 'bg-[#6366F1] text-black font-black'
                          : 'text-gray-400 hover:text-white hover:bg-white/5'
                      }`}
                      id={`admin_tab_trigger_${tab.id}`}
                    >
                      <span className="flex items-center gap-2.5 min-w-0">
                        <Icon className="w-4 h-4 shrink-0" />
                        <span className="truncate">{tab.label}</span>
                      </span>
                      {tab.count > 0 && (
                        <span
                          className={`px-1.5 py-0.5 rounded text-[10px] font-black font-mono tabular-nums shrink-0 ${
                            isActive ? 'bg-black text-[#818CF8]' : 'bg-[#6366F1]/15 text-[#818CF8]'
                          }`}
                        >
                          {tab.count}
                        </span>
                      )}
                    </button>
                  );
                })}
              </div>
            </div>
          ))}
        </aside>

        {/* Right Active Workspace Canvas */}
        <div className="lg:col-span-9 space-y-5 min-w-0" id="admin_tab_content">
          {/* 1. RELEASE INGESTION QUEUE */}
          {activeTab === 'releases' && (
            <div className="space-y-4" id="admin_releases_section">
              {/* Top Stage Switcher Toolbar */}
              <div className="p-4 bg-white/5 rounded-2xl border border-white/10 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div className="text-left">
                  <h3 className="text-sm font-black uppercase tracking-widest text-[#818CF8]">
                    Release Ingestion Queue
                  </h3>
                  <p className="text-[11px] text-gray-400 mt-0.5">
                    Review audio masters, metadata, and ship approved releases directly to DSPs.
                  </p>
                </div>

                <div className="flex items-center gap-1.5 bg-black/60 p-1 rounded-xl border border-white/10 overflow-x-auto scrollbar-hide">
                  {[
                    {
                      id: 'all_pending' as const,
                      label: `Active Queue (${submittedReleases.length + approvedReleases.length})`
                    },
                    { id: 'stage1' as const, label: `Stage 1 Audit (${submittedReleases.length})` },
                    { id: 'stage2' as const, label: `Stage 2 Ready (${approvedReleases.length})` },
                    { id: 'rejected' as const, label: `Rejected (${rejectedReleases.length})` },
                    { id: 'archive' as const, label: `Audit Log (${processedReleases.length})` }
                  ].map((f) => (
                    <button
                      type="button"
                      key={f.id}
                      onClick={() => setReleaseStageFilter(f.id)}
                      className={`px-3 py-1.5 rounded-lg text-[11px] font-bold transition cursor-pointer whitespace-nowrap shrink-0 tabular-nums ${
                        releaseStageFilter === f.id
                          ? 'bg-[#6366F1] text-black font-black'
                          : 'text-gray-400 hover:text-white'
                      }`}
                    >
                      {f.label}
                    </button>
                  ))}
                </div>
              </div>

              {/* Stage 1 & Stage 2 Cards */}
              {(releaseStageFilter === 'all_pending' || releaseStageFilter === 'stage1') && (
                <div className="space-y-3">
                  {submittedReleases.length === 0 ? (
                    <div className="py-10 text-center bg-white/5 rounded-2xl border border-white/10 text-xs text-gray-500">
                      No submissions awaiting Stage 1 metadata audit.
                    </div>
                  ) : (
                    submittedReleases.map((rel) => renderReleaseCard(rel, false))
                  )}
                </div>
              )}

              {(releaseStageFilter === 'all_pending' || releaseStageFilter === 'stage2') && (
                <div className="space-y-3">
                  {approvedReleases.length === 0 ? (
                    releaseStageFilter === 'stage2' && (
                      <div className="py-10 text-center bg-white/5 rounded-2xl border border-white/10 text-xs text-gray-500">
                        No pre-approved releases awaiting DSP delivery.
                      </div>
                    )
                  ) : (
                    approvedReleases.map((rel) => renderReleaseCard(rel, true))
                  )}
                </div>
              )}

              {(releaseStageFilter === 'rejected' || releaseStageFilter === 'archive') && (() => {
                const listToRender = releaseStageFilter === 'rejected' ? rejectedReleases : processedReleases;
                return (
                  <div className="bg-white/5 p-5 rounded-2xl border border-white/10 space-y-3">
                    {listToRender.length === 0 ? (
                      <p className="text-xs text-gray-500 py-8 text-center">
                        {releaseStageFilter === 'rejected'
                          ? 'No rejected tracks or releases found.'
                          : 'No processed audit entries yet.'}
                      </p>
                    ) : (
                      listToRender.map((rel) => (
                        <div
                          key={rel.id}
                          className="p-3.5 bg-black/70 rounded-xl border border-white/10 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs text-left"
                        >
                          <div className="min-w-0">
                            <span className="font-bold text-white block truncate">
                              {rel.albumName} — {rel.mainArtistName}
                            </span>
                            <span className="text-[10px] text-gray-500 font-mono">
                              Submitted {new Date(rel.submittedAt).toLocaleDateString()} · Release {rel.releaseDate} · {rel.tracks?.length || 1} track{(rel.tracks?.length || 1) > 1 ? 's' : ''}
                            </span>
                            {rel.feedback && (
                              <p className="text-[11px] text-[#818CF8] mt-1 font-mono">"{rel.feedback}"</p>
                            )}
                          </div>

                          <div className="flex items-center gap-2 shrink-0 flex-wrap">
                            <span
                              className={`px-2 py-0.5 rounded text-[9px] font-black uppercase ${
                                rel.status === 'Live'
                                  ? 'bg-indigo-900/30 text-[#818CF8] border border-[#6366F1]/30'
                                  : 'bg-red-950 text-red-400 border border-red-500/20'
                              }`}
                            >
                              {rel.status}
                            </span>
                            <button
                              type="button"
                              onClick={() => setInspectRelease(rel)}
                              className="px-3 py-1.5 bg-white/5 hover:bg-white/10 text-gray-300 hover:text-white border border-white/10 rounded-lg text-[10px] font-bold cursor-pointer transition flex items-center gap-1 whitespace-nowrap shrink-0"
                              id={`btn_inspect_audit_${rel.id}`}
                            >
                              <Eye className="w-3 h-3" /> Specs
                            </button>

                            {rel.status === 'Rejected' && onDeleteRelease && (
                              confirmDeleteReleaseId === rel.id ? (
                                <div className="flex items-center gap-1.5">
                                  <button
                                    type="button"
                                    disabled={deletingReleaseId === rel.id}
                                    onClick={() => handleConfirmDeleteRejected(rel)}
                                    className="px-2.5 py-1.5 bg-red-600 hover:bg-red-500 disabled:opacity-60 text-white rounded-lg text-[10px] font-black uppercase cursor-pointer transition whitespace-nowrap shrink-0"
                                    id={`btn_confirm_delete_rejected_${rel.id}`}
                                  >
                                    {deletingReleaseId === rel.id ? 'Deleting...' : 'Confirm Delete'}
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() => setConfirmDeleteReleaseId(null)}
                                    className="px-2.5 py-1.5 bg-white/10 hover:bg-white/15 text-gray-300 rounded-lg text-[10px] font-bold cursor-pointer transition whitespace-nowrap shrink-0"
                                  >
                                    Cancel
                                  </button>
                                </div>
                              ) : (
                                <button
                                  type="button"
                                  onClick={() => setConfirmDeleteReleaseId(rel.id)}
                                  className="px-3 py-1.5 bg-red-950/70 hover:bg-red-900 text-red-300 border border-red-500/30 rounded-lg text-[10px] font-bold cursor-pointer transition flex items-center gap-1 whitespace-nowrap shrink-0"
                                  id={`btn_delete_rejected_${rel.id}`}
                                  title="Delete rejected track from storage and database"
                                >
                                  <Trash2 className="w-3 h-3" /> Delete
                                </button>
                              )
                            )}
                          </div>
                        </div>
                      ))
                    )}
                  </div>
                );
              })()}
            </div>
          )}

          {/* 2. MEMBERS, ACCESS APPROVALS & PROVISIONING */}
          {activeTab === 'users' && (
            <div className="grid grid-cols-1 xl:grid-cols-12 gap-5 items-start" id="admin_members_section">
              {/* Left 8 Cols: Pending Approvals + Active Lifecycles & Passwords */}
              <div className="xl:col-span-8 space-y-5 min-w-0">
                {pendingUsers.length > 0 && (
                  <div className="bg-white/5 p-5 rounded-2xl border border-amber-500/30 space-y-3 text-left">
                    <div className="flex items-center justify-between gap-2 pb-2 border-b border-white/10">
                      <h3 className="text-xs font-black uppercase tracking-widest text-amber-400">
                        Pending Account Approvals ({pendingUsers.length})
                      </h3>
                    </div>
                    <div className="space-y-2.5">
                      {pendingUsers.map((u) => (
                        <div
                          key={u.email}
                          className="p-3.5 bg-black/70 rounded-xl border border-white/10 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                        >
                          <div className="min-w-0">
                            <span className="text-xs font-bold text-white block truncate">{u.artistName}</span>
                            <span className="text-[11px] text-gray-400 font-mono block truncate">
                              {u.email} · {u.plan}
                            </span>
                          </div>
                          <div className="flex items-center gap-2 shrink-0">
                            <button
                              type="button"
                              onClick={() => onApproveUser(u.email)}
                              className="px-3 py-1.5 bg-[#6366F1] hover:bg-indigo-400 text-black font-black rounded-lg text-[10px] uppercase cursor-pointer transition whitespace-nowrap shrink-0"
                            >
                              Approve
                            </button>
                            <button
                              type="button"
                              onClick={() => onRejectUser(u.email)}
                              className="px-3 py-1.5 bg-red-950/80 hover:bg-red-900 text-red-300 border border-red-500/30 font-bold rounded-lg text-[10px] uppercase cursor-pointer transition whitespace-nowrap shrink-0"
                            >
                              Decline
                            </button>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                <div className="bg-white/5 p-5 rounded-2xl border border-white/10 text-left space-y-4" id="member_lifecycles_section">
                  <div className="flex flex-col md:flex-row md:items-center justify-between gap-3 pb-3.5 border-b border-white/10">
                    <div className="min-w-0">
                      <h3 className="text-sm font-black uppercase tracking-widest text-[#818CF8] flex items-center gap-2">
                        <Calendar className="w-4 h-4 shrink-0" />
                        <span>Member Directory & Lifecycles</span>
                        <span className="px-2 py-0.5 rounded-md bg-[#6366F1]/15 border border-[#6366F1]/30 text-[10px] font-mono text-[#818CF8]">
                          {activeUsers.length}
                        </span>
                      </h3>
                      <p className="text-[11px] text-gray-400 mt-1">
                        Adjust registration dates, subscription expiry, passwords, or inspect member dashboards.
                      </p>
                    </div>
                    <div className="relative w-full md:w-60 shrink-0">
                      <Search className="w-3.5 h-3.5 absolute left-3 top-1/2 -translate-y-1/2 text-gray-500" />
                      <input
                        type="text"
                        placeholder="Filter by artist or email..."
                        value={memberSearchQuery}
                        onChange={(e) => setMemberSearchQuery(e.target.value)}
                        className="w-full bg-black/80 border border-white/10 rounded-xl py-2 pl-8 pr-3 text-xs text-white placeholder:text-gray-600 focus:outline-none focus:border-[#6366F1] transition"
                      />
                    </div>
                  </div>

                  <div className="space-y-3 max-h-[720px] overflow-y-auto pr-1">
                    {activeUsers
                      .filter(
                        (u) =>
                          !memberSearchQuery ||
                          u.artistName.toLowerCase().includes(memberSearchQuery.toLowerCase()) ||
                          u.email.toLowerCase().includes(memberSearchQuery.toLowerCase())
                      )
                      .map((user, idx) => {
                        const isEditingDates = editingLifecycleEmail === user.email;
                        const isEditingPwd = editingPasswordUserEmail === user.email;
                        const regDateFormatted = user.registeredAt
                          ? new Date(user.registeredAt).toISOString().split('T')[0]
                          : '';
                        const endDateFormatted = user.planEndDate
                          ? new Date(user.planEndDate).toISOString().split('T')[0]
                          : '';

                        return (
                          <div
                            key={`lifecycle-${user.email}-${idx}`}
                            className="p-4 bg-[#070b16]/90 hover:border-[#6366F1]/35 rounded-2xl border border-white/10 space-y-3 transition-colors"
                            id={`lifecycle_card_${user.email}`}
                          >
                            {/* Top Identity + Primary Access / Delete Row */}
                            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                              <div className="flex items-center gap-3 min-w-0">
                                <div className="w-9 h-9 rounded-xl bg-[#6366F1]/15 border border-[#6366F1]/25 flex items-center justify-center text-[#818CF8] font-black text-xs shrink-0">
                                  {user.artistName.charAt(0).toUpperCase()}
                                </div>
                                <div className="min-w-0">
                                  <div className="flex items-center gap-2">
                                    <span className="font-bold text-white text-xs sm:text-sm truncate">{user.artistName}</span>
                                    <span className="px-2 py-0.5 bg-[#6366F1]/15 border border-[#6366F1]/30 text-[#818CF8] rounded-md text-[9px] font-black uppercase tracking-wider shrink-0">
                                      {user.plan}
                                    </span>
                                  </div>
                                  <span className="text-[11px] text-gray-400 block font-mono mt-0.5 truncate">
                                    {user.email}
                                  </span>
                                </div>
                              </div>

                              <div className="flex items-center gap-2 shrink-0 self-end sm:self-center">
                                <button
                                  type="button"
                                  onClick={() => onImpersonateUser(user)}
                                  className="px-3 py-1.5 bg-white text-black hover:bg-[#6366F1] font-black rounded-lg text-[10px] uppercase cursor-pointer transition flex items-center gap-1 whitespace-nowrap shrink-0"
                                >
                                  <ArrowUpRight className="w-3.5 h-3.5" /> Access
                                </button>
                                {(onDeleteUser || onRejectUser) && (
                                  confirmDeleteUserEmail === user.email ? (
                                    <div className="flex items-center gap-1.5">
                                      <button
                                        type="button"
                                        disabled={deletingUserEmail === user.email}
                                        onClick={() => handleConfirmDeleteUser(user)}
                                        className="px-2.5 py-1.5 bg-red-600 hover:bg-red-500 disabled:opacity-60 text-white font-black rounded-lg text-[10px] uppercase cursor-pointer transition whitespace-nowrap shrink-0"
                                        id={`btn_confirm_delete_user_${user.email}`}
                                      >
                                        {deletingUserEmail === user.email ? 'Deleting...' : 'Confirm'}
                                      </button>
                                      <button
                                        type="button"
                                        onClick={() => setConfirmDeleteUserEmail(null)}
                                        className="px-2.5 py-1.5 bg-white/10 hover:bg-white/15 text-gray-300 font-bold rounded-lg text-[10px] uppercase cursor-pointer transition whitespace-nowrap shrink-0"
                                      >
                                        Cancel
                                      </button>
                                    </div>
                                  ) : (
                                    <button
                                      type="button"
                                      onClick={() => setConfirmDeleteUserEmail(user.email)}
                                      className="px-2.5 py-1.5 bg-red-950/70 hover:bg-red-900 text-red-300 border border-red-500/30 font-bold rounded-lg text-[10px] uppercase cursor-pointer transition flex items-center gap-1 whitespace-nowrap shrink-0"
                                      id={`btn_delete_user_${user.email}`}
                                      title="Delete User & Data"
                                    >
                                      <Trash2 className="w-3 h-3" /> Delete
                                    </button>
                                  )
                                )}
                              </div>
                            </div>

                            {/* Bottom Lifecycle Dates & Quick Controls Bar */}
                            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pt-2.5 border-t border-white/10">
                              <div className="grid grid-cols-2 gap-4 sm:gap-6 text-[11px] font-mono tabular-nums">
                                <div>
                                  <span className="text-gray-500 block uppercase text-[9px] font-sans font-bold">
                                    Registered
                                  </span>
                                  <span className="text-gray-200">
                                    {user.registeredAt ? new Date(user.registeredAt).toLocaleDateString() : 'N/A'}
                                  </span>
                                </div>
                                <div>
                                  <span className="text-gray-500 block uppercase text-[9px] font-sans font-bold">
                                    Plan Expiration
                                  </span>
                                  <span className="text-[#818CF8] font-bold">
                                    {user.planEndDate ? new Date(user.planEndDate).toLocaleDateString() : 'Indefinite'}
                                  </span>
                                </div>
                              </div>

                              <div className="flex items-center gap-2 shrink-0">
                                <button
                                  type="button"
                                  onClick={() => {
                                    if (isEditingDates) {
                                      setEditingLifecycleEmail(null);
                                    } else {
                                      setEditingPasswordUserEmail(null);
                                      setEditingLifecycleEmail(user.email);
                                      setEditRegDateValue(regDateFormatted);
                                      setEditEndDateValue(endDateFormatted);
                                    }
                                  }}
                                  className={`px-3 py-1.5 border font-bold rounded-lg text-[10px] uppercase cursor-pointer transition flex items-center gap-1.5 whitespace-nowrap shrink-0 ${
                                    isEditingDates
                                      ? 'bg-[#6366F1]/20 border-[#6366F1]/40 text-[#818CF8]'
                                      : 'bg-white/5 hover:bg-white/10 border-white/10 text-gray-300'
                                  }`}
                                  id={`btn_edit_lifecycle_${user.email}`}
                                >
                                  <Calendar className="w-3 h-3" /> {isEditingDates ? 'Close Dates' : 'Edit Dates'}
                                </button>
                                <button
                                  type="button"
                                  onClick={() => {
                                    if (isEditingPwd) {
                                      setEditingPasswordUserEmail(null);
                                    } else {
                                      setEditingLifecycleEmail(null);
                                      setEditingPasswordUserEmail(user.email);
                                      setNewPasswordValue('');
                                    }
                                  }}
                                  className={`px-3 py-1.5 border font-bold rounded-lg text-[10px] uppercase cursor-pointer transition flex items-center gap-1.5 whitespace-nowrap shrink-0 ${
                                    isEditingPwd
                                      ? 'bg-[#6366F1]/20 border-[#6366F1]/40 text-[#818CF8]'
                                      : 'bg-white/5 hover:bg-white/10 border-white/10 text-gray-300'
                                  }`}
                                >
                                  <KeyRound className="w-3 h-3" /> {isEditingPwd ? 'Close' : 'Password'}
                                </button>
                              </div>
                            </div>

                            {lifecycleUpdateSuccessEmail === user.email && (
                              <div className="text-[11px] text-emerald-400 font-bold">
                                Lifecycle dates updated.
                              </div>
                            )}
                            {passwordChangeSuccessEmail === user.email && (
                              <div className="text-[11px] text-emerald-400 font-bold">
                                Password updated for {user.email}.
                              </div>
                            )}

                            {isEditingDates && (
                              <div
                                className="pt-3 border-t border-white/10 space-y-3"
                                id={`edit_lifecycle_form_${user.email}`}
                              >
                                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                                  <div className="space-y-1">
                                    <label className="block text-[9px] font-bold text-gray-500 uppercase tracking-widest">
                                      Registration Date
                                    </label>
                                    <input
                                      type="date"
                                      value={editRegDateValue}
                                      onChange={(e) => setEditRegDateValue(e.target.value)}
                                      className="w-full bg-zinc-900 border border-white/10 text-white rounded-lg p-1.5 text-xs focus:outline-none focus:border-[#6366F1]"
                                      id={`reg_date_input_${user.email}`}
                                    />
                                  </div>
                                  <div className="space-y-1">
                                    <label className="block text-[9px] font-bold text-gray-500 uppercase tracking-widest">
                                      Plan End Date (Blank = Perpetual)
                                    </label>
                                    <input
                                      type="date"
                                      value={editEndDateValue}
                                      onChange={(e) => setEditEndDateValue(e.target.value)}
                                      className="w-full bg-zinc-900 border border-white/10 text-white rounded-lg p-1.5 text-xs focus:outline-none focus:border-[#6366F1]"
                                      id={`end_date_input_${user.email}`}
                                    />
                                  </div>
                                </div>
                                <div className="flex justify-end">
                                  <button
                                    type="button"
                                    onClick={() => handleAdminUpdateLifecycle(user.email)}
                                    className="bg-[#6366F1] hover:bg-indigo-400 text-black font-black px-4 py-1.5 rounded-lg text-[10px] uppercase cursor-pointer"
                                    id={`btn_save_lifecycle_${user.email}`}
                                  >
                                    Save Dates
                                  </button>
                                </div>
                              </div>
                            )}

                            {isEditingPwd && (
                              <div className="pt-3 border-t border-white/10 flex gap-2 items-center">
                                <input
                                  type="password"
                                  value={newPasswordValue}
                                  onChange={(e) => setNewPasswordValue(e.target.value)}
                                  placeholder="New password (min 6 chars)..."
                                  className="flex-1 bg-zinc-900 border border-white/10 text-white rounded-lg px-3 py-1.5 text-xs focus:outline-none focus:border-[#6366F1]"
                                />
                                <button
                                  type="button"
                                  onClick={() => handleAdminChangePassword(user.email)}
                                  className="bg-[#6366F1] hover:bg-indigo-400 text-black font-black px-4 py-1.5 rounded-lg text-[10px] uppercase cursor-pointer whitespace-nowrap shrink-0"
                                >
                                  Update Password
                                </button>
                              </div>
                            )}
                          </div>
                        );
                      })}
                  </div>
                </div>
              </div>

              {/* Right 4 Cols: Provision Artist Side Panel */}
              <div className="xl:col-span-4 bg-white/5 p-5 rounded-2xl border border-white/10 space-y-4 text-left xl:sticky xl:top-4">
                <div>
                  <h3 className="text-sm font-black uppercase tracking-widest text-[#818CF8]">
                    Provision New Member
                  </h3>
                  <p className="text-[11px] text-gray-400 mt-0.5">
                    Create an auto-approved artist account with assigned distribution tier.
                  </p>
                </div>

                <form onSubmit={handleCreateUserSubmit} className="space-y-3.5">
                  <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-1 2xl:grid-cols-2 gap-3">
                    <div className="space-y-1">
                      <label className="block text-[9px] font-bold text-gray-500 uppercase tracking-widest">
                        Artist / Band Name
                      </label>
                      <input
                        type="text"
                        placeholder="e.g. Lunar Melody"
                        className="w-full bg-black border border-white/10 rounded-xl p-2.5 text-xs text-white outline-none focus:border-[#6366F1]"
                        value={createArtistName}
                        onChange={(e) => setCreateArtistName(e.target.value)}
                        id="admin_create_user_name"
                      />
                    </div>

                    <div className="space-y-1">
                      <label className="block text-[9px] font-bold text-gray-500 uppercase tracking-widest">
                        Distribution Tier
                      </label>
                      <select
                        className="w-full bg-black border border-white/10 rounded-xl p-2.5 text-xs text-white outline-none focus:border-[#6366F1]"
                        value={createPlan}
                        onChange={(e) => setCreatePlan(e.target.value as Plan)}
                        id="admin_create_user_plan"
                      >
                        <option value="Free">Free Tier</option>
                        <option value="Basic">Basic Tier</option>
                        <option value="Pro">Pro Tier</option>
                        <option value="Elite">Elite Tier</option>
                      </select>
                    </div>
                  </div>

                  <div className="space-y-1">
                    <label className="block text-[9px] font-bold text-gray-500 uppercase tracking-widest">
                      Email Address
                    </label>
                    <input
                      type="email"
                      placeholder="artist@domain.com"
                      className="w-full bg-black border border-white/10 rounded-xl p-2.5 text-xs text-white outline-none focus:border-[#6366F1]"
                      value={createEmail}
                      onChange={(e) => setCreateEmail(e.target.value)}
                      id="admin_create_user_email"
                    />
                  </div>

                  <div className="space-y-1">
                    <label className="block text-[9px] font-bold text-gray-500 uppercase tracking-widest">
                      Initial Password
                    </label>
                    <input
                      type="password"
                      placeholder="Minimum 6 characters"
                      className="w-full bg-black border border-white/10 rounded-xl p-2.5 text-xs text-white outline-none focus:border-[#6366F1]"
                      value={createPassword}
                      onChange={(e) => setCreatePassword(e.target.value)}
                      id="admin_create_user_password"
                    />
                  </div>

                  {createError && (
                    <div
                      className="p-2.5 text-[11px] text-red-400 bg-red-950/30 border border-red-500/20 rounded-xl font-mono"
                      id="admin_create_user_err"
                    >
                      {createError}
                    </div>
                  )}

                  {createSuccess && (
                    <div
                      className="p-2.5 text-[11px] text-emerald-400 bg-emerald-950/30 border border-emerald-500/20 rounded-xl font-mono"
                      id="admin_create_user_succ"
                    >
                      {createSuccess}
                    </div>
                  )}

                  <button
                    type="submit"
                    disabled={createLoading}
                    className="w-full py-2.5 px-4 bg-[#6366F1] hover:bg-indigo-400 disabled:bg-gray-800 disabled:text-gray-500 disabled:cursor-not-allowed text-black font-black rounded-xl text-xs uppercase tracking-wide cursor-pointer transition flex items-center justify-center gap-2"
                    id="admin_btn_create_user"
                  >
                    {createLoading ? 'Provisioning Account...' : 'Create & Approve Account'}
                  </button>
                </form>
              </div>
            </div>
          )}

          {/* 3. OAC VERIFICATIONS */}
          {activeTab === 'oac' && (
            <div className="bg-white/5 p-5 rounded-2xl border border-white/10 space-y-4 text-left" id="admin_oac_section">
              <div className="pb-3 border-b border-white/10">
                <h3 className="text-sm font-black uppercase tracking-widest text-[#818CF8]">
                  Official Artist Channel Verifications ({pendingOacs.length})
                </h3>
                <p className="text-[11px] text-gray-400 mt-0.5">
                  Review submitted Spotify Artist and YouTube Channel links before granting OAC status.
                </p>
              </div>

              {pendingOacs.length === 0 ? (
                <p className="text-xs text-gray-500 py-10 text-center bg-black/40 rounded-xl">
                  No OAC requests pending review.
                </p>
              ) : (
                <div className="space-y-3">
                  {pendingOacs.map((app) => (
                    <div
                      key={app.id}
                      className="p-4 bg-black/70 rounded-xl border border-white/10 flex flex-col lg:flex-row lg:items-center justify-between gap-4 text-xs"
                    >
                      <div className="flex-1 min-w-0 space-y-3">
                        <div className="flex items-center justify-between gap-2">
                          <div>
                            <span className="font-bold text-sm text-white block">{app.artistName}</span>
                            <span className="text-[11px] text-gray-400 font-mono block">
                              {app.fullName} · {app.email}
                            </span>
                          </div>
                          <span className="text-[10px] text-gray-500 font-mono">
                            {new Date(app.submittedAt).toLocaleDateString()}
                          </span>
                        </div>

                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 p-3 bg-white/[0.03] rounded-xl border border-white/10">
                          <div className="min-w-0">
                            <span className="text-[9px] uppercase font-bold text-gray-500 block tracking-wider mb-0.5">
                              Spotify Profile
                            </span>
                            <a
                              href={app.spotifyLink}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="text-blue-400 hover:underline truncate block text-[11px] font-mono"
                            >
                              {app.spotifyLink}
                            </a>
                          </div>
                          <div className="min-w-0">
                            <span className="text-[9px] uppercase font-bold text-gray-500 block tracking-wider mb-0.5">
                              YouTube Channel
                            </span>
                            <a
                              href={app.youtubeLink}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="text-red-400 hover:underline truncate block text-[11px] font-mono"
                            >
                              {app.youtubeLink}
                            </a>
                          </div>
                        </div>
                      </div>

                      {/* Vertical Right Decision Column */}
                      <div className="flex lg:flex-col gap-2 shrink-0 lg:w-44">
                        <button
                          type="button"
                          onClick={() => onUpdateOacStatus(app.id, 'Approved')}
                          className="flex-1 py-2 px-3 bg-[#6366F1] text-black hover:bg-indigo-400 font-black rounded-xl text-xs uppercase tracking-tight flex items-center justify-center gap-1 cursor-pointer transition whitespace-nowrap"
                          id={`btn_approve_oac_${app.id}`}
                        >
                          <Check className="w-3.5 h-3.5" /> Confirm OAC
                        </button>
                        <button
                          type="button"
                          onClick={() => onUpdateOacStatus(app.id, 'Rejected')}
                          className="flex-1 py-2 px-3 bg-red-950/70 hover:bg-red-900 text-red-300 border border-red-500/25 font-bold rounded-xl text-xs uppercase tracking-tight flex items-center justify-center gap-1 cursor-pointer transition whitespace-nowrap"
                        >
                          <X className="w-3.5 h-3.5" /> Deny Claim
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {/* 4. SUPPORT HELPDESK */}
          {activeTab === 'queries' && (
            <div className="bg-white/5 p-5 rounded-2xl border border-white/10 space-y-4 text-left" id="admin_queries_section">
              <div className="pb-3 border-b border-white/10">
                <h3 className="text-sm font-black uppercase tracking-widest text-[#818CF8]">
                  Active Support Inquiries ({pendingQueries.length})
                </h3>
                <p className="text-[11px] text-gray-400 mt-0.5">
                  Respond directly to open member tickets. Replies publish immediately to artist portals.
                </p>
              </div>

              {pendingQueries.length === 0 ? (
                <p className="text-xs text-gray-500 py-10 text-center bg-black/40 rounded-xl">
                  All support inquiries are resolved.
                </p>
              ) : (
                <div className="space-y-3">
                  {pendingQueries.map((q) => (
                    <div key={q.id} className="p-4 bg-black/70 rounded-xl border border-white/10 space-y-3 text-xs">
                      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-2 border-b border-white/10">
                        <div>
                          <span className="font-bold text-white text-sm">{q.artistName}</span>
                          <span className="text-[11px] text-gray-500 font-mono ml-2">{q.email}</span>
                        </div>
                        <span className="text-[10px] text-gray-400 font-mono">
                          {new Date(q.submittedAt).toLocaleString()}
                        </span>
                      </div>

                      <p className="text-gray-200 p-3 bg-white/[0.03] rounded-xl border border-white/10">
                        "{q.queryText}"
                      </p>

                      <div className="flex flex-col sm:flex-row gap-2.5 items-stretch">
                        <textarea
                          rows={2}
                          placeholder="Write reply to artist portal..."
                          className="flex-1 bg-black border border-white/10 rounded-xl p-2.5 text-xs text-white outline-none focus:border-[#6366F1] resize-none"
                          value={replyTextMap[q.id] || ''}
                          onChange={(e) => {
                            const v = e.target.value;
                            setReplyTextMap((prev) => ({ ...prev, [q.id]: v }));
                          }}
                        />
                        <button
                          type="button"
                          onClick={() => {
                            if (!replyTextMap[q.id]?.trim()) return;
                            onReplySupportQuery(q.id, replyTextMap[q.id].trim());
                          }}
                          className="px-4 py-2 bg-[#6366F1] text-black hover:bg-indigo-400 font-black rounded-xl text-xs uppercase tracking-tight flex items-center justify-center gap-1.5 cursor-pointer transition whitespace-nowrap shrink-0"
                          id={`btn_reply_query_${q.id}`}
                        >
                          <Send className="w-3.5 h-3.5" /> Dispatch Reply
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {/* 5. PAYOUT REQUESTS LEDGER */}
          {activeTab === 'payouts' && (
            <div className="bg-white/5 p-5 rounded-2xl border border-white/10 space-y-5 text-left" id="admin_payouts_tab_module">
              <div className="flex flex-col md:flex-row md:items-center justify-between gap-3 border-b border-white/10 pb-4">
                <div>
                  <h3 className="text-sm font-black uppercase tracking-widest text-[#818CF8] flex items-center gap-2">
                    <Landmark className="w-4 h-4" /> Payout & Withdrawal Ledger
                  </h3>
                  <p className="text-[11px] text-gray-400 mt-0.5">
                    Approve or decline withdrawal requests with optional remittance transaction remarks.
                  </p>
                </div>

                <div className="flex items-center gap-1 bg-black/60 p-1 rounded-xl border border-white/10">
                  {(['All', 'Pending', 'Approved', 'Rejected'] as const).map((status) => (
                    <button
                      type="button"
                      key={status}
                      onClick={() => setPayoutStatusFilter(status)}
                      className={`px-3 py-1 rounded-lg text-[11px] font-bold transition cursor-pointer ${
                        payoutStatusFilter === status
                          ? 'bg-[#6366F1] text-black font-black'
                          : 'text-gray-400 hover:text-white'
                      }`}
                    >
                      {status}
                    </button>
                  ))}
                </div>
              </div>

              {/* Overview Stats */}
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3" id="payout_admin_overview_stats">
                <div className="p-4 bg-black/70 border border-white/10 rounded-xl">
                  <span className="text-[10px] text-gray-400 uppercase font-bold tracking-wider block">
                    Pending Claims
                  </span>
                  <div className="text-sm font-bold text-amber-400 font-mono tabular-nums mt-1">
                    ₹
                    {payoutRequests
                      .filter((p) => p.status === 'Pending' && p.currency === 'INR')
                      .reduce((sum, p) => sum + p.amount, 0)
                      .toLocaleString('en-IN', { minimumFractionDigits: 1 })}
                    <span className="text-[11px] text-gray-400 pl-2">
                      / $
                      {payoutRequests
                        .filter((p) => p.status === 'Pending' && p.currency === 'USD')
                        .reduce((sum, p) => sum + p.amount, 0)
                        .toLocaleString('en-US', { minimumFractionDigits: 1 })}
                    </span>
                  </div>
                </div>
                <div className="p-4 bg-black/70 border border-white/10 rounded-xl">
                  <span className="text-[10px] text-gray-400 uppercase font-bold tracking-wider block">
                    Dispatched Settlements
                  </span>
                  <div className="text-sm font-bold text-[#818CF8] font-mono tabular-nums mt-1">
                    ₹
                    {payoutRequests
                      .filter((p) => p.status === 'Approved' && p.currency === 'INR')
                      .reduce((sum, p) => sum + p.amount, 0)
                      .toLocaleString('en-IN', { minimumFractionDigits: 1 })}
                    <span className="text-[11px] text-gray-400 pl-2">
                      / $
                      {payoutRequests
                        .filter((p) => p.status === 'Approved' && p.currency === 'USD')
                        .reduce((sum, p) => sum + p.amount, 0)
                        .toLocaleString('en-US', { minimumFractionDigits: 1 })}
                    </span>
                  </div>
                </div>
                <div className="p-4 bg-black/70 border border-white/10 rounded-xl">
                  <span className="text-[10px] text-gray-400 uppercase font-bold tracking-wider block">
                    Declined Settlements
                  </span>
                  <div className="text-sm font-bold text-rose-400 font-mono tabular-nums mt-1">
                    ₹
                    {payoutRequests
                      .filter((p) => p.status === 'Rejected' && p.currency === 'INR')
                      .reduce((sum, p) => sum + p.amount, 0)
                      .toLocaleString('en-IN', { minimumFractionDigits: 1 })}
                    <span className="text-[11px] text-gray-400 pl-2">
                      / $
                      {payoutRequests
                        .filter((p) => p.status === 'Rejected' && p.currency === 'USD')
                        .reduce((sum, p) => sum + p.amount, 0)
                        .toLocaleString('en-US', { minimumFractionDigits: 1 })}
                    </span>
                  </div>
                </div>
              </div>

              {(() => {
                const visiblePayouts = payoutRequests.filter(
                  (p) => payoutStatusFilter === 'All' || p.status === payoutStatusFilter
                );
                if (visiblePayouts.length === 0) {
                  return (
                    <p className="text-xs text-gray-500 text-center py-8 bg-black/40 rounded-xl">
                      No payout transactions match the selected status filter.
                    </p>
                  );
                }
                return (
                  <div className="overflow-x-auto rounded-xl border border-white/10 bg-black/40">
                    <table className="w-full text-left border-collapse text-xs">
                      <thead>
                        <tr className="border-b border-white/10 text-gray-400 text-[10px] uppercase font-black tracking-widest bg-black/50">
                          <th className="py-2.5 px-3">ID / Submitted</th>
                          <th className="py-2.5 px-3">Artist</th>
                          <th className="py-2.5 px-3">Amount</th>
                          <th className="py-2.5 px-3">Payment Method</th>
                          <th className="py-2.5 px-3">Status</th>
                          <th className="py-2.5 px-3">Action</th>
                        </tr>
                      </thead>
                      <tbody>
                        {visiblePayouts.map((req) => (
                          <tr key={req.id} className="border-b border-white/5 last:border-b-0 hover:bg-white/[0.02]">
                            <td className="py-3.5 px-3 font-mono tabular-nums">
                              <span className="text-white block font-bold">{req.id}</span>
                              <span className="text-[10px] text-gray-500 block">
                                {new Date(req.submittedAt).toLocaleDateString()}
                              </span>
                            </td>
                            <td className="py-3.5 px-3">
                              <span className="text-white block font-bold">{req.artistName || 'Unnamed Artist'}</span>
                              <span className="text-[10px] text-gray-400 block font-mono">{req.email}</span>
                            </td>
                            <td className="py-3.5 px-3 font-mono font-black text-white text-[13px] tabular-nums">
                              {req.currency === 'INR'
                                ? `₹${req.amount.toLocaleString()}`
                                : `$${req.amount.toLocaleString()}`}
                            </td>
                            <td className="py-3.5 px-3">
                              {req.paymentMethod === 'UPI' ? (
                                <div>
                                  <span className="bg-[#6366F1]/15 text-[#818CF8] text-[9px] font-black rounded px-1.5 py-0.5 uppercase">
                                    UPI
                                  </span>
                                  <p
                                    className="text-gray-300 font-mono mt-1 truncate max-w-[160px] text-[10px]"
                                    title={req.paymentDetails?.upiId}
                                  >
                                    {req.paymentDetails?.upiId || 'Not Configured'}
                                  </p>
                                </div>
                              ) : (
                                <div className="space-y-0.5 text-[10px]">
                                  <span className="bg-[#6366F1]/15 text-[#818CF8] text-[9px] font-black rounded px-1.5 py-0.5 uppercase">
                                    Bank
                                  </span>
                                  <p className="text-white font-medium truncate mt-0.5">
                                    {req.paymentDetails?.bankName}
                                  </p>
                                  <p className="text-gray-300 font-mono truncate">
                                    Acc: {req.paymentDetails?.bankAccountNo}
                                  </p>
                                  <p className="text-gray-400 font-mono">
                                    IFSC: {req.paymentDetails?.bankIfsc}
                                  </p>
                                </div>
                              )}
                            </td>
                            <td className="py-3.5 px-3">
                              {req.status === 'Pending' ? (
                                <span className="text-amber-400 font-black uppercase text-[10px] bg-amber-500/10 px-2 py-0.5 rounded border border-amber-500/20">
                                  Pending
                                </span>
                              ) : req.status === 'Approved' ? (
                                <span className="text-[#818CF8] font-black uppercase text-[10px] bg-[#6366F1]/10 px-2 py-0.5 rounded border border-[#6366F1]/25">
                                  Approved
                                </span>
                              ) : (
                                <span className="text-rose-400 font-black uppercase text-[10px] bg-rose-500/10 px-2 py-0.5 rounded border border-rose-500/20">
                                  Declined
                                </span>
                              )}
                              {req.feedback && (
                                <p
                                  className="text-[10px] text-gray-400 italic mt-1 max-w-[150px] truncate"
                                  title={req.feedback}
                                >
                                  {req.feedback}
                                </p>
                              )}
                            </td>
                            <td className="py-3.5 px-3 min-w-[200px]">
                              {req.status === 'Pending' ? (
                                <div className="space-y-1.5">
                                  <input
                                    type="text"
                                    placeholder="UTR / Reference or reason..."
                                    value={replyTextMap[req.id] || ''}
                                    onChange={(e) =>
                                      setReplyTextMap((prev) => ({ ...prev, [req.id]: e.target.value }))
                                    }
                                    className="w-full text-[10px] bg-black border border-white/10 p-1.5 rounded-lg text-white focus:outline-none focus:border-[#6366F1]"
                                  />
                                  <div className="flex gap-1.5">
                                    <button
                                      type="button"
                                      onClick={() => onUpdatePayoutRequest(req.id, 'Approved', replyTextMap[req.id])}
                                      className="flex-1 py-1 bg-[#6366F1] text-black hover:bg-indigo-400 font-black rounded-lg text-[10px] uppercase cursor-pointer"
                                    >
                                      Approve
                                    </button>
                                    <button
                                      type="button"
                                      onClick={() => onUpdatePayoutRequest(req.id, 'Rejected', replyTextMap[req.id])}
                                      className="flex-1 py-1 bg-rose-600 text-white hover:bg-rose-500 font-bold rounded-lg text-[10px] uppercase cursor-pointer"
                                    >
                                      Decline
                                    </button>
                                  </div>
                                </div>
                              ) : (
                                <span className="text-[10px] text-gray-600 italic">Completed</span>
                              )}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                );
              })()}
            </div>
          )}

          {/* 6. POST ROYALTY LEDGERS (2-Column Split: Form Left + Statement Preview Right) */}
          {activeTab === 'revenue' && (
            <div className="grid grid-cols-1 xl:grid-cols-12 gap-5 items-start" id="admin_revenue_section">
              <div className="xl:col-span-7 bg-white/5 p-5 rounded-2xl border border-white/10 space-y-4 text-left">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-white/10 pb-3">
                  <div>
                    <h3 className="text-sm font-black uppercase tracking-widest text-[#818CF8]">
                      Post Royalty Statement
                    </h3>
                    <p className="text-[11px] text-gray-400 mt-0.5">
                      Credit verified monthly royalties directly to artist wallet balances.
                    </p>
                  </div>

                  {/* Currency Switcher positioned prominently in top-right */}
                  <div className="flex bg-black border border-white/10 p-1 rounded-xl shrink-0" id="admin_rev_currency_selector">
                    <button
                      type="button"
                      onClick={() => setRevCurrency('INR')}
                      className={`px-3 py-1 text-[11px] font-bold rounded-lg transition cursor-pointer ${
                        revCurrency === 'INR' ? 'bg-[#6366F1] text-black font-black' : 'text-gray-400 hover:text-white'
                      }`}
                      id="btn_toggle_currency_inr"
                    >
                      INR (₹)
                    </button>
                    <button
                      type="button"
                      onClick={() => setRevCurrency('USD')}
                      className={`px-3 py-1 text-[11px] font-bold rounded-lg transition cursor-pointer ${
                        revCurrency === 'USD' ? 'bg-[#6366F1] text-black font-black' : 'text-gray-400 hover:text-white'
                      }`}
                      id="btn_toggle_currency_usd"
                    >
                      USD ($)
                    </button>
                  </div>
                </div>

                {revError && (
                  <div className="p-3 bg-red-950/40 border border-red-500/30 rounded-xl text-xs text-red-300 font-bold">
                    {revError}
                  </div>
                )}

                {revSuccess && (
                  <div className="p-3 bg-emerald-950/40 border border-emerald-500/30 rounded-xl text-xs text-emerald-300 font-bold">
                    {revSuccess}
                  </div>
                )}

                <form onSubmit={handleRevenueSubmit} className="space-y-4" id="admin_revenue_form">
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div className="space-y-1">
                      <label className="block text-[10px] font-bold text-gray-500 uppercase tracking-widest">
                        Destination Artist
                      </label>
                      <select
                        className="w-full bg-black border border-white/10 rounded-xl p-2.5 text-xs text-white outline-none focus:border-[#6366F1]"
                        value={revEmail}
                        onChange={(e) => {
                          setRevEmail(e.target.value);
                          setRevRelease('');
                        }}
                        id="admin_rev_artist_select"
                      >
                        <option value="">-- Choose Artist Profile --</option>
                        {activeUsers.map((user, idx) => (
                          <option key={`${user.email}-rev-${idx}`} value={user.email}>
                            {user.artistName} ({user.email})
                          </option>
                        ))}
                      </select>
                    </div>

                    <div className="space-y-1">
                      <label className="block text-[10px] font-bold text-gray-500 uppercase tracking-widest">
                        Statement Month
                      </label>
                      <select
                        className="w-full bg-black border border-white/10 rounded-xl p-2.5 text-xs text-white outline-none focus:border-[#6366F1]"
                        value={revMonth}
                        onChange={(e) => setRevMonth(e.target.value)}
                      >
                        <option value="June 2026">June 2026</option>
                        <option value="May 2026">May 2026</option>
                        <option value="April 2026">April 2026</option>
                        <option value="March 2026">March 2026</option>
                      </select>
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div className="space-y-1">
                      <label className="block text-[10px] font-bold text-gray-500 uppercase tracking-widest">
                        Catalog Release
                      </label>
                      <select
                        disabled={!revEmail}
                        className="w-full bg-black border border-white/10 rounded-xl p-2.5 text-xs text-white outline-none focus:border-[#6366F1] disabled:opacity-50"
                        value={revRelease}
                        onChange={(e) => setRevRelease(e.target.value)}
                        id="admin_rev_release_select"
                      >
                        <option value="">-- Select Catalog Item --</option>
                        {currentArtistReleases.map((rel) => (
                          <option key={rel.id} value={rel.albumName}>
                            {rel.albumName} [{rel.type}]
                          </option>
                        ))}
                        <option value="Legacy Backcatalog Single">Legacy Backcatalog Single</option>
                      </select>
                    </div>

                    <div className="space-y-1">
                      <label className="block text-[10px] font-bold text-gray-500 uppercase tracking-widest">
                        Allocation ({revCurrency === 'INR' ? '₹ INR' : '$ USD'})
                      </label>
                      <input
                        type="number"
                        step="0.01"
                        disabled={!revEmail}
                        placeholder={revCurrency === 'INR' ? 'e.g. 25000.00' : 'e.g. 520.45'}
                        className="w-full bg-black border border-white/10 rounded-xl p-2.5 text-xs text-white outline-none focus:border-[#6366F1] disabled:opacity-50 font-mono tabular-nums"
                        value={revAmount}
                        onChange={(e) => setRevAmount(e.target.value)}
                        id="admin_rev_amount_input"
                      />
                    </div>
                  </div>

                  <button
                    type="submit"
                    disabled={!revEmail}
                    className={`w-full py-2.5 px-4 font-black rounded-xl text-xs uppercase tracking-tight flex items-center justify-center gap-1.5 transition ${
                      revEmail
                        ? 'bg-[#6366F1] text-black hover:bg-indigo-400 cursor-pointer'
                        : 'bg-white/5 text-gray-500 border border-white/10 cursor-not-allowed'
                    }`}
                    id="btn_admin_payout_submit"
                  >
                    <PlusCircle className="w-4 h-4" /> Append Balance To Statement Ledger
                  </button>
                </form>
              </div>

              {/* Right 5 Cols: Live Statement Entry Preview */}
              <div className="xl:col-span-5 bg-white/5 p-5 rounded-2xl border border-white/10 space-y-4 text-left">
                <span className="text-[10px] font-black uppercase tracking-widest text-gray-400 block">
                  Pending Ledger Preview
                </span>
                <div className="p-4 bg-black/70 rounded-xl border border-white/10 space-y-3 text-xs">
                  <div className="flex justify-between items-baseline">
                    <span className="text-gray-500">Account</span>
                    <span className="text-white font-mono truncate max-w-[200px]">
                      {revEmail || 'Not selected'}
                    </span>
                  </div>
                  <div className="flex justify-between items-baseline">
                    <span className="text-gray-500">Period</span>
                    <span className="text-gray-200 font-bold">{revMonth}</span>
                  </div>
                  <div className="flex justify-between items-baseline">
                    <span className="text-gray-500">Release</span>
                    <span className="text-gray-200 truncate max-w-[200px]">
                      {revRelease || 'Not selected'}
                    </span>
                  </div>
                  <div className="pt-3 border-t border-white/10 flex justify-between items-baseline">
                    <span className="text-gray-400 font-bold uppercase text-[10px]">Credit Amount</span>
                    <span className="text-xl font-black text-[#818CF8] font-mono tabular-nums">
                      {revCurrency === 'INR' ? '₹' : '$'}
                      {revAmount ? Number(revAmount).toLocaleString(undefined, { minimumFractionDigits: 2 }) : '0.00'}
                    </span>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* 7. BROADCAST NOTIFICATIONS (Swapped: Active Ledger Left, Composer Right) */}
          {activeTab === 'notifications' && (
            <div className="grid grid-cols-1 md:grid-cols-12 gap-5 items-start" id="admin_notifications_workspace">
              {/* Left 7 Cols: Dispatched Broadcasts Ledger */}
              <div className="md:col-span-7 bg-white/5 p-5 rounded-2xl border border-white/10 space-y-4 text-left">
                <div className="flex items-center justify-between border-b border-white/10 pb-3">
                  <h3 className="text-sm font-black uppercase tracking-widest text-[#818CF8]">
                    Broadcasts Ledger ({notifications.length})
                  </h3>
                  <span className="text-[10px] text-gray-500 font-mono">Live in portals</span>
                </div>

                {notifications.length === 0 ? (
                  <div className="py-16 text-center text-gray-500 space-y-2 bg-black/40 rounded-xl">
                    <Bell className="w-7 h-7 mx-auto text-gray-700" />
                    <p className="text-xs">No active broadcast messages.</p>
                  </div>
                ) : (
                  <div className="space-y-2.5 max-h-[520px] overflow-y-auto pr-1">
                    {notifications.map((notif) => (
                      <div
                        key={notif.id}
                        className="p-3.5 bg-black/70 rounded-xl border border-white/10 flex items-start justify-between gap-3 text-xs"
                      >
                        <div className="min-w-0 flex-1 space-y-1">
                          <div className="flex flex-wrap items-center gap-2">
                            <span
                              className={`px-2 py-0.5 rounded text-[9px] font-black uppercase ${
                                notif.severity === 'Critical'
                                  ? 'bg-red-950 text-red-400 border border-red-500/20'
                                  : notif.severity === 'Warning'
                                  ? 'bg-amber-950 text-amber-400 border border-amber-500/20'
                                  : notif.severity === 'Success'
                                  ? 'bg-emerald-950 text-emerald-400 border border-emerald-500/20'
                                  : 'bg-[#6366F1]/15 text-[#818CF8] border border-[#6366F1]/25'
                              }`}
                            >
                              {notif.severity}
                            </span>
                            <span className="font-bold text-white text-xs truncate">{notif.title}</span>
                          </div>

                          <p className="text-gray-400 text-[11px] leading-relaxed break-words">
                            {notif.message}
                          </p>

                          <div className="flex items-center gap-2 pt-0.5 font-mono text-[10px] text-gray-500">
                            <span>
                              Target: {notif.targetType} {notif.targetValue ? `(${notif.targetValue})` : ''}
                            </span>
                            <span>·</span>
                            <span>{new Date(notif.createdAt).toLocaleDateString()}</span>
                          </div>
                        </div>

                        {confirmDeleteNotifId === notif.id ? (
                          <div className="flex items-center gap-1 shrink-0">
                            <button
                              type="button"
                              onClick={() => {
                                onDeleteNotification(notif.id);
                                setConfirmDeleteNotifId(null);
                                setNotifSuccess('Broadcast recalled from client portals.');
                              }}
                              className="px-2 py-1 bg-red-600 text-white text-[10px] font-bold rounded-lg cursor-pointer"
                            >
                              Confirm
                            </button>
                            <button
                              type="button"
                              onClick={() => setConfirmDeleteNotifId(null)}
                              className="px-2 py-1 bg-white/10 text-gray-300 text-[10px] font-bold rounded-lg cursor-pointer"
                            >
                              Cancel
                            </button>
                          </div>
                        ) : (
                          <button
                            type="button"
                            onClick={() => setConfirmDeleteNotifId(notif.id)}
                            className="p-1.5 hover:bg-red-500/10 text-gray-500 hover:text-red-400 rounded-lg transition cursor-pointer shrink-0"
                            title="Recall Broadcast"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        )}
                      </div>
                    ))}
                  </div>
                )}
              </div>

              {/* Right 5 Cols: Signal Composer */}
              <div className="md:col-span-5 bg-white/5 p-5 rounded-2xl border border-white/10 space-y-4 text-left">
                <div>
                  <h3 className="text-sm font-black uppercase tracking-widest text-[#818CF8] flex items-center gap-1.5">
                    <Bell className="w-4 h-4" /> Broadcast Composer
                  </h3>
                  <p className="text-[11px] text-gray-400 mt-0.5">
                    Publish announcements to all members, tiers, or individual artists.
                  </p>
                </div>

                {notifSuccess && (
                  <div className="p-2.5 bg-emerald-950/40 border border-emerald-500/30 rounded-xl text-xs text-emerald-300 font-bold">
                    {notifSuccess}
                  </div>
                )}

                <form onSubmit={handlePushNotificationSubmit} className="space-y-3.5" id="admin_notif_form">
                  <div className="space-y-1">
                    <label className="block text-[10px] font-bold text-gray-500 uppercase tracking-widest">
                      Target Audience
                    </label>
                    <select
                      className="w-full bg-black border border-white/10 rounded-xl p-2 text-xs text-white outline-none focus:border-[#6366F1]"
                      value={notifTargetType}
                      onChange={(e) => {
                        setNotifTargetType(e.target.value as any);
                        setNotifTargetValue('');
                      }}
                      id="admin_notif_target_type"
                    >
                      <option value="Everyone">Everyone / All Members</option>
                      <option value="Plan">Subscription Plan Tier</option>
                      <option value="Artist">Specific Artist</option>
                    </select>
                  </div>

                  {notifTargetType === 'Plan' && (
                    <div className="space-y-1">
                      <label className="block text-[10px] font-bold text-gray-500 uppercase tracking-widest">
                        Target Plan Tier
                      </label>
                      <select
                        className="w-full bg-black border border-white/10 rounded-xl p-2 text-xs text-white outline-none focus:border-[#6366F1]"
                        value={notifTargetValue}
                        onChange={(e) => setNotifTargetValue(e.target.value)}
                        id="admin_notif_target_plan"
                        required
                      >
                        <option value="">-- Choose Plan --</option>
                        <option value="Free">Free Tier</option>
                        <option value="Basic">Basic Tier</option>
                        <option value="Pro">Pro Tier</option>
                        <option value="Elite">Elite Tier</option>
                      </select>
                    </div>
                  )}

                  {notifTargetType === 'Artist' && (
                    <div className="space-y-1">
                      <label className="block text-[10px] font-bold text-gray-500 uppercase tracking-widest">
                        Target Artist
                      </label>
                      <select
                        className="w-full bg-black border border-white/10 rounded-xl p-2 text-xs text-white outline-none focus:border-[#6366F1]"
                        value={notifTargetValue}
                        onChange={(e) => setNotifTargetValue(e.target.value)}
                        id="admin_notif_target_artist"
                        required
                      >
                        <option value="">-- Choose Member Profile --</option>
                        {activeUsers.map((user, idx) => (
                          <option key={`${user.email}-notif-${idx}`} value={user.email}>
                            {user.artistName} ({user.email})
                          </option>
                        ))}
                      </select>
                    </div>
                  )}

                  <div className="space-y-1">
                    <label className="block text-[10px] font-bold text-gray-500 uppercase tracking-widest">
                      Announcement Title
                    </label>
                    <input
                      type="text"
                      placeholder="e.g. Monthly Payout Schedule Update"
                      className="w-full bg-black border border-white/10 rounded-xl p-2.5 text-xs text-white outline-none focus:border-[#6366F1]"
                      value={notifTitle}
                      onChange={(e) => setNotifTitle(e.target.value)}
                      id="admin_notif_title_input"
                      maxLength={60}
                      required
                    />
                  </div>

                  <div className="space-y-1">
                    <label className="block text-[10px] font-bold text-gray-500 uppercase tracking-widest">
                      Message Body
                    </label>
                    <textarea
                      rows={4}
                      placeholder="Write broadcast instructions or status notice..."
                      className="w-full bg-black border border-white/10 rounded-xl p-2.5 text-xs text-white outline-none focus:border-[#6366F1] resize-none"
                      value={notifMessage}
                      onChange={(e) => setNotifMessage(e.target.value)}
                      id="admin_notif_message_input"
                      maxLength={350}
                      required
                    />
                    <div className="text-right text-[10px] text-gray-500 font-mono tabular-nums">
                      {notifMessage.length}/350
                    </div>
                  </div>

                  {/* Severity anchored right above Dispatch */}
                  <div className="space-y-1">
                    <label className="block text-[10px] font-bold text-gray-500 uppercase tracking-widest">
                      Severity Level
                    </label>
                    <div className="grid grid-cols-4 gap-1.5">
                      {(['Info', 'Success', 'Warning', 'Critical'] as const).map((sev) => (
                        <button
                          key={sev}
                          type="button"
                          onClick={() => setNotifSeverity(sev)}
                          className={`py-1.5 text-[10px] uppercase font-bold text-center rounded-lg border transition cursor-pointer ${
                            notifSeverity === sev
                              ? sev === 'Critical'
                                ? 'bg-red-500 text-black border-red-500 font-black'
                                : sev === 'Warning'
                                ? 'bg-amber-500 text-black border-amber-500 font-black'
                                : sev === 'Success'
                                ? 'bg-emerald-500 text-black border-emerald-500 font-black'
                                : 'bg-[#6366F1] text-black border-[#6366F1] font-black'
                              : 'bg-black text-gray-400 border-white/10 hover:border-gray-600'
                          }`}
                        >
                          {sev}
                        </button>
                      ))}
                    </div>
                  </div>

                  <button
                    type="submit"
                    className="w-full py-2.5 bg-[#6366F1] hover:bg-indigo-400 text-black font-black text-xs uppercase tracking-tight rounded-xl flex items-center justify-center gap-1.5 transition cursor-pointer"
                    id="btn_admin_notif_submit"
                  >
                    <Send className="w-3.5 h-3.5" /> Dispatch Broadcast Signal
                  </button>
                </form>
              </div>
            </div>
          )}

          {/* 8. AUTHORIZED TAGS CONTROL (With Search Bar) */}
          {activeTab === 'legal' && (
            <div className="bg-white/5 p-5 rounded-2xl border border-white/10 space-y-5 text-left" id="admin_legal_section">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-white/10">
                <div>
                  <h3 className="text-sm font-black uppercase tracking-widest text-[#818CF8] flex items-center gap-2">
                    <FileText size={16} /> Authorized Copyright Tags
                  </h3>
                  <p className="text-[11px] text-gray-400 mt-0.5">
                    Assign custom C-Line (©) and P-Line (℗) strings per artist portal.
                  </p>
                </div>

                <div className="relative w-full sm:w-64">
                  <Search className="w-3.5 h-3.5 absolute left-3 top-1/2 -translate-y-1/2 text-gray-500" />
                  <input
                    type="text"
                    placeholder="Search artist or email..."
                    value={legalSearchQuery}
                    onChange={(e) => setLegalSearchQuery(e.target.value)}
                    className="w-full bg-black border border-white/10 rounded-xl py-1.5 pl-8 pr-3 text-xs text-white placeholder:text-gray-600 focus:outline-none focus:border-[#6366F1]"
                  />
                </div>
              </div>

              {(() => {
                const filteredUsers = activeUsers.filter(
                  (u) =>
                    !legalSearchQuery ||
                    u.artistName.toLowerCase().includes(legalSearchQuery.toLowerCase()) ||
                    u.email.toLowerCase().includes(legalSearchQuery.toLowerCase())
                );
                if (filteredUsers.length === 0) {
                  return (
                    <div className="py-12 text-center bg-black/40 border border-dashed border-white/10 rounded-xl">
                      <span className="text-xs text-gray-500">No matching active member accounts found.</span>
                    </div>
                  );
                }
                return (
                  <div className="grid grid-cols-1 xl:grid-cols-2 gap-4">
                    {filteredUsers.map((user, idx) => (
                      <div
                        key={`legal-user-${user.email}-${idx}`}
                        className="p-4 bg-black/70 rounded-2xl border border-white/10 flex flex-col gap-3"
                      >
                        <div className="flex items-center justify-between pb-2.5 border-b border-white/10">
                          <div className="min-w-0">
                            <span className="font-bold text-white block text-xs truncate">{user.artistName}</span>
                            <span className="text-[10px] text-gray-500 block font-mono truncate">{user.email}</span>
                          </div>
                          <span className="px-2 py-0.5 bg-[#6366F1]/15 border border-[#6366F1]/25 rounded text-[9px] text-[#818CF8] font-black uppercase">
                            {user.plan}
                          </span>
                        </div>

                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                          <LegalLineManager
                            title="C Lines (©)"
                            initialLines={user.allowedCLines || []}
                            onSave={(newLines) => onUpdateUser(user.email, { allowedCLines: newLines })}
                          />
                          <LegalLineManager
                            title="P Lines (℗)"
                            initialLines={user.allowedPLines || []}
                            onSave={(newLines) => onUpdateUser(user.email, { allowedPLines: newLines })}
                          />
                        </div>
                      </div>
                    ))}
                  </div>
                );
              })()}
            </div>
          )}

          {/* 9. LABEL DB (Swapped: Records Grid Left, Register Form Right) */}
          {activeTab === 'labels' && (
            <div className="bg-white/5 p-5 rounded-2xl border border-white/10 space-y-5 text-left" id="admin_labels_section">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-white/10 pb-4">
                <div>
                  <h3 className="text-sm font-black uppercase tracking-widest text-amber-400 flex items-center gap-2">
                    <Tags className="w-4 h-4" /> Imprint Label Registry ({labels.length})
                  </h3>
                  <p className="text-[11px] text-gray-400 mt-0.5">
                    Labels registered here are selectable in artist release submissions.
                  </p>
                </div>

                <div className="relative w-full sm:w-64">
                  <Search className="w-3.5 h-3.5 absolute left-3 top-1/2 -translate-y-1/2 text-gray-500" />
                  <input
                    type="text"
                    placeholder="Search imprint labels..."
                    value={labelSearchQuery}
                    onChange={(e) => setLabelSearchQuery(e.target.value)}
                    className="w-full bg-black border border-white/10 rounded-xl py-1.5 pl-8 pr-3 text-xs text-white placeholder:text-gray-600 focus:outline-none focus:border-amber-500"
                    id="admin_labels_search_input"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
                {/* Left 8 Cols: Records Grid */}
                <div className="lg:col-span-8 space-y-3">
                  {(() => {
                    const filtered = labels.filter(
                      (l) =>
                        !labelSearchQuery ||
                        l.name.toLowerCase().includes(labelSearchQuery.toLowerCase()) ||
                        l.email.toLowerCase().includes(labelSearchQuery.toLowerCase())
                    );

                    if (filtered.length === 0) {
                      return (
                        <div className="py-14 text-center bg-black/40 rounded-2xl border border-white/10">
                          <Tags className="w-8 h-8 mx-auto text-gray-700 mb-2" />
                          <p className="text-xs text-gray-500">
                            {labelSearchQuery ? 'No matching imprint labels.' : 'No labels registered yet.'}
                          </p>
                        </div>
                      );
                    }

                    return (
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                        {filtered.map((lbl) => {
                          const isSystem = lbl.email === 'admin@g.g' || lbl.name === 'Wavora Live';
                          const ownerUser = users.find((u) => u.email === lbl.email);

                          return (
                            <div
                              key={lbl.id}
                              className="bg-black/70 p-3.5 rounded-xl border border-white/10 hover:border-amber-500/30 transition-all flex items-start justify-between gap-2"
                              id={`admin_label_card_${lbl.id}`}
                            >
                              <div className="min-w-0 flex-1">
                                <div className="flex items-center gap-1.5 flex-wrap">
                                  <span className="font-bold text-white text-xs truncate">{lbl.name}</span>
                                  {isSystem && (
                                    <span className="text-[8px] bg-amber-500/20 text-amber-400 border border-amber-500/30 px-1.5 py-0.5 rounded font-black uppercase">
                                      Global
                                    </span>
                                  )}
                                </div>
                                <div className="text-[10px] text-gray-500 font-mono truncate mt-0.5">
                                  {isSystem
                                    ? 'All Artists'
                                    : ownerUser
                                    ? `${ownerUser.artistName} (${lbl.email})`
                                    : lbl.email}
                                </div>
                              </div>

                              {onRemoveLabel && (
                                confirmDeleteLabelId === lbl.id ? (
                                  <div className="flex items-center gap-1 shrink-0">
                                    <button
                                      type="button"
                                      onClick={async () => {
                                        await onRemoveLabel(lbl.id);
                                        setConfirmDeleteLabelId(null);
                                      }}
                                      className="px-2 py-1 bg-red-600 text-white text-[10px] font-bold rounded-lg cursor-pointer"
                                    >
                                      Remove
                                    </button>
                                    <button
                                      type="button"
                                      onClick={() => setConfirmDeleteLabelId(null)}
                                      className="px-2 py-1 bg-white/10 text-gray-300 text-[10px] font-bold rounded-lg cursor-pointer"
                                    >
                                      No
                                    </button>
                                  </div>
                                ) : (
                                  <button
                                    type="button"
                                    onClick={() => setConfirmDeleteLabelId(lbl.id)}
                                    className="p-1.5 rounded-lg text-gray-500 hover:text-red-400 hover:bg-red-950/30 transition cursor-pointer shrink-0"
                                    title="Delete label"
                                    id={`btn_admin_delete_label_${lbl.id}`}
                                  >
                                    <Trash2 className="w-3.5 h-3.5" />
                                  </button>
                                )
                              )}
                            </div>
                          );
                        })}
                      </div>
                    );
                  })()}
                </div>

                {/* Right 4 Cols: Register Label Form */}
                <div className="lg:col-span-4 bg-black/70 p-4 rounded-2xl border border-white/10 space-y-3.5">
                  <span className="text-xs font-black text-amber-400 uppercase tracking-widest flex items-center gap-1.5">
                    <PlusCircle className="w-4 h-4" /> Register Imprint
                  </span>

                  {adminLabelError && (
                    <div className="p-2.5 border border-red-500/30 bg-red-950/30 text-red-400 font-bold text-[10px] rounded-xl flex items-start gap-2">
                      <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                      <span>{adminLabelError}</span>
                    </div>
                  )}

                  {adminLabelSuccess && (
                    <div className="p-2.5 border border-emerald-500/30 bg-emerald-950/30 text-emerald-400 font-bold text-[10px] rounded-xl flex items-center gap-1.5">
                      <Sparkles className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
                      <span>{adminLabelSuccess}</span>
                    </div>
                  )}

                  <form onSubmit={handleAdminAddLabelSubmit} className="space-y-3" id="admin_add_label_form">
                    <div className="space-y-1">
                      <label className="block text-[10px] font-bold text-gray-400 uppercase tracking-widest">
                        Target Account
                      </label>
                      <select
                        className="w-full bg-black border border-white/10 rounded-xl py-2 px-3 text-xs text-white focus:outline-none focus:border-amber-500"
                        value={adminLabelTargetEmail}
                        onChange={(e) => setAdminLabelTargetEmail(e.target.value)}
                        id="admin_label_target_email_select"
                      >
                        <option value="admin@g.g">Global Imprint (All Artists)</option>
                        {users
                          .filter((u) => !isSystemAdmin(u.email))
                          .map((u, idx) => (
                            <option key={`${u.email}-lbl-assign-${idx}`} value={u.email}>
                              {u.artistName} ({u.email})
                            </option>
                          ))}
                      </select>
                    </div>

                    <div className="space-y-1">
                      <label className="block text-[10px] font-bold text-gray-400 uppercase tracking-widest">
                        Imprint Display Name
                      </label>
                      <input
                        type="text"
                        className="w-full bg-black border border-white/10 rounded-xl py-2 px-3 text-xs text-white focus:outline-none focus:border-amber-500"
                        placeholder="e.g. Wavora Records"
                        value={adminLabelName}
                        onChange={(e) => setAdminLabelName(e.target.value)}
                        id="admin_label_name_input"
                      />
                    </div>

                    <button
                      type="submit"
                      disabled={adminLabelSubmitting}
                      className="w-full cursor-pointer py-2.5 px-4 bg-amber-500 hover:bg-amber-400 disabled:opacity-50 text-black font-black text-xs uppercase tracking-tight rounded-xl transition flex items-center justify-center gap-1.5"
                      id="btn_admin_submit_label_db"
                    >
                      {adminLabelSubmitting ? 'Saving...' : 'Add Imprint to Label DB'}
                    </button>
                  </form>
                </div>
              </div>
            </div>
          )}

          {/* 10. MANAGED ARTISTS DIRECTORY (Top-Right Access Button + Search) */}
          {activeTab === 'artists' && (
            <div className="bg-white/5 p-5 rounded-2xl border border-white/10 space-y-5 text-left" id="admin_artists_section">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-white/10 pb-4">
                <div>
                  <h3 className="text-sm font-black uppercase tracking-widest text-[#818CF8] flex items-center gap-2">
                    <Globe className="w-4 h-4" /> Managed Artists Directory ({artists.length})
                  </h3>
                  <p className="text-[11px] text-gray-400 mt-0.5">
                    Artist rosters and verified DSP links across every registered account.
                  </p>
                </div>

                <div className="relative w-full sm:w-64">
                  <Search className="w-3.5 h-3.5 absolute left-3 top-1/2 -translate-y-1/2 text-gray-500" />
                  <input
                    type="text"
                    placeholder="Search artists..."
                    value={artistSearchQuery}
                    onChange={(e) => setArtistSearchQuery(e.target.value)}
                    className="w-full bg-black border border-white/10 rounded-xl py-1.5 pl-8 pr-3 text-xs text-white placeholder:text-gray-600 focus:outline-none focus:border-[#6366F1]"
                  />
                </div>
              </div>

              {(() => {
                const filteredArtists = artists.filter(
                  (a) =>
                    !artistSearchQuery ||
                    a.name.toLowerCase().includes(artistSearchQuery.toLowerCase()) ||
                    a.email.toLowerCase().includes(artistSearchQuery.toLowerCase())
                );
                if (filteredArtists.length === 0) {
                  return (
                    <div className="py-16 text-center bg-black/40 rounded-2xl border border-white/10">
                      <Users className="w-8 h-8 mx-auto text-gray-700 mb-2" />
                      <p className="text-xs text-gray-500">No matching artists found in directory.</p>
                    </div>
                  );
                }
                return (
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
                    {filteredArtists.map((artist) => (
                      <div
                        key={artist.id}
                        className="bg-black/70 p-4 rounded-2xl border border-white/10 hover:border-[#6366F1]/30 transition-all space-y-3"
                      >
                        <div className="flex items-start justify-between gap-2">
                          <div className="flex items-center gap-2.5 min-w-0">
                            <div className="w-8 h-8 rounded-xl bg-[#6366F1]/15 border border-[#6366F1]/25 flex items-center justify-center text-[#818CF8] font-black text-xs shrink-0">
                              {artist.name.charAt(0).toUpperCase()}
                            </div>
                            <div className="min-w-0">
                              <h4 className="text-sm font-black text-white uppercase tracking-tight truncate">
                                {artist.name}
                              </h4>
                              <p className="text-[10px] text-gray-500 font-mono truncate">{artist.email}</p>
                            </div>
                          </div>

                          {/* Access CTA anchored in top-right header */}
                          <button
                            type="button"
                            onClick={() => {
                              const user = users.find((u) => u.email === artist.email);
                              if (user) onImpersonateUser(user);
                              else showToast('Root member profile not found for this artist.', 'error');
                            }}
                            className="px-2.5 py-1 bg-white text-black text-[10px] font-black rounded-lg uppercase tracking-tight hover:bg-[#6366F1] transition cursor-pointer flex items-center gap-1 whitespace-nowrap shrink-0"
                          >
                            <ArrowUpRight className="w-3 h-3" /> Access
                          </button>
                        </div>

                        <div className="flex flex-wrap gap-1.5 pt-2 border-t border-white/10">
                          {artist.spotifyLink && artist.spotifyLink !== 'NONE' ? (
                            <div className="flex items-center gap-1 bg-[#6366F1]/10 border border-[#6366F1]/25 rounded-lg px-2 py-1">
                              <a
                                href={artist.spotifyLink}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="text-[#818CF8] text-[10px] font-bold hover:underline"
                              >
                                Spotify
                              </a>
                              <button
                                type="button"
                                onClick={() => handleCopy(artist.spotifyLink, 'Spotify URL')}
                                className="text-gray-400 hover:text-white cursor-pointer"
                                title="Copy Spotify Link"
                              >
                                <Copy className="w-2.5 h-2.5" />
                              </button>
                            </div>
                          ) : (
                            <span className="px-2 py-1 bg-red-950/30 text-red-400/70 border border-red-900/30 rounded-lg text-[10px]">
                              No Spotify
                            </span>
                          )}

                          {artist.appleMusicLink && artist.appleMusicLink !== 'NONE' ? (
                            <div className="flex items-center gap-1 bg-red-950/30 border border-red-500/25 rounded-lg px-2 py-1">
                              <a
                                href={artist.appleMusicLink}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="text-red-300 text-[10px] font-bold hover:underline"
                              >
                                Apple Music
                              </a>
                              <button
                                type="button"
                                onClick={() => handleCopy(artist.appleMusicLink, 'Apple Music URL')}
                                className="text-gray-400 hover:text-white cursor-pointer"
                                title="Copy Apple Music Link"
                              >
                                <Copy className="w-2.5 h-2.5" />
                              </button>
                            </div>
                          ) : (
                            <span className="px-2 py-1 bg-red-950/30 text-red-400/70 border border-red-900/30 rounded-lg text-[10px]">
                              No Apple
                            </span>
                          )}

                          {artist.instagramLink && artist.instagramLink !== 'NONE' && (
                            <a
                              href={artist.instagramLink}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="px-2 py-1 bg-purple-900/20 text-purple-300 border border-purple-500/25 rounded-lg text-[10px] font-bold hover:underline"
                            >
                              Instagram
                            </a>
                          )}
                        </div>
                      </div>
                    ))}
                  </div>
                );
              })()}
            </div>
          )}
        </div>
      </div>

      {/* FULL METADATA SPECS INSPECTOR MODAL */}
      {inspectRelease &&
        typeof document !== 'undefined' &&
        createPortal(
          <div
            className="fixed inset-0 z-[999] bg-black/90 backdrop-blur-sm flex items-center justify-center p-2 sm:p-4"
            id="metadata_specs_inspector_overlay"
            onClick={() => setInspectRelease(null)}
          >
            <motion.div
              initial={{ opacity: 0, scale: 0.97, y: 12 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              onClick={(e) => e.stopPropagation()}
              className="bg-[#0a0f1d] border border-white/15 rounded-3xl w-full max-w-5xl flex flex-col max-h-[92vh] relative overflow-hidden shadow-2xl"
              id="metadata_specs_inspector_modal"
            >
              {/* Sticky Modal Header with Direct Download & Close Actions */}
              <div className="p-4 bg-[#0a0f1d] border-b border-white/10 flex items-start sm:items-center justify-between gap-3 z-20 shrink-0">
                <div className="flex items-center gap-3 min-w-0 flex-1">
                  <div className="w-9 h-9 bg-[#6366F1]/15 rounded-xl flex items-center justify-center shrink-0">
                    <Disc className="w-5 h-5 text-[#818CF8]" />
                  </div>
                  <div className="text-left min-w-0">
                    <h3 className="text-sm font-black text-white uppercase tracking-tight truncate">
                      {inspectRelease.albumName} · Asset Audit
                    </h3>
                    <p className="text-[10px] text-gray-400 font-mono truncate">
                      ID: <span className="text-amber-400 font-bold">{inspectRelease.id}</span> · Status:{' '}
                      <span className="text-[#818CF8] font-bold">{inspectRelease.status}</span>
                    </p>
                  </div>
                </div>

                <div className="flex items-center gap-2 shrink-0 flex-wrap justify-end">
                  {inspectRelease.status === 'Rejected' && onDeleteRelease && (
                    confirmDeleteReleaseId === inspectRelease.id ? (
                      <div className="flex items-center gap-1.5">
                        <button
                          type="button"
                          disabled={deletingReleaseId === inspectRelease.id}
                          onClick={() => handleConfirmDeleteRejected(inspectRelease)}
                          className="px-3 py-1.5 bg-red-600 hover:bg-red-500 disabled:opacity-60 text-white font-black rounded-xl text-[11px] uppercase tracking-tight cursor-pointer transition whitespace-nowrap"
                        >
                          {deletingReleaseId === inspectRelease.id ? 'Deleting...' : 'Confirm Delete'}
                        </button>
                        <button
                          type="button"
                          onClick={() => setConfirmDeleteReleaseId(null)}
                          className="px-3 py-1.5 bg-white/10 hover:bg-white/15 text-gray-300 font-bold rounded-xl text-[11px] uppercase cursor-pointer transition whitespace-nowrap"
                        >
                          Cancel
                        </button>
                      </div>
                    ) : (
                      <button
                        type="button"
                        onClick={() => setConfirmDeleteReleaseId(inspectRelease.id)}
                        className="px-3 py-1.5 bg-red-950/70 hover:bg-red-900 text-red-300 border border-red-500/30 font-bold rounded-xl text-[11px] uppercase tracking-tight flex items-center gap-1.5 cursor-pointer transition whitespace-nowrap"
                      >
                        <Trash2 className="w-3.5 h-3.5" /> Delete Rejected
                      </button>
                    )
                  )}
                  {inspectRelease.coverArtUrl && (
                    <button
                      type="button"
                      onClick={() => onDownloadFile(inspectRelease.coverArtUrl!)}
                      className="px-3 py-1.5 bg-blue-600 hover:bg-blue-500 text-white font-bold rounded-xl text-[11px] uppercase tracking-tight flex items-center gap-1.5 cursor-pointer transition whitespace-nowrap"
                    >
                      <PlusCircle className="w-3.5 h-3.5" /> Download Cover
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => setInspectRelease(null)}
                    aria-label="Close Track Specs"
                    title="Close (Esc)"
                    className="w-9 h-9 sm:w-auto sm:px-3.5 sm:py-1.5 bg-red-500/15 hover:bg-red-500 text-red-200 hover:text-white border border-red-500/40 rounded-xl text-[11px] font-black transition flex items-center justify-center gap-1.5 cursor-pointer uppercase whitespace-nowrap shrink-0"
                    id="btn_close_inspector_modal"
                  >
                    <X className="w-4 h-4 stroke-[2.5]" />
                    <span className="hidden sm:inline">Close</span>
                  </button>
                </div>
              </div>

            {/* Modal Content */}
            <div className="flex-1 p-4 sm:p-6 overflow-y-auto space-y-6 text-left">
              <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
                {/* Cover Preview */}
                <div className="bg-black/70 p-4 rounded-2xl border border-white/10 flex flex-col items-center justify-center space-y-3">
                  <img
                    src={
                      inspectRelease.coverArtSignedUrl ||
                      inspectRelease.coverArtUrl ||
                      'https://images.unsplash.com/photo-1511671782779-c97d3d27a1d4?q=80&w=200&auto=format&fit=crop'
                    }
                    alt="Cover Art"
                    className="w-44 h-44 rounded-xl object-cover border border-white/15"
                    referrerPolicy="no-referrer"
                  />
                  <div className="text-[10px] text-gray-500 truncate max-w-full font-mono select-all text-center">
                    {inspectRelease.coverArtUrl || 'N/A'}
                  </div>
                </div>

                {/* Metadata Fields */}
                <div className="md:col-span-2 space-y-3.5">
                  <div>
                    <span className="text-[10px] font-black text-[#818CF8] bg-[#6366F1]/15 border border-[#6366F1]/25 px-2 py-0.5 rounded uppercase tracking-wider">
                      {inspectRelease.type} Release
                    </span>
                    <div className="flex items-center gap-2 mt-1">
                      <h2 className="text-xl font-black text-white uppercase tracking-tight">
                        {inspectRelease.albumName}
                      </h2>
                      <button
                        type="button"
                        onClick={() => handleCopy(inspectRelease.albumName, 'Album Name')}
                        className="p-1 hover:text-[#6366F1] text-gray-500 transition cursor-pointer"
                      >
                        <Copy className="w-3.5 h-3.5" />
                      </button>
                    </div>
                    <p className="text-xs text-gray-400">
                      Account: <span className="text-[#818CF8] font-mono">{inspectRelease.email}</span>
                    </p>
                  </div>

                  <div className="grid grid-cols-2 gap-3 text-xs">
                    <div className="p-3 bg-black/70 rounded-xl border border-white/10">
                      <div className="text-[9px] text-gray-500 uppercase font-black">Primary Artist</div>
                      <div className="font-bold text-white mt-0.5">{inspectRelease.mainArtistName}</div>
                    </div>
                    <div className="p-3 bg-black/70 rounded-xl border border-white/10">
                      <div className="text-[9px] text-gray-500 uppercase font-black">Feature / Other</div>
                      <div className="font-bold text-gray-300 mt-0.5 truncate">
                        {[...(inspectRelease.featureArtists || []), ...(inspectRelease.otherArtists || [])].join(
                          ', '
                        ) || 'None'}
                      </div>
                    </div>
                    <div className="p-3 bg-black/70 rounded-xl border border-white/10">
                      <div className="text-[9px] text-gray-500 uppercase font-black">Genre / Sub-Genre</div>
                      <div className="font-bold text-[#818CF8] mt-0.5">
                        {inspectRelease.genre} {inspectRelease.subGenre ? `· ${inspectRelease.subGenre}` : ''}
                      </div>
                    </div>
                    <div className="p-3 bg-black/70 rounded-xl border border-white/10">
                      <div className="text-[9px] text-gray-500 uppercase font-black">Language / Content Grade</div>
                      <div className="font-bold text-white mt-0.5">
                        {inspectRelease.language || 'English'} · {inspectRelease.contentType}
                      </div>
                    </div>
                    <div className="p-3 bg-black/70 rounded-xl border border-white/10">
                      <div className="text-[9px] text-gray-500 uppercase font-black">Imprint Label</div>
                      <div className="font-bold text-amber-400 mt-0.5">
                        {inspectRelease.labelName || 'Independent'}
                      </div>
                    </div>
                    <div className="p-3 bg-black/70 rounded-xl border border-white/10">
                      <div className="text-[9px] text-gray-500 uppercase font-black">UPC & Release Date</div>
                      <div className="font-bold text-emerald-400 font-mono mt-0.5 tabular-nums">
                        {inspectRelease.upc || 'Auto'} · {inspectRelease.releaseDate}
                      </div>
                    </div>
                  </div>
                </div>
              </div>

              {/* Legal Lines */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-xs font-mono">
                <div className="p-3 bg-black/70 rounded-xl border border-white/10 flex items-center justify-between gap-2">
                  <div className="min-w-0">
                    <span className="text-gray-500 uppercase text-[9px] block font-sans font-bold">℗ P-Line</span>
                    <span className="text-white truncate block">
                      {inspectRelease.pLine || `℗ ${inspectRelease.mainArtistName}`}
                    </span>
                  </div>
                  <button
                    type="button"
                    onClick={() => handleCopy(inspectRelease.pLine || `℗ ${inspectRelease.mainArtistName}`, 'P Line')}
                    className="p-1 text-gray-500 hover:text-white cursor-pointer shrink-0"
                  >
                    <Copy className="w-3.5 h-3.5" />
                  </button>
                </div>
                <div className="p-3 bg-black/70 rounded-xl border border-white/10 flex items-center justify-between gap-2">
                  <div className="min-w-0">
                    <span className="text-gray-500 uppercase text-[9px] block font-sans font-bold">© C-Line</span>
                    <span className="text-white truncate block">
                      {inspectRelease.cLine || `© ${inspectRelease.mainArtistName}`}
                    </span>
                  </div>
                  <button
                    type="button"
                    onClick={() => handleCopy(inspectRelease.cLine || `© ${inspectRelease.mainArtistName}`, 'C Line')}
                    className="p-1 text-gray-500 hover:text-white cursor-pointer shrink-0"
                  >
                    <Copy className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>

              {/* Tracks */}
              <div className="space-y-3">
                <span className="text-xs uppercase font-black text-[#818CF8] tracking-widest block">
                  Audio Masters & Metadata ({inspectRelease.tracks.length})
                </span>

                {inspectRelease.tracks.map((track, idx) => (
                  <div key={track.id} className="p-4 bg-black/70 rounded-2xl border border-white/10 space-y-3 text-xs">
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-2.5 border-b border-white/10">
                      <div>
                        <h4 className="text-sm font-black text-white uppercase">
                          {idx + 1}. {track.trackName}
                        </h4>
                        <p className="text-[11px] text-gray-400">
                          {track.mainArtistName}
                          {track.featureArtists && track.featureArtists.length > 0 && ` (feat. ${track.featureArtists.join(', ')})`}
                        </p>
                      </div>

                      <div className="flex flex-wrap gap-2 items-center">
                        <span
                          className={`px-2 py-0.5 text-[9px] font-black rounded border ${
                            track.explicitContent || (track as any).explicit_content
                              ? 'bg-red-950 text-red-400 border-red-500/20'
                              : 'bg-emerald-950 text-emerald-400 border-emerald-500/20'
                          }`}
                        >
                          {track.explicitContent || (track as any).explicit_content ? 'EXPLICIT' : 'CLEAN'}
                        </span>
                        {track.audioFileName && (
                          <button
                            type="button"
                            onClick={() => onDownloadFile(track.audioFileName!)}
                            className="px-2.5 py-1 bg-blue-600 hover:bg-blue-500 text-white font-bold rounded-lg text-[10px] uppercase flex items-center gap-1 cursor-pointer transition"
                          >
                            <Music className="w-3 h-3" /> Download WAV
                          </button>
                        )}
                      </div>
                    </div>

                    <div className="grid grid-cols-2 md:grid-cols-4 gap-2.5">
                      <div className="p-2.5 bg-white/[0.03] rounded-xl border border-white/10">
                        <span className="text-[9px] text-gray-500 uppercase font-bold block">Producer</span>
                        <span className="text-white font-semibold">{track.producer || 'N/A'}</span>
                      </div>
                      <div className="p-2.5 bg-white/[0.03] rounded-xl border border-white/10">
                        <span className="text-[9px] text-gray-500 uppercase font-bold block">Lyricist</span>
                        <span className="text-white font-semibold">{track.lyricist || 'N/A'}</span>
                      </div>
                      <div className="p-2.5 bg-white/[0.03] rounded-xl border border-white/10">
                        <span className="text-[9px] text-gray-500 uppercase font-bold block">Composer</span>
                        <span className="text-white font-semibold">{track.composer || 'N/A'}</span>
                      </div>
                      <div className="p-2.5 bg-white/[0.03] rounded-xl border border-white/10">
                        <span className="text-[9px] text-gray-500 uppercase font-bold block">ISRC Code</span>
                        {editingTrackIsrcMap[track.id] !== undefined ? (
                          <div className="flex items-center gap-1 mt-1">
                            <input
                              type="text"
                              className="w-full bg-zinc-900 border border-white/15 text-white rounded px-1.5 py-0.5 text-[10px] font-mono focus:outline-none focus:border-[#6366F1]"
                              value={editingTrackIsrcMap[track.id]}
                              onChange={(e) =>
                                setEditingTrackIsrcMap((prev) => ({ ...prev, [track.id]: e.target.value }))
                              }
                            />
                            <button
                              type="button"
                              onClick={() => handleSaveTrackIsrc(track.id)}
                              className="bg-[#6366F1] text-black px-2 py-0.5 rounded text-[9px] font-black cursor-pointer"
                            >
                              Save
                            </button>
                            <button
                              type="button"
                              onClick={() =>
                                setEditingTrackIsrcMap((prev) => {
                                  const n = { ...prev };
                                  delete n[track.id];
                                  return n;
                                })
                              }
                              className="bg-white/10 text-gray-300 px-1.5 py-0.5 rounded text-[9px] font-bold cursor-pointer"
                            >
                              X
                            </button>
                          </div>
                        ) : (
                          <div className="flex items-center justify-between gap-1 mt-0.5">
                            <span className="text-amber-400 font-mono font-bold truncate">
                              {track.isrc || 'Auto-Assign'}
                            </span>
                            <button
                              type="button"
                              onClick={() =>
                                setEditingTrackIsrcMap((prev) => ({ ...prev, [track.id]: track.isrc || '' }))
                              }
                              className="text-gray-500 hover:text-[#6366F1] cursor-pointer shrink-0"
                              title="Edit ISRC"
                            >
                              <Edit2 className="w-3 h-3" />
                            </button>
                          </div>
                        )}
                      </div>
                    </div>

                    {track.lyrics && (
                      <div className="bg-black p-3 rounded-xl border border-white/10">
                        <div className="flex justify-between items-center mb-1">
                          <span className="text-[9px] uppercase font-black text-gray-500">Lyrics</span>
                          <button
                            type="button"
                            onClick={() => handleCopy(track.lyrics!, 'Lyrics')}
                            className="text-[10px] text-gray-400 hover:text-white flex items-center gap-1 cursor-pointer"
                          >
                            <Copy className="w-3 h-3" /> Copy
                          </button>
                        </div>
                        <pre className="font-mono text-[11px] text-gray-300 whitespace-pre-wrap max-h-[140px] overflow-y-auto">
                          {track.lyrics}
                        </pre>
                      </div>
                    )}
                  </div>
                ))}
              </div>
            </div>
          </motion.div>
        </div>,
          document.body
        )}
    </div>
  );
}
