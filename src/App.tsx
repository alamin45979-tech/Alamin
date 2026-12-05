import { lazy, Suspense, useCallback, useEffect, useState } from 'react';
import { onAuthStateChanged, signInAnonymously, signInWithPopup, signOut, type User } from 'firebase/auth';
import { ErrorBoundary } from './components/ErrorBoundary';
import { LoginScreen } from './components/LoginScreen';
import { createDefaultPlatformLandingConfig } from './lib/defaults';
import { auth, googleAuthProvider } from './lib/firebase';
import { LanguageProvider, useLanguage } from './lib/i18n';
import {
  claimInstituteWithCredentials,
  ensureUserProfile,
  getInstituteById,
  getMemberRecord,
  getPlatformLandingConfig,
  isSuperAdminUser,
  listAllInstitutes,
} from './services/portalService';
import type { Institute, InstituteMember, PlatformLandingConfig } from './types/portal';

const PortalWorkspace = lazy(() =>
  import('./components/PortalWorkspace').then((m) => ({ default: m.PortalWorkspace }))
);
const SuperAdminConsole = lazy(() =>
  import('./components/SuperAdminConsole').then((m) => ({ default: m.SuperAdminConsole }))
);

const LANDING_CACHE_KEY = 'ip_landing_cfg_v1';
const SESSION_HINT_KEY = 'ip_has_session_v1';

function readCachedLandingConfig(): PlatformLandingConfig {
  const fallback: PlatformLandingConfig = {
    ...createDefaultPlatformLandingConfig(),
    updatedByUid: 'system',
  };
  try {
    const raw = window.localStorage.getItem(LANDING_CACHE_KEY);
    if (!raw) return fallback;
    const parsed = JSON.parse(raw) as Partial<PlatformLandingConfig>;
    return { ...fallback, ...parsed };
  } catch {
    return fallback;
  }
}

function readSessionHint(): boolean {
  try {
    return window.localStorage.getItem(SESSION_HINT_KEY) === '1';
  } catch {
    return false;
  }
}

function writeSessionHint(active: boolean) {
  try {
    if (active) window.localStorage.setItem(SESSION_HINT_KEY, '1');
    else window.localStorage.removeItem(SESSION_HINT_KEY);
  } catch {
    // Ignore storage quota / private-mode errors
  }
}

function PortalApp() {
  const { tx } = useLanguage();
  const [authReady, setAuthReady] = useState(() => !readSessionHint());
  const [currentUser, setCurrentUser] = useState<User | null>(null);
  const [busy, setBusy] = useState(false);
  const [authError, setAuthError] = useState<string | null>(null);

  const [isSuperAdmin, setIsSuperAdmin] = useState(false);
  const [institutes, setInstitutes] = useState<Institute[]>([]);
  const [loadingInstitutes, setLoadingInstitutes] = useState(false);

  const [activeInstitute, setActiveInstitute] = useState<Institute | null>(null);
  const [activeMember, setActiveMember] = useState<InstituteMember | null>(null);
  const [isSupportMode, setIsSupportMode] = useState(false);
  const [landingConfig, setLandingConfig] = useState<PlatformLandingConfig>(readCachedLandingConfig);

  useEffect(() => {
    let active = true;
    getPlatformLandingConfig()
      .then((cfg) => {
        if (!active) return;
        setLandingConfig(cfg);
        try {
          window.localStorage.setItem(LANDING_CACHE_KEY, JSON.stringify(cfg));
        } catch {
          // Ignore storage quota errors (e.g. very large base64 logo)
        }
      })
      .catch(() => {
        // Fallback silently to defaults if config doc is not yet initialized
      });
    return () => {
      active = false;
    };
  }, []);

  const refreshSuperAdminData = useCallback(async () => {
    setLoadingInstitutes(true);
    try {
      const list = await listAllInstitutes();
      setInstitutes(list);
    } finally {
      setLoadingInstitutes(false);
    }
  }, []);

  const syncSignedInUser = useCallback(
    async (user: User) => {
      const superAdminFlag = isSuperAdminUser(user);
      setIsSuperAdmin(superAdminFlag);

      if (superAdminFlag) {
        // Trigger data load in background so Super Admin Console appears immediately
        void ensureUserProfile(user).catch(() => undefined);
        void refreshSuperAdminData();
        return;
      }

      const profile = await ensureUserProfile(user);
      if (profile.activeInstituteId) {
        const [inst, mem] = await Promise.all([
          getInstituteById(profile.activeInstituteId),
          getMemberRecord(profile.activeInstituteId, user.uid),
        ]);
        if (inst && mem && mem.active) {
          setActiveInstitute(inst);
          setActiveMember(mem);
          setIsSupportMode(false);
          return;
        }
      }
      setActiveInstitute(null);
      setActiveMember(null);
    },
    [refreshSuperAdminData]
  );

  useEffect(() => {
    const fallbackTimer = window.setTimeout(() => {
      setAuthReady(true);
    }, 3500);

    const unsub = onAuthStateChanged(auth, async (user) => {
      window.clearTimeout(fallbackTimer);
      setCurrentUser(user);
      setAuthError(null);
      if (user) {
        writeSessionHint(true);
        const sa = isSuperAdminUser(user);
        setIsSuperAdmin(sa);
        void import(sa ? './components/SuperAdminConsole' : './components/PortalWorkspace');
        setAuthReady(true);
        try {
          await syncSignedInUser(user);
        } catch (err) {
          setAuthError(err instanceof Error ? err.message : 'Failed to load portal session.');
        }
      } else {
        writeSessionHint(false);
        setIsSuperAdmin(false);
        setInstitutes([]);
        setActiveInstitute(null);
        setActiveMember(null);
        setIsSupportMode(false);
        setAuthReady(true);
      }
    });
    return () => {
      window.clearTimeout(fallbackTimer);
      unsub();
    };
  }, [syncSignedInUser]);

  const handleGoogleLogin = async () => {
    setBusy(true);
    setAuthError(null);
    try {
      const cred = await signInWithPopup(auth, googleAuthProvider);
      if (isSuperAdminUser(cred.user)) {
        setCurrentUser(cred.user);
        setIsSuperAdmin(true);
        return;
      }
      await syncSignedInUser(cred.user);
      const profile = await ensureUserProfile(cred.user);
      if (!profile.activeInstituteId) {
        setAuthError(
          tx(
            'Your Google account is verified, but not yet linked to an institute. Enter the Institute Username and Password issued by the Super Admin above.',
            'আপনার গুগল অ্যাকাউন্ট যাচাই হয়েছে, তবে এখনো কোনো প্রতিষ্ঠানের সাথে যুক্ত নয়। অনুগ্রহ করে সুপার অ্যাডমিনের দেওয়া ইউজারনেম ও পাসওয়ার্ড দিয়ে লগইন করুন।'
          )
        );
      }
    } catch (err) {
      setAuthError(
        err instanceof Error
          ? err.message
          : tx('Google sign-in failed.', 'গুগল সাইন-ইন ব্যর্থ হয়েছে।')
      );
    } finally {
      setBusy(false);
    }
  };

  const handleInstituteCredentialLogin = async (username: string, password: string) => {
    setBusy(true);
    setAuthError(null);
    // Pre-fetch PortalWorkspace chunk in parallel with auth verification
    void import('./components/PortalWorkspace');
    let createdAnonSession = false;
    try {
      let user = auth.currentUser;
      if (!user) {
        const cred = await signInAnonymously(auth);
        user = cred.user;
        createdAnonSession = true;
      }
      await ensureUserProfile(user);
      const { institute, member } = await claimInstituteWithCredentials(user, username, password);
      setActiveInstitute(institute);
      setActiveMember(member);
      setIsSupportMode(false);
    } catch (err) {
      if (createdAnonSession && auth.currentUser?.isAnonymous) {
        await signOut(auth).catch(() => undefined);
      }
      const msg =
        err instanceof Error
          ? err.message
          : tx('Unable to verify institute credentials.', 'প্রতিষ্ঠানের তথ্য যাচাই করা যায়নি।');
      if (msg === 'INVALID_CREDENTIALS') {
        setAuthError(
          tx(
            'Invalid Institute Username or Password. Please verify with your Super Admin.',
            'ইউজারনেম অথবা পাসওয়ার্ড সঠিক নয়। অনুগ্রহ করে সুপার অ্যাডমিনের সাথে যোগাযোগ করুন।'
          )
        );
      } else if (msg === 'CREDENTIAL_INACTIVE') {
        setAuthError(
          tx(
            'These credentials have been deactivated. Please request updated credentials.',
            'এই লগইন তথ্য নিষ্ক্রিয় করা হয়েছে। নতুন পাসওয়ার্ডের জন্য যোগাযোগ করুন।'
          )
        );
      } else if (msg.includes('Missing or insufficient permissions')) {
        setAuthError(
          tx(
            'This institute workspace is currently suspended or access is restricted. Contact your administrator.',
            'এই প্রতিষ্ঠানের পোর্টালটি সাময়িকভাবে স্থগিত বা সীমাবদ্ধ রয়েছে। প্রশাসকের সাথে যোগাযোগ করুন।'
          )
        );
      } else {
        setAuthError(msg);
      }
    } finally {
      setBusy(false);
    }
  };

  const handleSignOut = async () => {
    setBusy(true);
    try {
      await signOut(auth);
      setActiveInstitute(null);
      setActiveMember(null);
      setIsSupportMode(false);
    } finally {
      setBusy(false);
    }
  };

  const handleOpenInstitutePortal = async (institute: Institute) => {
    setActiveInstitute(institute);
    setActiveMember(null);
    setIsSupportMode(true);
  };

  const handleExitSupportMode = () => {
    setActiveInstitute(null);
    setIsSupportMode(false);
    void refreshSuperAdminData();
  };

  const workspaceFallback = (
    <div className="min-h-screen bg-slate-50 flex flex-col items-center justify-center gap-3">
      <div className="w-8 h-8 rounded-full border-2 border-[#bfdbfe] border-t-[#2563eb] animate-spin" />
      <div className="text-xs font-semibold text-slate-600">
        {tx('Opening Institute Portal...', 'ইনস্টিটিউট পোর্টাল চালু হচ্ছে...')}
      </div>
    </div>
  );

  if (!authReady) {
    return workspaceFallback;
  }

  if (currentUser && activeInstitute) {
    return (
      <Suspense fallback={workspaceFallback}>
        <PortalWorkspace
          institute={activeInstitute}
          currentUid={currentUser.uid}
          currentEmail={currentUser.email || activeMember?.username || activeInstitute.portalUsername}
          currentDisplayName={
            isSupportMode
              ? tx('Super Admin', 'সুপার অ্যাডমিন')
              : activeMember?.displayName || activeInstitute.principalName || activeInstitute.name
          }
          currentRole={isSupportMode ? 'superadmin' : activeMember?.role || 'staff'}
          isSupportMode={isSupportMode}
          onExitSupportMode={handleExitSupportMode}
          onSignOut={handleSignOut}
          onInstitutePatched={(patch) =>
            setActiveInstitute((prev) => (prev ? { ...prev, ...patch } : prev))
          }
        />
      </Suspense>
    );
  }

  if (currentUser && isSuperAdmin) {
    return (
      <Suspense fallback={workspaceFallback}>
        <SuperAdminConsole
          superAdminUid={currentUser.uid}
          superAdminEmail={currentUser.email || ''}
          institutes={institutes}
          loading={loadingInstitutes}
          landingConfig={landingConfig}
          onLandingConfigUpdated={(next) => {
            setLandingConfig(next);
            try {
              window.localStorage.setItem(LANDING_CACHE_KEY, JSON.stringify(next));
            } catch {
              // Ignore storage quota errors
            }
          }}
          onRefresh={refreshSuperAdminData}
          onOpenInstitutePortal={handleOpenInstitutePortal}
          onSignOut={handleSignOut}
        />
      </Suspense>
    );
  }

  return (
    <LoginScreen
      loading={busy}
      error={authError}
      signedInEmail={currentUser?.email || null}
      landingConfig={landingConfig}
      onInstituteCredentialLogin={handleInstituteCredentialLogin}
      onGoogleLogin={handleGoogleLogin}
      onSignOut={handleSignOut}
    />
  );
}

export default function App() {
  return (
    <ErrorBoundary>
      <LanguageProvider>
        <PortalApp />
      </LanguageProvider>
    </ErrorBoundary>
  );
}
