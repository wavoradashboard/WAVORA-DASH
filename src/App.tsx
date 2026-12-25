import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { getStoredData, saveStoredData, AppState } from './data';
import { User, Release, ArtistProfile, Label, RevenueReport, SupportQuery, OacApplication, TrackStatus, PayoutRequest } from './types';
import { supabase, isolatedAdminSupabase, safeGetSession } from './supabase';
import { getR2FileUrl, deleteFilesFromR2, extractR2Key, isR2Configured } from './r2';
import { sendEmailNotification } from './utils/notificationsApi';

// Importing Tab Components
import LoginScreen from './components/LoginScreen';
import Sidebar from './components/Sidebar';
import DashboardHome from './components/DashboardHome';
import NewReleaseWizard from './components/NewReleaseWizard';
import ManageArtists from './components/ManageArtists';
import ManageLabels from './components/ManageLabels';
import CatalogueView from './components/CatalogueView';
import ReleaseSuccessView from './components/ReleaseSuccessView';
import RevenuePage from './components/RevenuePage';
import SupportPage from './components/SupportPage';
import AdminPanel from './components/AdminPanel';
import MemberPool from './components/MemberPool';
import ProfileModal from './components/ProfileModal';
import RevenueReportsModal from './components/RevenueReportsModal';
import NotificationsDrawer from './components/NotificationsDrawer';
import CrazyMusicFactModal from './components/CrazyMusicFactModal';


import { 
  Menu, 
  X, 
  Disc, 
  User as UserIcon, 
  ShieldAlert, 
  Compass, 
  AudioLines, 
  HelpCircle,
  Landmark,
  Tags,
  Users,
  Layers,
  Sparkles,
  Home,
  Bell
} from 'lucide-react';

const SESSION_STORAGE_KEY = 'wavora_active_session_v1';
const ACTIVE_TAB_STORAGE_KEY = 'wavora_active_tab_v1';

const getPersistedSessionUser = (): User | null => {
  try {
    const raw = localStorage.getItem(SESSION_STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as User;
    if (!parsed || typeof parsed.email !== 'string' || !parsed.email.trim()) return null;
    const { password: _removed, ...safeUser } = parsed;
    return safeUser;
  } catch {
    return null;
  }
};

const savePersistedSessionUser = (user: User | null) => {
  try {
    if (!user) {
      localStorage.removeItem(SESSION_STORAGE_KEY);
      return;
    }
    const { password: _removed, ...safeUser } = user;
    localStorage.setItem(SESSION_STORAGE_KEY, JSON.stringify(safeUser));
  } catch {}
};

const getPersistedTab = (): string | null => {
  try {
    return localStorage.getItem(ACTIVE_TAB_STORAGE_KEY);
  } catch {
    return null;
  }
};

const savePersistedTab = (tab: string) => {
  try {
    localStorage.setItem(ACTIVE_TAB_STORAGE_KEY, tab);
  } catch {}
};

export default function App() {
  const [appState, setAppState] = useState<AppState>(() => getStoredData());

  // Current session parameters (restored from localStorage so closing tab keeps artists signed in)
  const [currentUser, setCurrentUser] = useState<User | null>(() => getPersistedSessionUser());
  const [realAdminUser, setRealAdminUser] = useState<User | null>(null);
  const [isImpersonating, setIsImpersonating] = useState<boolean>(false);
  const [currentTab, setCurrentTab] = useState<string>(() => {
    const savedTab = getPersistedTab();
    if (savedTab) return savedTab;
    const savedUser = getPersistedSessionUser();
    const e = savedUser?.email?.toLowerCase();
    return (e === 'admin@g.g' || e === 'wavoralive@gmail.com' || e === 'wavoradashboard@gmail.com')
      ? 'admin-panel'
      : 'home';
  });
  const [isOpenMobile, setIsOpenMobile] = useState<boolean>(false);
  const [isSidebarCollapsed, setIsSidebarCollapsed] = useState<boolean>(false);
  const [isProfileOpen, setIsProfileOpen] = useState<boolean>(false);
  const [isRevenueModalOpen, setIsRevenueModalOpen] = useState<boolean>(false);
  const [isNotifDrawerOpen, setIsNotifDrawerOpen] = useState<boolean>(false);
  const [editingRelease, setEditingRelease] = useState<Release | null>(null);
  const [submittedReleaseFactData, setSubmittedReleaseFactData] = useState<Release | null>(null);
  const [selectedReleaseForView, setSelectedReleaseForView] = useState<Release | null>(null);

  const [isSyncingData, setIsSyncingData] = useState<boolean>(false);
  const [lastSyncTime, setLastSyncTime] = useState<string>('');
  const [dbErrors, setDbErrors] = useState<Record<string, string>>({});

  // Fetch all Supabase data
  const loadSupabaseData = async (userEmail: string, userId: string) => {
    setIsSyncingData(true);
    const errorsEncountered: Record<string, string> = {};

    try {
      const cleanEmail = userEmail.toLowerCase().trim();
      const isAdmin = cleanEmail === 'admin@g.g' || cleanEmail === 'wavoralive@gmail.com' || cleanEmail === 'wavoradashboard@gmail.com';

      // Helper function to query table with fallback if column sorting or specific column fails
      const safeQuery = async (table: string, orderCol?: string) => {
        try {
          let q = supabase.from(table).select('*');
          if (!isAdmin) {
            // For regular users, filter by user_id OR email so releases saved under either are returned
            if (userId && userId !== 'admin-root' && cleanEmail) {
              q = q.or(`user_id.eq.${userId},email.eq.${cleanEmail}`);
            } else if (cleanEmail) {
              q = q.eq('email', cleanEmail);
            } else if (userId && userId !== 'admin-root') {
              q = q.eq('user_id', userId);
            }
          } else if (orderCol) {
            q = q.order(orderCol, { ascending: false });
          }
          const res = await q;
          if (res.error) {
            // Retry without orderCol or filter in case column does not exist
            const fallback = await supabase.from(table).select('*');
            if (fallback.error) {
              return { data: null, error: fallback.error };
            }
            let filteredData = fallback.data;
            if (!isAdmin && filteredData) {
              filteredData = filteredData.filter((item: any) => 
                (item.email && item.email.toLowerCase() === cleanEmail) || 
                (item.user_id && item.user_id === userId)
              );
            }
            return { data: filteredData, error: null };
          }
          return { data: res.data, error: null };
        } catch (e: any) {
          return { data: null, error: e };
        }
      };

      const [
        { data: usersData, error: usersErr },
        { data: releasesData, error: releasesErr },
        { data: artistsData, error: artistsErr },
        { data: labelsData, error: labelsErr },
        { data: revenueData, error: revenueErr },
        { data: queriesData, error: queriesErr },
        { data: oacData, error: oacErr },
        { data: notifData, error: notifErr },
        { data: payoutsData, error: payoutsErr }
      ] = await Promise.all([
        safeQuery('users'),
        safeQuery('releases', 'submitted_at'),
        safeQuery('artists'),
        safeQuery('labels'),
        safeQuery('revenue_reports'),
        safeQuery('support_queries', 'submitted_at'),
        safeQuery('oac_applications', 'submitted_at'),
        safeQuery('notifications', 'created_at'),
        safeQuery('payout_requests', 'submitted_at')
      ]);

      if (usersErr) {
        console.warn("Supabase users error:", usersErr);
        errorsEncountered['users'] = usersErr.message;
      }
      if (releasesErr) {
        console.warn("Supabase releases error:", releasesErr);
        errorsEncountered['releases'] = releasesErr.message;
      }
      if (artistsErr) {
        console.warn("Supabase artists error:", artistsErr);
        errorsEncountered['artists'] = artistsErr.message;
      }
      if (labelsErr) {
        console.warn("Supabase labels error:", labelsErr);
        errorsEncountered['labels'] = labelsErr.message;
      }
      if (revenueErr) {
        console.warn("Supabase revenue reports error:", revenueErr);
        errorsEncountered['revenue'] = revenueErr.message;
      }
      if (queriesErr) {
        console.warn("Supabase support queries error:", queriesErr);
        errorsEncountered['queries'] = queriesErr.message;
      }
      if (oacErr) {
        console.warn("Supabase OAC error:", oacErr);
        errorsEncountered['oac'] = oacErr.message;
      }
      if (notifErr) {
        console.warn("Supabase notifications error:", notifErr);
        errorsEncountered['notifications'] = notifErr.message;
      }
      if (payoutsErr) {
        console.warn("Supabase payout requests error:", payoutsErr);
        errorsEncountered['payouts'] = payoutsErr.message;
      }

      setDbErrors(errorsEncountered);
      setLastSyncTime(new Date().toLocaleTimeString());

      // Batch resolve signed URLs for private files
      const storagePathsToResolve: string[] = [];
      releasesData?.forEach(r => {
        if (r.cover_art_url && !r.cover_art_url.startsWith('http')) {
          storagePathsToResolve.push(r.cover_art_url);
        }
      });

      const signedUrlMap: Record<string, string> = {};
      if (storagePathsToResolve.length > 0) {
        if (isR2Configured) {
          await Promise.all(
            storagePathsToResolve.map(async (path) => {
              try {
                const url = await getR2FileUrl(path, 86400);
                if (url) {
                  signedUrlMap[path] = url;
                }
              } catch (e) {
                console.warn('Could not resolve R2 URL for:', path, e);
              }
            })
          );
        }

        // For any unresolved paths, fallback to Supabase Storage
        const remainingPaths = storagePathsToResolve.filter(p => !signedUrlMap[p]);
        if (remainingPaths.length > 0) {
          try {
            const { data: signedUrls } = await supabase.storage.from('app-files').createSignedUrls(remainingPaths, 3600);
            signedUrls?.forEach(item => {
              if (item.signedUrl) {
                signedUrlMap[item.path] = item.signedUrl;
              }
            });
          } catch (e) {
            console.warn('Supabase signed URLs batch resolution failed:', e);
          }
        }
      }

      // De-duplicate users by email if any duplicates exist in DB
      const uniqueUsers: User[] = [];
      const userEmailsSeen = new Set<string>();
      (usersData || []).forEach(u => {
        const emailLower = u.email.toLowerCase();
        if (!userEmailsSeen.has(emailLower)) {
          userEmailsSeen.add(emailLower);

          let overridePassword = undefined;
          let extractedPlanEndDate = undefined;
          let extractedUpiId = undefined;
          let extractedBankName = undefined;
          let extractedBankAccountNo = undefined;
          let extractedBankIfsc = undefined;
          let extractedBankHolderName = undefined;
          const rawPLines = u.allowed_p_lines ? u.allowed_p_lines.split('|||') : [];
          const cleanPLines = rawPLines.filter((line: string) => {
            if (line.startsWith('__PWD_OVERRIDE__:')) {
              overridePassword = line.substring('__PWD_OVERRIDE__:'.length);
              return false;
            }
            if (line.startsWith('__PLAN_END_DATE__:')) {
              extractedPlanEndDate = line.substring('__PLAN_END_DATE__:'.length);
              return false;
            }
            if (line.startsWith('__UPI_ID__:')) {
              extractedUpiId = line.substring('__UPI_ID__:'.length);
              return false;
            }
            if (line.startsWith('__BANK_NAME__:')) {
              extractedBankName = line.substring('__BANK_NAME__:'.length);
              return false;
            }
            if (line.startsWith('__BANK_ACC__:')) {
              extractedBankAccountNo = line.substring('__BANK_ACC__:'.length);
              return false;
            }
            if (line.startsWith('__BANK_IFSC__:')) {
              extractedBankIfsc = line.substring('__BANK_IFSC__:'.length);
              return false;
            }
            if (line.startsWith('__BANK_HOLDER__:')) {
              extractedBankHolderName = line.substring('__BANK_HOLDER__:'.length);
              return false;
            }
            return true;
          });

          uniqueUsers.push({
            id: u.id,
            email: u.email,
            artistName: u.artist_name,
            plan: u.plan,
            isApproved: u.is_approved,
            registeredAt: u.registered_at,
            planStartDate: u.plan_start_date ? u.plan_start_date.split('T')[0] : undefined,
            planEndDate: u.plan_end_date ? u.plan_end_date.split('T')[0] : extractedPlanEndDate,
            password: overridePassword,
            upiId: extractedUpiId,
            bankName: extractedBankName,
            bankAccountNo: extractedBankAccountNo,
            bankIfsc: extractedBankIfsc,
            bankHolderName: extractedBankHolderName,
            allowedCLines: u.allowed_c_lines ? u.allowed_c_lines.split('|||') : [],
            allowedPLines: cleanPLines
          });
        }
      });

      // Augment uniqueUsers with current session user if they don't have a profile in the users table yet
      const loggedInEmailLower = userEmail.toLowerCase();
      const hasLoggedInUser = uniqueUsers.some(u => u.email.toLowerCase() === loggedInEmailLower);
      if (!hasLoggedInUser && !isAdmin) {
        uniqueUsers.push({
          id: userId,
          email: userEmail,
          artistName: currentUser?.artistName || userEmail.split('@')[0],
          plan: currentUser?.plan || 'Basic',
          isApproved: currentUser?.isApproved !== undefined ? currentUser.isApproved : true,
          registeredAt: currentUser?.registeredAt || new Date().toISOString(),
          allowedCLines: currentUser?.allowedCLines || [],
          allowedPLines: currentUser?.allowedPLines || []
        });
      }

      setAppState(prev => ({
        ...prev,
        users: uniqueUsers,
        releases: (releasesData || [])
          .map(r => {
            // Handle if the release row contains a jsonb 'data' field or direct fields
            const rawData = (r.data && typeof r.data === 'object') ? r.data : {};
            const merged = { ...r, ...rawData };

            const coverUrl = merged.cover_art_url || merged.coverArtUrl || r.cover_art_url || '';
            const tracksList = Array.isArray(merged.tracks) ? merged.tracks : (Array.isArray(r.tracks) ? r.tracks : []);

            return {
              id: String(merged.id || r.id),
              email: merged.email || r.email || '',
              albumName: merged.album_name || merged.albumName || merged.title || 'Untitled Release',
              type: merged.type || 'Single',
              mainArtistName: merged.main_artist_name || merged.mainArtistName || merged.artist_name || 'Artist',
              featureArtists: (() => {
                if (merged.feature_artists && Array.isArray(merged.feature_artists)) {
                  return merged.feature_artists;
                }
                if (merged.featureArtists && Array.isArray(merged.featureArtists)) {
                  return merged.featureArtists;
                }
                if (merged.other_artists && typeof merged.other_artists === 'object' && !Array.isArray(merged.other_artists)) {
                  const nestedFeature = (merged.other_artists as any).serialized_feature || (merged.other_artists as any).feature;
                  if (nestedFeature && Array.isArray(nestedFeature)) {
                    return nestedFeature;
                  }
                }
                return [];
              })(),
              otherArtists: (() => {
                if (merged.other_artists) {
                  if (Array.isArray(merged.other_artists)) {
                    return merged.other_artists;
                  }
                  if (typeof merged.other_artists === 'object') {
                    const nestedOther = (merged.other_artists as any).serialized_other || (merged.other_artists as any).other;
                    if (nestedOther && Array.isArray(nestedOther)) {
                      return nestedOther;
                    }
                  }
                }
                if (merged.otherArtists && Array.isArray(merged.otherArtists)) {
                  return merged.otherArtists;
                }
                return [];
              })(),
              language: merged.language || 'English',
              contentType: merged.content_type || merged.contentType || 'Original',
              numTracks: merged.num_tracks || merged.numTracks || (tracksList.length || 1),
              genre: merged.genre || 'Pop',
              subGenre: merged.sub_genre || merged.subGenre || '',
              labelName: merged.label_name || merged.labelName || '',
              upc: merged.upc || '',
              contentId: merged.content_id || merged.contentId || 'No',
              cLine: merged.c_line || merged.cLine || '',
              pLine: merged.p_line || merged.pLine || '',
              releaseDate: merged.release_date || merged.releaseDate || new Date().toISOString().split('T')[0],
              coverArtUrl: coverUrl,
              coverArtSignedUrl: (coverUrl && !coverUrl.startsWith('http')) ? signedUrlMap[coverUrl] : undefined,
              submittedAt: merged.submitted_at || merged.submittedAt || merged.created_at || new Date().toISOString(),
              specialRequest: merged.special_request || merged.specialRequest,
              status: (merged.status || r.status || 'Submitted') as TrackStatus,
              feedback: merged.feedback || r.feedback,
              tracks: tracksList
            };
          }),
        artists: (artistsData || [])
          .map(a => ({
            id: String(a.id),
            email: a.email || '',
            name: a.name || a.artist_name || '',
            spotifyLink: a.spotify_link || a.spotify_id || a.spotifyLink || '',
            appleMusicLink: a.apple_music_link || a.apple_music_id || a.appleMusicLink || '',
            instagramLink: a.instagram_link || a.instagram_url || a.instagramLink || '',
            defaultCLine: a.default_c_line || a.defaultCLine || '',
            defaultPLine: a.default_p_line || a.defaultPLine || ''
          })),
        labels: (labelsData || []).map(l => ({
          id: String(l.id),
          email: l.email || '',
          name: l.name || l.label_name || ''
        })),
        revenueReports: (revenueData || prev.revenueReports).map(r => ({
          id: String(r.id),
          email: r.email || '',
          month: r.month || '',
          amount: typeof r.amount === 'string' ? parseFloat(r.amount) : (r.amount || 0),
          breakdown: Array.isArray(r.breakdown) ? r.breakdown : [],
          currency: r.currency || 'INR'
        })),
        queries: (queriesData || [])
          .map(q => ({
            id: String(q.id),
            email: q.email || '',
            artistName: q.artist_name || q.artistName || '',
            queryText: q.query_text || q.message || q.queryText || '',
            status: q.status || 'Pending',
            replyText: q.reply_text || q.response || q.replyText || '',
            submittedAt: q.submitted_at || q.created_at || new Date().toISOString()
          })),
        oacApplications: (oacData || [])
          .map(o => ({
            id: String(o.id),
            email: o.email || '',
            artistName: o.artist_name || o.artistName || '',
            spotifyLink: o.spotify_link || o.channel_link || o.spotifyLink || '',
            youtubeLink: o.youtube_link || o.topic_channel_link || o.youtubeLink || '',
            fullName: o.full_name || o.fullName || o.artist_name || '',
            status: o.status || 'Pending',
            submittedAt: o.submitted_at || o.created_at || new Date().toISOString()
          })),
        payoutRequests: payoutsData 
          ? payoutsData.map(p => ({
              id: p.id,
              email: p.email,
              artistName: p.artist_name,
              amount: typeof p.amount === 'string' ? parseFloat(p.amount) : p.amount,
              currency: p.currency,
              paymentMethod: p.payment_method,
              paymentDetails: p.payment_details,
              submittedAt: p.submitted_at,
              status: p.status,
              feedback: p.feedback
            }))
          : prev.payoutRequests,
        notifications: notifData || prev.notifications
      }));

      // Find the logged-in user in uniqueUsers and set as currentUser so they have the latest database overrides
      const currentLoggedInEmail = userEmail.toLowerCase();
      const matchEmail = (isImpersonating && currentUser) ? currentUser.email.toLowerCase() : currentLoggedInEmail;
      const updatedUser = uniqueUsers.find(u => u.email.toLowerCase() === matchEmail);
      if (updatedUser) {
        if (!isImpersonating && !isAdmin && updatedUser.isApproved === false) {
          savePersistedSessionUser(null);
          setCurrentUser(null);
          return;
        }
        setCurrentUser(updatedUser);
        if (!isImpersonating) {
          savePersistedSessionUser(updatedUser);
        }
      }
    } catch (e) {
      console.error('Data load error:', e);
    } finally {
      setIsSyncingData(false);
    }
  };

  // Persist currentUser (non-impersonated) and currentTab across tab closes and reloads
  useEffect(() => {
    if (currentUser && !isImpersonating) {
      savePersistedSessionUser(currentUser);
    }
  }, [currentUser, isImpersonating]);

  useEffect(() => {
    if (currentUser && !isImpersonating) {
      savePersistedTab(currentTab);
    }
  }, [currentTab, currentUser, isImpersonating]);

  // Sync session on mount with Supabase Auth and/or persisted local session so closing tab keeps artists signed in
  useEffect(() => {
    const isAdminEmail = (email?: string) => {
      const e = email?.toLowerCase();
      return e === 'admin@g.g' || e === 'wavoralive@gmail.com' || e === 'wavoradashboard@gmail.com';
    };

    const initSupabaseSession = async () => {
      try {
        const { session } = await safeGetSession();
        const savedUser = getPersistedSessionUser();
        const savedTab = getPersistedTab();

        if (session?.user) {
          const u = session.user;
          const metadata = u.user_metadata || {};

          const mappedUser: User = {
            id: u.id,
            email: u.email!,
            artistName: metadata.artistName || savedUser?.artistName || u.email!.split('@')[0],
            plan: metadata.plan || savedUser?.plan || 'Basic',
            isApproved: metadata.isApproved !== undefined ? metadata.isApproved : true,
            registeredAt: u.created_at || savedUser?.registeredAt || new Date().toISOString()
          };

          updateState((prev) => {
            const exists = prev.users.some(existing => existing.email.toLowerCase() === mappedUser.email.toLowerCase());
            if (!exists) {
              return {
                ...prev,
                users: [...prev.users, mappedUser]
              };
            }
            return prev;
          });

          setCurrentUser(prev => prev && prev.email.toLowerCase() === mappedUser.email.toLowerCase() ? prev : mappedUser);
          savePersistedSessionUser(mappedUser);

          await loadSupabaseData(mappedUser.email, u.id);

          if (!savedTab) {
            setCurrentTab(isAdminEmail(mappedUser.email) ? 'admin-panel' : 'home');
          }
        } else if (savedUser) {
          // Restore artist/admin session even when Supabase auth token wasn't stored (e.g., direct credential login or token expiry)
          setCurrentUser(savedUser);
          await loadSupabaseData(savedUser.email, savedUser.id || 'restored-session');
          if (!savedTab) {
            setCurrentTab(isAdminEmail(savedUser.email) ? 'admin-panel' : 'home');
          }
        } else {
          // Pre-populate users list from database so LoginScreen has immediate access to registered accounts
          try {
            const { data: dbUsers } = await supabase.from('users').select('*');
            if (dbUsers && dbUsers.length > 0) {
              const loadedUsers: User[] = [];
              dbUsers.forEach((u: any) => {
                let overridePassword = undefined;
                let extractedPlanEndDate = undefined;
                const rawPLines = u.allowed_p_lines ? u.allowed_p_lines.split('|||') : [];
                const cleanPLines = rawPLines.filter((line: string) => {
                  if (line.startsWith('__PWD_OVERRIDE__:')) {
                    overridePassword = line.substring('__PWD_OVERRIDE__:'.length);
                    return false;
                  }
                  if (line.startsWith('__PLAN_END_DATE__:')) {
                    extractedPlanEndDate = line.substring('__PLAN_END_DATE__:'.length);
                    return false;
                  }
                  return true;
                });
                loadedUsers.push({
                  id: u.id,
                  email: u.email,
                  artistName: u.artist_name || u.email.split('@')[0],
                  plan: u.plan || 'Basic',
                  isApproved: u.is_approved !== undefined ? u.is_approved : true,
                  registeredAt: u.registered_at || new Date().toISOString(),
                  planStartDate: u.plan_start_date ? u.plan_start_date.split('T')[0] : undefined,
                  planEndDate: u.plan_end_date ? u.plan_end_date.split('T')[0] : extractedPlanEndDate,
                  password: overridePassword,
                  allowedCLines: u.allowed_c_lines ? u.allowed_c_lines.split('|||') : [],
                  allowedPLines: cleanPLines
                });
              });
              updateState(prev => {
                const map = new Map<string, User>();
                prev.users.forEach(u => map.set(u.email.toLowerCase(), u));
                loadedUsers.forEach(u => map.set(u.email.toLowerCase(), { ...map.get(u.email.toLowerCase()), ...u }));
                return {
                  ...prev,
                  users: Array.from(map.values())
                };
              });
            }
          } catch (e) {
            // Silently fallback if offline
          }
        }
      } catch (e) {
        console.error('Supabase Session Initializer Error:', e);
      }
    };
    initSupabaseSession();
  }, []);

  // Auto-login logic for testing or keep sessions alive if needed (defaults to null for real authentication view)
  const users = appState.users;
  const releases = appState.releases;
  const artists = appState.artists;
  const labels = appState.labels;
  const revenueReports = appState.revenueReports;
  const queries = appState.queries;
  const oacApplications = appState.oacApplications;
  const notifications = appState.notifications || [];

  // Filter count of active, non-dismissed notifications for the bell badge
  const [headerDismissedIds, setHeaderDismissedIds] = useState<string[]>([]);

  useEffect(() => {
    if (!currentUser) return;
    const loadDismissed = () => {
      try {
        const saved = localStorage.getItem(`wavora_dismissed_notif_${currentUser.email}`);
        setHeaderDismissedIds(saved ? JSON.parse(saved) : []);
      } catch {
        setHeaderDismissedIds([]);
      }
    };

    // Load initially
    loadDismissed();

    // Listen to sync events when they are dismissed inside the drawer or other widgets
    window.addEventListener('wavora_notifications_synced', loadDismissed);
    return () => window.removeEventListener('wavora_notifications_synced', loadDismissed);
  }, [currentUser, isNotifDrawerOpen]);

  const filteredNotifs = notifications.filter(notif => {
    if (!currentUser) return false;
    if (notif.targetType === 'Everyone') return true;
    if (notif.targetType === 'Plan') return notif.targetValue?.toLowerCase() === currentUser.plan?.toLowerCase();
    if (notif.targetType === 'Artist') return notif.targetValue?.toLowerCase() === currentUser.email?.toLowerCase();
    return false;
  });

  const activeNotifCount = filteredNotifs.filter(n => !headerDismissedIds.includes(n.id)).length;

  // Synchronization helpers
  const updateState = (updater: (prev: AppState) => AppState) => {
    setAppState((prev) => {
      const next = updater(prev);
      saveStoredData(next);
      return next;
    });
  };

  // Auth Callbacks
  const handleLogin = async (user: User) => {
    setCurrentUser(user);
    savePersistedSessionUser(user);
    setIsImpersonating(false);
    setRealAdminUser(null);
    const isAppAdmin = (email?: string) => {
      const e = email?.toLowerCase();
      return e === 'admin@g.g' || e === 'wavoralive@gmail.com' || e === 'wavoradashboard@gmail.com';
    };
    const defaultTab = isAppAdmin(user.email) ? 'admin-panel' : 'home';
    setCurrentTab(defaultTab);
    savePersistedTab(defaultTab);
    const { session } = await safeGetSession();
    await loadSupabaseData(user.email, session?.user?.id || user.id || 'admin-root');
  };

  const handleRegister = (newUser: User) => {
    updateState((prev) => ({
      ...prev,
      users: [...prev.users, newUser],
    }));
  };

  const handleLogout = async () => {
    try {
      await supabase.auth.signOut();
    } catch (e) {
      console.error('Signout Error:', e);
    }
    savePersistedSessionUser(null);
    try {
      localStorage.removeItem(ACTIVE_TAB_STORAGE_KEY);
    } catch {}
    setCurrentUser(null);
    setRealAdminUser(null);
    setIsImpersonating(false);
    setCurrentTab('home');
  };

  // Admin Actions
  const handleApproveUser = async (email: string) => {
    try {
      const { error } = await supabase.from('users').update({ is_approved: true }).eq('email', email);
      if (error) {
        console.error("Supabase user approval error:", error);
      }
    } catch (e) {
      console.warn("Supabase approval failed, updating local state only:", e);
    }
    updateState((prev) => ({
      ...prev,
      users: prev.users.map((u) => (u.email === email ? { ...u, isApproved: true } : u)),
    }));
  };

  const handleRejectUser = async (email: string) => {
    try {
      const { error } = await supabase.from('users').delete().eq('email', email);
      if (error) {
        console.error("Supabase user deletion error:", error);
      }
    } catch (e) {
      console.warn("Supabase user deletion failed, updating local state only:", e);
    }
    updateState((prev) => ({
      ...prev,
      users: prev.users.filter((u) => u.email !== email),
    }));
  };

  const handleDeleteUser = async (email: string) => {
    const cleanEmail = email.trim().toLowerCase();
    if (!cleanEmail || isAppAdmin(cleanEmail)) return;

    const targetUser = appState.users.find((u) => u.email.toLowerCase() === cleanEmail);

    // 1. Delete all releases owned by this user (cleans up R2 + Supabase Storage files and DB rows)
    const releaseIds = new Set<string>(
      appState.releases
        .filter((r) => r.email.toLowerCase() === cleanEmail)
        .map((r) => r.id)
    );
    try {
      const { data: dbUserReleases } = await supabase
        .from('releases')
        .select('id')
        .ilike('email', cleanEmail);
      (dbUserReleases || []).forEach((row: any) => {
        if (row?.id) releaseIds.add(String(row.id));
      });
    } catch (e) {
      console.warn('Could not query user releases prior to user deletion:', e);
    }

    for (const relId of releaseIds) {
      await handleDeleteRelease(relId);
    }

    // 2. Clean up child tables owned by this user
    const relatedTables = [
      'artists',
      'labels',
      'revenue_reports',
      'support_queries',
      'oac_applications',
      'payout_requests'
    ];
    for (const table of relatedTables) {
      try {
        await supabase.from(table).delete().ilike('email', cleanEmail);
      } catch (e) {
        console.warn(`Failed deleting user records from ${table}:`, e);
      }
    }

    // 3. Delete the user record from Supabase 'users' table
    try {
      const { error } = await supabase.from('users').delete().ilike('email', cleanEmail);
      if (error && targetUser?.id) {
        await supabase.from('users').delete().eq('id', targetUser.id);
      }
    } catch (e) {
      console.warn('Supabase user deletion failed, updating local state only:', e);
    }

    // 4. Exit impersonation if admin was inspecting this user
    if (isImpersonating && currentUser?.email.toLowerCase() === cleanEmail && realAdminUser) {
      setCurrentUser(realAdminUser);
      setRealAdminUser(null);
      setIsImpersonating(false);
    }

    // 5. Remove user and all associated data from local app state
    updateState((prev) => ({
      ...prev,
      users: prev.users.filter((u) => u.email.toLowerCase() !== cleanEmail),
      artists: prev.artists.filter((a) => a.email.toLowerCase() !== cleanEmail),
      labels: prev.labels.filter((l) => l.email.toLowerCase() !== cleanEmail),
      releases: prev.releases.filter((r) => r.email.toLowerCase() !== cleanEmail),
      revenueReports: prev.revenueReports.filter((rev) => rev.email.toLowerCase() !== cleanEmail),
      queries: prev.queries.filter((q) => q.email.toLowerCase() !== cleanEmail),
      oacApplications: prev.oacApplications.filter((o) => o.email.toLowerCase() !== cleanEmail),
      payoutRequests: (prev.payoutRequests || []).filter((p) => p.email.toLowerCase() !== cleanEmail),
    }));
  };

  const handleCreateUser = async (newUser: User): Promise<{ success: boolean; message: string }> => {
    const exists = appState.users.some(u => u.email.toLowerCase() === newUser.email.toLowerCase());
    if (exists) {
      return { success: false, message: 'This email is already in use.' };
    }

    try {
      // Create user auth in Supabase using the isolatedAdminSupabase client (which avoids logging out the admin session).
      let signedUpUser: any = null;
      try {
        const { data, error: signUpError } = await isolatedAdminSupabase.auth.signUp({
          email: newUser.email,
          password: newUser.password || 'password',
          options: {
            data: {
              artistName: newUser.artistName,
              plan: newUser.plan,
              isApproved: true,
              registeredAt: newUser.registeredAt || new Date().toISOString()
            }
          }
        });
        if (signUpError) {
          console.error("SignUp error:", signUpError);
        } else {
          signedUpUser = data;
        }
      } catch (authError) {
        console.warn("Auth signup threw, falling back to offline/mock:", authError);
      }

      // Add user to the users table
      try {
        const userDbId = (signedUpUser?.user?.id && /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(signedUpUser.user.id))
          ? signedUpUser.user.id
          : crypto.randomUUID();

        const { error: dbError } = await supabase.from('users').insert({
          id: userDbId,
          email: newUser.email,
          artist_name: newUser.artistName,
          plan: newUser.plan,
          is_approved: true,
          registered_at: newUser.registeredAt || new Date().toISOString()
        });
        if (dbError) {
          console.error("Database user insert error:", dbError);
        }
      } catch (dbError) {
        console.warn("Database user insert rejected, proceeding mock/offline:", dbError);
      }

      updateState((prev) => ({
        ...prev,
        users: [...prev.users, newUser],
      }));

      const emailRes = await sendEmailNotification({
        type: 'member_created',
        recipientEmail: newUser.email,
        artistName: newUser.artistName,
        plan: newUser.plan,
        password: newUser.password || 'password',
      });

      if (emailRes.sent) {
        return { success: true, message: 'User account created, pre-approved, and login credentials emailed!' };
      }
      if (emailRes.skipped) {
        return {
          success: true,
          message: 'User account created & pre-approved! (Configure Resend Secrets to email credentials automatically.)',
        };
      }
      return {
        success: true,
        message: `User account created & pre-approved! (Welcome email failed: ${emailRes.error || 'Unknown error'})`,
      };
    } catch (err: any) {
      return { success: false, message: 'Supabase link failure: ' + (err.message || err) };
    }
  };

  const handleUpdateReleaseStatus = async (releaseId: string, status: TrackStatus, feedback?: string) => {
    try {
      const { error } = await supabase.from('releases').update({ status, feedback: feedback || null }).eq('id', releaseId);
      if (error) {
        console.error("Supabase release status update error:", error);
      }
    } catch (e) {
      console.warn("Release update failed, updating locally only:", e);
    }

    const targetRelease = appState.releases.find((r) => r.id === releaseId);
    updateState((prev) => ({
      ...prev,
      releases: prev.releases.map((r) => 
        r.id === releaseId 
          ? { ...r, status, feedback: feedback || r.feedback } 
          : r
      ),
    }));

    if (targetRelease?.email) {
      if (status === 'Approved') {
        void sendEmailNotification({
          type: 'release_approved',
          recipientEmail: targetRelease.email,
          artistName: targetRelease.mainArtistName || 'Artist',
          albumName: targetRelease.albumName || 'Your Release',
          releaseDate: targetRelease.releaseDate,
        });
      } else if (status === 'Rejected') {
        void sendEmailNotification({
          type: 'release_rejected',
          recipientEmail: targetRelease.email,
          artistName: targetRelease.mainArtistName || 'Artist',
          albumName: targetRelease.albumName || 'Your Release',
          feedback: feedback || targetRelease.feedback,
        });
      } else if (status === 'Live') {
        void sendEmailNotification({
          type: 'release_live',
          recipientEmail: targetRelease.email,
          artistName: targetRelease.mainArtistName || 'Artist',
          albumName: targetRelease.albumName || 'Your Release',
        });
      }
    }
  };

  const handleUpdateRelease = async (releaseId: string, updates: Partial<Release>) => {
    try {
      let dbUpdates: any = {};
      if (updates.tracks !== undefined) dbUpdates.tracks = updates.tracks;
      if (updates.status !== undefined) dbUpdates.status = updates.status;
      if (updates.feedback !== undefined) dbUpdates.feedback = updates.feedback;
      if (updates.albumName !== undefined) dbUpdates.album_name = updates.albumName;
      if (updates.mainArtistName !== undefined) dbUpdates.main_artist_name = updates.mainArtistName;
      if (updates.genre !== undefined) dbUpdates.genre = updates.genre;
      if (updates.subGenre !== undefined) dbUpdates.sub_genre = updates.subGenre;
      if (updates.labelName !== undefined) dbUpdates.label_name = updates.labelName;
      if (updates.cLine !== undefined) dbUpdates.c_line = updates.cLine;
      if (updates.pLine !== undefined) dbUpdates.p_line = updates.pLine;
      if (updates.upc !== undefined) dbUpdates.upc = updates.upc;
      
      const { error } = await supabase.from('releases').update(dbUpdates).eq('id', releaseId);
      if (error) {
        console.error("Supabase release update error:", error);
      }
    } catch (e) {
      console.warn("Release full update failed, updating locally only:", e);
    }
    updateState((prev) => ({
      ...prev,
      releases: prev.releases.map((r) => 
        r.id === releaseId 
          ? { ...r, ...updates } 
          : r
      ),
    }));
  };

  const handleReplySupportQuery = async (queryId: string, replyText: string) => {
    try {
      const { error } = await supabase.from('support_queries').update({ status: 'Resolved', reply_text: replyText }).eq('id', queryId);
      if (error) {
        console.error("Supabase support query reply error:", error);
      }
    } catch (e) {
      console.warn("Query support reply failed, updating locally only:", e);
    }
    updateState((prev) => ({
      ...prev,
      queries: prev.queries.map((q) => 
        q.id === queryId 
          ? { ...q, status: 'Resolved' as const, replyText } 
          : q
      ),
    }));
  };

  const handleUpdateOacStatus = async (oacId: string, status: 'Approved' | 'Rejected') => {
    try {
      const { error } = await supabase.from('oac_applications').update({ status }).eq('id', oacId);
      if (error) {
        console.error("Supabase OAC status update error:", error);
      }
    } catch (e) {
      console.warn("OAC status update failed, updating locally only:", e);
    }
    updateState((prev) => ({
      ...prev,
      oacApplications: prev.oacApplications.map((app) => 
        app.id === oacId 
          ? { ...app, status } 
          : app
      ),
    }));
  };

  const handlePostRevenue = async (email: string, month: string, amount: number, releaseName: string, currency: 'USD' | 'INR' = 'USD') => {
    let targetUserId: string | null = null;
    try {
      const { data: targetUser } = await supabase.from('users').select('id').eq('email', email).maybeSingle();
      if (targetUser?.id && /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(targetUser.id)) {
        targetUserId = targetUser.id;
      }
    } catch (e) {
      console.warn("User lookup for revenue insertion failed:", e);
    }

    try {
      const insertPayload: any = {
        email,
        month,
        amount,
        currency,
        breakdown: [{ releaseName, amount }]
      };
      if (targetUserId) {
        insertPayload.user_id = targetUserId;
      }

      const { error } = await supabase.from('revenue_reports').insert(insertPayload);
      if (error) {
        console.error("Supabase revenue report insertion error:", error);
        // If failed due to user_id constraint, retry without user_id
        if (error.message.includes('user_id')) {
          await supabase.from('revenue_reports').insert({
            email,
            month,
            amount,
            currency,
            breakdown: [{ releaseName, amount }]
          });
        }
      }
    } catch (e) {
      console.warn("Revenue report insertion failed, saving to local state only:", e);
    }

    updateState((prev) => {
      // Find existing report for this user, month, and currency
      const existingIdx = prev.revenueReports.findIndex(
        r => r.email === email && r.month === month && (r.currency || 'USD') === currency
      );
      
      const newBreakdownItem = { releaseName, amount };
      
      let updatedReports = [...prev.revenueReports];
      
      if (existingIdx > -1) {
        // Append breakdown and add amount
        const currentRep = updatedReports[existingIdx];
        updatedReports[existingIdx] = {
          ...currentRep,
          amount: currentRep.amount + amount,
          breakdown: [...currentRep.breakdown, newBreakdownItem],
        };
      } else {
        // Insert brand new report block
        const newReport: RevenueReport = {
          id: crypto.randomUUID(),
          email,
          month,
          amount,
          currency,
          breakdown: [newBreakdownItem],
        };
        updatedReports = [newReport, ...updatedReports];
      }

      return {
        ...prev,
        revenueReports: updatedReports,
      };
    });
  };

  // Impersonating mechanics
  const isAppAdmin = (email?: string) => {
    const e = email?.toLowerCase();
    return e === 'admin@g.g' || e === 'wavoralive@gmail.com' || e === 'wavoradashboard@gmail.com';
  };

  const handleImpersonateUser = (targetUser: User) => {
    if (isAppAdmin(currentUser?.email)) {
      setRealAdminUser(currentUser);
    }
    setCurrentUser(targetUser);
    setIsImpersonating(true);
    setCurrentTab('home');
  };

  const handleExitImpersonation = () => {
    if (realAdminUser) {
      setCurrentUser(realAdminUser);
      setRealAdminUser(null);
    } else {
      // Fallback
      const admin = users.find(u => isAppAdmin(u.email));
      if (admin) setCurrentUser(admin);
    }
    setIsImpersonating(false);
    setCurrentTab('admin-panel');
  };

  const handleSavePassword = (currentPass: string, newPass: string) => {
    if (!currentUser) return { success: false, message: 'No active user session.' };
    
    // Find absolute exact current state of the user password to make sure current password matches
    const actualUser = appState.users.find(u => u.email.toLowerCase() === currentUser.email.toLowerCase());
    
    if (!actualUser) {
      return { success: false, message: 'User not found in roster statistics.' };
    }

    if (actualUser.password !== currentPass) {
      return { success: false, message: 'Incorrect current password.' };
    }

    // Save and persist password
    updateState((prev) => ({
      ...prev,
      users: prev.users.map((u) => 
        u.email.toLowerCase() === currentUser.email.toLowerCase() 
          ? { ...u, password: newPass } 
          : u
      ),
    }));

    // Update local state copy
    setCurrentUser((prevUser) => prevUser ? { ...prevUser, password: newPass } : null);

    return { success: true, message: 'Password updated successfully!' };
  };

  // Artist Actions
  const handleAddArtist = async (profile: ArtistProfile) => {
    let targetUserId: string | null = null;
    let artistId = profile.id;
    try {
      const { session } = await safeGetSession();
      
      // Target email determination
      const targetEmail = profile.email || currentUser?.email || session?.user?.email || '';

      if (session?.user?.id && /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(session.user.id)) {
        targetUserId = session.user.id;
      }

      const isActuallyAdmin = isAppAdmin(realAdminUser?.email) || isAppAdmin(currentUser?.email) || isAppAdmin(session?.user?.email);
      
      if (isActuallyAdmin && targetEmail !== (realAdminUser?.email || currentUser?.email || session?.user?.email)) {
        if (isImpersonating && currentUser && targetEmail === currentUser.email && currentUser.id && /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(currentUser.id)) {
          targetUserId = currentUser.id;
        } else {
          try {
            const { data: targetUser } = await supabase.from('users').select('id').eq('email', targetEmail).maybeSingle();
            if (targetUser?.id && /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(targetUser.id)) {
              targetUserId = targetUser.id;
            }
          } catch (e) {
            console.error("Error looking up target user id:", e);
          }
        }
      }

      const generatedId = crypto.randomUUID();
      const payload: any = {
        id: generatedId,
        email: targetEmail,
        name: profile.name,
        spotify_link: profile.spotifyLink,
        apple_music_link: profile.appleMusicLink,
        instagram_link: profile.instagramLink,
        default_c_line: profile.defaultCLine || null,
        default_p_line: profile.defaultPLine || null
      };

      if (targetUserId) {
        payload.user_id = targetUserId;
      }

      const { data, error } = await supabase.from('artists').insert(payload).select().maybeSingle();
      if (error) {
        console.warn("Inserting artist with custom payload failed, trying fallback:", error);
        // Fallback without user_id if FK failed
        const { data: fallbackData, error: fallbackError } = await supabase.from('artists').insert({
          id: generatedId,
          email: targetEmail,
          name: profile.name,
          spotify_link: profile.spotifyLink,
          apple_music_link: profile.appleMusicLink,
          instagram_link: profile.instagramLink,
        }).select().maybeSingle();
        if (fallbackError) {
          console.error("Artist fallback insert error:", fallbackError);
        } else if (fallbackData?.id) {
          artistId = String(fallbackData.id);
        }
      } else if (data?.id) {
        artistId = String(data.id);
      }
    } catch (e) {
      console.error("Artist insertion exception:", e);
    }

    updateState((prev) => ({
      ...prev,
      artists: [...prev.artists, { ...profile, id: artistId }],
    }));
  };

  const handleRemoveArtist = async (id: string) => {
    try {
      await supabase.from('artists').delete().eq('id', id);
    } catch (e) {
      console.error("Artist deletion error:", e);
    }
    updateState((prev) => ({
      ...prev,
      artists: prev.artists.filter((art) => art.id !== id),
    }));
  };

  const handleUpdateArtist = async (id: string, updates: Partial<ArtistProfile>) => {
    const baseUpdates: any = {
      ...(updates.name && { name: updates.name }),
      ...(updates.spotifyLink && { spotify_link: updates.spotifyLink }),
      ...(updates.appleMusicLink && { apple_music_link: updates.appleMusicLink }),
      ...(updates.instagramLink && { instagram_link: updates.instagramLink }),
    };

    try {
      const fullUpdates = {
        ...baseUpdates,
        ...(updates.defaultCLine !== undefined && { default_c_line: updates.defaultCLine }),
        ...(updates.defaultPLine !== undefined && { default_p_line: updates.defaultPLine })
      };
      const { error } = await supabase.from('artists').update(fullUpdates).eq('id', id);
      if (error) {
        console.warn("Updating artist custom lines failed, trying fallback without default lines:", error);
        const { error: fallbackError } = await supabase.from('artists').update(baseUpdates).eq('id', id);
        if (fallbackError) {
          console.error("Artist update fallback failed too:", fallbackError);
        }
      }
    } catch (e) {
      console.error("Artist update exception:", e);
    }

    updateState((prev) => ({
      ...prev,
      artists: prev.artists.map((art) => art.id === id ? { ...art, ...updates } : art),
    }));
  };

  const handleUpdateUser = async (email: string, updates: Partial<User>) => {
    const targetUser = appState.users.find(u => u.email.toLowerCase() === email.toLowerCase());
    
    // Determine target/base PLines
    let basePLines = updates.allowedPLines !== undefined ? updates.allowedPLines : (targetUser?.allowedPLines || []);
    
    // Filter out previously injected overrides
    let filteredPLines = basePLines.filter(line => 
      !line.startsWith('__PWD_OVERRIDE__:') && 
      !line.startsWith('__PLAN_END_DATE__:') && 
      !line.startsWith('__UPI_ID__:') && 
      !line.startsWith('__BANK_NAME__:') && 
      !line.startsWith('__BANK_ACC__:') && 
      !line.startsWith('__BANK_IFSC__:') && 
      !line.startsWith('__BANK_HOLDER__:')
    );
    
    // Collect active values for overrides
    const activePassword = updates.password !== undefined ? updates.password : targetUser?.password;
    const activePlanEndDate = updates.planEndDate !== undefined ? updates.planEndDate : targetUser?.planEndDate;
    const activeUpiId = updates.upiId !== undefined ? updates.upiId : targetUser?.upiId;
    const activeBankName = updates.bankName !== undefined ? updates.bankName : targetUser?.bankName;
    const activeBankAccountNo = updates.bankAccountNo !== undefined ? updates.bankAccountNo : targetUser?.bankAccountNo;
    const activeBankIfsc = updates.bankIfsc !== undefined ? updates.bankIfsc : targetUser?.bankIfsc;
    const activeBankHolderName = updates.bankHolderName !== undefined ? updates.bankHolderName : targetUser?.bankHolderName;
    
    let rawPLinesToCommit = [...filteredPLines];
    if (activePassword) {
      rawPLinesToCommit.push(`__PWD_OVERRIDE__:${activePassword}`);
    }
    // We used to pack planEndDate here. But let's also preserve it here for backward compatibility or let native DB take precedence.
    if (activePlanEndDate) {
      rawPLinesToCommit.push(`__PLAN_END_DATE__:${activePlanEndDate}`);
    }
    if (activeUpiId) {
      rawPLinesToCommit.push(`__UPI_ID__:${activeUpiId}`);
    }
    if (activeBankName) {
      rawPLinesToCommit.push(`__BANK_NAME__:${activeBankName}`);
    }
    if (activeBankAccountNo) {
      rawPLinesToCommit.push(`__BANK_ACC__:${activeBankAccountNo}`);
    }
    if (activeBankIfsc) {
      rawPLinesToCommit.push(`__BANK_IFSC__:${activeBankIfsc}`);
    }
    if (activeBankHolderName) {
      rawPLinesToCommit.push(`__BANK_HOLDER__:${activeBankHolderName}`);
    }

    const baseUpdates: any = {
      ...(updates.artistName && { artist_name: updates.artistName }),
      ...(updates.plan && { plan: updates.plan }),
      ...(updates.isApproved !== undefined && { is_approved: updates.isApproved }),
      ...(updates.registeredAt && { registered_at: updates.registeredAt }),
      ...(updates.planStartDate && { plan_start_date: updates.planStartDate }),
      ...(updates.planEndDate && { plan_end_date: updates.planEndDate }),
    };

    try {
      const fullUpdates = {
        ...baseUpdates,
        ...(updates.allowedCLines !== undefined && { allowed_c_lines: updates.allowedCLines.join('|||') }),
        allowed_p_lines: rawPLinesToCommit.join('|||')
      };
      const { error } = await supabase.from('users').update(fullUpdates).eq('email', email);
      if (error) {
        console.warn("Updating user allowed lines failed, trying fallback without them:", error);
        const { error: fallbackError } = await supabase.from('users').update(baseUpdates).eq('email', email);
        if (fallbackError) {
          console.error("User update fallback failed too:", fallbackError);
        }
      }
    } catch (e) {
      console.error("User update exception:", e);
    }

    updateState((prev) => {
      return {
        ...prev,
        users: prev.users.map((u) => u.email === email ? { 
          ...u, 
          ...updates,
          allowedCLines: updates.allowedCLines !== undefined ? updates.allowedCLines : u.allowedCLines,
          allowedPLines: filteredPLines
        } : u),
      };
    });

    if (currentUser?.email === email) {
      setCurrentUser(prev => prev ? {
        ...prev,
        ...updates,
        allowedCLines: updates.allowedCLines !== undefined ? updates.allowedCLines : prev.allowedCLines,
        allowedPLines: filteredPLines
      } : null);
    }
  };

  const handleAddPayoutRequest = async (
    amount: number,
    currency: 'USD' | 'INR',
    method: 'UPI' | 'Bank',
    details: { upiId?: string; bankName?: string; bankAccountNo?: string; bankIfsc?: string; bankHolderName?: string }
  ) => {
    if (!currentUser) return;
    const newRequest: PayoutRequest = {
      id: crypto.randomUUID(),
      email: currentUser.email,
      artistName: currentUser.artistName,
      amount,
      currency,
      paymentMethod: method,
      paymentDetails: details,
      submittedAt: new Date().toISOString(),
      status: 'Pending' as const
    };

    const { session } = await safeGetSession();
    if (session?.user) {
      try {
        const { error: insError } = await supabase.from('payout_requests').insert({
          id: newRequest.id,
          user_id: session.user.id,
          email: newRequest.email,
          artist_name: newRequest.artistName,
          amount: newRequest.amount,
          currency: newRequest.currency,
          payment_method: newRequest.paymentMethod,
          payment_details: newRequest.paymentDetails,
          submitted_at: newRequest.submittedAt,
          status: newRequest.status
        });
        if (insError) {
          console.error("Payout request insert error:", insError);
          alert(`System Error: Failed to sync payout request with the cloud database. ${insError.message}`);
        }
      } catch (e) {
        console.error("Payout request insert exception:", e);
      }
    } else {
      console.warn("No active session found. Saving payout request to local state only.");
    }

    updateState((prev) => ({
      ...prev,
      payoutRequests: [newRequest, ...(prev.payoutRequests || [])]
    }));
  };

  const handleUpdatePayoutRequest = async (id: string, status: 'Approved' | 'Rejected', feedback?: string) => {
    try {
      const { data, error: updErr } = await supabase.from('payout_requests').update({ status, feedback }).eq('id', id).select();
      if (updErr) {
        console.error("Payout request update error:", updErr);
        alert(`Failed to update payout status in the database: ${updErr.message}`);
      } else if (data && data.length === 0) {
        alert("Database update returned 0 rows! Update was blocked by Row Level Security permissions. Check your admin email casing.");
      } else {
        // Optional: uncomment below if you want visible confirmation
        // alert(`Successfully marked request ${id} as ${status}`);
      }
    } catch (e) {
      console.error("Payout request update error:", e);
    }
    updateState((prev) => ({
      ...prev,
      payoutRequests: (prev.payoutRequests || []).map(r => r.id === id ? { ...r, status, feedback } : r)
    }));
  };

  const handleAddLabel = async (label: Label) => {
    let targetUserId: string | null = null;
    let labelId = label.id || crypto.randomUUID();
    let syncError: string | null = null;

    try {
      const { session } = await safeGetSession();
      
      // Use the email specifically set on the label object
      const targetEmail = label.email || currentUser?.email || session?.user?.email || 'admin@g.g';

      if (session?.user?.id && /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(session.user.id)) {
        targetUserId = session.user.id;
      }

      // Look up target user ID if available
      try {
        const { data: targetUser } = await supabase.from('users').select('id').eq('email', targetEmail).maybeSingle();
        if (targetUser?.id && /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(targetUser.id)) {
          targetUserId = targetUser.id;
        }
      } catch (e) {
        console.error("Error looking up target user id for label:", e);
      }

      const generatedUuid = crypto.randomUUID();
      let insertSuccess = false;

      // Tier 1: Try with id (uuid), email, name, and user_id (if found)
      const payload1: any = {
        id: generatedUuid,
        email: targetEmail,
        name: label.name.trim(),
      };
      if (targetUserId) {
        payload1.user_id = targetUserId;
      }

      const { data: d1, error: err1 } = await supabase.from('labels').insert(payload1).select().maybeSingle();
      if (!err1) {
        insertSuccess = true;
        labelId = String(d1?.id || generatedUuid);
      } else {
        console.warn("Label insert Tier 1 failed:", err1.message);

        // Tier 2: Try without user_id (in case of FK constraint)
        const { data: d2, error: err2 } = await supabase.from('labels').insert({
          id: generatedUuid,
          email: targetEmail,
          name: label.name.trim()
        }).select().maybeSingle();

        if (!err2) {
          insertSuccess = true;
          labelId = String(d2?.id || generatedUuid);
        } else {
          console.warn("Label insert Tier 2 failed:", err2.message);

          // Tier 3: Try without explicit ID (if DB has serial/auto-gen ID)
          const { data: d3, error: err3 } = await supabase.from('labels').insert({
            email: targetEmail,
            name: label.name.trim()
          }).select().maybeSingle();

          if (!err3) {
            insertSuccess = true;
            labelId = String(d3?.id || generatedUuid);
          } else {
            console.warn("Label insert Tier 3 failed:", err3.message);

            // Tier 4: Try with label_name column name if column is named label_name
            const { data: d4, error: err4 } = await supabase.from('labels').insert({
              email: targetEmail,
              label_name: label.name.trim()
            }).select().maybeSingle();

            if (!err4) {
              insertSuccess = true;
              labelId = String(d4?.id || generatedUuid);
            } else {
              console.error("All Supabase label insert tiers failed:", err4.message);
              syncError = err4.message || err3.message || err2.message || err1.message;
            }
          }
        }
      }
    } catch (e: any) {
      console.error("Failed syncing label to Supabase:", e);
      syncError = e?.message || "Network exception";
    }

    // Always update client state so UI reflects new label immediately
    updateState((prev) => ({
      ...prev,
      labels: [...prev.labels.filter(l => l.name !== label.name), { ...label, id: labelId }],
    }));

    if (syncError) {
      throw new Error(`Database error: ${syncError}`);
    }
  };

  const handleRemoveLabel = async (id: string) => {
    try {
      const { error } = await supabase.from('labels').delete().eq('id', id);
      if (error) {
        console.warn("Supabase label delete by id failed, attempting delete by name fallback:", error);
        const targetLbl = appState.labels.find(l => l.id === id);
        if (targetLbl?.name) {
          await supabase.from('labels').delete().eq('name', targetLbl.name);
        }
      }
    } catch (e) {
      console.warn("Failed removing label from Supabase, updating locally only:", e);
    }
    updateState((prev) => ({
      ...prev,
      labels: prev.labels.filter((lbl) => lbl.id !== id),
    }));
  };

  const handleDeleteRelease = async (id: string) => {
    const resolveStorageKey = (raw?: string): string | null => {
      if (!raw) return null;
      const r2Key = extractR2Key(raw);
      if (r2Key && r2Key.includes('/')) return r2Key;
      const supabaseMarker = '/storage/v1/object/';
      if (raw.includes(supabaseMarker)) {
        const afterMarker = raw.split('/app-files/')[1];
        if (afterMarker) return decodeURIComponent(afterMarker.split('?')[0]);
      }
      return null;
    };

    // 1. Fetch the release (from local state or fallback DB query) to get its file paths
    let releaseToDelete = appState.releases.find(r => r.id === id);
    if (!releaseToDelete) {
      try {
        const { data } = await supabase.from('releases').select('*').eq('id', id).maybeSingle();
        if (data) {
          releaseToDelete = {
            id: data.id,
            email: data.email || '',
            albumName: data.album_name || '',
            type: data.type || 'Single',
            mainArtistName: data.main_artist_name || '',
            featureArtists: [],
            otherArtists: [],
            language: data.language || '',
            contentType: data.content_type || '',
            numTracks: data.num_tracks || 0,
            genre: data.genre || '',
            subGenre: data.sub_genre || '',
            releaseDate: data.release_date || '',
            coverArtUrl: data.cover_art_url || '',
            tracks: Array.isArray(data.tracks) ? data.tracks : [],
            status: data.status || 'Submitted',
            submittedAt: data.submitted_at || ''
          };
        }
      } catch (e) {
        console.warn('Could not fetch release metadata prior to deletion:', e);
      }
    }

    if (releaseToDelete) {
      const filesToDeleteSet = new Set<string>();

      const coverKey = resolveStorageKey(releaseToDelete.coverArtUrl) || resolveStorageKey(releaseToDelete.coverArtSignedUrl);
      if (coverKey) filesToDeleteSet.add(coverKey);

      if (Array.isArray(releaseToDelete.tracks)) {
        releaseToDelete.tracks.forEach(track => {
          const audioKey = resolveStorageKey(track.audioFileName) || resolveStorageKey(track.audioSignedUrl);
          if (audioKey) filesToDeleteSet.add(audioKey);
        });
      }

      const filesToDelete = Array.from(filesToDeleteSet);
      if (filesToDelete.length > 0) {
        try {
          if (isR2Configured) {
            await deleteFilesFromR2(filesToDelete);
          }
          await supabase.storage.from('app-files').remove(filesToDelete);
        } catch (e) {
          console.error('Failed to delete storage files', e);
        }
      }
    }

    // 2. Delete from DB
    try {
      const { error } = await supabase.from('releases').delete().eq('id', id);
      if (error) {
        console.error('Supabase release deletion error:', error);
      }
    } catch (e) {
      console.warn('Failed deleting release from Supabase, updating locally only:', e);
    }

    // 3. Update local state
    updateState((prev) => ({
      ...prev,
      releases: prev.releases.filter((r) => r.id !== id),
    }));
  };

  const handleEditRelease = (release: Release) => {
    setEditingRelease(release);
    setCurrentTab('new-release');
  };

  useEffect(() => {
    if (currentTab !== 'new-release') {
      setEditingRelease(null);
    }
  }, [currentTab]);

  const handleSubmitRelease = async (newRelease: Release) => {
    try {
      const { session } = await safeGetSession();
      const effectiveUserId = session?.user?.id || currentUser?.id || 'usr-' + Date.now();
      const effectiveEmail = currentUser?.email || session?.user?.email || '';

      // Ensure valid UUID for the database in case of legacy local state IDs
      let dbId = newRelease.id;
      const isUUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(dbId);
      if (!isUUID) {
        dbId = crypto.randomUUID();
        newRelease.id = dbId; // ensure local state matches
        console.warn(`Legacy ID format detected. Re-assigned standard UUID for database: ${dbId}`);
      }

      const payload: any = {
        id: dbId,
        user_id: effectiveUserId,
        email: effectiveEmail,
        album_name: newRelease.albumName,
        type: newRelease.type,
        main_artist_name: newRelease.mainArtistName,
        other_artists: newRelease.otherArtists,
        language: newRelease.language,
        content_type: newRelease.contentType,
        num_tracks: newRelease.numTracks,
        genre: newRelease.genre,
        sub_genre: newRelease.subGenre,
        label_name: newRelease.labelName,
        upc: newRelease.upc,
        content_id: newRelease.contentId || 'No',
        c_line: newRelease.cLine,
        p_line: newRelease.pLine,
        release_date: newRelease.releaseDate,
        cover_art_url: newRelease.coverArtUrl,
        tracks: newRelease.tracks,
        special_request: newRelease.specialRequest,
        status: newRelease.status || 'Submitted',
        submitted_at: newRelease.submittedAt || new Date().toISOString()
      };

      try {
        const fullPayload = {
          ...payload,
          feature_artists: newRelease.featureArtists
        };
        
        let firstError = null;
        // If editing AND it was a valid UUID, try updating. Otherwise, just insert it.
        if (editingRelease && isUUID) {
          const { error } = await supabase.from('releases').update(fullPayload).eq('id', dbId);
          firstError = error;
        } else {
          const { error } = await supabase.from('releases').insert(fullPayload);
          firstError = error;
        }

        if (firstError) {
          console.warn("First insert attempt failed, trying fallback serialize within other_artists", firstError);
          const fallbackPayload = {
            ...payload,
            other_artists: {
              serialized_other: newRelease.otherArtists,
              serialized_feature: newRelease.featureArtists
            }
          };
          
          let fallbackError = null;
          if (editingRelease && isUUID) {
             const { error } = await supabase.from('releases').update(fallbackPayload).eq('id', dbId);
             fallbackError = error;
          } else {
             const { error } = await supabase.from('releases').insert(fallbackPayload);
             fallbackError = error;
          }

          if (fallbackError) {
            console.error("Fallback operation also failed:", fallbackError);
          } else {
            console.log("Release saved to Supabase via fallback payload:", dbId);
          }
        } else {
          console.log("Release saved to Supabase successfully:", dbId);
        }
      } catch (e: any) {
        console.error("Release database exception:", e);
      }
    } catch (e) {
      console.warn("Auth initialization failed during release submit:", e);
    }

    let coverArtSignedUrl = newRelease.coverArtSignedUrl;
    try {
      if (newRelease.coverArtUrl && !newRelease.coverArtUrl.startsWith('http') && !newRelease.coverArtUrl.startsWith('blob:')) {
        if (isR2Configured) {
          const r2Url = await getR2FileUrl(newRelease.coverArtUrl, 86400);
          if (r2Url) {
            coverArtSignedUrl = r2Url;
          }
        }
        
        if (!coverArtSignedUrl || coverArtSignedUrl === newRelease.coverArtUrl) {
          const { data: urlData } = await supabase.storage.from('app-files').createSignedUrl(newRelease.coverArtUrl, 3600);
          if (urlData?.signedUrl) {
             coverArtSignedUrl = urlData.signedUrl;
          }
        }
      }
    } catch (e) {
      console.warn("Could not generate cover art signed URL online, keeping original:", e);
    }

    updateState((prev) => {
      const existingIdx = prev.releases.findIndex(r => r.id === newRelease.id);
      const newArray = [...prev.releases];
      if (existingIdx !== -1) {
        newArray[existingIdx] = { ...newRelease, coverArtSignedUrl };
      } else {
        newArray.unshift({ ...newRelease, coverArtSignedUrl });
      }
      return {
        ...prev,
        releases: newArray,
      };
    });

    // Trigger crazy music fact celebration modal with submitted release details!
    setSubmittedReleaseFactData({ ...newRelease, coverArtSignedUrl });

    // Dispatch email alert to Admin + submission confirmation to Artist
    void sendEmailNotification({
      type: 'release_submitted',
      recipientEmail: newRelease.email || currentUser?.email || '',
      artistName: newRelease.mainArtistName || currentUser?.artistName || 'Artist',
      albumName: newRelease.albumName || 'Untitled Release',
      releaseType: newRelease.type || 'Single',
      releaseDate: newRelease.releaseDate || 'TBD',
      releaseId: newRelease.id,
      numTracks: newRelease.numTracks || newRelease.tracks?.length || 1,
    });
  };

  const handleSubmitSupportQuery = async (queryText: string) => {
    if (!currentUser) return;
    const { session } = await safeGetSession();

    const newQuery: SupportQuery = {
      id: crypto.randomUUID(),
      email: currentUser.email,
      artistName: currentUser.artistName,
      queryText,
      submittedAt: new Date().toISOString(),
      status: 'Pending',
    };

    if (session?.user) {
      try {
        await supabase.from('support_queries').insert({
          user_id: session.user.id,
          email: currentUser.email,
          artist_name: currentUser.artistName,
          query_text: queryText,
          status: 'Pending',
          submitted_at: newQuery.submittedAt
        });
      } catch (e) {
        console.error("Support query insert error:", e);
      }
    } else {
      console.warn("No active session found. Saving support query to local state only.");
    }

    updateState((prev) => ({
      ...prev,
      queries: [newQuery, ...prev.queries],
    }));
  };

  const handleSubmitOacApplication = async (youtubeLink: string, spotifyLink: string, fullName: string) => {
    if (!currentUser) return;
    const { session } = await safeGetSession();

    const newOac: OacApplication = {
      id: crypto.randomUUID(),
      email: currentUser.email,
      artistName: currentUser.artistName,
      spotifyLink,
      youtubeLink,
      fullName,
      submittedAt: new Date().toISOString(),
      status: 'Pending',
    };

    if (session?.user) {
      try {
        await supabase.from('oac_applications').insert({
          user_id: session.user.id,
          email: currentUser.email,
          artist_name: currentUser.artistName,
          spotify_link: spotifyLink,
          youtube_link: youtubeLink,
          full_name: fullName,
          status: 'Pending',
          submitted_at: newOac.submittedAt
        });
      } catch (e) {
        console.error("OAC application insert error:", e);
      }
    } else {
      console.warn("No active session found. Saving OAC application to local state only.");
    }

    updateState((prev) => ({
      ...prev,
      oacApplications: [newOac, ...prev.oacApplications],
    }));
  };

  const handlePushNotification = async (newNotif: any) => {
    try {
      await supabase.from('notifications').insert({
        title: newNotif.title,
        message: newNotif.message,
        target_type: newNotif.targetType,
        target_value: newNotif.targetValue,
        severity: newNotif.severity,
        created_at: newNotif.createdAt
      });
    } catch (e) {
      console.warn("Could not push notification to Supabase, running local state only:", e);
    }

    updateState((prev) => ({
      ...prev,
      notifications: [newNotif, ...(prev.notifications || [])],
    }));
  };

  const handleDeleteNotification = async (notifId: string) => {
    try {
      await supabase.from('notifications').delete().eq('id', notifId);
    } catch (e) {
      console.warn("Could not delete notification from Supabase, running local state only:", e);
    }
    updateState((prev) => ({
      ...prev,
      notifications: (prev.notifications || []).filter(n => n.id !== notifId),
    }));
  };

  const handleDownloadFile = async (path: string) => {
    try {
      if (path.startsWith('http://') || path.startsWith('https://') || path.startsWith('blob:')) {
        window.open(path, '_blank');
        return;
      }
      if (isR2Configured) {
        try {
          const r2Url = await getR2FileUrl(path, 3600);
          if (r2Url) {
            window.open(r2Url, '_blank');
            return;
          }
        } catch (e) {
          console.warn('R2 download link generation failed, trying Supabase fallback:', e);
        }
      }
      const { data, error } = await supabase.storage.from('app-files').createSignedUrl(path, 60);
      if (error) throw error;
      if (data?.signedUrl) {
        window.open(data.signedUrl, '_blank');
      }
    } catch (err: any) {
      alert('Download Error: ' + err.message);
    }
  };

  const ensureMainArtistProfile = async (user: User, userId: string) => {
    if (user.email === 'admin@g.g' || user.email === 'wavoradashboard@gmail.com') return;
    
    // Check if user already has an artist profile with their main name
    // We check if THEY HAVE ANY artists first. If they have 0 artists, we definitely add the main one.
    // If they have artists, we check if one matches their artistName.
    const { data: existing } = await supabase.from('artists')
      .select('id')
      .eq('email', user.email)
      .eq('name', user.artistName);

    if (!existing || existing.length === 0) {
      await supabase.from('artists').insert({
        user_id: userId,
        email: user.email,
        name: user.artistName,
        spotify_link: 'https://open.spotify.com/artist/verify_required',
        apple_music_link: 'https://music.apple.com/artist/verify_required',
        instagram_link: 'https://instagram.com/verify_required'
      });
      // Refresh to reflect in UI
      await loadSupabaseData(user.email, userId);
    }
  };

  // Render view router based on currentTab
  const renderCurrentView = () => {
    if (!currentUser) return null;

    switch (currentTab) {
      case 'home':
        return (
          <DashboardHome
            currentUser={currentUser}
            releases={releases}
            revenueReports={revenueReports}
            setCurrentTab={setCurrentTab}
            onOpenRevenueModal={() => setIsRevenueModalOpen(true)}
            notifications={notifications}
          />
        );
      case 'new-release':
        return (
          <NewReleaseWizard
            currentUser={currentUser}
            managedArtists={artists}
            managedLabels={labels}
            onSubmitRelease={handleSubmitRelease}
            onAddArtist={handleAddArtist}
            setCurrentTab={setCurrentTab}
            editingRelease={editingRelease}
            onCancelEdit={() => {
              setEditingRelease(null);
              setCurrentTab('catalogue');
            }}
          />
        );
      case 'manage-artists':
        return (
          <ManageArtists
            currentUser={currentUser}
            users={users}
            managedArtists={artists}
            onAddArtist={handleAddArtist}
            onRemoveArtist={handleRemoveArtist}
            isImpersonating={isImpersonating}
          />
        );
      case 'member-pool':
        return (
          <MemberPool
            currentUser={currentUser}
            users={users}
            onImpersonateUser={handleImpersonateUser}
            onUpdateUser={handleUpdateUser}
            onDeleteUser={handleDeleteUser}
          />
        );
      case 'manage-labels':
        return (
          <ManageLabels
            currentUser={currentUser}
            users={users}
            managedLabels={labels}
            onAddLabel={handleAddLabel}
            onRemoveLabel={handleRemoveLabel}
            isImpersonating={isImpersonating}
          />
        );
      case 'catalogue':
        if (selectedReleaseForView) {
          return (
            <ReleaseSuccessView
              release={selectedReleaseForView}
              currentUser={currentUser}
              onViewCatalogue={() => setSelectedReleaseForView(null)}
              onNewRelease={() => {
                setSelectedReleaseForView(null);
                setCurrentTab('new-release');
              }}
            />
          );
        }
        return (
          <CatalogueView
            currentUser={currentUser}
            releases={releases}
            onDeleteRelease={handleDeleteRelease}
            onEditRelease={handleEditRelease}
            onViewReleaseDetails={(rel) => setSelectedReleaseForView(rel)}
          />
        );
      case 'revenue':
        return (
          <RevenuePage
            currentUser={currentUser}
            revenueReports={revenueReports}
            onOpenRevenueModal={() => setIsRevenueModalOpen(true)}
            payoutRequests={appState.payoutRequests || []}
            onAddPayoutRequest={handleAddPayoutRequest}
            onUpdateUser={handleUpdateUser}
          />
        );
      case 'support':
        return (
          <SupportPage
            currentUser={currentUser}
            supportQueries={queries}
            onSubmitSupportQuery={handleSubmitSupportQuery}
            oacApplications={oacApplications}
            onSubmitOacApplication={handleSubmitOacApplication}
          />
        );
      case 'admin-panel':
        return (
          <AdminPanel
            currentUser={currentUser}
            users={users}
            releases={releases}
            artists={artists}
            supportQueries={queries}
            oacApplications={oacApplications}
            onApproveUser={handleApproveUser}
            onRejectUser={handleRejectUser}
            onDeleteUser={handleDeleteUser}
            onCreateUser={handleCreateUser}
            onUpdateReleaseStatus={handleUpdateReleaseStatus}
            onUpdateRelease={handleUpdateRelease}
            onDeleteRelease={handleDeleteRelease}
            onReplySupportQuery={handleReplySupportQuery}
            onUpdateOacStatus={handleUpdateOacStatus}
            onPostRevenue={handlePostRevenue}
            onImpersonateUser={handleImpersonateUser}
            notifications={notifications}
            onPushNotification={handlePushNotification}
            onDeleteNotification={handleDeleteNotification}
            onDownloadFile={handleDownloadFile}
            onUpdateArtist={handleUpdateArtist}
            onUpdateUser={handleUpdateUser}
            labels={labels}
            onAddLabel={handleAddLabel}
            onRemoveLabel={handleRemoveLabel}
            payoutRequests={appState.payoutRequests || []}
            onUpdatePayoutRequest={handleUpdatePayoutRequest}
            onRefreshData={async () => {
              await loadSupabaseData(currentUser.email, currentUser.id || 'admin-root');
            }}
            isSyncing={isSyncingData}
            lastSyncTime={lastSyncTime}
            dbErrors={dbErrors}
          />
        );
      default:
        return (
          <div className="p-8 text-center text-gray-400">
            <h3 className="font-bold text-lg">Work in Progress</h3>
            <p className="text-xs mt-1">This module is under construction.</p>
          </div>
        );
    }
  };

  // Unauthenticated screen
  if (!currentUser) {
    return (
      <LoginScreen
        onLogin={handleLogin}
        onRegister={handleRegister}
        allUsers={users}
      />
    );
  }

  // Get active tab icon
  const getTabIcon = () => {
    switch (currentTab) {
      case 'home': return <Home className="w-4 h-4 text-[#6366F1]" />;
      case 'new-release': return <Disc className="w-4 h-4 text-[#6366F1]" />;
      case 'manage-artists': return <Users className="w-4 h-4 text-[#6366F1]" />;
      case 'member-pool': return <Users className="w-4 h-4 text-[#6366F1]" />;
      case 'manage-labels': return <Tags className="w-4 h-4 text-[#6366F1]" />;
      case 'catalogue': return <Layers className="w-4 h-4 text-[#6366F1]" />;
      case 'revenue': return <Landmark className="w-4 h-4 text-[#6366F1]" />;
      case 'support': return <HelpCircle className="w-4 h-4 text-[#6366F1]" />;
      default: return <Sparkles className="w-4 h-4 text-[#6366F1]" />;
    }
  };

  return (
    <div className="flex flex-col lg:flex-row h-[100dvh] w-full bg-transparent text-white font-sans overflow-hidden relative" id="app_root_layout">
      
      {/* Floating Ambient Glowing Orbs */}
      <div className="fixed inset-0 pointer-events-none overflow-hidden z-0">
        <motion.div 
          animate={{
            x: [0, 80, -40, 0],
            y: [0, -50, 60, 0],
            scale: [1, 1.2, 0.9, 1],
          }}
          transition={{
            duration: 25,
            repeat: Infinity,
            ease: "easeInOut"
          }}
          className="absolute top-1/4 left-1/4 w-[35rem] h-[35rem] rounded-full bg-indigo-500/10 blur-[120px]"
        />
        <motion.div 
          animate={{
            x: [0, -60, 80, 0],
            y: [0, 70, -50, 0],
            scale: [1, 0.9, 1.15, 1],
          }}
          transition={{
            duration: 30,
            repeat: Infinity,
            ease: "easeInOut",
            delay: 2
          }}
          className="absolute bottom-1/4 right-1/4 w-[40rem] h-[40rem] rounded-full bg-purple-500/10 blur-[150px]"
        />
        <motion.div 
          animate={{
            x: [0, 50, -30, 0],
            y: [0, 80, -40, 0],
            scale: [1, 1.1, 0.85, 1],
          }}
          transition={{
            duration: 20,
            repeat: Infinity,
            ease: "easeInOut",
            delay: 4
          }}
          className="absolute top-1/2 left-2/3 w-[30rem] h-[30rem] rounded-full bg-blue-500/5 blur-[100px]"
        />
      </div>

      {/* Sidebar Component */}
      <Sidebar
        currentTab={currentTab}
        setCurrentTab={setCurrentTab}
        currentUser={currentUser}
        onLogout={handleLogout}
        isImpersonating={isImpersonating}
        onExitImpersonation={handleExitImpersonation}
        isOpenMobile={isOpenMobile}
        setIsOpenMobile={setIsOpenMobile}
        isSidebarCollapsed={isSidebarCollapsed}
        setIsSidebarCollapsed={setIsSidebarCollapsed}
      />

      {/* Main viewport block */}
      <main className="flex-1 flex flex-col min-w-0 lg:p-4 overflow-hidden" id="app_main_wrapper">
        <div className="bg-[#0a0f1d] lg:border border-white/10 lg:rounded-[2rem] w-full h-full flex flex-col overflow-y-auto shadow-2xl shadow-indigo-500/10 relative">
        
        {/* Editorial Top Bar / Header - Conditionally hidden for New Release Wizard to prevent double headers */}
        {currentTab !== 'new-release' && (
          <header className="h-16 md:h-20 shrink-0 border-b border-white/10 flex items-center justify-between px-4 md:px-8 bg-[#070710] sticky top-0 z-30" id="editorial_top_bar">
          <div className="flex items-center gap-2 md:gap-3 animate-fade-in">
            {/* Mobile Nav Toggle */}
            <button
              type="button"
              onClick={() => setIsOpenMobile(true)}
              className="lg:hidden p-1.5 -ml-1 rounded-xl hover:bg-white/5 text-gray-400 hover:text-[#6366F1] transition cursor-pointer"
              id="btn_hamburger_mobile"
              title="Open Navigation"
            >
              <Menu className="w-5 h-5 md:w-6 md:h-6" />
            </button>
            {isSidebarCollapsed && (
              <button
                type="button"
                onClick={() => setIsSidebarCollapsed(false)}
                className="hidden lg:flex p-1.5 rounded-xl hover:bg-white/5 text-gray-400 hover:text-[#6366F1] transition cursor-pointer mr-2.5"
                id="btn_expand_sidebar"
                title="Expand Sidebar"
              >
                <Menu className="w-5 h-5 text-gray-400 hover:text-[#6366F1]" />
              </button>
            )}
            <div className="hidden md:block p-2 bg-white/5 border border-white/10 rounded-xl">
              {getTabIcon()}
            </div>
            <div className="text-left">
              <h1 className="text-sm md:text-2xl font-black tracking-tighter text-white flex items-center gap-1.5 md:gap-3">
                <span className="capitalize truncate max-w-[120px] md:max-w-none">{currentTab.replace('-', ' ')}</span>
                <span className="text-[#6366F1] text-[8px] md:text-xs">●</span>
                <span className="text-gray-500 font-medium text-[10px] md:text-sm tracking-widest uppercase hidden md:inline">
                  {currentTab === 'admin-panel' ? 'Administration Suite' : 'Workspace'}
                </span>
              </h1>
              <p className="text-[8px] md:text-[11px] text-gray-500 font-mono uppercase tracking-widest hidden sm:block mt-0.5">
                {(currentUser.email === 'admin@g.g' || currentUser.email === 'wavoradashboard@gmail.com') ? 'SYSTEM_ROOT_ADMIN_PORT' : `Artist UID: #${currentUser.email.split('@')[0].toUpperCase()}-WA`}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 md:gap-4">
            <div className="text-right hidden md:block">
              <p className="text-xs font-bold text-gray-350">{currentUser.artistName}</p>
              <p className="text-[10px] text-[#6366F1] flex items-center gap-1 justify-end font-mono">
                <span className="w-1.5 h-1.5 rounded-full bg-[#6366F1] animate-ping" />
                VERIFIED & ACTIVE
              </p>
            </div>

            {/* Premium Notification Bell Trigger with Badge */}
            <button
              type="button"
              onClick={() => setIsNotifDrawerOpen(true)}
              className="w-8 h-8 md:w-10 md:h-10 rounded-full bg-white/5 hover:bg-white/10 border border-white/10 hover:border-[#6366F1]/50 flex items-center justify-center relative transition-all cursor-pointer shadow-inner active:scale-95 group"
              id="btn_header_notification_bell"
              title="Open System Bulletins"
            >
              <Bell className="w-3.5 h-3.5 md:w-[18px] md:h-[18px] text-gray-400 group-hover:text-[#6366F1] transition-all group-hover:rotate-12" />
              {activeNotifCount > 0 && (
                <span 
                  className="absolute -top-0.5 -right-0.5 flex h-3.5 min-w-[14px] px-0.5 items-center justify-center rounded-full bg-red-500 text-[7px] md:text-[9px] font-black text-white leading-none ring-[2px] ring-[#070710] animate-pulse"
                  id="notif_header_badge_count"
                >
                  {activeNotifCount}
                </span>
              )}
            </button>

            {/* User Badge avatar - Clickable */}
            <button 
              type="button"
              onClick={() => setIsProfileOpen(true)}
              className="w-8 h-8 md:w-10 md:h-10 rounded-full bg-white/5 hover:bg-white/10 border border-white/10 hover:border-[#6366F1]/50 flex items-center justify-center font-bold text-[10px] md:text-xs text-[#6366F1] transition-all cursor-pointer shadow-inner active:scale-95 group relative"
              id="btn_header_profile_avatar"
              title="View Profile Suite"
            >
              <span className="group-hover:scale-105 transition-transform">
                {currentUser.artistName.charAt(0).toUpperCase()}
              </span>
              <span className="absolute -bottom-0.5 -right-0.5 w-2 md:w-2.5 h-2 md:h-2.5 bg-[#6366F1] border border-[#070710] rounded-full" />
            </button>
          </div>
        </header>
        )}

        {/* Dashboard Content Container */}
        <div className="p-4 md:p-6 lg:p-8 2xl:p-10 flex-1 max-w-[1600px] w-full mx-auto relative z-10" id="app_view_viewport">
          <AnimatePresence mode="wait">
            <motion.div
              key={currentTab}
              initial={{ opacity: 0, y: 15, scale: 0.99 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: -15, scale: 0.99 }}
              transition={{ duration: 0.22, ease: [0.16, 1, 0.3, 1] }}
              className="w-full h-full flex flex-col"
            >
              {renderCurrentView()}
            </motion.div>
          </AnimatePresence>
        </div>

        {/* Editorial Footer */}
        <footer className="py-4 px-6 lg:px-8 bg-transparent border-t border-white/10 flex flex-col lg:flex-row items-center justify-between text-[9px] uppercase tracking-[0.2em] text-gray-500 font-bold gap-3 mt-auto shrink-0" id="editorial_footer">
          <div className="flex gap-4 lg:gap-6">
            <span>v4.2.0-STABLE</span>
            <span>System Status: <span className="text-[#6366F1] underline">Operational</span></span>
          </div>
          <div className="flex flex-wrap gap-4 md:gap-6 justify-center">
            <button type="button" onClick={() => setCurrentTab('support')} className="hover:text-white cursor-pointer transition">Official Artist Channel Request</button>
            <span className="opacity-40">|</span>
            <span className="hover:text-white cursor-pointer">Legal & Copyright</span>
            <span className="opacity-40">|</span>
            <button type="button" onClick={() => setCurrentTab('support')} className="hover:text-white cursor-pointer transition">Contact Support Desk</button>
          </div>
        </footer>

        </div>
      </main>

      {currentUser && (
        <ProfileModal
          isOpen={isProfileOpen}
          onClose={() => setIsProfileOpen(false)}
          currentUser={currentUser}
          onSavePassword={handleSavePassword}
        />
      )}

      {currentUser && (
        <RevenueReportsModal
          isOpen={isRevenueModalOpen}
          onClose={() => setIsRevenueModalOpen(false)}
          currentUser={currentUser}
          revenueReports={revenueReports}
        />
      )}

      {currentUser && (
        <NotificationsDrawer
          isOpen={isNotifDrawerOpen}
          onClose={() => setIsNotifDrawerOpen(false)}
          currentUser={currentUser}
          notifications={notifications}
        />
      )}

      {/* Release Submission Crazy Music Lore Celebration Modal */}
      {submittedReleaseFactData && (
        <CrazyMusicFactModal
          isOpen={!!submittedReleaseFactData}
          onClose={() => setSubmittedReleaseFactData(null)}
          isSubmissionSuccess={true}
          releaseTitle={submittedReleaseFactData.albumName}
          artistName={submittedReleaseFactData.mainArtistName}
          coverArtUrl={submittedReleaseFactData.coverArtSignedUrl || submittedReleaseFactData.coverArtUrl}
          tracksCount={submittedReleaseFactData.tracks?.length || submittedReleaseFactData.numTracks}
        />
      )}
    </div>
  );
}
