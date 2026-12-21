import { notify } from '@/utils/notify';

import NestedFeatureBuilder from '@/components/NestedFeatureBuilder';
import AdminSubscriptionReports from '@/components/DashboardParts/AdminParts/AdminSubscriptionReports';
import AdminSellerCategories from '@/components/DashboardParts/AdminParts/AdminSellerCategories';
import LoadingSpinner from '@/components/LoadingSpinner';
import RichTextEditor from '@/components/ui/RichTextEditor';
import { stripRichText } from '@/utils/richText';
import { useAuth } from '@/context/AuthContext';
import { useDarkMode } from '@/context/DarkMode';
import { ServiceFeature } from '@/types/features';
import { jwtDecode } from 'jwt-decode';
import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';

import {
  AlertCircle,
  ArrowRight,
  BarChart3,
  Check,
  Database,
  Edit3,
  FileText,
  Image as ImageIcon,
  Layers,
  LayoutGrid,
  LogOut,
  Package,
  Plus,
  Save,
  Settings,
  Shield,
  ShoppingBag,
  Store,
  Tag,
  ToggleLeft,
  ToggleRight,
  Trash2,
  Users,
  X
} from 'lucide-react';
import { API_BASE } from '../api/apiClient';

const HAFI_LOGO = 'https://res.cloudinary.com/vamxvage/image/upload/v1795690965/haficonnect_fuudvs.png';

interface Service {
  id: string;
  title: string;
  description: string;
  image: string;
  custom_type?: string;
  specific_features?: boolean;
  no_navigation?: boolean;
  free_plan?: boolean;
  features?: ServiceFeature[];
}

interface MarketProductCat {
  id: string;
  name: string;
  description: string;
  image_url: string;
}

interface UploadCategory {
  id: number;
  name: string;
  type: 'product' | 'service';
  created_at?: string;
  updated_at?: string;
}

export default function AdminDashboard() {
  const { darkMode } = useDarkMode();
  // Service fields
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [image, setImage] = useState('');
  const [customType, setCustomType] = useState('general');
  const [services, setServices] = useState<Service[]>([]);
  const [editingServiceId, setEditingServiceId] = useState<string | null>(null);
  const [editServiceTitle, setEditServiceTitle] = useState('');
  const [editServiceDescription, setEditServiceDescription] = useState('');
  const [editServiceImage, setEditServiceImage] = useState('');
  const [editCustomType, setEditCustomType] = useState('general');
  const [editSpecificFeatures, setEditSpecificFeatures] = useState(false);
  const [editNoNavigation, setEditNoNavigation] = useState(false);
  const [editFreePlan, setEditFreePlan] = useState(false);
  const [editFeaturesList, setEditFeaturesList] = useState<ServiceFeature[]>([]);

  const [specificFeatures, setSpecificFeatures] = useState<boolean>(false);
  const [noNavigation, setNoNavigation] = useState<boolean>(false);
  const [freePlan, setFreePlan] = useState<boolean>(false);
  const [featuresList, setFeaturesList] = useState<ServiceFeature[]>([]);

  // Market Product Category fields
  const [productCatName, setProductCatName] = useState('');
  const [productCatDescription, setProductCatDescription] = useState('');
  const [productCatImageUrl, setProductCatImageUrl] = useState('');
  const [marketProductCats, setMarketProductCats] = useState<MarketProductCat[]>([]);
  const [editingProductCatId, setEditingProductCatId] = useState<string | null>(null);
  const [editProductCatName, setEditProductCatName] = useState('');
  const [editProductCatDescription, setEditProductCatDescription] = useState('');
  const [editProductCatImageUrl, setEditProductCatImageUrl] = useState('');

  // Upload Category fields
  const [uploadCatName, setUploadCatName] = useState('');
  const [uploadCatType, setUploadCatType] = useState<'product' | 'service'>('product');
  const [uploadCategories, setUploadCategories] = useState<UploadCategory[]>([]);
  const [editingUploadCatId, setEditingUploadCatId] = useState<number | null>(null);
  const [editUploadCatName, setEditUploadCatName] = useState('');
  const [editUploadCatType, setEditUploadCatType] = useState<'product' | 'service'>('product');

  const [loading, setLoading] = useState(true);
  const [message, setMessage] = useState('');
  const [activeTab, setActiveTab] = useState<'services' | 'categories' | 'uploadCategories' | 'dynamicFields' | 'phases' | 'shops' | 'agents' | 'users' | 'subscriptionReports' | 'sellerCategories'>('services');
  const [isSubmitting, setIsSubmitting] = useState(false);

  // Phase management state
  interface AppPhase { id: number; name: string; label: string; description: string | null; is_enabled: boolean; }
  const [phases, setPhases] = useState<AppPhase[]>([]);
  const [phaseMsg, setPhaseMsg] = useState('');
  const [newPhaseName, setNewPhaseName] = useState('');
  const [newPhaseLabel, setNewPhaseLabel] = useState('');
  const [newPhaseDesc, setNewPhaseDesc] = useState('');
  const [editingPhaseId, setEditingPhaseId] = useState<number | null>(null);
  const [editPhaseLabel, setEditPhaseLabel] = useState('');
  const [editPhaseDesc, setEditPhaseDesc] = useState('');

  // Shop Categories state
  interface ShopType {
    id: number;
    name: string;
    key?: string;
    is_premium?: boolean;
    price_monthly?: number;
    features?: string | string[];
    max_products?: number;
    base_storage_mb?: number;
  }
  const [shopTypes, setShopTypes] = useState<ShopType[]>([]);
  const [shopTypeName, setShopTypeName] = useState('');
  const [shopIsPremium, setShopIsPremium] = useState(false);
  const [shopPriceMonthly, setShopPriceMonthly] = useState(0);
  const [shopMaxProducts, setShopMaxProducts] = useState(100);
  const [shopBaseStorageMb, setShopBaseStorageMb] = useState(1024);
  const [shopFeaturesText, setShopFeaturesText] = useState('');
  const [editingShopTypeId, setEditingShopTypeId] = useState<number | null>(null);

  // Agent Management state
  const [agentsList, setAgentsList] = useState<any[]>([]);
  const [withdrawalsList, setWithdrawalsList] = useState<any[]>([]);

  // Agent Settings Configuration
  const [referralRewardAmount, setReferralRewardAmount] = useState<number>(1000);
  const [minimumWithdrawalAmount, setMinimumWithdrawalAmount] = useState<number>(5000);
  const [savingSettings, setSavingSettings] = useState(false);
  const [settingsMessage, setSettingsMessage] = useState('');
  const [isEditingSettings, setIsEditingSettings] = useState(false);

  // Users state
  const [usersList, setUsersList] = useState<any[]>([]);
  const [fetchingUsers, setFetchingUsers] = useState(false);
  const [userSearchQuery, setUserSearchQuery] = useState('');
  const [userRoleFilter, setUserRoleFilter] = useState('all');
  const [userStatusFilter, setUserStatusFilter] = useState('all');

  const fetchUsers = async () => {
    setFetchingUsers(true);
    try {
      const res = await fetch(`${API_BASE}/api/admin/users`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      const data = await res.json();
      if (res.ok) {
        setUsersList(data.users || []);
      }
    } catch (err) {
      console.error('Error fetching users:', err);
    } finally {
      setFetchingUsers(false);
    }
  };

  const fetchAgents = async () => {
    try {
      const res = await fetch(`${API_BASE}/api/admin/agents`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      const data = await res.json();
      if (res.ok) {
        setAgentsList(data.agents || []);
      }
    } catch (err) {
      console.error('Error fetching agents:', err);
    }
  };

  const fetchWithdrawals = async () => {
    try {
      const res = await fetch(`${API_BASE}/api/admin/withdrawals`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      const data = await res.json();
      if (res.ok) {
        setWithdrawalsList(data.withdrawals || []);
      }
    } catch (err) {
      console.error('Error fetching withdrawals:', err);
    }
  };

  const fetchSettings = async () => {
    try {
      const res = await fetch(`${API_BASE}/api/agent/settings`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      if (res.ok) {
        const settings = await res.json();
        setReferralRewardAmount(settings.referralRewardAmount || 1000);
        setMinimumWithdrawalAmount(settings.minimumWithdrawalAmount || 5000);
      }
    } catch (err) {
      console.error('Failed to load agent settings:', err);
    }
  };

  const handleSaveSettings = async (e: React.FormEvent) => {
    e.preventDefault();
    setSavingSettings(true);
    setSettingsMessage('');
    try {
      const res = await fetch(`${API_BASE}/api/admin/settings`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`
        },
        body: JSON.stringify({
          referralRewardAmount: Number(referralRewardAmount),
          minimumWithdrawalAmount: Number(minimumWithdrawalAmount)
        })
      });
      const data = await res.json();
      if (res.ok) {
        setSettingsMessage('✅ Agent settings updated successfully!');
        setIsEditingSettings(false);
        fetchSettings();
      } else {
        setSettingsMessage(`❌ ${data.error || 'Failed to save settings'}`);
      }
    } catch (err) {
      setSettingsMessage('❌ Failed to connect to server');
    } finally {
      setSavingSettings(false);
    }
  };

  const handleApproveWithdrawal = async (id: number) => {
    if (!window.confirm('Are you sure you want to approve this withdrawal request?')) return;
    try {
      const res = await fetch(`${API_BASE}/api/admin/withdrawals/${id}/approve`, {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${token}`,
          'Content-Type': 'application/json'
        }
      });
      const data = await res.json();
      if (res.ok) {
        notify('Withdrawal request approved successfully.');
        fetchWithdrawals();
        fetchAgents();
      } else {
        notify(data.error || 'Failed to approve request.');
      }
    } catch (err) {
      console.error(err);
      notify('Error connecting to server');
    }
  };

  const handleRejectWithdrawal = async (id: number) => {
    if (!window.confirm('Are you sure you want to reject this withdrawal request? (Balance will be refunded)')) return;
    try {
      const res = await fetch(`${API_BASE}/api/admin/withdrawals/${id}/reject`, {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${token}`,
          'Content-Type': 'application/json'
        }
      });
      const data = await res.json();
      if (res.ok) {
        notify('Withdrawal request rejected and balance refunded.');
        fetchWithdrawals();
        fetchAgents();
      } else {
        notify(data.error || 'Failed to reject request.');
      }
    } catch (err) {
      console.error(err);
      notify('Error connecting to server');
    }
  };

  const { token } = useAuth();
  const navigate = useNavigate();

  const serviceOnlyMode = services.length > 0 && !services.some(s => String(s.custom_type || 'general').trim().toLowerCase() === 'general');

  useEffect(() => {
    if (!serviceOnlyMode) return;
    setUploadCatType('service');
    setEditUploadCatType('service');
  }, [serviceOnlyMode]);

  useEffect(() => {
    if (!token) {
      navigate('/admin/login');
      return;
    }
    try {
      const decoded: any = jwtDecode(token);
      if (decoded.exp * 1000 < Date.now()) {
        navigate('/admin/login');
      } else {
        fetchServices();
        fetchMarketProductCats();
        fetchUploadCategories();
        fetchPhases();
        fetchShopTypes();
        fetchAgents();
        fetchWithdrawals();
        fetchSettings();
        fetchUsers();
      }
    } catch (err) {
      navigate('/admin/login');
    }
  }, [navigate, token]);

  const fetchServices = async () => {
    try {
      const res = await fetch(`${API_BASE}/api/admin/services`, {
        headers: {
          Authorization: `Bearer ${token}`,
          'Content-Type': 'application/json'
        }
      });
      const data = await res.json();
      if (res.ok) {
        const list = Array.isArray(data) ? data : (data.services || []);
        setServices(list);
      }
    } catch (err) {
      console.error('Error fetching services:', err);
    } finally {
      setLoading(false);
    }
  };

  const fetchMarketProductCats = async () => {
    try {
      const res = await fetch(`${API_BASE}/api/market/product/cats`, {
        headers: {
          Authorization: `Bearer ${token}`,
          'Content-Type': 'application/json'
        }
      });
      const data = await res.json();
      setMarketProductCats(data.marketProductCats || []);
    } catch (err) {
      console.error('Error fetching market product categories:', err);
    } finally {
      setLoading(false);
    }
  };

  // Service Handlers
  const handleCreateService = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSubmitting(true);
    if (!title.trim() || !description.trim() || !image.trim()) {
      setMessage('❌ All service fields are required');
      setIsSubmitting(false);
      return;
    }

    // Use features only if specific_features is enabled
    const validFeatures = specificFeatures ? featuresList : [];

    try {
      const res = await fetch(`${API_BASE}/api/admin/create/services`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          title: title.trim(),
          description: description.trim(),
          image: image.trim(),
          custom_type: customType.trim() || 'general',
          specific_features: specificFeatures,
          features: validFeatures,
          no_navigation: noNavigation,
          free_plan: freePlan,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || data.message || 'Failed to create service');
      }

      // Backend now automatically creates field definitions from custom object features
      const fieldCount = validFeatures.filter(f => f.type === 'object').reduce((count, f) => {
        return count + (f.schema ? Object.keys(f.schema).length : 0);
      }, 0);

      if (data.marketplace_service_id && fieldCount > 0) {
        setMessage(`✅ Service "${data.service.title}" created with ${fieldCount} dynamic field(s)!`);
      } else {
        setMessage(`✅ Service "${data.service.title}" added successfully.`);
      }

      setTitle('');
      setDescription('');
      setImage('');
      setCustomType('general');
      setSpecificFeatures(false);
      setNoNavigation(false);
      setFreePlan(false);
      setFeaturesList([]);
      fetchServices();
    } catch (err) {
      setMessage(err instanceof Error ? err.message : '❌ Failed to create service');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleDeleteService = async (id: string) => {
    if (!window.confirm('Are you sure you want to delete this service?')) return;
    try {
      const res = await fetch(`${API_BASE}/api/admin/services/${id}`, {
        method: 'DELETE',
        headers: {
          Authorization: `Bearer ${token}`,
        },
      });
      const data = await res.json();
      if (res.ok) {
        setMessage('✅ Service deleted successfully.');
        fetchServices();
        // Auto-clear success message after 5 seconds
        setTimeout(() => setMessage(''), 5000);
      } else {
        // Show detailed error message from backend
        const errorMsg = data.message || data.error || 'Failed to delete service';
        setMessage(`❌ ${errorMsg}`);
      }
    } catch (err) {
      setMessage('❌ Network error. Please try again.');
    }
  };

  const startEditingService = (service: Service) => {
    setEditingServiceId(service.id);
    setEditServiceTitle(service.title);
    setEditServiceDescription(service.description);
    setEditServiceImage(service.image);
    setEditCustomType(service.custom_type || 'general');
    setEditSpecificFeatures(service.specific_features || false);
    setEditNoNavigation(service.no_navigation || false);
    setEditFreePlan(service.free_plan || false);
    setEditFeaturesList(service.features || []);
    setMessage('');
  };

  const cancelEditingService = () => {
    setEditingServiceId(null);
    setEditServiceTitle('');
    setEditServiceDescription('');
    setEditServiceImage('');
    setEditCustomType('general');
    setEditSpecificFeatures(false);
    setEditNoNavigation(false);
    setEditFreePlan(false);
    setEditFeaturesList([]);
    setMessage('');
  };

  const handleUpdateService = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSubmitting(true);
    if (!editServiceTitle.trim() || !editServiceDescription.trim() || !editServiceImage.trim()) {
      setMessage('❌ All service fields are required');
      setIsSubmitting(false);
      return;
    }
    if (!editingServiceId) {
      setMessage('❌ No service selected for editing');
      setIsSubmitting(false);
      return;
    }
    try {
      const res = await fetch(`${API_BASE}/api/admin/services/${editingServiceId}`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          title: editServiceTitle.trim(),
          description: editServiceDescription.trim(),
          image: editServiceImage.trim(),
          specific_features: editSpecificFeatures,
          no_navigation: editNoNavigation,
          free_plan: editFreePlan,
          features: editFeaturesList,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || data.message || 'Failed to update service');
      }
      setMessage(`✅ Service "${data.service.title}" updated successfully.`);
      cancelEditingService();
      fetchServices();
    } catch (err) {
      setMessage(err instanceof Error ? err.message : '❌ Failed to update service');
    } finally {
      setIsSubmitting(false);
    }
  };

  // Market Product Category Handlers
  const handleCreateProductCat = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSubmitting(true);
    if (!productCatName.trim() || !productCatDescription.trim() || !productCatImageUrl.trim()) {
      setMessage('❌ All market product category fields are required');
      setIsSubmitting(false);
      return;
    }
    try {
      const res = await fetch(`${API_BASE}/api/market/product/cats`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          name: productCatName.trim(),
          description: productCatDescription.trim(),
          image_url: productCatImageUrl.trim(),
        }),
      });
      const data = await res.json();

      if (!res.ok) {
        throw new Error(data.error || data.message || 'Failed to create product category');
      }
      setMessage(`✅ Product Category "${data.marketProductCat.name}" added successfully.`);
      setProductCatName('');
      setProductCatDescription('');
      setProductCatImageUrl('');
      fetchMarketProductCats();
    } catch (err) {
      setMessage(err instanceof Error ? err.message : '❌ Failed to create product category');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleDeleteProductCat = async (id: string) => {
    if (!window.confirm('Are you sure you want to delete this market product category?')) return;
    try {
      const res = await fetch(`${API_BASE}/api/market/product/cats/${id}`, {
        method: 'DELETE',
        headers: {
          Authorization: `Bearer ${token}`,
        },
      });
      if (res.ok) {
        setMessage('✅ Market product category deleted successfully.');
        fetchMarketProductCats();
        // Auto-clear success message after 5 seconds
        setTimeout(() => setMessage(''), 5000);
      } else {
        const data = await res.json();
        setMessage(data.error || '❌ Failed to delete market product category.');
      }
    } catch (err) {
      setMessage('❌ Network error. Please try again.');
    }
  };

  const startEditingProductCat = (cat: MarketProductCat) => {
    setEditingProductCatId(cat.id);
    setEditProductCatName(cat.name);
    setEditProductCatDescription(cat.description);
    setEditProductCatImageUrl(cat.image_url);
    setMessage('');
  };

  const cancelEditingProductCat = () => {
    setEditingProductCatId(null);
    setEditProductCatName('');
    setEditProductCatDescription('');
    setEditProductCatImageUrl('');
    setMessage('');
  };

  const handleUpdateProductCat = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSubmitting(true);
    if (!editProductCatName.trim() || !editProductCatDescription.trim() || !editProductCatImageUrl.trim()) {
      setMessage('❌ All market product category fields are required');
      setIsSubmitting(false);
      return;
    }
    if (!editingProductCatId) {
      setMessage('❌ No market product category selected for editing');
      setIsSubmitting(false);
      return;
    }
    try {
      const res = await fetch(`${API_BASE}/api/market/product/cats/${editingProductCatId}`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          name: editProductCatName.trim(),
          description: editProductCatDescription.trim(),
          image_url: editProductCatImageUrl.trim(),
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || data.message || 'Failed to update the market product category');
      }
      setMessage(`✅ Market product category "${data.marketProductCat.name}" updated successfully.`);
      cancelEditingProductCat();
      fetchMarketProductCats();
    } catch (err) {
      setMessage(err instanceof Error ? err.message : '❌ Failed to update market product category');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleSubscriptions = () => {
    navigate('/admin/upgrade/subscriptions');
  };

  // Phase Handlers
  const fetchPhases = async () => {
    try {
      const res = await fetch(`${API_BASE}/api/admin/phases`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      const data = await res.json();
      if (res.ok) setPhases(data.phases || []);
    } catch { /* ignore */ }
  };

  const handleCreatePhase = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newPhaseName.trim() || !newPhaseLabel.trim()) {
      setPhaseMsg('❌ Phase key and label are required');
      return;
    }
    try {
      const res = await fetch(`${API_BASE}/api/admin/phases`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
        body: JSON.stringify({ name: newPhaseName, label: newPhaseLabel, description: newPhaseDesc }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Failed to create phase');
      setPhaseMsg(`✅ Phase "${data.phase.label}" created.`);
      setNewPhaseName(''); setNewPhaseLabel(''); setNewPhaseDesc('');
      fetchPhases();
    } catch (err) {
      setPhaseMsg(err instanceof Error ? `❌ ${err.message}` : '❌ Failed to create phase');
    }
  };

  const handleTogglePhase = async (id: number) => {
    try {
      const res = await fetch(`${API_BASE}/api/admin/phases/${id}/toggle`, {
        method: 'PATCH',
        headers: { Authorization: `Bearer ${token}` },
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error);
      setPhaseMsg(`✅ Phase "${data.phase.label}" is now ${data.phase.is_enabled ? 'enabled' : 'disabled'}.`);
      fetchPhases();
    } catch (err) {
      setPhaseMsg(err instanceof Error ? `❌ ${err.message}` : '❌ Failed to toggle phase');
    }
  };

  const handleDeletePhase = async (id: number, label: string) => {
    if (!window.confirm(`Delete phase "${label}"?`)) return;
    try {
      const res = await fetch(`${API_BASE}/api/admin/phases/${id}`, {
        method: 'DELETE',
        headers: { Authorization: `Bearer ${token}` },
      });
      if (!res.ok) { const d = await res.json(); throw new Error(d.error); }
      setPhaseMsg(`✅ Phase "${label}" deleted.`);
      fetchPhases();
    } catch (err) {
      setPhaseMsg(err instanceof Error ? `❌ ${err.message}` : '❌ Failed to delete phase');
    }
  };

  const startEditingPhase = (phase: { id: number; label: string; description: string | null }) => {
    setEditingPhaseId(phase.id);
    setEditPhaseLabel(phase.label);
    setEditPhaseDesc(phase.description || '');
    setPhaseMsg('');
  };

  const handleUpdatePhase = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editPhaseLabel.trim() || !editingPhaseId) return;
    try {
      const res = await fetch(`${API_BASE}/api/admin/phases/${editingPhaseId}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
        body: JSON.stringify({ label: editPhaseLabel, description: editPhaseDesc }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error);
      setPhaseMsg(`✅ Phase "${data.phase.label}" updated.`);
      setEditingPhaseId(null); setEditPhaseLabel(''); setEditPhaseDesc('');
      fetchPhases();
    } catch (err) {
      setPhaseMsg(err instanceof Error ? `❌ ${err.message}` : '❌ Failed to update phase');
    }
  };

  // Shop Categories Handlers
  const fetchShopTypes = async () => {
    try {
      const res = await fetch(`${API_BASE}/api/admin/shopping-types`, {
        headers: {
          Authorization: `Bearer ${token}`,
          'Content-Type': 'application/json'
        }
      });
      const data = await res.json();
      if (res.ok) {
        setShopTypes(data.shopping_types || []);
      }
    } catch (err) {
      console.error('Error fetching shop types:', err);
    }
  };

  const handleSaveShopType = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!shopTypeName.trim()) return;

    try {
      const url = editingShopTypeId
        ? `${API_BASE}/api/admin/shopping-types/${editingShopTypeId}`
        : `${API_BASE}/api/admin/shopping-types`;
      const method = editingShopTypeId ? 'PUT' : 'POST';

      const featuresArray = shopFeaturesText
        .split('\n')
        .map(f => f.trim())
        .filter(Boolean);

      const isOther = editingShopTypeId ? (shopTypes.find(st => st.id === editingShopTypeId)?.key === 'other') : false;

      const body = {
        name: shopTypeName.trim(),
        is_premium: !isOther,
        price_monthly: !isOther ? Number(shopPriceMonthly) : 0,
        max_products: !isOther ? Number(shopMaxProducts) : 100,
        base_storage_mb: !isOther ? Number(shopBaseStorageMb) : 1024,
        features: !isOther ? featuresArray : []
      };

      const res = await fetch(url, {
        method,
        headers: {
          Authorization: `Bearer ${token}`,
          'Content-Type': 'application/json'
        },
        body: JSON.stringify(body)
      });
      const data = await res.json();

      if (res.ok) {
        setMessage(editingShopTypeId ? '✅ Shop category updated successfully' : '✅ Shop category created successfully');
        setShopTypeName('');
        setShopIsPremium(false);
        setShopPriceMonthly(0);
        setShopMaxProducts(100);
        setShopBaseStorageMb(1024);
        setShopFeaturesText('');
        setEditingShopTypeId(null);
        fetchShopTypes();
      } else {
        setMessage(`❌ ${data.error || 'Failed to save shop category'}`);
      }
    } catch (err) {
      setMessage('❌ Failed to connect to server');
    }
  };

  const startEditingShopType = (st: ShopType) => {
    setEditingShopTypeId(st.id);
    setShopTypeName(st.name);
    setShopIsPremium(st.key !== 'other');
    setShopPriceMonthly(st.price_monthly || 0);
    setShopMaxProducts(st.max_products || 100);
    setShopBaseStorageMb(st.base_storage_mb || 1024);
    
    let fText = '';
    if (st.features) {
      if (Array.isArray(st.features)) {
        fText = st.features.join('\n');
      } else {
        try {
          const parsed = typeof st.features === 'string' ? JSON.parse(st.features) : st.features;
          if (Array.isArray(parsed)) {
            fText = parsed.join('\n');
          }
        } catch {
          fText = '';
        }
      }
    }
    setShopFeaturesText(fText);
    setMessage('');
  };

  const cancelShopTypeEdit = () => {
    setEditingShopTypeId(null);
    setShopTypeName('');
    setShopIsPremium(false);
    setShopPriceMonthly(0);
    setShopMaxProducts(100);
    setShopBaseStorageMb(1024);
    setShopFeaturesText('');
    setMessage('');
  };

  const handleDeleteShopType = async (id: number, name: string) => {
    if (!window.confirm(`Are you sure you want to delete the shop category "${name}"?`)) return;

    try {
      const res = await fetch(`${API_BASE}/api/admin/shopping-types/${id}`, {
        method: 'DELETE',
        headers: {
          Authorization: `Bearer ${token}`,
          'Content-Type': 'application/json'
        }
      });
      const data = await res.json();

      if (res.ok) {
        setMessage('✅ Shop category deleted successfully');
        fetchShopTypes();
      } else {
        setMessage(`❌ ${data.message || data.error || 'Failed to delete shop category'}`);
      }
    } catch (err) {
      setMessage('❌ Failed to connect to server');
    }
  };

  // Upload Categories Handlers
  const fetchUploadCategories = async () => {
    try {
      const res = await fetch(`${API_BASE}/api/upload/categories`);
      const data = await res.json();
      if (res.ok) {
        setUploadCategories(data.uploadCategories || []);
      }
    } catch (err) {
      console.error('Error fetching upload categories:', err);
    }
  };

  const handleCreateUploadCat = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSubmitting(true);
    if (!uploadCatName.trim()) {
      setMessage('❌ Category name is required');
      setIsSubmitting(false);
      return;
    }
    try {
      const effectiveType: 'product' | 'service' = serviceOnlyMode ? 'service' : uploadCatType;
      const res = await fetch(`${API_BASE}/api/upload/categories`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          name: uploadCatName.trim(),
          type: effectiveType,
        }),
      });
      const data = await res.json();

      if (!res.ok) {
        throw new Error(data.error || data.message || 'Failed to create upload category');
      }
      setMessage(`✅ Upload Category "${data.uploadCategory.name}" added successfully.`);
      setUploadCatName('');
      setUploadCatType(serviceOnlyMode ? 'service' : 'product');
      fetchUploadCategories();
    } catch (err) {
      setMessage(err instanceof Error ? err.message : '❌ Failed to create upload category');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleDeleteUploadCat = async (id: number) => {
    if (!window.confirm('Are you sure you want to delete this upload category?')) return;
    try {
      const res = await fetch(`${API_BASE}/api/upload/categories/${id}`, {
        method: 'DELETE',
        headers: {
          Authorization: `Bearer ${token}`,
        },
      });
      if (res.ok) {
        setMessage('✅ Upload category deleted successfully.');
        fetchUploadCategories();
        // Auto-clear success message after 5 seconds
        setTimeout(() => setMessage(''), 5000);
      } else {
        const data = await res.json();
        setMessage(data.error || '❌ Failed to delete upload category.');
      }
    } catch (err) {
      setMessage('❌ Network error. Please try again.');
    }
  };

  const startEditingUploadCat = (cat: UploadCategory) => {
    setEditingUploadCatId(cat.id);
    setEditUploadCatName(cat.name);
    setEditUploadCatType(cat.type);
    setMessage('');
  };

  const cancelEditingUploadCat = () => {
    setEditingUploadCatId(null);
    setEditUploadCatName('');
    setEditUploadCatType('product');
    setMessage('');
  };

  const handleUpdateUploadCat = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSubmitting(true);
    if (!editUploadCatName.trim()) {
      setMessage('❌ Category name is required');
      setIsSubmitting(false);
      return;
    }
    if (!editingUploadCatId) {
      setMessage('❌ No upload category selected for editing');
      setIsSubmitting(false);
      return;
    }
    try {
      const effectiveType: 'product' | 'service' = serviceOnlyMode ? 'service' : editUploadCatType;
      const res = await fetch(`${API_BASE}/api/upload/categories/${editingUploadCatId}`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          name: editUploadCatName.trim(),
          type: effectiveType,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || data.message || 'Failed to update upload category');
      }
      setMessage(`✅ Upload category "${data.uploadCategory.name}" updated successfully.`);
      cancelEditingUploadCat();
      fetchUploadCategories();
    } catch (err) {
      setMessage(err instanceof Error ? err.message : '❌ Failed to update upload category');
    } finally {
      setIsSubmitting(false);
    }
  };

  if (loading) {
    return (
      <div className={`min-h-screen flex items-center justify-center ${darkMode ? 'bg-gray-950 text-white' : 'bg-gray-50 text-black'}`}>
        <div className="text-center">
          <img src={HAFI_LOGO} alt="HafiConnect" className="h-10 w-auto mx-auto mb-6 object-contain" />
          <LoadingSpinner size="lg" message="Loading Admin Dashboard..." variant="dots" />
        </div>
      </div>
    );
  }

  const adminTabs = [
    { id: 'services', label: 'Services', icon: Package, onSelect: () => setActiveTab('services') },
    { id: 'categories', label: 'Market', icon: ShoppingBag, onSelect: () => setActiveTab('categories') },
    { id: 'uploadCategories', label: 'Upload Categories', icon: LayoutGrid, onSelect: () => setActiveTab('uploadCategories') },
    { id: 'sellerCategories', label: 'Seller Categories', icon: Tag, onSelect: () => setActiveTab('sellerCategories') },
    { id: 'phases', label: 'App Phases', icon: Layers, onSelect: () => { setActiveTab('phases'); setPhaseMsg(''); } },
    { id: 'shops', label: 'Shops', icon: Store, onSelect: () => { setActiveTab('shops'); setMessage(''); } },
    { id: 'agents', label: 'Agents', icon: Shield, onSelect: () => { setActiveTab('agents'); fetchAgents(); fetchWithdrawals(); fetchSettings(); } },
    { id: 'users', label: 'Users', icon: Users, onSelect: () => { setActiveTab('users'); fetchUsers(); } },
    { id: 'subscriptionReports', label: 'Reports', icon: BarChart3, onSelect: () => setActiveTab('subscriptionReports') },
  ] as const;

  return (
    <div className={`min-h-screen px-4 py-6 sm:p-6 lg:p-8 transition-colors duration-300 ${darkMode ? 'bg-gray-950 text-white' : 'bg-gray-50 text-black'}`}>
      <div className="max-w-7xl mx-auto">
        {/* Header */}
        <section
          className={`relative overflow-hidden rounded-3xl border shadow-sm mb-6 bg-gradient-to-b ${
            darkMode ? 'from-gray-900 via-gray-900 to-gray-950 border-gray-800' : 'from-white via-white to-gray-50 border-gray-100'
          }`}
        >
          <div className="pointer-events-none absolute -top-24 -right-24 w-72 h-72 rounded-full bg-red-600/10 blur-3xl" />
          <div className="relative p-6 sm:p-8 flex flex-col lg:flex-row lg:items-center lg:justify-between gap-6">
            <div className="min-w-0">
              <img src={HAFI_LOGO} alt="HafiConnect" className="h-9 sm:h-10 w-auto object-contain mb-5" />
              <p className="mb-2 text-xs sm:text-sm font-bold uppercase tracking-[0.2em] text-red-600 flex items-center gap-2">
                <Settings className="w-4 h-4" />
                Admin Console
              </p>
              <h1 className={`text-3xl sm:text-4xl font-black leading-tight tracking-tight ${darkMode ? 'text-white' : 'text-black'}`}>
                Admin Dashboard
              </h1>
              <div className="mt-4 h-1 w-16 bg-red-600 rounded-full" />
              <p className={`mt-4 text-sm sm:text-base ${darkMode ? 'text-gray-400' : 'text-black/70'}`}>
                Manage services and product categories
              </p>
            </div>

            <div className="flex flex-col sm:flex-row gap-3 shrink-0">
              <button
                onClick={handleSubscriptions}
                className="flex items-center justify-center gap-2 px-6 py-3 rounded-xl bg-red-600 hover:bg-black text-white text-xs font-bold uppercase tracking-wider shadow-md transition-all hover:scale-105 active:scale-95"
              >
                <Database className="w-4 h-4" />
                <span>Subscription Plans</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
              <button
                onClick={() => {
                  localStorage.removeItem('token');
                  navigate('/admin/login');
                }}
                className={`flex items-center justify-center gap-2 px-6 py-3 rounded-xl border-2 text-xs font-bold uppercase tracking-wider transition-all hover:border-red-600 hover:text-red-600 ${
                  darkMode ? 'bg-gray-900 border-gray-700 text-white' : 'bg-white border-black text-black'
                }`}
              >
                <LogOut className="w-4 h-4" />
                <span>Logout</span>
              </button>
            </div>
          </div>
        </section>

        {/* Message Alert */}
        {message && (
          <div
            className={`mb-6 p-4 rounded-xl border transition-all duration-300 ${
              message.startsWith('✅') || message.startsWith('🗑️')
                ? darkMode ? 'bg-emerald-500/10 border-emerald-500/20 text-emerald-400' : 'bg-emerald-50 border-emerald-200 text-emerald-700'
                : darkMode ? 'bg-red-500/10 border-red-500/20 text-red-400' : 'bg-red-50 border-red-200 text-red-600'
            }`}
          >
            <div className="flex items-center justify-between">
              <div className="flex items-center space-x-3">
                {(message.startsWith('✅') || message.startsWith('🗑️')) ? (
                  <Check className={`w-5 h-5 ${darkMode ? 'text-emerald-400' : 'text-emerald-600'}`} />
                ) : (
                  <AlertCircle className="w-5 h-5 text-red-500" />
                )}
                <span className="text-sm font-semibold">{message}</span>
              </div>
              <button
                onClick={() => setMessage('')}
                className="p-1 rounded-lg hover:bg-black/5 dark:hover:bg-white/5 transition-colors"
                aria-label="Close message"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          </div>
        )}

        {/* Tab Navigation */}
        <div
          className={`flex p-1.5 mb-8 gap-1 overflow-x-auto rounded-2xl border shadow-sm ${
            darkMode ? 'bg-gray-900 border-gray-800' : 'bg-white border-gray-100'
          }`}
        >
          {adminTabs.map((tab) => (
            <button
              key={tab.id}
              onClick={tab.onSelect}
              className={`flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl text-xs font-bold uppercase tracking-wider whitespace-nowrap transition-all flex-1 ${
                activeTab === tab.id
                  ? 'bg-red-600 text-white shadow-md'
                  : darkMode
                  ? 'text-gray-400 hover:bg-gray-800 hover:text-red-400'
                  : 'text-black/70 hover:bg-red-50 hover:text-red-600'
              }`}
            >
              <tab.icon className="w-4 h-4" />
              <span>{tab.label}</span>
            </button>
          ))}
        </div>

        {/* Services Tab */}
        {activeTab === 'services' && (
          <div className="space-y-8">
            {/* Create Service Form */}
            <div
              className={`border transition-all duration-300 ${
                darkMode ? 'bg-gray-900 border-gray-800' : 'bg-white border-gray-200'
              } shadow-sm overflow-hidden`}
              style={{ borderRadius: '12px' }}
            >
              <div
                className={`px-6 py-4 border-b ${
                  darkMode ? 'border-gray-800 bg-gray-950/50' : 'border-gray-200 bg-gray-50'
                } flex justify-between items-center`}
              >
                <h3 className={`text-base font-extrabold uppercase tracking-tight flex items-center gap-3 ${darkMode ? 'text-white' : 'text-gray-900'}`}>
                  Create New Service
                </h3>
              </div>

              <form onSubmit={handleCreateService} className="p-6 space-y-6">
                <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                  <div>
                    <label className={`block text-[10px] font-bold uppercase tracking-wider mb-1.5 ${darkMode ? 'text-gray-300' : 'text-gray-600'}`}>
                      Service Title
                    </label>
                    <input
                      type="text"
                      value={title}
                      onChange={(e) => setTitle(e.target.value)}
                      required
                      className={`w-full p-2.5 border text-sm ${
                        darkMode
                          ? 'bg-gray-950 border-gray-800 text-white placeholder-gray-500'
                          : 'bg-white border-gray-200 text-gray-900 placeholder-gray-400'
                      } focus:ring-1 focus:ring-red-600 focus:outline-none transition-all`}
                      style={{ borderRadius: '12px' }}
                      placeholder="e.g. Web Development"
                    />
                  </div>

                  <div>
                    <label className={`block text-[10px] font-bold uppercase tracking-wider mb-1.5 ${darkMode ? 'text-gray-300' : 'text-gray-600'}`}>
                      Image URL
                    </label>
                    <input
                      type="url"
                      value={image}
                      onChange={(e) => setImage(e.target.value)}
                      required
                      className={`w-full p-2.5 border text-sm ${
                        darkMode
                          ? 'bg-gray-950 border-gray-800 text-white placeholder-gray-500'
                          : 'bg-white border-gray-200 text-gray-900 placeholder-gray-400'
                      } focus:ring-1 focus:ring-red-600 focus:outline-none transition-all`}
                      style={{ borderRadius: '12px' }}
                      placeholder="https://example.com/image.jpg"
                    />
                  </div>

                  <div>
                    <label className={`block text-[10px] font-bold uppercase tracking-wider mb-1.5 ${darkMode ? 'text-gray-300' : 'text-gray-600'}`}>
                      Service Type
                    </label>
                    <input
                      type="text"
                      value={customType}
                      onChange={(e) => setCustomType(e.target.value)}
                      className={`w-full p-2.5 border text-sm ${
                        darkMode
                          ? 'bg-gray-950 border-gray-800 text-white placeholder-gray-500'
                          : 'bg-white border-gray-200 text-gray-900 placeholder-gray-400'
                      } focus:ring-1 focus:ring-red-600 focus:outline-none transition-all`}
                      style={{ borderRadius: '12px' }}
                      placeholder="general"
                    />
                    <p className={`text-[9px] font-bold uppercase mt-1.5 ${darkMode ? 'text-gray-500' : 'text-gray-400'}`}>
                      Default is "general". Cannot be changed after creation.
                    </p>
                  </div>
                </div>

                <div>
                  <label className={`block text-[10px] font-bold uppercase tracking-wider mb-1.5 ${darkMode ? 'text-gray-300' : 'text-gray-600'}`}>
                    Description
                  </label>
                  <RichTextEditor
                    value={description}
                    onChange={setDescription}
                    required
                    darkMode={darkMode}
                    placeholder="Describe the service. Use the toolbar for bold text, headings and lists."
                  />
                </div>

                {/* Service Options */}
                <div
                  className={`p-4 border ${darkMode ? 'bg-gray-950/40 border-gray-800' : 'bg-gray-50 border-gray-200'}`}
                  style={{ borderRadius: '12px' }}
                >
                  <h3 className={`text-[10px] font-bold uppercase tracking-wider mb-4 flex items-center ${darkMode ? 'text-gray-300' : 'text-gray-600'}`}>
                    <Settings className="w-4 h-4 mr-2" />
                    Service Options
                  </h3>
                  <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                    <label
                      className={`flex items-center space-x-3 p-3 border cursor-pointer transition-all ${
                        darkMode ? 'bg-gray-900 border-gray-800 hover:bg-gray-800' : 'bg-white border-gray-200 hover:bg-gray-50'
                      }`}
                      style={{ borderRadius: '12px' }}
                    >
                      <input
                        type="checkbox"
                        checked={specificFeatures}
                        onChange={(e) => {
                          setSpecificFeatures(e.target.checked);
                          if (!e.target.checked) {
                            setFeaturesList([]);
                          }
                        }}
                        className={`h-4 w-4 ${
                          darkMode
                            ? 'bg-gray-950 border-gray-800 text-red-600 focus:ring-red-600'
                            : 'border-gray-300 text-red-600 focus:ring-red-600'
                        }`}
                        style={{ borderRadius: '12px' }}
                      />
                      <Shield className="w-4 h-4 text-red-600" />
                      <span className={`text-xs font-bold uppercase tracking-wider ${darkMode ? 'text-gray-300' : 'text-gray-700'}`}>
                        Specific Features
                      </span>
                    </label>
                    <label
                      className={`flex items-center space-x-3 p-3 border cursor-pointer transition-all ${
                        darkMode ? 'bg-gray-900 border-gray-800 hover:bg-gray-800' : 'bg-white border-gray-200 hover:bg-gray-50'
                      }`}
                      style={{ borderRadius: '12px' }}
                    >
                      <input
                        type="checkbox"
                        checked={noNavigation}
                        onChange={(e) => setNoNavigation(e.target.checked)}
                        className={`h-4 w-4 ${
                          darkMode
                            ? 'bg-gray-950 border-gray-800 text-red-600 focus:ring-red-600'
                            : 'border-gray-355 text-red-600 focus:ring-red-600'
                        }`}
                        style={{ borderRadius: '12px' }}
                      />
                      <LayoutGrid className="w-4 h-4 text-red-600" />
                      <span className={`text-xs font-bold uppercase tracking-wider ${darkMode ? 'text-gray-300' : 'text-gray-700'}`}>
                        No Navigation
                      </span>
                    </label>
                    <label
                      className={`flex items-center space-x-3 p-3 border cursor-pointer transition-all ${
                        darkMode ? 'bg-gray-900 border-gray-800 hover:bg-gray-800' : 'bg-white border-gray-200 hover:bg-gray-50'
                      }`}
                      style={{ borderRadius: '12px' }}
                    >
                      <input
                        type="checkbox"
                        checked={freePlan}
                        onChange={(e) => setFreePlan(e.target.checked)}
                        className={`h-4 w-4 ${
                          darkMode
                            ? 'bg-gray-950 border-gray-800 text-red-600 focus:ring-red-600'
                            : 'border-gray-355 text-red-600 focus:ring-red-600'
                        }`}
                        style={{ borderRadius: '12px' }}
                      />
                      <Users className="w-4 h-4 text-red-600" />
                      <span className={`text-xs font-bold uppercase tracking-wider ${darkMode ? 'text-gray-300' : 'text-gray-700'}`}>
                        Free Plan
                      </span>
                    </label>
                  </div>
                </div>

                {/* Specific Features Input Fields */}
                {specificFeatures && (
                  <div
                    className={`p-4 border ${darkMode ? 'bg-gray-950/40 border-gray-800 shadow-inner' : 'bg-gray-50 border-gray-200'}`}
                    style={{ borderRadius: '12px' }}
                  >
                    <h3 className={`text-[10px] font-bold uppercase tracking-wider mb-4 flex items-center ${darkMode ? 'text-gray-300' : 'text-gray-600'}`}>
                      <Shield className="w-4 h-4 mr-2" />
                      Service Features
                    </h3>
                    <NestedFeatureBuilder
                      features={featuresList}
                      onChange={setFeaturesList}
                      darkMode={darkMode}
                    />
                  </div>
                )}

                <div className="flex justify-end pt-2">
                  <button
                    type="submit"
                    disabled={isSubmitting}
                    className={`px-6 py-2 font-semibold text-xs transition-colors uppercase tracking-wider border flex items-center gap-2 ${
                      isSubmitting
                        ? 'bg-gray-400 border-gray-500 text-gray-200 cursor-not-allowed'
                        : 'bg-red-600 hover:bg-black text-white border-red-600 shadow-sm'
                    }`}
                    style={{ borderRadius: '12px' }}
                  >
                    {isSubmitting ? 'Creating...' : 'Create Service'}
                  </button>
                </div>
              </form>
            </div>

            {/* Edit Service Modal */}
            {editingServiceId && (
              <div className="fixed inset-0 bg-black/60 backdrop-blur-sm flex items-center justify-center p-4 z-50">
                <div
                  className={`max-w-4xl w-full max-h-[90vh] overflow-y-auto border transition-all duration-300 ${
                    darkMode ? 'bg-gray-900 border-gray-800 text-white' : 'bg-white border-gray-200 text-gray-900'
                  } shadow-2xl`}
                  style={{ borderRadius: '12px' }}
                >
                  <div
                    className={`px-6 py-4 border-b ${
                      darkMode ? 'border-gray-800 bg-gray-950/50' : 'border-gray-200 bg-gray-50'
                    } flex justify-between items-center`}
                  >
                    <h3 className={`text-base font-extrabold uppercase tracking-tight flex items-center gap-3 ${darkMode ? 'text-white' : 'text-gray-900'}`}>
                      Edit Service
                    </h3>
                    <button
                      onClick={cancelEditingService}
                      className={`p-1.5 border transition-colors ${
                        darkMode
                          ? 'border-gray-800 hover:bg-gray-700 text-gray-400'
                          : 'border-gray-200 hover:bg-gray-50 text-gray-500'
                      }`}
                      style={{ borderRadius: '12px' }}
                    >
                      <X className="w-4 h-4" />
                    </button>
                  </div>

                  <form onSubmit={handleUpdateService} className="p-6 space-y-6">
                    <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                      <div>
                        <label className={`block text-[10px] font-bold uppercase tracking-wider mb-1.5 ${darkMode ? 'text-gray-300' : 'text-gray-600'}`}>
                          Service Title
                        </label>
                        <input
                          type="text"
                          value={editServiceTitle}
                          onChange={(e) => setEditServiceTitle(e.target.value)}
                          required
                          className={`w-full p-2.5 border text-sm ${
                            darkMode
                              ? 'bg-gray-950 border-gray-800 text-white placeholder-gray-500'
                              : 'bg-white border-gray-200 text-gray-900 placeholder-gray-400'
                          } focus:ring-1 focus:ring-red-600 focus:outline-none transition-all`}
                          style={{ borderRadius: '12px' }}
                        />
                      </div>
                      <div>
                        <label className={`block text-[10px] font-bold uppercase tracking-wider mb-1.5 ${darkMode ? 'text-gray-300' : 'text-gray-600'}`}>
                          Image URL
                        </label>
                        <input
                          type="url"
                          value={editServiceImage}
                          onChange={(e) => setEditServiceImage(e.target.value)}
                          required
                          className={`w-full p-2.5 border text-sm ${
                            darkMode
                              ? 'bg-gray-950 border-gray-800 text-white placeholder-gray-500'
                              : 'bg-white border-gray-200 text-gray-900 placeholder-gray-400'
                          } focus:ring-1 focus:ring-red-600 focus:outline-none transition-all`}
                          style={{ borderRadius: '12px' }}
                        />
                      </div>
                    </div>

                    <div>
                      <label className={`block text-[10px] font-bold uppercase tracking-wider mb-1.5 ${darkMode ? 'text-gray-300' : 'text-gray-600'}`}>
                        Service Type
                      </label>
                      <input
                        type="text"
                        value={editCustomType}
                        disabled
                        className={`w-full p-2.5 border text-sm ${
                          darkMode ? 'bg-gray-950/50 border-gray-800 text-gray-500' : 'bg-gray-50 border-gray-200 text-gray-400'
                        }`}
                        style={{ borderRadius: '12px' }}
                      />
                    </div>

                    <div>
                      <label className={`block text-[10px] font-bold uppercase tracking-wider mb-1.5 ${darkMode ? 'text-gray-300' : 'text-gray-600'}`}>
                        Description
                      </label>
                      <RichTextEditor
                        value={editServiceDescription}
                        onChange={setEditServiceDescription}
                        required
                        darkMode={darkMode}
                        placeholder="Describe the service."
                      />
                    </div>

                    <div
                      className={`p-4 border ${darkMode ? 'bg-gray-950/40 border-gray-800' : 'bg-gray-50 border-gray-200'}`}
                      style={{ borderRadius: '12px' }}
                    >
                      <h3 className={`text-[10px] font-bold uppercase tracking-wider mb-4 flex items-center ${darkMode ? 'text-gray-300' : 'text-gray-600'}`}>
                        <Settings className="w-4 h-4 mr-2" />
                        Service Options
                      </h3>
                      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                        <label
                          className={`flex items-center space-x-3 p-3 border cursor-pointer transition-all ${
                            darkMode ? 'bg-gray-900 border-gray-800 hover:bg-gray-800' : 'bg-white border-gray-200 hover:bg-gray-50'
                          }`}
                          style={{ borderRadius: '12px' }}
                        >
                          <input
                            type="checkbox"
                            checked={editSpecificFeatures}
                            onChange={(e) => {
                              setEditSpecificFeatures(e.target.checked);
                              if (!e.target.checked) setEditFeaturesList([]);
                            }}
                            className={`h-4 w-4 ${
                              darkMode
                                ? 'bg-gray-950 border-gray-800 text-red-600 focus:ring-red-600'
                                : 'border-gray-300 text-red-600 focus:ring-red-600'
                            }`}
                            style={{ borderRadius: '12px' }}
                          />
                          <span className={`text-xs font-bold uppercase tracking-wider ${darkMode ? 'text-gray-300' : 'text-gray-700'}`}>
                            Specific Features
                          </span>
                        </label>
                        <label
                          className={`flex items-center space-x-3 p-3 border cursor-pointer transition-all ${
                            darkMode ? 'bg-gray-900 border-gray-800 hover:bg-gray-800' : 'bg-white border-gray-200 hover:bg-gray-50'
                          }`}
                          style={{ borderRadius: '12px' }}
                        >
                          <input
                            type="checkbox"
                            checked={editNoNavigation}
                            onChange={(e) => setEditNoNavigation(e.target.checked)}
                            className={`h-4 w-4 ${
                              darkMode
                                ? 'bg-gray-950 border-gray-800 text-red-600 focus:ring-red-600'
                                : 'border-gray-300 text-red-600 focus:ring-red-600'
                            }`}
                            style={{ borderRadius: '12px' }}
                          />
                          <span className={`text-xs font-bold uppercase tracking-wider ${darkMode ? 'text-gray-300' : 'text-gray-700'}`}>
                            No Navigation
                          </span>
                        </label>
                        <label
                          className={`flex items-center space-x-3 p-3 border cursor-pointer transition-all ${
                            darkMode ? 'bg-gray-900 border-gray-800 hover:bg-gray-800' : 'bg-white border-gray-200 hover:bg-gray-50'
                          }`}
                          style={{ borderRadius: '12px' }}
                        >
                          <input
                            type="checkbox"
                            checked={editFreePlan}
                            onChange={(e) => setEditFreePlan(e.target.checked)}
                            className={`h-4 w-4 ${
                              darkMode
                                ? 'bg-gray-950 border-gray-800 text-red-600 focus:ring-red-600'
                                : 'border-gray-300 text-red-600 focus:ring-red-600'
                            }`}
                            style={{ borderRadius: '12px' }}
                          />
                          <span className={`text-xs font-bold uppercase tracking-wider ${darkMode ? 'text-gray-300' : 'text-gray-700'}`}>
                            Free Plan
                          </span>
                        </label>
                      </div>
                    </div>

                    {editSpecificFeatures && (
                      <div
                        className={`p-4 border ${darkMode ? 'bg-gray-950/40 border-gray-800 shadow-inner' : 'bg-gray-50 border-gray-200'}`}
                        style={{ borderRadius: '12px' }}
                      >
                        <h3 className={`text-[10px] font-bold uppercase tracking-wider mb-4 flex items-center ${darkMode ? 'text-gray-300' : 'text-gray-600'}`}>
                          <Shield className="w-4 h-4 mr-2" />
                          Service Features
                        </h3>
                        <NestedFeatureBuilder
                          features={editFeaturesList}
                          onChange={setEditFeaturesList}
                          darkMode={darkMode}
                        />
                      </div>
                    )}

                    <div className="flex justify-end gap-3 pt-2">
                      <button
                        type="button"
                        onClick={cancelEditingService}
                        className={`px-4 py-2 font-semibold text-xs transition-colors uppercase tracking-wider border ${
                          darkMode
                            ? 'bg-gray-900 border-gray-800 text-gray-300 hover:bg-gray-700'
                            : 'bg-white border-gray-200 text-gray-700 hover:bg-gray-50'
                        }`}
                        style={{ borderRadius: '12px' }}
                      >
                        Cancel
                      </button>
                      <button
                        type="submit"
                        disabled={isSubmitting}
                        className={`px-6 py-2 font-semibold text-xs transition-colors uppercase tracking-wider border flex items-center gap-2 ${
                          isSubmitting
                            ? 'bg-gray-400 border-gray-500 text-gray-200 cursor-not-allowed'
                            : 'bg-red-600 hover:bg-black text-white border-red-600 shadow-sm'
                        }`}
                        style={{ borderRadius: '12px' }}
                      >
                        {isSubmitting ? 'Updating...' : 'Update Service'}
                      </button>
                    </div>
                  </form>
                </div>
              </div>
            )}

            {/* Services List */}
            <div>
              <h3 className={`text-base font-extrabold uppercase tracking-tight mb-6 flex items-center gap-3 ${darkMode ? 'text-white' : 'text-gray-900'}`}>
                <Package className="w-5 h-5" />
                Manage Services
                <span
                  className={`text-xs px-2 py-0.5 border font-bold uppercase ${
                    darkMode ? 'bg-red-500/10 text-red-400 border-red-500/20' : 'bg-red-50 text-red-600 border-red-500/10'
                  }`}
                  style={{ borderRadius: '12px' }}
                >
                  {services.length} services
                </span>
              </h3>

              {services.length === 0 ? (
                <div
                  className={`text-center py-12 border-2 border-dashed ${
                    darkMode ? 'border-gray-800 bg-gray-900/30' : 'border-gray-300 bg-white/50'
                  }`}
                  style={{ borderRadius: '12px' }}
                >
                  <Package className="w-12 h-12 text-gray-400 mx-auto mb-3" />
                  <h4 className={`text-sm font-bold uppercase tracking-wider ${darkMode ? 'text-gray-400' : 'text-gray-600'} mb-1`}>
                    No Services Yet
                  </h4>
                  <p className={`text-xs ${darkMode ? 'text-gray-500' : 'text-gray-400'}`}>
                    Create your first service to get started
                  </p>
                </div>
              ) : (
                <div className="grid grid-cols-1 lg:grid-cols-2 xl:grid-cols-3 gap-6">
                  {services.map((service, index) => (
                    <div
                      key={service.id}
                      className={`border transition-all duration-300 ${
                        darkMode ? 'bg-gray-900 border-gray-800' : 'bg-white border-gray-200'
                      } shadow-sm overflow-hidden`}
                      style={{ borderRadius: '12px', animationDelay: `${index * 50}ms` }}
                    >
                      <div>
                        <div
                          className={`h-48 bg-gray-100 overflow-hidden border-b ${
                            darkMode ? 'border-gray-800 bg-gray-950/50' : 'border-gray-200 bg-gray-50'
                          }`}
                        >
                          <img
                            src={service.image}
                            alt={service.title}
                            className="w-full h-full object-cover"
                            onError={(e) => {
                              (e.target as HTMLImageElement).src = 'https://via.placeholder.com/400x300?text=Service+Image';
                            }}
                          />
                        </div>

                        <div className="p-5 space-y-3">
                          <h4 className={`text-base font-extrabold uppercase tracking-tight mb-1 ${darkMode ? 'text-white' : 'text-gray-900'}`}>
                            {service.title}
                          </h4>
                          <p className={`text-xs ${darkMode ? 'text-gray-400' : 'text-gray-600'} line-clamp-2`}>
                            {stripRichText(service.description)}
                          </p>

                          {/* Service Features */}
                          <div className="flex flex-wrap gap-1.5 pt-1">
                            <span
                              className={`text-[9px] px-1.5 py-0.5 border font-bold uppercase ${
                                darkMode ? 'bg-gray-950 border-gray-800 text-gray-300' : 'bg-gray-50 border-gray-200 text-gray-600'
                              }`}
                              style={{ borderRadius: '12px' }}
                            >
                              {(service.custom_type || 'general').toUpperCase()}
                            </span>
                            {service.specific_features && (
                              <span
                                className={`text-[9px] px-1.5 py-0.5 border font-bold uppercase ${
                                  darkMode
                                    ? 'bg-red-500/10 text-red-400 border-red-500/20'
                                    : 'bg-red-50 text-red-600 border-red-500/10'
                                }`}
                                style={{ borderRadius: '12px' }}
                              >
                                Features
                              </span>
                            )}
                            {service.no_navigation && (
                              <span
                                className={`text-[9px] px-1.5 py-0.5 border font-bold uppercase ${
                                  darkMode
                                    ? 'bg-blue-500/10 text-blue-400 border-blue-500/20'
                                    : 'bg-blue-50 text-blue-700 border-blue-205'
                                }`}
                                style={{ borderRadius: '12px' }}
                              >
                                No Nav
                              </span>
                            )}
                            {service.free_plan && (
                              <span
                                className={`text-[9px] px-1.5 py-0.5 border font-bold uppercase ${
                                  darkMode
                                    ? 'bg-red-500/10 text-red-400 border-red-500/20'
                                    : 'bg-red-50 text-red-600 border-red-500/10'
                                }`}
                                style={{ borderRadius: '12px' }}
                              >
                                Free Plan
                              </span>
                            )}
                          </div>

                          <div className="flex gap-2 pt-3">
                            <button
                              onClick={() => startEditingService(service)}
                              className={`flex items-center justify-center gap-1.5 px-3 py-1.5 text-xs font-bold uppercase tracking-wider border transition-colors flex-1 ${
                                darkMode
                                  ? 'bg-blue-500/10 border-blue-500/20 text-blue-400 hover:bg-blue-500/20'
                                  : 'bg-blue-50 border-blue-200 text-blue-700 hover:bg-blue-100/50'
                              }`}
                              style={{ borderRadius: '12px' }}
                            >
                              <Edit3 className="w-3.5 h-3.5" />
                              <span>Edit</span>
                            </button>
                            <button
                              onClick={() => handleDeleteService(service.id)}
                              className={`flex items-center justify-center gap-1.5 px-3 py-1.5 text-xs font-bold uppercase tracking-wider border transition-colors flex-1 ${
                                darkMode
                                  ? 'bg-red-500/10 border-red-500/20 text-red-400 hover:bg-red-500/20'
                                  : 'bg-red-50 border-red-200 text-red-600 hover:bg-red-100/50'
                              }`}
                              style={{ borderRadius: '12px' }}
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                              <span>Delete</span>
                            </button>
                          </div>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        )}
                       {/* Categories Tab */}
        {activeTab === 'categories' && (
          <div className="space-y-8">
            {/* Create Category Form */}
            <div
              className={`border transition-all duration-300 ${
                darkMode ? 'bg-gray-900 border-gray-800' : 'bg-white border-gray-200'
              } shadow-sm overflow-hidden`}
              style={{ borderRadius: '12px' }}
            >
              <div
                className={`px-6 py-4 border-b ${
                  darkMode ? 'border-gray-800 bg-gray-950/50' : 'border-gray-200 bg-gray-50'
                } flex justify-between items-center`}
              >
                <h3 className={`text-base font-extrabold uppercase tracking-tight flex items-center gap-3 ${darkMode ? 'text-white' : 'text-gray-900'}`}>
                  {editingProductCatId ? 'Edit Product Category' : 'Create Product Category'}
                </h3>
              </div>

              <form onSubmit={editingProductCatId ? handleUpdateProductCat : handleCreateProductCat} className="p-6 space-y-6">
                <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                  <div>
                    <label className={`block text-[10px] font-bold uppercase tracking-wider mb-1.5 ${darkMode ? 'text-gray-300' : 'text-gray-600'}`}>
                      Category Name
                    </label>
                    <input
                      type="text"
                      value={editingProductCatId ? editProductCatName : productCatName}
                      onChange={(e) => editingProductCatId ? setEditProductCatName(e.target.value) : setProductCatName(e.target.value)}
                      required
                      className={`w-full p-2.5 border text-sm ${
                        darkMode
                          ? 'bg-gray-950 border-gray-800 text-white placeholder-gray-500'
                          : 'bg-white border-gray-200 text-gray-900 placeholder-gray-400'
                      } focus:ring-1 focus:ring-red-600 focus:outline-none transition-all`}
                      style={{ borderRadius: '12px' }}
                      placeholder="e.g. Electronics"
                    />
                  </div>

                  <div>
                    <label className={`block text-[10px] font-bold uppercase tracking-wider mb-1.5 ${darkMode ? 'text-gray-300' : 'text-gray-600'}`}>
                      Image URL
                    </label>
                    <input
                      type="url"
                      value={editingProductCatId ? editProductCatImageUrl : productCatImageUrl}
                      onChange={(e) => editingProductCatId ? setEditProductCatImageUrl(e.target.value) : setProductCatImageUrl(e.target.value)}
                      required
                      className={`w-full p-2.5 border text-sm ${
                        darkMode
                          ? 'bg-gray-950 border-gray-800 text-white placeholder-gray-500'
                          : 'bg-white border-gray-200 text-gray-900 placeholder-gray-400'
                      } focus:ring-1 focus:ring-red-600 focus:outline-none transition-all`}
                      style={{ borderRadius: '12px' }}
                      placeholder="https://example.com/category-image.jpg"
                    />
                  </div>
                </div>

                <div>
                  <label className={`block text-[10px] font-bold uppercase tracking-wider mb-1.5 ${darkMode ? 'text-gray-300' : 'text-gray-600'}`}>
                    Category Description
                  </label>
                  <textarea
                    value={editingProductCatId ? editProductCatDescription : productCatDescription}
                    onChange={(e) => editingProductCatId ? setEditProductCatDescription(e.target.value) : setProductCatDescription(e.target.value)}
                    required
                    className={`w-full p-2.5 border text-sm ${
                      darkMode
                        ? 'bg-gray-950 border-gray-800 text-white placeholder-gray-500'
                        : 'bg-white border-gray-200 text-gray-900 placeholder-gray-400'
                    } focus:ring-1 focus:ring-red-600 focus:outline-none transition-all h-24`}
                    style={{ borderRadius: '12px' }}
                    placeholder="Short description of the product category..."
                  />
                </div>

                <div className="flex justify-end gap-3 pt-2">
                  {editingProductCatId && (
                    <button
                      type="button"
                      onClick={cancelEditingProductCat}
                      className={`px-4 py-2 font-semibold text-xs transition-colors uppercase tracking-wider border ${
                        darkMode
                          ? 'bg-gray-900 border-gray-800 text-gray-300 hover:bg-gray-700'
                          : 'bg-white border-gray-200 text-gray-700 hover:bg-gray-50'
                      }`}
                      style={{ borderRadius: '12px' }}
                    >
                      Cancel
                    </button>
                  )}
                  <button
                    type="submit"
                    disabled={isSubmitting}
                    className={`px-6 py-2 font-semibold text-xs transition-colors uppercase tracking-wider border flex items-center gap-2 ${
                      isSubmitting
                        ? 'bg-gray-400 border-gray-500 text-gray-200 cursor-not-allowed'
                        : 'bg-red-600 hover:bg-black text-white border-red-600 shadow-sm'
                    }`}
                    style={{ borderRadius: '12px' }}
                  >
                    {isSubmitting
                      ? 'Saving...'
                      : editingProductCatId
                      ? 'Update Category'
                      : 'Create Category'}
                  </button>
                </div>
              </form>
            </div>

            {/* Categories List */}
            <div>
              <h3 className={`text-base font-extrabold uppercase tracking-tight mb-6 flex items-center gap-3 ${darkMode ? 'text-white' : 'text-gray-900'}`}>
                <ShoppingBag className="w-5 h-5" />
                Manage Product Categories
                <span
                  className={`text-xs px-2 py-0.5 border font-bold uppercase ${
                    darkMode ? 'bg-red-500/10 text-red-400 border-red-500/20' : 'bg-red-50 text-red-600 border-red-500/10'
                  }`}
                  style={{ borderRadius: '12px' }}
                >
                  {marketProductCats.length} categories
                </span>
              </h3>

              {marketProductCats.length === 0 ? (
                <div
                  className={`text-center py-12 border-2 border-dashed ${
                    darkMode ? 'border-gray-800 bg-gray-900/30' : 'border-gray-300 bg-white/50'
                  }`}
                  style={{ borderRadius: '12px' }}
                >
                  <ShoppingBag className="w-12 h-12 text-gray-400 mx-auto mb-3" />
                  <h4 className={`text-sm font-bold uppercase tracking-wider ${darkMode ? 'text-gray-400' : 'text-gray-600'} mb-1`}>
                    No Categories Yet
                  </h4>
                  <p className={`text-xs ${darkMode ? 'text-gray-500' : 'text-gray-400'}`}>
                    Create your first product category to get started
                  </p>
                </div>
              ) : (
                <div className="grid grid-cols-1 lg:grid-cols-2 xl:grid-cols-3 gap-6">
                  {marketProductCats.map((cat, index) => (
                    <div
                      key={cat.id}
                      className={`border transition-all duration-300 ${
                        darkMode ? 'bg-gray-900 border-gray-800' : 'bg-white border-gray-200'
                      } shadow-sm overflow-hidden`}
                      style={{ borderRadius: '12px', animationDelay: `${index * 50}ms` }}
                    >
                      <div>
                        <div
                          className={`h-48 bg-gray-100 overflow-hidden border-b ${
                            darkMode ? 'border-gray-800 bg-gray-950/50' : 'border-gray-200 bg-gray-50'
                          }`}
                        >
                          <img
                            src={cat.image_url}
                            alt={cat.name}
                            className="w-full h-full object-cover"
                            onError={(e) => {
                              (e.target as HTMLImageElement).src = 'https://via.placeholder.com/400x300?text=Category+Image';
                            }}
                          />
                        </div>

                        <div className="p-5 space-y-3">
                          <h4 className={`text-base font-extrabold uppercase tracking-tight mb-1 ${darkMode ? 'text-white' : 'text-gray-900'}`}>
                            {cat.name}
                          </h4>
                          <p className={`text-xs ${darkMode ? 'text-gray-400' : 'text-gray-600'} line-clamp-2`}>
                            {cat.description}
                          </p>

                          <div className="flex gap-2 pt-3">
                            <button
                              onClick={() => startEditingProductCat(cat)}
                              className={`flex items-center justify-center gap-1.5 px-3 py-1.5 text-xs font-bold uppercase tracking-wider border transition-colors flex-1 ${
                                darkMode
                                  ? 'bg-blue-500/10 border-blue-500/20 text-blue-400 hover:bg-blue-500/20'
                                  : 'bg-blue-50 border-blue-200 text-blue-700 hover:bg-blue-100/50'
                              }`}
                              style={{ borderRadius: '12px' }}
                            >
                              <Edit3 className="w-3.5 h-3.5" />
                              <span>Edit</span>
                            </button>
                            <button
                              onClick={() => handleDeleteProductCat(cat.id)}
                              className={`flex items-center justify-center gap-1.5 px-3 py-1.5 text-xs font-bold uppercase tracking-wider border transition-colors flex-1 ${
                                darkMode
                                  ? 'bg-red-500/10 border-red-500/20 text-red-400 hover:bg-red-500/20'
                                  : 'bg-red-50 border-red-200 text-red-600 hover:bg-red-100/50'
                              }`}
                              style={{ borderRadius: '12px' }}
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                              <span>Delete</span>
                            </button>
                          </div>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        )}

        {/* Upload Categories Tab */}
        {activeTab === 'uploadCategories' && (
          <div className="space-y-8">
            {/* Create Upload Category Form */}
            <div
              className={`border transition-all duration-300 ${
                darkMode ? 'bg-gray-900 border-gray-800' : 'bg-white border-gray-200'
              } shadow-sm overflow-hidden`}
              style={{ borderRadius: '12px' }}
            >
              <div
                className={`px-6 py-4 border-b ${
                  darkMode ? 'border-gray-800 bg-gray-950/50' : 'border-gray-200 bg-gray-50'
                } flex justify-between items-center`}
              >
                <h3 className={`text-base font-extrabold uppercase tracking-tight flex items-center gap-3 ${darkMode ? 'text-white' : 'text-gray-900'}`}>
                  {editingUploadCatId ? 'Edit Upload Category' : 'Create Upload Category'}
                </h3>
              </div>

              <form onSubmit={editingUploadCatId ? handleUpdateUploadCat : handleCreateUploadCat} className="p-6 space-y-6">
                <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                  <div>
                    <label className={`block text-[10px] font-bold uppercase tracking-wider mb-1.5 ${darkMode ? 'text-gray-300' : 'text-gray-600'}`}>
                      Category Name
                    </label>
                    <input
                      type="text"
                      value={editingUploadCatId ? editUploadCatName : uploadCatName}
                      onChange={(e) => editingUploadCatId ? setEditUploadCatName(e.target.value) : setUploadCatName(e.target.value)}
                      required
                      className={`w-full p-2.5 border text-sm ${
                        darkMode
                          ? 'bg-gray-950 border-gray-800 text-white placeholder-gray-500'
                          : 'bg-white border-gray-200 text-gray-900 placeholder-gray-400'
                      } focus:ring-1 focus:ring-red-600 focus:outline-none transition-all`}
                      style={{ borderRadius: '12px' }}
                      placeholder="e.g., Men, Women, Kids, Culture"
                    />
                  </div>

                  {!serviceOnlyMode && (
                    <div>
                      <label className={`block text-[10px] font-bold uppercase tracking-wider mb-1.5 ${darkMode ? 'text-gray-300' : 'text-gray-600'}`}>
                        Type
                      </label>
                      <select
                        value={editingUploadCatId ? editUploadCatType : uploadCatType}
                        onChange={(e) => editingUploadCatId ? setEditUploadCatType(e.target.value as 'product' | 'service') : setUploadCatType(e.target.value as 'product' | 'service')}
                        className={`w-full p-2.5 border text-sm appearance-none cursor-pointer ${
                          darkMode
                            ? 'bg-gray-950 border-gray-800 text-white focus:ring-1 focus:ring-red-600'
                            : 'bg-white border-gray-200 text-gray-900 focus:ring-1 focus:ring-red-600'
                        }`}
                        style={{ borderRadius: '12px' }}
                      >
                        <option value="product">Product</option>
                        <option value="service">Service</option>
                      </select>
                    </div>
                  )}
                </div>

                <div className="flex justify-end gap-3 pt-2">
                  {editingUploadCatId && (
                    <button
                      type="button"
                      onClick={cancelEditingUploadCat}
                      className={`px-4 py-2 font-semibold text-xs transition-colors uppercase tracking-wider border ${
                        darkMode
                          ? 'bg-gray-900 border-gray-800 text-gray-300 hover:bg-gray-700'
                          : 'bg-white border-gray-200 text-gray-700 hover:bg-gray-50'
                      }`}
                      style={{ borderRadius: '12px' }}
                    >
                      Cancel
                    </button>
                  )}
                  <button
                    type="submit"
                    disabled={isSubmitting}
                    className={`px-6 py-2 font-semibold text-xs transition-colors uppercase tracking-wider border flex items-center gap-2 ${
                      isSubmitting
                        ? 'bg-gray-400 border-gray-500 text-gray-200 cursor-not-allowed'
                        : 'bg-red-600 hover:bg-black text-white border-red-600 shadow-sm'
                    }`}
                    style={{ borderRadius: '12px' }}
                  >
                    {isSubmitting
                      ? 'Saving...'
                      : editingUploadCatId
                      ? 'Update Category'
                      : 'Create Category'}
                  </button>
                </div>
              </form>
            </div>

            {/* Upload Categories List */}
            <div>
              <h3 className={`text-base font-extrabold uppercase tracking-tight mb-6 flex items-center gap-3 ${darkMode ? 'text-white' : 'text-gray-900'}`}>
                <LayoutGrid className="w-5 h-5" />
                Manage Upload Categories
                <span
                  className={`text-xs px-2 py-0.5 border font-bold uppercase ${
                    darkMode ? 'bg-green-500/10 text-green-400 border-green-500/20' : 'bg-green-50 text-green-700 border-green-500/10'
                  }`}
                  style={{ borderRadius: '12px' }}
                >
                  {uploadCategories.length} categories
                </span>
              </h3>

              {uploadCategories.length === 0 ? (
                <div
                  className={`text-center py-12 border-2 border-dashed ${
                    darkMode ? 'border-gray-800 bg-gray-900/30' : 'border-gray-300 bg-white/50'
                  }`}
                  style={{ borderRadius: '12px' }}
                >
                  <LayoutGrid className="w-12 h-12 text-gray-400 mx-auto mb-3" />
                  <h4 className={`text-sm font-bold uppercase tracking-wider ${darkMode ? 'text-gray-400' : 'text-gray-600'} mb-1`}>
                    No Upload Categories Yet
                  </h4>
                  <p className={`text-xs ${darkMode ? 'text-gray-500' : 'text-gray-400'}`}>
                    Create your first upload category to organize products and services
                  </p>
                </div>
              ) : (
                <div className="space-y-6">
                  {/* Product Categories */}
                  {!serviceOnlyMode && (
                    <div>
                      <h4 className={`text-xs font-bold uppercase tracking-wider mb-3 flex items-center gap-2 ${darkMode ? 'text-blue-400' : 'text-blue-600'}`}>
                        <ShoppingBag className="w-4 h-4" />
                        Product Categories ({uploadCategories.filter(c => c.type === 'product').length})
                      </h4>
                      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
                        {uploadCategories.filter(c => c.type === 'product').map((cat) => (
                          <div
                            key={cat.id}
                            className={`border transition-all duration-300 ${
                              darkMode ? 'bg-gray-900 border-gray-800' : 'bg-white border-blue-200'
                            } shadow-sm`}
                            style={{ borderRadius: '12px' }}
                          >
                            <div className="p-5 space-y-3">
                              <div className="flex items-center justify-between">
                                <h5 className={`text-sm font-extrabold uppercase tracking-tight ${darkMode ? 'text-white' : 'text-gray-900'}`}>
                                  {cat.name}
                                </h5>
                                <span
                                  className={`text-[8px] px-1.5 py-0.5 border font-bold uppercase ${
                                    darkMode ? 'bg-blue-500/10 border-blue-500/20 text-blue-400' : 'bg-blue-50 border-blue-200 text-blue-700'
                                  }`}
                                  style={{ borderRadius: '12px' }}
                                >
                                  Product
                                </span>
                              </div>

                              <div className="flex gap-2 pt-1">
                                <button
                                  onClick={() => startEditingUploadCat(cat)}
                                  className={`flex items-center justify-center gap-1 px-3 py-1 text-xs font-bold uppercase tracking-wider border transition-colors flex-1 ${
                                    darkMode
                                      ? 'bg-blue-500/10 border-blue-500/20 text-blue-400 hover:bg-blue-500/20'
                                      : 'bg-blue-50 border-blue-200 text-blue-700 hover:bg-blue-100/50'
                                  }`}
                                  style={{ borderRadius: '12px' }}
                                >
                                  <Edit3 className="w-3 h-3" />
                                  <span>Edit</span>
                                </button>
                                <button
                                  onClick={() => handleDeleteUploadCat(cat.id)}
                                  className={`flex items-center justify-center gap-1 px-3 py-1 text-xs font-bold uppercase tracking-wider border transition-colors flex-1 ${
                                    darkMode
                                      ? 'bg-red-500/10 border-red-500/20 text-red-400 hover:bg-red-500/20'
                                      : 'bg-red-50 border-red-200 text-red-600 hover:bg-red-100/50'
                                  }`}
                                  style={{ borderRadius: '12px' }}
                                >
                                  <Trash2 className="w-3 h-3" />
                                  <span>Delete</span>
                                </button>
                              </div>
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}

                  {/* Service Categories */}
                  <div>
                    <h4 className={`text-xs font-bold uppercase tracking-wider mb-3 flex items-center gap-2 ${darkMode ? 'text-purple-400' : 'text-purple-600'}`}>
                      <Package className="w-4 h-4" />
                      Service Categories ({uploadCategories.filter(c => c.type === 'service').length})
                    </h4>
                    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
                      {uploadCategories.filter(c => c.type === 'service').map((cat) => (
                        <div
                          key={cat.id}
                          className={`border transition-all duration-300 ${
                            darkMode ? 'bg-gray-900 border-gray-800' : 'bg-white border-purple-200'
                          } shadow-sm`}
                          style={{ borderRadius: '12px' }}
                        >
                          <div className="p-5 space-y-3">
                            <div className="flex items-center justify-between">
                              <h5 className={`text-sm font-extrabold uppercase tracking-tight ${darkMode ? 'text-white' : 'text-gray-900'}`}>
                                {cat.name}
                              </h5>
                              <span
                                className={`text-[8px] px-1.5 py-0.5 border font-bold uppercase ${
                                  darkMode
                                    ? 'bg-purple-500/10 border-purple-500/20 text-purple-400'
                                    : 'bg-purple-50 border-purple-200 text-purple-700'
                                }`}
                                style={{ borderRadius: '12px' }}
                              >
                                Service
                              </span>
                            </div>

                            <div className="flex gap-2 pt-1">
                              <button
                                onClick={() => startEditingUploadCat(cat)}
                                className={`flex items-center justify-center gap-1 px-3 py-1 text-xs font-bold uppercase tracking-wider border transition-colors flex-1 ${
                                  darkMode
                                    ? 'bg-purple-500/10 border-purple-500/20 text-purple-400 hover:bg-purple-500/20'
                                    : 'bg-purple-50 border-purple-200 text-purple-700 hover:bg-purple-100/50'
                                }`}
                                style={{ borderRadius: '12px' }}
                              >
                                <Edit3 className="w-3 h-3" />
                                <span>Edit</span>
                              </button>
                              <button
                                onClick={() => handleDeleteUploadCat(cat.id)}
                                className={`flex items-center justify-center gap-1 px-3 py-1 text-xs font-bold uppercase tracking-wider border transition-colors flex-1 ${
                                  darkMode
                                    ? 'bg-red-500/10 border-red-500/20 text-red-400 hover:bg-red-500/20'
                                    : 'bg-red-50 border-red-200 text-red-600 hover:bg-red-100/50'
                                }`}
                                style={{ borderRadius: '12px' }}
                              >
                                <Trash2 className="w-3 h-3" />
                                <span>Delete</span>
                              </button>
                            </div>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>
              )}
            </div>
          </div>
        )}

        {/* App Phases Tab */}
        {activeTab === 'phases' && (
          <div className="space-y-8">
            {/* Phase message */}
            {phaseMsg && (
              <div
                className={`p-4 border transition-all duration-300 ${
                  phaseMsg.startsWith('✅')
                    ? darkMode ? 'bg-red-500/10 border-red-500/20 text-red-400' : 'bg-red-50 border-red-500/10 text-red-600'
                    : darkMode ? 'bg-red-500/10 border-red-500/20 text-red-400' : 'bg-red-50 border-red-200 text-red-600'
                }`}
                style={{ borderRadius: '12px' }}
              >
                <div className="flex items-center justify-between">
                  <div className="flex items-center space-x-3">
                    {phaseMsg.startsWith('✅') ? (
                      <Check className={`w-5 h-5 ${darkMode ? 'text-emerald-400' : 'text-green-600'}`} />
                    ) : (
                      <AlertCircle className="w-5 h-5 text-red-500" />
                    )}
                    <span className="text-sm font-semibold">{phaseMsg}</span>
                  </div>
                  <button onClick={() => setPhaseMsg('')} className="p-1 hover:bg-black/5 dark:hover:bg-white/5 transition-colors">
                    <X className="w-4 h-4" />
                  </button>
                </div>
              </div>
            )}

            {/* Create Phase Form */}
            <div
              className={`border transition-all duration-300 ${
                darkMode ? 'bg-gray-900 border-gray-800' : 'bg-white border-gray-200'
              } shadow-sm overflow-hidden`}
              style={{ borderRadius: '12px' }}
            >
              <div
                className={`px-6 py-4 border-b ${
                  darkMode ? 'border-gray-800 bg-gray-950/50' : 'border-gray-200 bg-gray-50'
                } flex justify-between items-center`}
              >
                <h3 className={`text-base font-extrabold uppercase tracking-tight flex items-center gap-3 ${darkMode ? 'text-white' : 'text-gray-900'}`}>
                  Create App Phase
                </h3>
              </div>

              <form onSubmit={handleCreatePhase} className="p-6 space-y-6">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  <div>
                    <label className={`block text-[10px] font-bold uppercase tracking-wider mb-1.5 ${darkMode ? 'text-gray-300' : 'text-gray-600'}`}>
                      Phase Key <span className="text-orange-500">*</span>
                    </label>
                    <input
                      type="text"
                      value={newPhaseName}
                      onChange={(e) => setNewPhaseName(e.target.value)}
                      placeholder="e.g. phase_1 or marketplace"
                      required
                      className={`w-full p-2.5 border text-sm ${
                        darkMode
                          ? 'bg-gray-950 border-gray-800 text-white placeholder-gray-500'
                          : 'bg-white border-gray-200 text-gray-900 placeholder-gray-400'
                      } focus:ring-1 focus:ring-red-600 focus:outline-none transition-all`}
                      style={{ borderRadius: '12px' }}
                    />
                    <p className={`text-[9px] font-bold uppercase mt-1.5 ${darkMode ? 'text-gray-500' : 'text-gray-400'}`}>
                      Lowercase snake_case. Cannot be changed after creation.
                    </p>
                  </div>
                  <div>
                    <label className={`block text-[10px] font-bold uppercase tracking-wider mb-1.5 ${darkMode ? 'text-gray-300' : 'text-gray-600'}`}>
                      Label <span className="text-orange-500">*</span>
                    </label>
                    <input
                      type="text"
                      value={newPhaseLabel}
                      onChange={(e) => setNewPhaseLabel(e.target.value)}
                      placeholder="e.g. Phase 1 – Core Features"
                      required
                      className={`w-full p-2.5 border text-sm ${
                        darkMode
                          ? 'bg-gray-950 border-gray-800 text-white placeholder-gray-500'
                          : 'bg-white border-gray-200 text-gray-900 placeholder-gray-400'
                      } focus:ring-1 focus:ring-red-600 focus:outline-none transition-all`}
                      style={{ borderRadius: '12px' }}
                    />
                  </div>
                </div>
                <div>
                  <label className={`block text-[10px] font-bold uppercase tracking-wider mb-1.5 ${darkMode ? 'text-gray-300' : 'text-gray-600'}`}>
                    Description (optional)
                  </label>
                  <textarea
                    value={newPhaseDesc}
                    onChange={(e) => setNewPhaseDesc(e.target.value)}
                    placeholder="What features does this phase enable?"
                    className={`w-full p-2.5 border text-sm ${
                      darkMode
                        ? 'bg-gray-950 border-gray-800 text-white placeholder-gray-500'
                        : 'bg-white border-gray-200 text-gray-900 placeholder-gray-400'
                    } focus:ring-1 focus:ring-red-600 focus:outline-none transition-all h-24`}
                    style={{ borderRadius: '12px' }}
                  />
                </div>
                <div className="flex justify-end pt-2">
                  <button
                    type="submit"
                    className={`px-6 py-2 font-semibold text-xs transition-colors uppercase tracking-wider border flex items-center gap-2 bg-red-600 hover:bg-black text-white border-red-600 shadow-sm`}
                    style={{ borderRadius: '12px' }}
                  >
                    <Plus className="w-4 h-4" />
                    <span>Create Phase</span>
                  </button>
                </div>
              </form>
            </div>

            {/* Phase List */}
            <div
              className={`border transition-all duration-300 ${
                darkMode ? 'bg-gray-900 border-gray-800' : 'bg-white border-gray-200'
              } shadow-sm overflow-hidden`}
              style={{ borderRadius: '12px' }}
            >
              <div
                className={`px-6 py-4 border-b ${
                  darkMode ? 'border-gray-800 bg-gray-950/50' : 'border-gray-200 bg-gray-50'
                } flex justify-between items-center`}
              >
                <h3 className={`text-base font-extrabold uppercase tracking-tight flex items-center gap-3 ${darkMode ? 'text-white' : 'text-gray-900'}`}>
                  All Phases
                  <span
                    className={`text-xs px-2 py-0.5 border font-bold uppercase ${
                      darkMode ? 'bg-red-500/10 text-red-400 border-red-500/20' : 'bg-red-50 text-red-600 border-red-500/10'
                    }`}
                    style={{ borderRadius: '12px' }}
                  >
                    {phases.length} phases
                  </span>
                </h3>
              </div>

              <div className="p-6">
                {phases.length === 0 ? (
                  <div
                    className={`text-center py-12 border-2 border-dashed ${
                      darkMode ? 'border-gray-800 bg-gray-900/30' : 'border-gray-300 bg-white/50'
                    }`}
                    style={{ borderRadius: '12px' }}
                  >
                    <Layers className="w-12 h-12 text-gray-400 mx-auto mb-3" />
                    <h4 className={`text-sm font-bold uppercase tracking-wider ${darkMode ? 'text-gray-400' : 'text-gray-600'} mb-1`}>
                      No phases yet
                    </h4>
                    <p className={`text-xs ${darkMode ? 'text-gray-500' : 'text-gray-400'}`}>
                      Create a phase above to start managing your app rollout
                    </p>
                  </div>
                ) : (
                  <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                    {phases.map((phase) => (
                      <div
                        key={phase.id}
                        className={`border transition-all duration-300 ${
                          phase.is_enabled
                            ? darkMode
                              ? 'bg-emerald-950/20 border-emerald-800'
                              : 'bg-emerald-50/50 border-emerald-200'
                            : darkMode
                            ? 'bg-gray-950 border-gray-800'
                            : 'bg-white border-gray-200'
                        }`}
                        style={{ borderRadius: '12px' }}
                      >
                        {editingPhaseId === phase.id ? (
                          /* Inline edit form */
                          <form onSubmit={handleUpdatePhase} className="p-5 space-y-4">
                            <div>
                              <label className={`block text-[9px] font-bold uppercase tracking-wider mb-1 ${darkMode ? 'text-gray-300' : 'text-gray-600'}`}>
                                Label
                              </label>
                              <input
                                type="text"
                                value={editPhaseLabel}
                                onChange={(e) => setEditPhaseLabel(e.target.value)}
                                required
                                className={`w-full p-2 border text-xs ${
                                  darkMode
                                    ? 'bg-gray-950 border-gray-800 text-white focus:ring-1 focus:ring-red-600'
                                    : 'bg-white border-gray-200 text-gray-900 focus:ring-1 focus:ring-red-600'
                                }`}
                                style={{ borderRadius: '12px' }}
                              />
                            </div>
                            <div>
                              <label className={`block text-[9px] font-bold uppercase tracking-wider mb-1 ${darkMode ? 'text-gray-300' : 'text-gray-600'}`}>
                                Description
                              </label>
                              <textarea
                                value={editPhaseDesc}
                                onChange={(e) => setEditPhaseDesc(e.target.value)}
                                className={`w-full p-2 border text-xs h-16 ${
                                  darkMode
                                    ? 'bg-gray-950 border-gray-800 text-white focus:ring-1 focus:ring-red-600'
                                    : 'bg-white border-gray-200 text-gray-900 focus:ring-1 focus:ring-red-600'
                                }`}
                                style={{ borderRadius: '12px' }}
                              />
                            </div>
                            <div className="flex gap-2">
                              <button
                                type="submit"
                                className="flex-1 flex items-center justify-center gap-1.5 px-3 py-1.5 text-xs font-bold uppercase tracking-wider border transition-colors bg-red-600 hover:bg-black text-white border-red-600 shadow-sm"
                                style={{ borderRadius: '12px' }}
                              >
                                <Save className="w-3.5 h-3.5" />
                                <span>Save</span>
                              </button>
                              <button
                                type="button"
                                onClick={() => { setEditingPhaseId(null); setPhaseMsg(''); }}
                                className={`px-3 py-1.5 text-xs font-bold uppercase tracking-wider border transition-colors ${
                                  darkMode
                                    ? 'bg-gray-900 border-gray-800 text-gray-300 hover:bg-gray-700'
                                    : 'bg-white border-gray-200 text-gray-800 hover:bg-gray-50'
                                }`}
                                style={{ borderRadius: '12px' }}
                              >
                                <X className="w-3.5 h-3.5" />
                              </button>
                            </div>
                          </form>
                        ) : (
                          <div className="p-5 space-y-3">
                            <div className="flex items-start justify-between">
                              <div>
                                <h3 className={`text-base font-extrabold uppercase tracking-tight leading-tight ${darkMode ? 'text-white' : 'text-gray-900'}`}>
                                  {phase.label}
                                </h3>
                                <p className="text-[10px] text-gray-400 font-mono mt-1">{phase.name}</p>
                              </div>
                              <span
                                className={`text-[8px] px-1.5 py-0.5 border font-bold uppercase shrink-0 ${
                                  phase.is_enabled
                                    ? darkMode
                                      ? 'bg-emerald-500/10 text-emerald-400 border-emerald-500/20'
                                      : 'bg-emerald-50 text-emerald-600 border-emerald-500/10'
                                    : darkMode
                                    ? 'bg-gray-950/80 border-gray-800 text-gray-500'
                                    : 'bg-gray-100 border-gray-200 text-gray-500'
                                }`}
                                style={{ borderRadius: '12px' }}
                              >
                                {phase.is_enabled ? 'Enabled' : 'Disabled'}
                              </span>
                            </div>

                            {phase.description && (
                              <p className={`text-xs ${darkMode ? 'text-gray-400' : 'text-gray-500'} leading-relaxed`}>
                                {phase.description}
                              </p>
                            )}

                            <div className="flex items-center gap-2 pt-2">
                              <button
                                onClick={() => handleTogglePhase(phase.id)}
                                title={phase.is_enabled ? 'Disable phase' : 'Enable phase'}
                                className={`flex items-center gap-1.5 px-3 py-1.5 text-xs font-bold uppercase tracking-wider border transition-colors ${
                                  phase.is_enabled
                                    ? darkMode
                                      ? 'bg-emerald-500/10 border-emerald-500/25 text-emerald-400 hover:bg-emerald-500/20'
                                      : 'bg-emerald-50 border-emerald-500/20 text-emerald-600 hover:bg-emerald-100/50'
                                    : darkMode
                                    ? 'bg-gray-900 border-gray-800 text-gray-400 hover:bg-gray-700/50'
                                    : 'bg-white border-gray-200 text-gray-600 hover:bg-gray-50'
                                }`}
                                style={{ borderRadius: '12px' }}
                              >
                                {phase.is_enabled ? <ToggleRight className="w-4 h-4" /> : <ToggleLeft className="w-4 h-4" />}
                                <span>{phase.is_enabled ? 'On' : 'Off'}</span>
                              </button>
                              <button
                                onClick={() => startEditingPhase(phase)}
                                className={`flex items-center justify-center p-2 border transition-colors ${
                                  darkMode
                                    ? 'bg-orange-500/10 border-orange-500/20 text-orange-400 hover:bg-orange-500/20'
                                    : 'bg-orange-50 border-orange-200 text-orange-700 hover:bg-orange-100/50'
                                }`}
                                style={{ borderRadius: '12px' }}
                              >
                                <Edit3 className="w-3.5 h-3.5" />
                              </button>
                              <button
                                onClick={() => handleDeletePhase(phase.id, phase.label)}
                                className={`flex items-center justify-center p-2 border transition-colors ${
                                  darkMode
                                    ? 'bg-red-500/10 border-red-500/20 text-red-400 hover:bg-red-500/20'
                                    : 'bg-red-50 border-red-200 text-red-600 hover:bg-red-100/50'
                                }`}
                                style={{ borderRadius: '12px' }}
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                              </button>
                            </div>
                          </div>
                        )}
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>

            {/* Usage hint */}
            <div
              className={`p-4 border ${
                darkMode ? 'bg-blue-950/20 border-blue-900 text-blue-400' : 'bg-blue-50 border-blue-200 text-blue-800'
              }`}
              style={{ borderRadius: '12px' }}
            >
              <div className="flex items-start space-x-3">
                <Shield className="w-5 h-5 text-blue-500 mt-0.5 shrink-0" />
                <div>
                  <h4 className="font-bold text-xs uppercase tracking-wider mb-2">
                    How to gate a feature behind a phase
                  </h4>
                  <p className="text-xs mb-2 leading-relaxed">
                    Import <code className={`px-1 py-0.5 font-mono text-xs border ${darkMode ? 'bg-gray-950 border-gray-800' : 'bg-white border-blue-100'}`} style={{ borderRadius: '12px' }}>usePhases</code> from <code className={`px-1 py-0.5 font-mono text-xs border ${darkMode ? 'bg-gray-950 border-gray-800' : 'bg-white border-blue-100'}`} style={{ borderRadius: '12px' }}>@/context/PhaseContext</code> in any component:
                  </p>
                  <pre
                    className={`p-3 text-xs overflow-x-auto border ${
                      darkMode ? 'bg-gray-950 border-gray-800 text-gray-300' : 'bg-white border-blue-200 text-gray-700'
                    }`}
                    style={{ borderRadius: '12px' }}
                  >
                    {`const { isPhaseEnabled } = usePhases();
if (!isPhaseEnabled('phase_1')) return null; // 👈 feature hidden until enabled`}
                  </pre>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* Shops Tab */}
        {activeTab === 'shops' && (
          <div className="max-w-xl mx-auto text-center py-12 px-6">
            <div className={`p-8 border ${
              darkMode ? 'bg-gray-900 border-gray-800' : 'bg-white border-gray-200'
            }`} style={{ borderRadius: '12px' }}>
              <Store className="w-12 h-12 text-red-600 mx-auto mb-4" />
              <h3 className={`text-lg font-bold uppercase tracking-wider mb-2 ${darkMode ? 'text-white' : 'text-gray-900'}`}>
                Unified Plan Manager
              </h3>
              <p className={`text-sm mb-6 ${darkMode ? 'text-gray-400' : 'text-gray-600'}`}>
                Shop categories and their monthly VIP plans have been integrated into the central subscriptions and plan manager.
              </p>
              <a
                href="/admin/upgrade/subscriptions"
                className="inline-flex items-center gap-2 px-6 py-3 font-bold uppercase text-xs tracking-wider transition-colors bg-red-600 hover:bg-black text-white shadow-sm"
                style={{ borderRadius: '12px' }}
              >
                <span>Go to Subscriptions & Plans</span>
              </a>
            </div>
          </div>
        )}

        {/* Agents Tab */}
        {activeTab === 'agents' && (
          <div className="space-y-8 animate-fadeIn">
            {/* Agent Configurations Card */}
            <div className={`border p-6 ${darkMode ? 'bg-gray-900 border-gray-800' : 'bg-white border-gray-200'} shadow-sm`} style={{ borderRadius: '12px' }}>
              <h3 className={`text-base font-bold uppercase tracking-wider mb-2 ${darkMode ? 'text-white' : 'text-gray-900'}`}>
                Agent Reward & Cashout settings
              </h3>
              <p className={`text-xs ${darkMode ? 'text-gray-400' : 'text-gray-500'} mb-6`}>
                Configure referral rewards and minimum withdrawal amounts applied globally to all agents.
              </p>

              <form onSubmit={handleSaveSettings} className="space-y-4">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div>
                    <label className={`block text-[10px] font-bold uppercase tracking-wider mb-1.5 ${darkMode ? 'text-gray-300' : 'text-gray-600'}`}>
                      Referral Code Claim Reward (RWF)
                    </label>
                    <input
                      type="number"
                      required
                      value={referralRewardAmount}
                      onChange={(e) => setReferralRewardAmount(Number(e.target.value))}
                      disabled={!isEditingSettings || savingSettings}
                      className={`w-full px-3 py-2 border outline-none text-sm transition-colors
                        ${darkMode 
                          ? 'bg-gray-950 border-gray-800 text-white focus:border-red-600' 
                          : 'bg-white border-gray-300 text-gray-900 focus:border-red-600'}`}
                      style={{ borderRadius: '12px' }}
                    />
                  </div>

                  <div>
                    <label className={`block text-[10px] font-bold uppercase tracking-wider mb-1.5 ${darkMode ? 'text-gray-300' : 'text-gray-600'}`}>
                      Minimum Cashout Limit (RWF)
                    </label>
                    <input
                      type="number"
                      required
                      value={minimumWithdrawalAmount}
                      onChange={(e) => setMinimumWithdrawalAmount(Number(e.target.value))}
                      disabled={!isEditingSettings || savingSettings}
                      className={`w-full px-3 py-2 border outline-none text-sm transition-colors
                        ${darkMode 
                          ? 'bg-gray-950 border-gray-800 text-white focus:border-red-600' 
                          : 'bg-white border-gray-300 text-gray-900 focus:border-red-600'}`}
                      style={{ borderRadius: '12px' }}
                    />
                  </div>
                </div>

                {settingsMessage && (
                  <div className={`p-3 border text-xs font-semibold ${
                    settingsMessage.startsWith('✅') 
                      ? 'bg-emerald-500/10 border-emerald-500/20 text-emerald-500' 
                      : 'bg-red-500/10 border-red-500/20 text-red-500'}`} 
                    style={{ borderRadius: '12px' }}
                  >
                    {settingsMessage}
                  </div>
                )}

                <div className="flex gap-2">
                  {!isEditingSettings ? (
                    <button
                      key="edit-btn"
                      type="button"
                      onClick={(e) => {
                        e.preventDefault();
                        e.stopPropagation();
                        setIsEditingSettings(true);
                        setSettingsMessage('');
                      }}
                      className={`py-2 px-6 text-white font-bold text-xs uppercase tracking-wider transition-colors border bg-red-600 hover:bg-black border-red-600`}
                      style={{ borderRadius: '12px' }}
                    >
                      Edit Settings
                    </button>
                  ) : (
                    <>
                      <button
                        key="save-btn"
                        type="submit"
                        disabled={savingSettings}
                        className={`py-2 px-6 text-white font-bold text-xs uppercase tracking-wider transition-colors border
                          ${savingSettings
                            ? 'bg-gray-400 border-gray-500 text-gray-200 cursor-not-allowed'
                            : 'bg-red-600 hover:bg-black border-red-600'}`}
                        style={{ borderRadius: '12px' }}
                      >
                        {savingSettings ? 'Saving...' : 'Save Settings'}
                      </button>
                      <button
                        key="cancel-btn"
                        type="button"
                        onClick={(e) => {
                          e.preventDefault();
                          e.stopPropagation();
                          setIsEditingSettings(false);
                          setSettingsMessage('');
                          fetchSettings();
                        }}
                        disabled={savingSettings}
                        className={`py-2 px-6 font-bold text-xs uppercase tracking-wider transition-colors border
                          ${darkMode
                            ? 'bg-gray-900 hover:bg-gray-800 border-gray-800 text-gray-300'
                            : 'bg-white hover:bg-gray-50 border-gray-300 text-gray-600'}`}
                        style={{ borderRadius: '12px' }}
                      >
                        Cancel
                      </button>
                    </>
                  )}
                </div>
              </form>
            </div>

            {/* Withdrawal Requests */}
            <div className={`border p-6 ${darkMode ? 'bg-gray-900 border-gray-800' : 'bg-white border-gray-200'} shadow-sm`} style={{ borderRadius: '12px' }}>
              <h3 className={`text-base font-bold uppercase tracking-wider mb-4 ${darkMode ? 'text-white' : 'text-gray-900'}`}>
                Agent Withdrawal Requests
              </h3>
              
              {withdrawalsList.length === 0 ? (
                <div className="text-center py-8 text-gray-500">No withdrawal requests found.</div>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-xs">
                    <thead>
                      <tr className="border-b border-gray-200 dark:border-gray-700 font-bold uppercase tracking-wider text-gray-400">
                        <th className="pb-3">Agent</th>
                        <th className="pb-3">Amount</th>
                        <th className="pb-3">Recipient Phone</th>
                        <th className="pb-3">Registered Name</th>
                        <th className="pb-3">Requested At</th>
                        <th className="pb-3 text-center">Status</th>
                        <th className="pb-3 text-right">Actions</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-gray-100 dark:divide-gray-800 text-gray-700 dark:text-gray-300">
                      {withdrawalsList.map((w: any) => (
                        <tr key={w.id}>
                          <td className="py-3">
                            <span className="font-bold">{w.agent_username}</span>
                            <div className="text-[10px] text-gray-500">{w.agent_email} ({w.agent_location})</div>
                          </td>
                          <td className="py-3 font-bold text-red-600">RWF {parseFloat(w.amount).toLocaleString()}</td>
                          <td className="py-3 font-mono">{w.phone_number}</td>
                          <td className="py-3">{w.phone_name}</td>
                          <td className="py-3 text-gray-500">{new Date(w.created_at).toLocaleString()}</td>
                          <td className="py-3 text-center">
                            <span className={`px-2 py-0.5 border text-[9px] font-bold uppercase
                              ${w.status === 'approved' 
                                ? 'bg-emerald-500/10 border-emerald-500/20 text-emerald-500' 
                                : w.status === 'rejected' 
                                ? 'bg-red-500/10 border-red-500/20 text-red-500' 
                                : 'bg-yellow-500/10 border-yellow-500/20 text-yellow-500'}`}
                              style={{ borderRadius: '12px' }}
                            >
                              {w.status}
                            </span>
                          </td>
                          <td className="py-3 text-right">
                            {w.status === 'pending' && (
                              <div className="flex justify-end gap-1.5">
                                <button
                                  onClick={() => handleApproveWithdrawal(w.id)}
                                  className="px-2.5 py-1 bg-red-600 hover:bg-black text-white font-bold uppercase tracking-wider text-[9px]"
                                  style={{ borderRadius: '12px' }}
                                >
                                  Approve
                                </button>
                                <button
                                  onClick={() => handleRejectWithdrawal(w.id)}
                                  className="px-2.5 py-1 bg-red-500 hover:bg-red-600 text-white font-bold uppercase tracking-wider text-[9px]"
                                  style={{ borderRadius: '12px' }}
                                >
                                  Reject
                                </button>
                              </div>
                            )}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>

            {/* Registered Agents List */}
            <div className={`border p-6 ${darkMode ? 'bg-gray-900 border-gray-800' : 'bg-white border-gray-200'} shadow-sm`} style={{ borderRadius: '12px' }}>
              <h3 className={`text-base font-bold uppercase tracking-wider mb-4 ${darkMode ? 'text-white' : 'text-gray-900'}`}>
                Registered HafiConnect Agents
              </h3>
              
              {agentsList.length === 0 ? (
                <div className="text-center py-8 text-gray-500">No agents registered.</div>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-xs">
                    <thead>
                      <tr className="border-b border-gray-200 dark:border-gray-700 font-bold uppercase tracking-wider text-gray-400">
                        <th className="pb-3">Agent</th>
                        <th className="pb-3">Email / Phone</th>
                        <th className="pb-3">Sector Location</th>
                        <th className="pb-3 text-right">Current Balance</th>
                        <th className="pb-3 text-right">Total Claims</th>
                        <th className="pb-3 text-right">Withdrawals</th>
                        <th className="pb-3 text-right">Joined</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-gray-100 dark:divide-gray-800 text-gray-700 dark:text-gray-300">
                      {agentsList.map((a: any) => (
                        <tr key={a.id}>
                          <td className="py-3">
                            <span className="font-bold">{a.name || 'No Name'}</span>
                            <div className="text-[10px] text-gray-500">@{a.username}</div>
                          </td>
                          <td className="py-3">
                            <div>{a.email}</div>
                            <div className="text-[10px] text-gray-500">{a.phone_number || 'No Phone'}</div>
                          </td>
                          <td className="py-3 font-semibold">{a.location}</td>
                          <td className="py-3 text-right font-extrabold text-red-600">RWF {parseFloat(a.balance).toLocaleString()}</td>
                          <td className="py-3 text-right font-bold">{a.referrals_claimed}</td>
                          <td className="py-3 text-right">{a.withdrawals_count} requests</td>
                          <td className="py-3 text-right text-gray-500">{new Date(a.created_at).toLocaleDateString()}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          </div>
        )}

        {/* Users Tab */}
        {activeTab === 'users' && (
          <div className="space-y-8 animate-fadeIn">
            {/* Metrics Summary Cards */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              <div className={`p-6 border ${darkMode ? 'bg-gray-900 border-gray-800' : 'bg-white border-gray-200'} shadow-sm`} style={{ borderRadius: '12px' }}>
                <div className="flex justify-between items-center">
                  <div>
                    <p className="text-[10px] font-bold uppercase tracking-wider text-gray-400">Total Users</p>
                    <h3 className={`text-2xl font-black mt-1 ${darkMode ? 'text-white' : 'text-gray-900'}`}>{usersList.length}</h3>
                  </div>
                  <div className={`p-3 border ${darkMode ? 'bg-gray-950/50 border-gray-800 text-gray-400' : 'bg-gray-50 border-gray-200 text-gray-500'}`} style={{ borderRadius: '12px' }}>
                    <Users className="w-5 h-5" />
                  </div>
                </div>
              </div>

              <div className={`p-6 border ${darkMode ? 'bg-gray-900 border-gray-800' : 'bg-white border-gray-200'} shadow-sm`} style={{ borderRadius: '12px' }}>
                <div className="flex justify-between items-center">
                  <div>
                    <p className="text-[10px] font-bold uppercase tracking-wider text-gray-400">Active Subscriptions</p>
                    <h3 className="text-2xl font-black mt-1 text-red-600">
                      {usersList.filter(u => u.subscription_status === 'active').length}
                    </h3>
                  </div>
                  <div className={`p-3 border ${darkMode ? 'bg-emerald-950/20 border-emerald-800/30 text-emerald-400' : 'bg-emerald-50 border-emerald-100 text-emerald-600'}`} style={{ borderRadius: '12px' }}>
                    <Shield className="w-5 h-5" />
                  </div>
                </div>
              </div>

              <div className={`p-6 border ${darkMode ? 'bg-gray-900 border-gray-800' : 'bg-white border-gray-200'} shadow-sm`} style={{ borderRadius: '12px' }}>
                <div className="flex justify-between items-center">
                  <div>
                    <p className="text-[10px] font-bold uppercase tracking-wider text-gray-400">Revenue (Latest Monthly)</p>
                    <h3 className="text-2xl font-black mt-1 text-blue-500">
                      RWF {usersList
                        .filter(u => u.subscription_status === 'active' && u.subscription_fee)
                        .reduce((sum, u) => sum + parseFloat(u.subscription_fee || 0), 0)
                        .toLocaleString()}
                    </h3>
                  </div>
                  <div className={`p-3 border ${darkMode ? 'bg-blue-950/20 border-blue-800/30 text-blue-400' : 'bg-blue-50 border-blue-100 text-blue-600'}`} style={{ borderRadius: '12px' }}>
                    <Save className="w-5 h-5" />
                  </div>
                </div>
              </div>
            </div>

            {/* Search & Filters */}
            <div className={`border p-6 ${darkMode ? 'bg-gray-900 border-gray-800' : 'bg-white border-gray-200'} shadow-sm`} style={{ borderRadius: '12px' }}>
              <div className="flex flex-col md:flex-row gap-4 items-center justify-between">
                <div className="w-full md:w-1/3">
                   <label className={`block text-[10px] font-bold uppercase tracking-wider mb-1.5 ${darkMode ? 'text-gray-300' : 'text-gray-600'}`}>
                    Search Users
                  </label>
                  <input
                    type="text"
                    value={userSearchQuery}
                    onChange={(e) => setUserSearchQuery(e.target.value)}
                    placeholder="Search by name, email or contact..."
                    className={`w-full px-3 py-2 border outline-none text-sm transition-colors
                      ${darkMode 
                        ? 'bg-gray-950 border-gray-800 text-white focus:border-red-600 placeholder-gray-600' 
                        : 'bg-white border-gray-300 text-gray-900 focus:border-red-600 placeholder-gray-400'}`}
                    style={{ borderRadius: '12px' }}
                  />
                </div>

                <div className="w-full md:w-1/4">
                   <label className={`block text-[10px] font-bold uppercase tracking-wider mb-1.5 ${darkMode ? 'text-gray-300' : 'text-gray-600'}`}>
                    Filter by Role
                  </label>
                  <select
                    value={userRoleFilter}
                    onChange={(e) => setUserRoleFilter(e.target.value)}
                    className={`w-full px-3 py-2 border outline-none text-sm transition-colors
                      ${darkMode 
                        ? 'bg-gray-950 border-gray-800 text-white focus:border-red-600' 
                        : 'bg-white border-gray-300 text-gray-900 focus:border-red-600'}`}
                    style={{ borderRadius: '12px' }}
                  >
                    <option value="all">All Roles</option>
                    <option value="customer">Customer</option>
                    <option value="seller">Seller</option>
                    <option value="service_provider">Service Provider</option>
                    <option value="admin">Admin</option>
                  </select>
                </div>

                <div className="w-full md:w-1/4">
                   <label className={`block text-[10px] font-bold uppercase tracking-wider mb-1.5 ${darkMode ? 'text-gray-300' : 'text-gray-600'}`}>
                    Filter by Subscription
                  </label>
                  <select
                    value={userStatusFilter}
                    onChange={(e) => setUserStatusFilter(e.target.value)}
                    className={`w-full px-3 py-2 border outline-none text-sm transition-colors
                      ${darkMode 
                        ? 'bg-gray-950 border-gray-800 text-white focus:border-red-600' 
                        : 'bg-white border-gray-300 text-gray-900 focus:border-red-600'}`}
                    style={{ borderRadius: '12px' }}
                  >
                    <option value="all">All Subscriptions</option>
                    <option value="active">Active Only</option>
                    <option value="expired">Expired Only</option>
                    <option value="inactive">Inactive / Free Only</option>
                  </select>
                </div>
              </div>
            </div>

            {/* Users Table */}
            <div className={`border p-6 ${darkMode ? 'bg-gray-900 border-gray-800' : 'bg-white border-gray-200'} shadow-sm`} style={{ borderRadius: '12px' }}>
              <div className="flex justify-between items-center mb-4">
                <h3 className={`text-base font-bold uppercase tracking-wider ${darkMode ? 'text-white' : 'text-gray-900'}`}>
                  User Registry
                </h3>
                <button
                  onClick={fetchUsers}
                  className={`px-3 py-1.5 border text-xs font-bold uppercase tracking-wider transition-colors
                    ${darkMode 
                      ? 'bg-gray-950 border-gray-800 text-white hover:bg-gray-800' 
                      : 'bg-white border-gray-300 text-gray-900 hover:bg-gray-50'}`}
                  style={{ borderRadius: '12px' }}
                >
                  {fetchingUsers ? 'Refreshing...' : 'Refresh List'}
                </button>
              </div>

              {fetchingUsers && usersList.length === 0 ? (
                <div className="text-center py-12 text-gray-500">Loading user records...</div>
              ) : usersList.length === 0 ? (
                <div className="text-center py-12 text-gray-500">No users found.</div>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-xs">
                    <thead>
                      <tr className="border-b border-gray-200 dark:border-gray-700 font-bold uppercase tracking-wider text-gray-400">
                        <th className="pb-3 pr-2">User details</th>
                        <th className="pb-3 pr-2">Roles</th>
                        <th className="pb-3 pr-2">Address</th>
                        <th className="pb-3 text-center pr-2">Subscription Status</th>
                        <th className="pb-3 text-right pr-2">Subscription Fee</th>
                        <th className="pb-3 text-right">Joined</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-gray-100 dark:divide-gray-800 text-gray-700 dark:text-gray-300">
                      {usersList
                        .filter((user: any) => {
                          // Search filter
                          const matchesSearch = 
                            String(user.name || '').toLowerCase().includes(userSearchQuery.toLowerCase()) ||
                            String(user.email || '').toLowerCase().includes(userSearchQuery.toLowerCase()) ||
                            String(user.contact || '').toLowerCase().includes(userSearchQuery.toLowerCase());
                          
                          // Role filter
                          const matchesRole = 
                            userRoleFilter === 'all' || 
                            (Array.isArray(user.roles) && user.roles.includes(userRoleFilter)) ||
                            (typeof user.roles === 'string' && user.roles.includes(userRoleFilter));
                          
                          // Subscription status filter
                          let matchesStatus = true;
                          if (userStatusFilter === 'active') {
                            matchesStatus = user.subscription_status === 'active';
                          } else if (userStatusFilter === 'expired') {
                             matchesStatus = user.subscription_status === 'expired';
                          } else if (userStatusFilter === 'inactive') {
                            matchesStatus = !user.subscription_status || user.subscription_status === 'inactive';
                          }
                          
                          return matchesSearch && matchesRole && matchesStatus;
                        })
                        .map((user: any) => {
                          // Format address object safely
                          const formatAddress = (addr: any) => {
                            if (!addr) return 'Not set';
                            const parts = [];
                            if (addr.known_place) parts.push(addr.known_place);
                            if (addr.village) parts.push(addr.village);
                            if (addr.cell) parts.push(addr.cell);
                            if (addr.sector) parts.push(addr.sector);
                            if (addr.district) parts.push(addr.district);
                            return parts.length > 0 ? parts.join(', ') : 'Not set';
                          };

                          return (
                            <tr key={user.id} className="hover:bg-black/5 dark:hover:bg-white/5 transition-colors">
                              <td className="py-3.5 pr-2">
                                <span className="font-bold block text-sm">{user.name || 'Anonymous User'}</span>
                                <span className="text-[10px] text-gray-500 block">{user.email}</span>
                                {user.contact && (
                                  <span className="text-[10px] text-gray-400 block font-mono">Ph: {user.contact}</span>
                                )}
                              </td>
                              <td className="py-3.5 pr-2 capitalize">
                                {Array.isArray(user.roles) 
                                  ? user.roles.join(', ') 
                                  : String(user.roles || 'customer')}
                              </td>
                              <td className="py-3.5 pr-2 max-w-xs break-words text-gray-500 dark:text-gray-400 leading-relaxed">
                                {formatAddress(user.address)}
                              </td>
                              <td className="py-3.5 text-center pr-2">
                                <span className={`px-2 py-0.5 border text-[9px] font-bold uppercase
                                  ${user.subscription_status === 'active' 
                                    ? 'bg-emerald-500/10 border-emerald-500/20 text-emerald-500' 
                                    : user.subscription_status === 'expired' 
                                    ? 'bg-red-500/10 border-red-500/20 text-red-500' 
                                    : 'bg-gray-500/10 border-gray-500/20 text-gray-500'}`}
                                  style={{ borderRadius: '12px' }}
                                >
                                  {user.subscription_status 
                                    ? `${user.subscription_status} (${user.plan_name || 'PLAN'})` 
                                    : 'Inactive'}
                                </span>
                              </td>
                              <td className="py-3.5 text-right font-bold text-gray-800 dark:text-white pr-2">
                                {user.subscription_fee && parseFloat(user.subscription_fee) > 0
                                  ? `RWF ${parseFloat(user.subscription_fee).toLocaleString()}`
                                  : 'Free'}
                              </td>
                              <td className="py-3.5 text-right text-gray-500">
                                {user.created_at 
                                  ? new Date(user.created_at).toLocaleDateString(undefined, { year: 'numeric', month: 'short', day: 'numeric' }) 
                                  : 'N/A'}
                              </td>
                            </tr>
                          );
                        })}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          </div>
        )}

        {/* Seller Categories Tab: what sellers choose from at sign-up */}
        {activeTab === 'sellerCategories' && (
          <AdminSellerCategories token={token} darkMode={darkMode} />
        )}

        {/* Reports Tab */}
        {activeTab === 'subscriptionReports' && (
          <AdminSubscriptionReports token={token} darkMode={darkMode} />
        )}
      </div>
    </div>
  );
}