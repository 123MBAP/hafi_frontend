import LoadingSpinner from '@/components/LoadingSpinner';
import {
  Briefcase,
  Calendar,
  Clock,
  Compass,
  DollarSign,
  MapPin,
  RefreshCw,
  ShieldCheck,
  Wallet,
  User,
  Users,
  CheckCircle,
  XCircle,
  AlertCircle,
  ArrowRight,
  X,
  Phone,
  Mail,
  Lock,
  type LucideIcon,
} from 'lucide-react';
import { useEffect, useState } from 'react';
import { useAuth } from '../context/AuthContext';
import { API_BASE } from '../api/apiClient';

export default function AgentDashboard() {
  const { token, fetchWithAutoLogout } = useAuth();

  const [loading, setLoading] = useState(true);
  const [refreshKey, setRefreshKey] = useState(0);
  const [data, setData] = useState<any>(null);
  const [error, setError] = useState('');
  // Agents who signed up through HafiConnect registration manage email and password on their account.
  const linkedAccount = Boolean(data?.agent?.linkedAccount);

  // Referral Claiming State
  const [claimCode, setClaimCode] = useState('');
  const [claiming, setClaiming] = useState(false);
  const [claimSuccess, setClaimSuccess] = useState('');
  const [claimError, setClaimError] = useState('');

  // Withdrawal State
  const [withdrawModalOpen, setWithdrawModalOpen] = useState(false);
  const [withdrawAmount, setWithdrawAmount] = useState('');
  const [withdrawPhone, setWithdrawPhone] = useState('');
  const [withdrawName, setWithdrawName] = useState('');
  const [withdrawing, setWithdrawing] = useState(false);
  const [withdrawSuccess, setWithdrawSuccess] = useState('');
  const [withdrawError, setWithdrawError] = useState('');

  // Sub-tab Navigation
  const [activeSubTab, setActiveSubTab] = useState<'overview' | 'profile'>('overview');

  // Configuration Settings State
  const [minWithdraw, setMinWithdraw] = useState(5000);
  const [rewardAmount, setRewardAmount] = useState(1000);

  // Profile Edit State
  const [profileName, setProfileName] = useState('');
  const [profileEmail, setProfileEmail] = useState('');
  const [profilePhone, setProfilePhone] = useState('');
  const [profileLocation, setProfileLocation] = useState('');
  const [profilePassword, setProfilePassword] = useState('');
  const [updatingProfile, setUpdatingProfile] = useState(false);
  const [isEditingProfile, setIsEditingProfile] = useState(false);
  const [profileSuccess, setProfileSuccess] = useState('');
  const [profileError, setProfileError] = useState('');

  useEffect(() => {
    let active = true;
    const fetchDashboard = async () => {
      if (!token) return;
      setLoading(true);
      setError('');

      try {
        const res = await fetchWithAutoLogout(`${API_BASE}/api/agent/dashboard`);
        if (!res.ok) {
          throw new Error('Failed to retrieve dashboard details');
        }
        const result = await res.json();
        if (active) {
          setData(result);
          setProfileName(result.agent?.fullName || '');
          setProfileEmail(result.agent?.email || '');
          setProfilePhone(result.agent?.phoneNumber || '');
          setProfileLocation(result.agent?.location || '');
        }

        const settingsRes = await fetch(`${API_BASE}/api/agent/settings`, {
          headers: { Authorization: `Bearer ${token}` }
        });
        if (settingsRes.ok && active) {
          const settings = await settingsRes.json();
          setMinWithdraw(settings.minimumWithdrawalAmount || 5000);
          setRewardAmount(settings.referralRewardAmount || 1000);
        }
      } catch (err: any) {
        console.error(err);
        if (active) {
          setError(err.message || 'Failed to connect to server');
        }
      } finally {
        if (active) {
          setLoading(false);
        }
      }
    };

    fetchDashboard();
    return () => {
      active = false;
    };
  }, [token, refreshKey]);

  const triggerRefresh = () => {
    setRefreshKey((prev) => prev + 1);
  };

  const handleClaimCode = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!claimCode.trim()) return;

    setClaiming(true);
    setClaimSuccess('');
    setClaimError('');

    try {
      const res = await fetch(`${API_BASE}/api/agent/claim-code`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ code: claimCode.trim() }),
      });

      const result = await res.json();
      if (!res.ok) {
        throw new Error(result.error || 'Failed to claim code');
      }

      setClaimSuccess(result.message);
      setClaimCode('');
      triggerRefresh();
    } catch (err: any) {
      setClaimError(err.message || 'Error claiming referral code.');
    } finally {
      setClaiming(false);
    }
  };

  const handleWithdraw = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!withdrawAmount || !withdrawPhone || !withdrawName) {
      setWithdrawError('All withdrawal fields are required.');
      return;
    }

    setWithdrawing(true);
    setWithdrawSuccess('');
    setWithdrawError('');

    try {
      const res = await fetch(`${API_BASE}/api/agent/withdraw`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          amount: parseFloat(withdrawAmount),
          phoneNumber: withdrawPhone.trim(),
          phoneName: withdrawName.trim(),
        }),
      });

      const result = await res.json();
      if (!res.ok) {
        throw new Error(result.error || 'Failed to submit withdrawal');
      }

      setWithdrawSuccess(result.message);
      setWithdrawAmount('');
      setWithdrawPhone('');
      setWithdrawName('');
      triggerRefresh();
      // Wait a moment then close modal
      setTimeout(() => {
        setWithdrawModalOpen(false);
        setWithdrawSuccess('');
      }, 2000);
    } catch (err: any) {
      setWithdrawError(err.message || 'Error processing withdrawal request.');
    } finally {
      setWithdrawing(false);
    }
  };

  const handleUpdateProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!profileName.trim() || !profileEmail.trim() || !profilePhone.trim() || !profileLocation.trim()) {
      setProfileError('All profile fields are required.');
      return;
    }

    setUpdatingProfile(true);
    setProfileSuccess('');
    setProfileError('');

    try {
      const res = await fetch(`${API_BASE}/api/agent/profile`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          fullName: profileName.trim(),
          email: profileEmail.trim().toLowerCase(),
          phoneNumber: profilePhone.trim(),
          location: profileLocation.trim(),
          password: profilePassword.trim() || undefined,
        }),
      });

      const result = await res.json();
      if (!res.ok) {
        throw new Error(result.error || 'Failed to update profile');
      }

      setProfileSuccess(result.message);
      setProfilePassword('');
      setIsEditingProfile(false);
      triggerRefresh();
    } catch (err: any) {
      setProfileError(err.message || 'Error updating profile details.');
    } finally {
      setUpdatingProfile(false);
    }
  };

  if (loading && refreshKey === 0) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gray-50 dark:bg-gray-950 text-black dark:text-white">
        <LoadingSpinner size="lg" message="Configuring Agent Portal..." variant="dots" />
      </div>
    );
  }

  if (error) {
    return (
      <div className="min-h-screen flex items-center justify-center px-4 bg-gray-50 dark:bg-gray-950">
        <div className={`${cardClass} text-center p-8 max-w-md w-full`}>
          <img src={HAFI_LOGO} alt="HafiConnect" className="h-10 w-auto mx-auto mb-5 object-contain" />
          <div className="w-12 h-12 mx-auto mb-4 rounded-full bg-red-50 dark:bg-red-500/10 flex items-center justify-center">
            <AlertCircle className="w-6 h-6 text-brand-red" />
          </div>
          <p className="font-extrabold text-lg text-black dark:text-white mb-1">Error Loading Dashboard</p>
          <p className="text-sm text-black/70 dark:text-gray-400 mb-6">{error}</p>
          <button onClick={triggerRefresh} className={btnPrimary}>
            Retry
          </button>
        </div>
      </div>
    );
  }

  const agent = data?.agent || {};
  const claims = data?.claims || [];
  const withdrawals = data?.withdrawals || [];

  const totalWithdrawn = withdrawals
    .filter((w: any) => w.status === 'approved')
    .reduce((sum: number, w: any) => sum + parseFloat(w.amount || 0), 0);

  const totalWithdrawalRequests = withdrawals.length;
  const totalClaims = claims.length;

  const stats = [
    { label: 'Total Withdrawn', value: `RWF ${totalWithdrawn.toLocaleString()}`, icon: DollarSign },
    { label: 'Withdrawal Requests', value: totalWithdrawalRequests, icon: Clock },
    { label: 'Referrals Claimed', value: totalClaims, icon: ShieldCheck },
  ];

  return (
    <div className="min-h-screen -mx-4 sm:mx-0 overflow-x-hidden transition-colors duration-200 bg-gray-50 dark:bg-gray-950 text-black dark:text-gray-100">
      <div className="max-w-7xl mx-auto py-6 sm:py-10 px-4 sm:px-6">

        {/* Hero header */}
        <section className="relative overflow-hidden rounded-3xl border border-gray-100 dark:border-gray-800 bg-gradient-to-b from-white via-white to-gray-50 dark:from-gray-900 dark:via-gray-900 dark:to-gray-950 shadow-sm p-6 sm:p-8 mb-6">
          <div className="pointer-events-none absolute -top-24 -right-24 w-72 h-72 rounded-full bg-brand-red/10 blur-3xl" />
          <div className="relative flex flex-col lg:flex-row lg:items-center lg:justify-between gap-6">
            <div className="min-w-0">
              <div className="flex items-center justify-between gap-4 mb-5">
                <img src={HAFI_LOGO} alt="HafiConnect" className="h-9 sm:h-10 w-auto object-contain" />
                <button
                  onClick={triggerRefresh}
                  className={`${btnSecondary} lg:hidden !px-3 !py-2`}
                  aria-label="Refresh portal"
                >
                  <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
                </button>
              </div>
              <p className="mb-2 text-xs sm:text-sm font-bold uppercase tracking-[0.2em] text-brand-red flex items-center gap-2">
                <span className="w-2 h-2 rounded-full bg-brand-red animate-pulse" />
                Agent Portal
              </p>
              <h1 className="text-3xl sm:text-4xl font-black leading-tight tracking-tight text-black dark:text-white">
                Welcome, {agent.fullName || agent.username}!
              </h1>
              <div className="mt-4 h-1 w-16 bg-brand-red rounded-full" />
              <p className="mt-4 text-sm sm:text-base text-black/70 dark:text-gray-400">
                Regional operations and directory verification dashboard
              </p>
              <div className="flex flex-wrap gap-2 mt-5">
                <InfoChip icon={MapPin} label="Sector" value={agent.location || 'Not set yet'} />
                <InfoChip icon={Phone} label="Phone" value={agent.phoneNumber || 'Not Set'} />
                <InfoChip icon={Mail} label="Email" value={agent.email} />
                <InfoChip icon={Calendar} label="Joined" value={new Date(agent.created_at).toLocaleDateString()} />
              </div>
            </div>

            <div className="flex flex-col gap-3 lg:items-end shrink-0">
              <div className="flex items-center gap-3 rounded-2xl bg-black dark:bg-white/5 dark:border dark:border-gray-800 text-white p-4 pr-6">
                <div className="w-11 h-11 rounded-xl bg-brand-red flex items-center justify-center shrink-0">
                  <ShieldCheck className="w-6 h-6 text-white" />
                </div>
                <div>
                  <p className="text-xs uppercase tracking-wider font-extrabold">Authorized Sector Agent</p>
                  <p className="text-[11px] text-white/70">Verified status allows listing curation.</p>
                </div>
              </div>
              <button onClick={triggerRefresh} className={`${btnSecondary} hidden lg:inline-flex`}>
                <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
                Refresh Portal
              </button>
            </div>
          </div>
        </section>

        {/* Tab Toggle */}
        <div className="inline-flex p-1 mb-6 rounded-xl bg-white dark:bg-gray-900 border border-gray-100 dark:border-gray-800 shadow-sm">
          {([
            { id: 'overview', label: 'Dashboard', icon: Briefcase },
            { id: 'profile', label: 'Profile Settings', icon: User },
          ] as const).map((tab) => (
            <button
              key={tab.id}
              onClick={() => setActiveSubTab(tab.id)}
              className={`flex items-center gap-2 px-4 sm:px-5 py-2 rounded-lg text-xs font-bold uppercase tracking-wider transition-all
                ${activeSubTab === tab.id
                  ? 'bg-brand-red text-white shadow-md'
                  : 'text-black/70 dark:text-gray-400 hover:text-brand-red dark:hover:text-red-400'}`}
            >
              <tab.icon className="w-4 h-4" />
              {tab.label}
            </button>
          ))}
        </div>

        {activeSubTab === 'overview' && (
          <div className="animate-fadeIn">
            {/* Action Block - Claim Referral and Account Balance */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4 sm:gap-6 mb-6">

              {/* Account Balance Card */}
              <div className="relative overflow-hidden rounded-2xl bg-black text-white p-6 flex flex-col justify-between shadow-xl border border-black dark:border-gray-800">
                <div className="pointer-events-none absolute -bottom-16 -right-16 w-48 h-48 rounded-full bg-brand-red/30 blur-2xl" />
                <div className="relative">
                  <div className="flex items-center justify-between mb-4">
                    <h4 className="text-xs font-bold uppercase tracking-[0.18em] text-white/70">
                      Account Balance
                    </h4>
                    <div className="w-9 h-9 rounded-xl bg-white/10 flex items-center justify-center">
                      <Wallet className="w-4 h-4 text-white" />
                    </div>
                  </div>
                  <h3 className="text-3xl sm:text-4xl font-black tracking-tight">
                    RWF {agent.balance?.toLocaleString()}
                  </h3>
                  <div className="mt-3 flex flex-wrap justify-between gap-2 text-[11px] font-bold uppercase tracking-wide">
                    <span className="text-white/60">From claimed registrations</span>
                    <span className="text-red-400">Min Cashout: RWF {minWithdraw.toLocaleString()}</span>
                  </div>
                </div>

                <button
                  onClick={() => setWithdrawModalOpen(true)}
                  className="relative mt-6 w-full py-3 rounded-xl bg-brand-red hover:bg-white hover:text-black text-white font-bold text-xs uppercase tracking-wider transition-all shadow-md active:scale-95 flex items-center justify-center gap-2"
                >
                  Request Withdrawal
                  <ArrowRight className="w-4 h-4" />
                </button>
              </div>

              {/* Claim Referral Card */}
              <div className={`${cardClass} md:col-span-2 p-6`}>
                <div className="flex items-center gap-3 mb-3">
                  <div className={iconTile}>
                    <Users className="w-5 h-5" />
                  </div>
                  <div>
                    <p className="text-[11px] font-bold uppercase tracking-[0.18em] text-brand-red">Earn rewards</p>
                    <h4 className="text-lg font-extrabold tracking-tight text-black dark:text-white">
                      Claim User Referral Code
                    </h4>
                  </div>
                </div>

                <form onSubmit={handleClaimCode} className="space-y-4">
                  <p className="text-sm text-black/70 dark:text-gray-400 leading-relaxed">
                    Enter the 8-character code (e.g. H0P98K34) given by the subscriber within 24 hours of their registration payment to claim your reward of <strong className="text-black dark:text-white">RWF {rewardAmount.toLocaleString()}</strong>.
                  </p>

                  <div className="flex flex-col sm:flex-row gap-2">
                    <input
                      type="text"
                      placeholder="e.g. H0P98K34"
                      value={claimCode}
                      onChange={(e) => setClaimCode(e.target.value.toUpperCase())}
                      disabled={claiming}
                      maxLength={15}
                      className={`${inputClass} flex-1 font-mono font-bold uppercase tracking-widest`}
                    />

                    <button
                      type="submit"
                      disabled={claiming || !claimCode.trim()}
                      className={btnPrimary}
                    >
                      {claiming ? 'Claiming...' : 'Claim Code'}
                    </button>
                  </div>

                  {/* Action Messages */}
                  {claimSuccess && <Notice kind="success" text={claimSuccess} />}
                  {claimError && <Notice kind="error" text={claimError} />}
                </form>
              </div>

            </div>

            {/* Stats Grid */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 mb-6">
              {stats.map((stat) => (
                <div
                  key={stat.label}
                  className={`${cardClass} p-5 flex items-center gap-4 hover:shadow-xl hover:-translate-y-0.5 transition-all duration-300`}
                >
                  <div className={iconTile}>
                    <stat.icon className="w-5 h-5" />
                  </div>
                  <div className="min-w-0">
                    <p className="text-[11px] font-bold uppercase tracking-wider text-black/60 dark:text-gray-400">{stat.label}</p>
                    <h3 className="text-2xl font-black tracking-tight mt-0.5 text-black dark:text-white truncate">{stat.value}</h3>
                  </div>
                </div>
              ))}
            </div>

            {/* Claimed Referrals & Withdrawal Requests Lists */}
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 sm:gap-6">

              {/* Claimed Referrals List */}
              <div className={`${cardClass} p-6`}>
                <SectionTitle eyebrow="Activity" title="Claimed Referral Codes" />

                {claims.length === 0 ? (
                  <EmptyState
                    icon={Compass}
                    title="No claimed referrals yet"
                    text="Claimed user codes will be logged here with dates and rewards."
                  />
                ) : (
                  <div className="space-y-3">
                    {claims.map((claim: any, idx: number) => (
                      <div key={idx} className={rowClass}>
                        <div className="min-w-0">
                          <span className="inline-block font-mono text-sm font-extrabold text-brand-red tracking-wider">
                            {claim.code}
                          </span>
                          <div className="mt-1 text-xs font-semibold text-black/80 dark:text-gray-300 break-words">
                            Registered User: {claim.user_name} ({claim.user_email})
                          </div>
                        </div>
                        <div className="text-right shrink-0">
                          <div className="text-xs font-extrabold text-emerald-600 dark:text-emerald-400">+1,000 RWF</div>
                          <div className="text-[11px] text-black/60 dark:text-gray-500 mt-0.5">
                            {new Date(claim.claimed_at).toLocaleDateString()}
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              {/* Withdrawal Requests List */}
              <div className={`${cardClass} p-6`}>
                <SectionTitle eyebrow="Payouts" title="Withdrawal Requests" />

                {withdrawals.length === 0 ? (
                  <EmptyState
                    icon={DollarSign}
                    title="No withdrawal requests found"
                    text="Requests submitted to admin will appear here with statuses."
                  />
                ) : (
                  <div className="space-y-3">
                    {withdrawals.map((w: any) => (
                      <div key={w.id} className={rowClass}>
                        <div className="min-w-0">
                          <div className="text-sm font-extrabold text-black dark:text-white">
                            RWF {parseFloat(w.amount).toLocaleString()}
                          </div>
                          <div className="text-[11px] font-bold uppercase text-black/60 dark:text-gray-400 mt-1 break-words">
                            To: {w.phone_name} ({w.phone_number})
                          </div>
                        </div>
                        <div className="text-right shrink-0">
                          <span
                            className={`inline-block text-[10px] font-bold uppercase tracking-wider px-2.5 py-1 rounded-full border
                              ${w.status === 'approved'
                                ? 'bg-emerald-50 text-emerald-700 border-emerald-200 dark:bg-emerald-500/10 dark:text-emerald-400 dark:border-emerald-500/20'
                                : w.status === 'rejected'
                                ? 'bg-red-50 text-brand-red border-red-200 dark:bg-red-500/10 dark:text-red-400 dark:border-red-500/20'
                                : 'bg-amber-50 text-amber-700 border-amber-200 dark:bg-amber-500/10 dark:text-amber-400 dark:border-amber-500/20'}`}
                          >
                            {w.status}
                          </span>
                          <div className="text-[11px] text-black/60 dark:text-gray-500 mt-2">
                            {new Date(w.created_at).toLocaleDateString()}
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>

            </div>
          </div>
        )}

        {/* Profile Settings Tab */}
        {activeSubTab === 'profile' && (
          <div className="max-w-2xl mx-auto animate-fadeIn">
            <div className={`${cardClass} p-6 sm:p-8`}>
              <SectionTitle eyebrow="Your details" title="Edit Agent Profile" />

              <form onSubmit={handleUpdateProfile} className="space-y-5">

                <div>
                  <label className={labelClass}>
                    Full Name
                  </label>
                  <input
                    type="text"
                    required
                    value={profileName}
                    onChange={(e) => setProfileName(e.target.value)}
                    disabled={!isEditingProfile || updatingProfile}
                    className={inputClass}
                  />
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
                  <div>
                    <label className={labelClass}>
                      Email Address
                    </label>
                    <input
                      type="email"
                      required
                      value={profileEmail}
                      onChange={(e) => setProfileEmail(e.target.value)}
                      disabled={!isEditingProfile || updatingProfile || linkedAccount}
                      title={linkedAccount ? 'This is your HafiConnect account email.' : undefined}
                      className={inputClass}
                    />
                  </div>

                  <div>
                    <label className={labelClass}>
                      Phone Number
                    </label>
                    <input
                      type="text"
                      required
                      value={profilePhone}
                      onChange={(e) => setProfilePhone(e.target.value)}
                      disabled={!isEditingProfile || updatingProfile}
                      className={inputClass}
                    />
                  </div>
                </div>

                <div>
                  <label className={labelClass}>
                    Location (Kigali Region Sector)
                  </label>
                  <select
                    value={profileLocation}
                    onChange={(e) => setProfileLocation(e.target.value)}
                    disabled={!isEditingProfile || updatingProfile}
                    required
                    className={inputClass}
                  >
                    <option value="" disabled>Choose your sector</option>
                    <option value="Kigali-Kimironko">Kigali-Kimironko</option>
                    <option value="Kigali-Kicukiro">Kigali-Kicukiro</option>
                    <option value="Kigali-Remera">Kigali-Remera</option>
                    <option value="Kigali-Kacyiru">Kigali-Kacyiru</option>
                    <option value="Kigali-Nyarugenge">Kigali-Nyarugenge</option>
                    <option value="Kigali-Gisozi">Kigali-Gisozi</option>
                    <option value="Kigali-Nyamirambo">Kigali-Nyamirambo</option>
                  </select>
                </div>

                {!linkedAccount && (
                <div>
                  <label className={labelClass}>
                    New Password (Optional)
                  </label>
                  <div className="relative">
                    <Lock className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 text-black/40 dark:text-gray-500 pointer-events-none" />
                    <input
                      type="password"
                      placeholder="Leave blank to keep current password"
                      value={profilePassword}
                      onChange={(e) => setProfilePassword(e.target.value)}
                      disabled={!isEditingProfile || updatingProfile}
                      className={`${inputClass} pl-10`}
                    />
                  </div>
                </div>
                )}
                {linkedAccount && (
                  <p className="flex items-start gap-2 text-xs text-black/70 dark:text-gray-400 rounded-xl bg-gray-50 dark:bg-gray-950 border border-gray-100 dark:border-gray-800 p-3">
                    <Lock className="w-4 h-4 shrink-0 text-brand-red" />
                    You sign in with your HafiConnect account. Change your email or password from your account settings.
                  </p>
                )}

                {/* Status Messages */}
                {profileSuccess && <Notice kind="success" text={profileSuccess} />}
                {profileError && <Notice kind="error" text={profileError} />}

                <div className="flex flex-col sm:flex-row gap-3 pt-2">
                  {!isEditingProfile ? (
                    <button
                      key="profile-edit-btn"
                      type="button"
                      onClick={(e) => {
                        e.preventDefault();
                        e.stopPropagation();
                        setIsEditingProfile(true);
                        setProfileSuccess('');
                        setProfileError('');
                      }}
                      className={`${btnPrimary} w-full`}
                    >
                      Edit Profile Settings
                    </button>
                  ) : (
                    <>
                      <button
                        key="profile-save-btn"
                        type="submit"
                        disabled={updatingProfile}
                        className={`${btnPrimary} flex-1`}
                      >
                        {updatingProfile ? 'Saving...' : 'Save Profile Changes'}
                      </button>
                      <button
                        key="profile-cancel-btn"
                        type="button"
                        onClick={(e) => {
                          e.preventDefault();
                          e.stopPropagation();
                          setIsEditingProfile(false);
                          setProfileSuccess('');
                          setProfileError('');
                          // Restore from data
                          setProfileName(agent.fullName || '');
                          setProfileEmail(agent.email || '');
                          setProfilePhone(agent.phoneNumber || '');
                          setProfileLocation(agent.location || '');
                          setProfilePassword('');
                        }}
                        disabled={updatingProfile}
                        className={`${btnSecondary} flex-1`}
                      >
                        Cancel
                      </button>
                    </>
                  )}
                </div>

              </form>
            </div>
          </div>
        )}

      </div>

      {/* Withdrawal Request Modal */}
      {withdrawModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm">
          <div className="w-full max-w-md rounded-2xl border border-gray-100 dark:border-gray-800 bg-white dark:bg-gray-900 text-black dark:text-white p-6 sm:p-7 shadow-2xl relative animate-fadeIn">
            <button
              onClick={() => setWithdrawModalOpen(false)}
              className="absolute top-4 right-4 p-1.5 rounded-lg text-black/60 dark:text-gray-400 hover:bg-gray-100 dark:hover:bg-gray-800 hover:text-brand-red transition-colors"
              aria-label="Close"
            >
              <X className="w-5 h-5" />
            </button>

            <img src={HAFI_LOGO} alt="HafiConnect" className="h-8 w-auto object-contain mb-4" />
            <p className="text-[11px] font-bold uppercase tracking-[0.18em] text-brand-red mb-1">Mobile money</p>
            <h3 className="text-xl font-extrabold tracking-tight mb-2">
              Request Balance Withdrawal
            </h3>
            <p className="text-sm text-black/70 dark:text-gray-400 mb-6 leading-relaxed">
              Submit a mobile money withdrawal request. Your current balance is <strong className="text-black dark:text-white">RWF {agent.balance?.toLocaleString()}</strong>. The minimum withdrawal amount is <strong className="text-black dark:text-white">RWF {minWithdraw.toLocaleString()}</strong>.
            </p>

            <form onSubmit={handleWithdraw} className="space-y-4">

              <div>
                <label className={labelClass}>
                  Amount to Withdraw (RWF)
                </label>
                <input
                  type="number"
                  required
                  placeholder={`Min: RWF ${minWithdraw}`}
                  value={withdrawAmount}
                  onChange={(e) => setWithdrawAmount(e.target.value)}
                  min={minWithdraw}
                  max={agent.balance}
                  disabled={withdrawing}
                  className={inputClass}
                />
              </div>

              <div>
                <label className={labelClass}>
                  Receiver Phone Number
                </label>
                <input
                  type="text"
                  required
                  placeholder="e.g. 078XXXXXXX"
                  value={withdrawPhone}
                  onChange={(e) => setWithdrawPhone(e.target.value)}
                  disabled={withdrawing}
                  className={inputClass}
                />
              </div>

              <div>
                <label className={labelClass}>
                  Phone Registered Name
                </label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Patrick Niyonsaba"
                  value={withdrawName}
                  onChange={(e) => setWithdrawName(e.target.value)}
                  disabled={withdrawing}
                  className={inputClass}
                />
              </div>

              {/* Status Messages */}
              {withdrawSuccess && <Notice kind="success" text={withdrawSuccess} />}
              {withdrawError && <Notice kind="error" text={withdrawError} />}

              <div className="flex gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => setWithdrawModalOpen(false)}
                  disabled={withdrawing}
                  className={`${btnSecondary} flex-1`}
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={withdrawing || !withdrawAmount || !withdrawPhone || !withdrawName}
                  className={`${btnPrimary} flex-1`}
                >
                  {withdrawing ? 'Submitting...' : 'Submit Request'}
                </button>
              </div>

            </form>
          </div>
        </div>
      )}

    </div>
  );
}

const HAFI_LOGO = 'https://res.cloudinary.com/vamxvage/image/upload/v1795690965/haficonnect_fuudvs.png';

const cardClass =
  'bg-white dark:bg-gray-900 border border-gray-100 dark:border-gray-800 rounded-2xl shadow-sm';
const rowClass =
  'p-3.5 rounded-xl border border-gray-100 dark:border-gray-800 bg-gray-50 dark:bg-gray-950/60 flex items-center justify-between gap-4 hover:border-red-200 dark:hover:border-red-500/30 transition-colors';
const iconTile =
  'w-11 h-11 shrink-0 rounded-xl bg-red-50 dark:bg-red-500/10 text-brand-red dark:text-red-400 flex items-center justify-center';
const labelClass =
  'block text-[11px] font-bold uppercase tracking-wider mb-1.5 text-black/70 dark:text-gray-400';
const inputClass =
  'w-full px-4 py-2.5 rounded-xl border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-950 text-black dark:text-white text-sm placeholder:text-black/40 dark:placeholder:text-gray-500 outline-none focus:border-brand-red focus:ring-2 focus:ring-brand-red/20 disabled:bg-gray-50 dark:disabled:bg-gray-900 disabled:text-black/60 dark:disabled:text-gray-400 disabled:cursor-not-allowed transition';
const btnPrimary =
  'inline-flex items-center justify-center gap-2 px-6 py-3 rounded-xl bg-brand-red hover:bg-black dark:hover:bg-white dark:hover:text-black text-white text-xs font-bold uppercase tracking-wider shadow-md transition-all active:scale-95 disabled:bg-gray-300 disabled:text-gray-500 dark:disabled:bg-gray-700 dark:disabled:text-gray-400 disabled:shadow-none disabled:cursor-not-allowed disabled:active:scale-100';
const btnSecondary =
  'inline-flex items-center justify-center gap-2 px-6 py-3 rounded-xl bg-white dark:bg-gray-900 border-2 border-black dark:border-gray-700 text-black dark:text-white hover:border-brand-red hover:text-brand-red dark:hover:border-red-500 dark:hover:text-red-400 text-xs font-bold uppercase tracking-wider transition-all disabled:opacity-60 disabled:cursor-not-allowed';

function InfoChip({ icon: Icon, label, value }: { icon: LucideIcon; label: string; value: string }) {
  return (
    <span className="inline-flex items-center gap-1.5 rounded-full border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-950 px-3 py-1.5 text-xs text-black/70 dark:text-gray-400 max-w-full">
      <Icon className="w-3.5 h-3.5 text-brand-red shrink-0" />
      {label}:
      <strong className="font-semibold text-black dark:text-gray-100 truncate">{value}</strong>
    </span>
  );
}

function SectionTitle({ eyebrow, title }: { eyebrow: string; title: string }) {
  return (
    <div className="mb-5">
      <p className="text-[11px] font-bold uppercase tracking-[0.18em] text-brand-red">{eyebrow}</p>
      <h3 className="text-lg sm:text-xl font-extrabold tracking-tight text-black dark:text-white">{title}</h3>
      <div className="mt-2 h-1 w-10 bg-brand-red rounded-full" />
    </div>
  );
}

function EmptyState({ icon: Icon, title, text }: { icon: LucideIcon; title: string; text: string }) {
  return (
    <div className="text-center py-10 px-4 rounded-xl border-2 border-dashed border-gray-200 dark:border-gray-800">
      <div className="w-12 h-12 mx-auto mb-3 rounded-full bg-gray-100 dark:bg-gray-800 flex items-center justify-center">
        <Icon className="w-6 h-6 text-black/40 dark:text-gray-500" />
      </div>
      <p className="text-sm font-bold text-black dark:text-white">{title}</p>
      <p className="text-xs text-black/60 dark:text-gray-400 mt-1">{text}</p>
    </div>
  );
}

function Notice({ kind, text }: { kind: 'success' | 'error'; text: string }) {
  const success = kind === 'success';
  const Icon = success ? CheckCircle : XCircle;
  return (
    <div
      className={`flex items-start gap-2 p-3 rounded-xl border text-xs font-semibold
        ${success
          ? 'bg-emerald-50 border-emerald-200 text-emerald-700 dark:bg-emerald-500/10 dark:border-emerald-500/20 dark:text-emerald-400'
          : 'bg-red-50 border-red-200 text-brand-red dark:bg-red-500/10 dark:border-red-500/20 dark:text-red-400'}`}
    >
      <Icon className="w-4 h-4 shrink-0" />
      <span>{text}</span>
    </div>
  );
}
