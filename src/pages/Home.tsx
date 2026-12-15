import { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ChevronLeft, ChevronRight, ArrowRight } from 'lucide-react';
import { useDarkMode } from '../context/DarkMode';
import { cachedFetch } from '../utils/cachedFetch';
import { stripRichText } from '../utils/richText';

import interiorDesignImage from "./images/bg_images/interior_design.jpg"
import clothesShoppingImage from "./images/bg_images/clothes_shopping.avif"
import madeInRwandaImage from "./images/bg_images/made_in_rwanda.jpg"
import weddingDecorationImage from "./images/bg_images/wedding_decoration.png"
import equipmrntRentalImage from "./images/bg_images/equipment_rental.jpg"
import realEstateImage from "./images/bg_images/real_estate.jpg"
import photoStudioImage from "./images/bg_images/photo_studio.jpg"
import kidsOutdoorImage from "./images/bg_images/kids_outdoor.png"
import { API_BASE } from '../api/apiClient';
import { fetchEdgeProducts } from '../api/workerClient';




interface Service {
  id: string;
  title: string;
  description: string;
  image: string;
  created_at?: string;
  location?: {
    lat: number;
    lng: number;
  } | null;
}

interface MarketProduct {
  id: string;
  title: string;
  description?: string;
  price: number;
  image_url?: string;
  views: string[];
  mediaFiles?: Array<{ url: string; type: 'image' | 'video' }>;
  fileType?: 'image' | 'video' | 'mixed';
  createdAt?: string;
}

interface UploadPreviewItem {
  id: string;
  title: string;
  description?: string;
  price?: number;
  imageUrl?: string;
  providerId?: string;
  createdAt?: string;
  updatedAt?: string;
  source: 'providerUpload' | 'sellerProduct';
  type?: 'product' | 'service';
}

interface PropertyItem {
  id: string;
  title: string;
  price: number;
  images?: string[];
  createdAt?: string;
}

const images = [
  interiorDesignImage,
  clothesShoppingImage,
  madeInRwandaImage, 
  weddingDecorationImage,
  equipmrntRentalImage, 
  realEstateImage, 
  photoStudioImage, 
  kidsOutdoorImage
];

const FALLBACK_ITEMS = [
  {
    id: "fallback-1",
    title: "Modern Interior Design & Styling",
    description: "Get bespoke home decoration, custom furniture setups, and elegant styling by local design experts.",
    image: interiorDesignImage,
    imageUrl: interiorDesignImage,
    image_url: interiorDesignImage,
    images: [interiorDesignImage],
    price: 120000,
    category: "upload",
    type: "service",
    created_at: new Date().toISOString(),
    createdAt: new Date().toISOString(),
    providerId: "fallback-prov",
  },
  {
    id: "fallback-2",
    title: "Trending Fashion & Designer Outfits",
    description: "Explore collections of tailored clothing, trendy street styles, and premium local designer fashion.",
    image: clothesShoppingImage,
    imageUrl: clothesShoppingImage,
    image_url: clothesShoppingImage,
    images: [clothesShoppingImage],
    price: 25000,
    category: "product",
    type: "product",
    created_at: new Date().toISOString(),
    createdAt: new Date().toISOString(),
    providerId: "fallback-prov",
  },
  {
    id: "fallback-3",
    title: "Authentic Made in Rwanda Handcrafts",
    description: "High quality local crafts, custom wood products, traditional baskets, and souvenirs made in Rwanda.",
    image: madeInRwandaImage,
    imageUrl: madeInRwandaImage,
    image_url: madeInRwandaImage,
    images: [madeInRwandaImage],
    price: 35000,
    category: "product",
    type: "product",
    created_at: new Date().toISOString(),
    createdAt: new Date().toISOString(),
    providerId: "fallback-prov",
  },
  {
    id: "fallback-4",
    title: "Luxury Wedding Decoration & Catering",
    description: "Plan the perfect wedding ceremony with bespoke stages, lights, decoration, and flower concepts.",
    image: weddingDecorationImage,
    imageUrl: weddingDecorationImage,
    image_url: weddingDecorationImage,
    images: [weddingDecorationImage],
    price: 450000,
    category: "upload",
    type: "service",
    created_at: new Date().toISOString(),
    createdAt: new Date().toISOString(),
    providerId: "fallback-prov",
  },
  {
    id: "fallback-5",
    title: "Construction Equipment Rental",
    description: "Rent concrete mixers, power drills, scaffoldings, and heavy duty machinery for your construction project.",
    image: equipmrntRentalImage,
    imageUrl: equipmrntRentalImage,
    image_url: equipmrntRentalImage,
    images: [equipmrntRentalImage],
    price: 45000,
    category: "upload",
    type: "service",
    created_at: new Date().toISOString(),
    createdAt: new Date().toISOString(),
    providerId: "fallback-prov",
  },
  {
    id: "fallback-6",
    title: "Prime Real Estate & Offices",
    description: "View top houses, villas, and apartments for rent or sale. Secure commercial office spaces in Kigali.",
    image: realEstateImage,
    imageUrl: realEstateImage,
    image_url: realEstateImage,
    images: [realEstateImage],
    price: 900000,
    category: "property",
    type: "property",
    created_at: new Date().toISOString(),
    createdAt: new Date().toISOString(),
    providerId: "fallback-prov",
  },
  {
    id: "fallback-7",
    title: "Professional Studio Photography",
    description: "Indoor studio shoots, outdoor family sessions, wedding coverage, and creative videography packages.",
    image: photoStudioImage,
    imageUrl: photoStudioImage,
    image_url: photoStudioImage,
    images: [photoStudioImage],
    price: 30000,
    category: "upload",
    type: "service",
    created_at: new Date().toISOString(),
    createdAt: new Date().toISOString(),
    providerId: "fallback-prov",
  },
  {
    id: "fallback-8",
    title: "Kids Outdoor Playground",
    description: "Rent custom bouncy castles, kids entertainment centers, and setups for children birthday parties.",
    image: kidsOutdoorImage,
    imageUrl: kidsOutdoorImage,
    image_url: kidsOutdoorImage,
    images: [kidsOutdoorImage],
    price: 40000,
    category: "upload",
    type: "service",
    created_at: new Date().toISOString(),
    createdAt: new Date().toISOString(),
    providerId: "fallback-prov",
  }
];

const fallbackServices: Service[] = FALLBACK_ITEMS.map(item => ({
  id: item.id,
  title: item.title,
  description: item.description,
  image: item.image,
  created_at: item.created_at,
}));

const fallbackUpdates = FALLBACK_ITEMS;

// Helper to shuffle array
const shuffleArray = <T,>(array: T[]): T[] => {
  const shuffled = [...array];
  for (let i = shuffled.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [shuffled[i], shuffled[j]] = [shuffled[j], shuffled[i]];
  }
  return shuffled;
};

// Generate random layout configurations for each row
const generateRowLayout = (itemCount: number): Array<'full' | 'half-half' | 'third-third-third' | 'two-thirds-third' | 'third-two-thirds' | 'large-small' | 'small-large' | 'scrolling'> => {
  const layouts: Array<'full' | 'half-half' | 'third-third-third' | 'two-thirds-third' | 'third-two-thirds' | 'large-small' | 'small-large' | 'scrolling'> = [
    'full', 'half-half', 'third-third-third', 'two-thirds-third', 
    'third-two-thirds', 'large-small', 'small-large', 'scrolling'
  ];
  const shuffledLayouts = shuffleArray([...layouts]);
  const result: any[] = [];
  let remaining = itemCount;
  
  while (remaining > 0) {
    let layout = shuffledLayouts[(result.length * 7) % shuffledLayouts.length];
    // Adjust layout based on remaining items
    if (layout === 'third-third-third' && remaining < 3) layout = 'half-half';
    if (layout === 'half-half' && remaining < 2) layout = 'full';
    if (layout === 'two-thirds-third' && remaining < 2) layout = 'half-half';
    if (layout === 'third-two-thirds' && remaining < 2) layout = 'half-half';
    if (layout === 'large-small' && remaining < 2) layout = 'full';
    if (layout === 'small-large' && remaining < 2) layout = 'full';
    
    result.push(layout);
    if (layout === 'full') remaining -= 1;
    else if (layout === 'half-half' || layout === 'large-small' || layout === 'small-large') remaining -= 2;
    else if (layout === 'two-thirds-third' || layout === 'third-two-thirds') remaining -= 2;
    else if (layout === 'third-third-third') remaining -= 3;
    else if (layout === 'scrolling') remaining -= 6;
  }
  return result;
};

// Random height generator
// const getRandomHeight = (): string => {
//   const heights = ['h-48', 'h-56', 'h-64', 'h-72', 'h-80', 'h-96'];
//   return heights[Math.floor(Math.random() * heights.length)];
// };

const HomePage = () => {
  const navigate = useNavigate();
  const { darkMode } = useDarkMode();
  // const [allServices, setAllServices] = useState<Service[]>(fallbackServices);
  const [filteredServices, setFilteredServices] = useState<Service[]>(fallbackServices);
  // Unused local state variables commented out to satisfy compiler rules
  // const [latestUploadItems, setLatestUploadItems] = useState<UploadPreviewItem[]>([]);
  // const [latestMarketProducts, setLatestMarketProducts] = useState<MarketProduct[]>([]);
  // const [latestProperties, setLatestProperties] = useState<PropertyItem[]>([]);
  // const [searchTerm, setSearchTerm] = useState('');
  // const [locationTerm, setLocationTerm] = useState('');
  const [currentIndex, setCurrentIndex] = useState(0);
  
  const [shuffledUpdates, setShuffledUpdates] = useState<any[]>(fallbackUpdates);
  const [serviceRows, setServiceRows] = useState<Array<{ layout: any; items: any[] }>>([]);
  const [updateRows, setUpdateRows] = useState<Array<{ layout: any; items: any[] }>>([]);

  useEffect(() => {
    async function loadUpdates() {
      try {
        const [servicesRes, latestUploadsRes, edgeProductsRes, propertiesRes] = await Promise.all([
          cachedFetch<any>(`${API_BASE}/api/services`),
          cachedFetch<any>(`${API_BASE}/api/latest-uploads`),
          fetchEdgeProducts({ limit: 50 }).catch(() => cachedFetch<any>(`${API_BASE}/api/marketPage/products`)),
          cachedFetch<any>(`${API_BASE}/api/real-estate/properties`),
        ]);

        const servicesData = servicesRes || { services: [] };
        const latestUploadsData = latestUploadsRes || [];
        const productsData = edgeProductsRes || { products: [] };
        const propertiesData = propertiesRes || { properties: [] };

        const servicesList: Service[] = Array.isArray(servicesData.services)
          ? servicesData.services.map((service: any) => ({
              id: String(service.id),
              title: service.title || '',
              description: service.description || '',
              image: service.image || '',
              created_at: service.created_at || service.updated_at || '',
              location: service.location || null,
            }))
          : [];

        const uploadItems: UploadPreviewItem[] = Array.isArray(latestUploadsData)
          ? latestUploadsData
              .filter((item: any) => item.provider_id && (item.type === 'product' || item.type === 'service'))
              .map((item: any) => ({
                id: String(item.id),
                title: item.title || item.image_title || 'Uploaded item',
                description: item.description || item.image_description || '',
                price: Number(item.price || 0),
                imageUrl: Array.isArray(item.image_url) ? String(item.image_url[0] || '') : String(item.image_url || ''),
                providerId: String(item.provider_id),
                createdAt: item.created_at || '',
                updatedAt: item.updated_at || item.created_at || '',
                source: 'providerUpload',
                type: item.type === 'service' ? 'service' : 'product',
              }))
          : [];

        const productList: MarketProduct[] = Array.isArray(productsData.products)
          ? productsData.products.map((product: any) => ({
              id: String(product.id),
              title: product.title || '',
              description: product.description || '',
              price: Number(product.price || 0),
              image_url: product.image_url || '',
              views: Array.isArray(product.views) ? product.views : [],
              mediaFiles: Array.isArray(product.mediaFiles) ? product.mediaFiles : [],
              fileType: product.fileType || 'image',
              createdAt: product.createdAt || product.created_at || '',
            }))
          : [];

        const propertyList: PropertyItem[] = Array.isArray(propertiesData.properties)
          ? propertiesData.properties.map((property: any) => ({
              id: String(property.id),
              title: property.title || property.name || 'Property',
              price: Number(property.price || 0),
              images: Array.isArray(property.images) ? property.images : [],
              createdAt: property.createdAt || property.created_at || '',
            }))
          : [];

        // setAllServices(servicesList);
        setFilteredServices(servicesList);
        
        const uploads = uploadItems.sort((a, b) => {
          return (new Date(b.updatedAt || b.createdAt || 0).getTime() || 0) - (new Date(a.updatedAt || a.createdAt || 0).getTime() || 0);
        }).slice(0, 15);
        
        const products = productList.sort((a, b) => {
          return (new Date(b.createdAt || 0).getTime() || 0) - (new Date(a.createdAt || 0).getTime() || 0);
        }).slice(0, 15);
        
        const properties = propertyList.sort((a, b) => {
          return (new Date(b.createdAt || 0).getTime() || 0) - (new Date(a.createdAt || 0).getTime() || 0);
        }).slice(0, 15);

        // setLatestUploadItems(uploads);
        // setLatestMarketProducts(products);
        // setLatestProperties(properties);

        // Combine all updates
        const allUpdates = shuffleArray([
          ...uploads.map(u => ({ ...u, category: 'upload' })),
          ...products.map(p => ({ ...p, category: 'product' })),
          ...properties.map(p => ({ ...p, category: 'property' }))
        ]);
        setShuffledUpdates(allUpdates);
        
      } catch (error) {
        console.error('Failed to load updates for home page:', error);
        // Keep fallback data active to avoid blank homepage on server issues
      }
    }

    loadUpdates();
  }, []);

  // Generate random rows when data changes
  useEffect(() => {
    if (filteredServices.length > 0) {
      const layouts = generateRowLayout(Math.min(filteredServices.length, 24));
      let itemsLeft = [...filteredServices];
      const rows = [];
      for (const layout of layouts) {
        if (itemsLeft.length === 0) break;
        if (layout === 'full') {
          rows.push({ layout, items: itemsLeft.slice(0, 1) });
          itemsLeft = itemsLeft.slice(1);
        } else if (layout === 'half-half' && itemsLeft.length >= 2) {
          rows.push({ layout, items: itemsLeft.slice(0, 2) });
          itemsLeft = itemsLeft.slice(2);
        } else if (layout === 'third-third-third' && itemsLeft.length >= 3) {
          rows.push({ layout, items: itemsLeft.slice(0, 3) });
          itemsLeft = itemsLeft.slice(3);
        } else if ((layout === 'two-thirds-third' || layout === 'third-two-thirds') && itemsLeft.length >= 2) {
          rows.push({ layout, items: itemsLeft.slice(0, 2) });
          itemsLeft = itemsLeft.slice(2);
        } else if ((layout === 'large-small' || layout === 'small-large') && itemsLeft.length >= 2) {
          rows.push({ layout, items: itemsLeft.slice(0, 2) });
          itemsLeft = itemsLeft.slice(2);
        } else if (layout === 'scrolling') {
          rows.push({ layout, items: itemsLeft.slice(0, 6) });
          itemsLeft = itemsLeft.slice(6);
        } else {
          rows.push({ layout: 'full', items: itemsLeft.slice(0, 1) });
          itemsLeft = itemsLeft.slice(1);
        }
      }
      setServiceRows(rows);
    }
  }, [filteredServices]);

  useEffect(() => {
    if (shuffledUpdates.length > 0) {
      const layouts = generateRowLayout(Math.min(shuffledUpdates.length, 24));
      let itemsLeft = [...shuffledUpdates];
      const rows = [];
      for (const layout of layouts) {
        if (itemsLeft.length === 0) break;
        if (layout === 'full') {
          rows.push({ layout, items: itemsLeft.slice(0, 1) });
          itemsLeft = itemsLeft.slice(1);
        } else if (layout === 'half-half' && itemsLeft.length >= 2) {
          rows.push({ layout, items: itemsLeft.slice(0, 2) });
          itemsLeft = itemsLeft.slice(2);
        } else if (layout === 'third-third-third' && itemsLeft.length >= 3) {
          rows.push({ layout, items: itemsLeft.slice(0, 3) });
          itemsLeft = itemsLeft.slice(3);
        } else if ((layout === 'two-thirds-third' || layout === 'third-two-thirds') && itemsLeft.length >= 2) {
          rows.push({ layout, items: itemsLeft.slice(0, 2) });
          itemsLeft = itemsLeft.slice(2);
        } else if ((layout === 'large-small' || layout === 'small-large') && itemsLeft.length >= 2) {
          rows.push({ layout, items: itemsLeft.slice(0, 2) });
          itemsLeft = itemsLeft.slice(2);
        } else if (layout === 'scrolling') {
          rows.push({ layout, items: itemsLeft.slice(0, 8) });
          itemsLeft = itemsLeft.slice(8);
        } else {
          rows.push({ layout: 'full', items: itemsLeft.slice(0, 1) });
          itemsLeft = itemsLeft.slice(1);
        }
      }
      setUpdateRows(rows);
    }
  }, [shuffledUpdates]);

  // const handleSearch = () => {
  //   const results = allServices.filter(service =>
  //     (service.title?.toLowerCase().includes(searchTerm.toLowerCase()) ||
  //       service.description?.toLowerCase().includes(searchTerm.toLowerCase())) &&
  //     (locationTerm
  //       ? (service.location &&
  //           (String(service.location.lat).includes(locationTerm) ||
  //            String(service.location.lng).includes(locationTerm)) ||
  //          service.description?.toLowerCase().includes(locationTerm.toLowerCase()))
  //       : true)
  //   );
  //   setFilteredServices(results);
  // };

  const resolveImageUrl = (path: string | undefined) => {
    if (!path) return '';
    if (path.startsWith('http') || path.startsWith('data:') || path.startsWith('blob:') || path.startsWith('/src/') || path.includes('/images/') || path.includes('/assets/')) return path;
    return `${API_BASE}/${path.replace(/^\/+/, '')}`;
  };

  const formatUpdatedTime = (timestamp: string | undefined) => {
    if (!timestamp) return null;
    const date = new Date(timestamp);
    if (Number.isNaN(date.getTime())) return null;
    return new Intl.DateTimeFormat(undefined, {
      month: 'short',
      day: 'numeric',
      year: 'numeric',
    }).format(date);
  };

  // Commented out unused handler to satisfy compiler rules
  // const handleUploadClick = (item: UploadPreviewItem) => {
  //   if (item.providerId) {
  //     navigate(`/provider/${item.providerId}/uploads`);
  //   }
  // };

  useEffect(() => {
    const interval = setInterval(() => {
      setCurrentIndex((prev) => (prev + 1) % images.length);
    }, 5000);
    return () => clearInterval(interval);
  }, []);

  const prevImage = () => {
    setCurrentIndex((prev) => (prev - 1 + images.length) % images.length);
  };

  const nextImage = () => {
    setCurrentIndex((prev) => (prev + 1) % images.length);
  };

  // Render service card with random height
  const renderServiceCard = (service: Service, isLarge: boolean = false, isWide: boolean = false) => {
    const cardHeight = isLarge ? 'h-64 sm:h-72' : isWide ? 'h-44 sm:h-52 md:h-60' : 'h-36 sm:h-44 md:h-52';
    const canNavigate = !service.id.startsWith('fallback-');
    
    return (
      <Link
        to={canNavigate ? `/services/${service.id}` : '#'}
        onClick={(event) => {
          if (!canNavigate) event.preventDefault();
        }}
        aria-disabled={!canNavigate}
        tabIndex={canNavigate ? 0 : -1}
        className={`block h-full group ${canNavigate ? '' : 'cursor-default'}`}
      >
        <div className="h-full bg-white dark:bg-gray-900 border border-gray-100 dark:border-gray-800 rounded-xl shadow-sm hover:shadow-xl hover:-translate-y-0.5 transition-all duration-300 flex flex-col overflow-hidden">
          <div className={`${cardHeight} overflow-hidden bg-gray-50 dark:bg-gray-950 flex items-center justify-center relative`}>
            <img 
              src={resolveImageUrl(service.image) || 'https://via.placeholder.com/400x300?text=Service'} 
              alt={service.title} 
              className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-105"
            />
            <div className="absolute top-2 left-2 bg-black/80 backdrop-blur-sm px-2 py-0.5 text-white text-[10px] font-bold rounded-full uppercase tracking-wider shadow-sm">
              Service
            </div>
          </div>
          <div className="p-3 flex-1 flex flex-col justify-between">
            <div>
              <h3 className="font-semibold text-black dark:text-white text-sm sm:text-base leading-snug line-clamp-2 group-hover:text-red-600 dark:group-hover:text-red-400 transition-colors">
                {service.title}
              </h3>
              <p className="mt-1 text-xs text-black/80 dark:text-gray-300 line-clamp-2">
                {stripRichText(service.description)}
              </p>
            </div>
            <div className="mt-2.5 pt-2 border-t border-gray-100 dark:border-gray-800 flex items-center justify-between">
              <span className="text-[11px] font-medium text-black/70 dark:text-gray-400">
                {formatUpdatedTime(service.created_at) || 'Verified Service'}
              </span>
              {canNavigate && (
                <span className="text-xs font-bold text-red-600 dark:text-red-400 flex items-center gap-1 group-hover:translate-x-0.5 transition-transform">
                  Explore <ArrowRight className="w-3 h-3" />
                </span>
              )}
            </div>
          </div>
        </div>
      </Link>
    );
  };

  // Render update card
  const renderUpdateCard = (item: any, isLarge: boolean = false, isWide: boolean = false) => {
    const getPrice = () => {
      if (item.category === 'product') return item.price;
      if (item.category === 'property') return item.price;
      if (item.category === 'upload') return item.price;
      return null;
    };
    
    const getImage = () => {
      if (item.category === 'product') return resolveImageUrl(item.image_url);
      if (item.category === 'property') return resolveImageUrl(item.images?.[0]);
      if (item.category === 'upload') return resolveImageUrl(item.imageUrl);
      return '';
    };
    
    const getTitle = () => item.title || 'Untitled';
    const price = getPrice();
    const imageUrl = getImage();
    const title = getTitle();
    const cardHeight = isLarge ? 'h-64 sm:h-80' : isWide ? 'h-44 sm:h-56 md:h-64' : 'h-36 sm:h-44 md:h-52';
    const canNavigate = !String(item.id).startsWith('fallback-');
    
    const handleClick = () => {
      if (!canNavigate) return;
      if (item.category === 'product') navigate(`/product/${item.id}`);
      else if (item.category === 'property') navigate(`/real-estate/property/${item.id}`);
      else if (item.category === 'upload' && item.providerId) navigate(`/provider/${item.providerId}/uploads`);
    };
    
    return (
      <button
        onClick={handleClick}
        disabled={!canNavigate}
        className={`w-full h-full text-left group relative overflow-hidden rounded-xl shadow-sm transition-all duration-300 bg-white dark:bg-gray-900 border border-gray-100 dark:border-gray-800 flex flex-col ${canNavigate ? 'hover:shadow-xl hover:-translate-y-0.5 cursor-pointer' : 'cursor-default'}`}
      >
        <div className={`${cardHeight} overflow-hidden relative bg-gray-50 dark:bg-gray-950 flex items-center justify-center`}>
          <img
            src={imageUrl || 'https://via.placeholder.com/400x300?text=No+Image'}
            alt={title}
            className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-105"
          />
          <div className="absolute top-2 left-2 bg-black/85 backdrop-blur-sm px-2 py-0.5 text-white text-[10px] font-bold rounded-full uppercase tracking-wider">
            {item.category === 'product' ? 'Market' : item.category === 'property' ? 'Real Estate' : 'Fresh'}
          </div>
          {price && (
            <div className="absolute bottom-2 right-2 bg-red-600 text-white px-2 py-0.5 text-xs font-black rounded-md shadow-md">
              FRw {price.toLocaleString()}
            </div>
          )}
        </div>
        <div className="p-3 flex-1 flex flex-col justify-between">
          <div>
            <h3 className="font-semibold text-black dark:text-white text-sm sm:text-base leading-snug line-clamp-2 group-hover:text-red-600 dark:group-hover:text-red-400 transition-colors">
              {title}
            </h3>
            {isLarge && item.description && (
              <p className="mt-1 text-xs text-black/80 dark:text-gray-300 line-clamp-2">
                {item.description}
              </p>
            )}
          </div>
          <div className="mt-2.5 pt-2 border-t border-gray-100 dark:border-gray-800 flex items-center justify-between">
            <span className="text-[11px] font-medium text-black/70 dark:text-gray-400">
              {formatUpdatedTime(item.createdAt || item.updatedAt) || 'Just added'}
            </span>
            <ArrowRight className="w-3.5 h-3.5 text-black/70 group-hover:text-red-600 transition-colors" />
          </div>
        </div>
      </button>
    );
  };

  // Render a row based on layout
  const renderRow = (row: { layout: any; items: any[] }, type: 'service' | 'update') => {
    const { layout, items } = row;
    
    if (layout === 'full' && items[0]) {
      return (
        <div key={Math.random()} className="mb-6">
          <div className="grid grid-cols-1 gap-4">
            {type === 'service' 
              ? renderServiceCard(items[0], true, false)
              : renderUpdateCard(items[0], true, false)
            }
          </div>
        </div>
      );
    }
    
    if (layout === 'half-half' && items.length >= 2) {
      return (
        <div key={Math.random()} className="mb-6">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {items.slice(0, 2).map((item, idx) => (
              <div key={item.id || idx}>
                {type === 'service' 
                  ? renderServiceCard(item, false, false)
                  : renderUpdateCard(item, false, false)
                }
              </div>
            ))}
          </div>
        </div>
      );
    }
    
    if (layout === 'third-third-third' && items.length >= 3) {
      return (
        <div key={Math.random()} className="mb-6">
          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-4">
            {items.slice(0, 3).map((item, idx) => (
              <div key={item.id || idx}>
                {type === 'service' 
                  ? renderServiceCard(item, false, false)
                  : renderUpdateCard(item, false, false)
                }
              </div>
            ))}
          </div>
        </div>
      );
    }
    
    if (layout === 'two-thirds-third' && items.length >= 2) {
      return (
        <div key={Math.random()} className="mb-6">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div className="md:col-span-2">
              {type === 'service' 
                ? renderServiceCard(items[0], true, true)
                : renderUpdateCard(items[0], true, true)
              }
            </div>
            <div className="md:col-span-1">
              {type === 'service' 
                ? renderServiceCard(items[1], false, false)
                : renderUpdateCard(items[1], false, false)
              }
            </div>
          </div>
        </div>
      );
    }
    
    if (layout === 'third-two-thirds' && items.length >= 2) {
      return (
        <div key={Math.random()} className="mb-6">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div className="md:col-span-1">
              {type === 'service' 
                ? renderServiceCard(items[0], false, false)
                : renderUpdateCard(items[0], false, false)
              }
            </div>
            <div className="md:col-span-2">
              {type === 'service' 
                ? renderServiceCard(items[1], true, true)
                : renderUpdateCard(items[1], true, true)
              }
            </div>
          </div>
        </div>
      );
    }
    
    if (layout === 'large-small' && items.length >= 2) {
      return (
        <div key={Math.random()} className="mb-6">
          <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
            <div className="md:col-span-3">
              {type === 'service' 
                ? renderServiceCard(items[0], true, true)
                : renderUpdateCard(items[0], true, true)
              }
            </div>
            <div className="md:col-span-1">
              {type === 'service' 
                ? renderServiceCard(items[1], false, false)
                : renderUpdateCard(items[1], false, false)
              }
            </div>
          </div>
        </div>
      );
    }
    
    if (layout === 'small-large' && items.length >= 2) {
      return (
        <div key={Math.random()} className="mb-6">
          <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
            <div className="md:col-span-1">
              {type === 'service' 
                ? renderServiceCard(items[0], false, false)
                : renderUpdateCard(items[0], false, false)
              }
            </div>
            <div className="md:col-span-3">
              {type === 'service' 
                ? renderServiceCard(items[1], true, true)
                : renderUpdateCard(items[1], true, true)
              }
            </div>
          </div>
        </div>
      );
    }
    
    if (layout === 'scrolling') {
      return (
        <div key={Math.random()} className="mb-6 overflow-x-auto pb-4 -mx-4 px-4">
          <div className="flex gap-4" style={{ minWidth: 'min-content' }}>
            {items.slice(0, 8).map((item, idx) => (
              <div key={item.id || idx} className="w-64 sm:w-72 flex-shrink-0">
                {type === 'service' 
                  ? renderServiceCard(item, false, false)
                  : renderUpdateCard(item, false, false)
                }
              </div>
            ))}
          </div>
        </div>
      );
    }
    
    return null;
  };

  return (
    <div className={`min-h-screen transition-colors duration-500 ${darkMode ? 'bg-gray-950 text-white' : 'bg-white text-black'}`}>
      
      {/* Hero Section - Bold Black & Red Typography */}
      <section
        className="relative overflow-hidden text-center pt-10 pb-16 sm:pt-16 sm:pb-20 lg:pt-20 lg:pb-24 px-4 sm:px-6 transition-all duration-700 bg-gradient-to-b from-gray-50 via-white to-gray-50 dark:bg-white text-black"
      >
        <img
          src={images[currentIndex]}
          alt=""
          aria-hidden="true"
          className="absolute inset-0 z-0 h-full w-full object-cover object-center transition-opacity duration-700 opacity-20"
        />
        {/* Soft vignette to blend image cleanly behind black text */}
        <div className="absolute inset-0 bg-white/85 dark:bg-white/90 z-0 backdrop-blur-[1px]"></div>

        {/* <button
          onClick={prevImage}
          className="absolute left-4 top-1/2 transform -translate-y-1/2 z-10 p-2.5 rounded-full transition-all shadow-md hover:scale-110 active:scale-95 bg-white/95 text-black hover:bg-red-600 hover:text-white border border-gray-200"
          aria-label="Previous slide"
        >
          <ChevronLeft className="w-6 h-6" />
        </button>

        <button
          onClick={nextImage}
          className="absolute right-4 top-1/2 transform -translate-y-1/2 z-10 p-2.5 rounded-full transition-all shadow-md hover:scale-110 active:scale-95 bg-white/95 text-black hover:bg-red-600 hover:text-white border border-gray-200"
          aria-label="Next slide"
        >
          <ChevronRight className="w-6 h-6" />
        </button> */}

        <div className="relative z-10 max-w-4xl mx-auto">
          <div className="inline-flex flex-wrap items-center justify-center gap-x-2 gap-y-1 mb-4 text-xs font-black uppercase tracking-wider">
            <span className="w-2 h-2 rounded-full bg-red-600 animate-pulse"></span>
            <span className="text-black">Discover</span>
            <span className="text-red-600" aria-hidden="true">·</span>
            <span className="text-red-600">Compare</span>
            <span className="text-black" aria-hidden="true">·</span>
            <span className="text-black">Connect</span>
            <span className="text-red-600" aria-hidden="true">·</span>
            <span className="text-red-600">Get What You Need</span>
          </div>

          {/* Headline in pure Black with Red highlight */}
          <h1 className="text-3xl sm:text-5xl lg:text-6xl font-black mb-4 uppercase tracking-tight leading-tight text-black">
            Everything You Need, <span className="text-red-600">Connected</span> in One Place
          </h1>

          {/* Subtitle in solid Black - high contrast, no white or gray */}
          <p className="text-sm sm:text-base lg:text-lg max-w-3xl mx-auto mb-8 sm:mb-10 font-bold leading-relaxed text-black">
            HafiConnect brings services, products, businesses, shops, and real estate opportunities together on one convenient platform. Discover service providers, browse new and second-hand products, explore premium shops, find properties to rent or buy, and support local businesses through Made in Rwanda products.
          </p>

          <div className="flex flex-wrap items-center justify-center gap-3">
            <Link
              to="/market"
              className="px-7 py-3.5 bg-red-600 hover:bg-black text-white text-sm font-bold uppercase tracking-wider rounded-xl shadow-md transition-all hover:scale-105 active:scale-95"
            >
              Explore Market
            </Link>
            <Link
              to="/services"
              className="px-7 py-3.5 bg-white hover:bg-red-50 text-black hover:text-red-600 border-2 border-black hover:border-red-600 text-sm font-bold uppercase tracking-wider rounded-xl transition-all hover:scale-105 active:scale-95 shadow-sm"
            >
              Find Services
            </Link>
          </div>
        </div>
      </section>

      {/* Why HafiConnect */}
      <section className="container mx-auto px-4 py-12 sm:py-16">
        <div className="text-center mb-8 sm:mb-10">
          <h2 className="text-3xl sm:text-4xl font-extrabold tracking-tight text-black dark:text-white uppercase">
            Why HafiConnect?
          </h2>
          <div className="w-12 h-1 bg-red-600 mx-auto mt-4 rounded-full"></div>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {[
            { title: 'Browse & Compare', desc: 'Easily browse local providers. Compare prices and profiles.' },
            { title: 'Contact Instantly', desc: 'Message or call providers directly. Get quick answers without leaving.' },
            { title: 'Review & Trust', desc: 'Read authentic reviews and make informed decisions.' }
          ].map((item, i) => (
            <div key={i} className="bg-white dark:bg-gray-900 border border-gray-100 dark:border-gray-800 p-5 sm:p-6 shadow-sm hover:shadow-md transition-all rounded-xl">
              <h3 className="text-base sm:text-lg font-bold mb-2 text-black dark:text-white">{item.title}</h3>
              <p className="text-black/80 dark:text-gray-300 text-xs sm:text-sm leading-relaxed">{item.desc}</p>
            </div>
          ))}
        </div>
      </section>

      {/* Featured Services - Unpredictable Rows */}
      <section className="container mx-auto px-4 py-12">
        <div className="mb-10 flex justify-between items-end flex-wrap gap-4">
          <div>
            <p className="mb-3 text-sm font-bold uppercase tracking-[0.2em] text-red-600">
              Discover trusted local providers
            </p>
            <h2 className="text-4xl sm:text-5xl font-black leading-tight tracking-tight text-black dark:text-white">
              Featured Services
            </h2>
            <p className="mt-4 max-w-2xl text-base sm:text-lg leading-7 text-black dark:text-gray-200">
              Explore reliable services from local providers, with options for home improvement, events, equipment, creative work, and everyday needs.
            </p>
            <div className="mt-5 h-1 w-16 bg-red-600 rounded-full"></div>
          </div>
        </div>
        {serviceRows.length === 0 ? (
          <div className="text-center py-20 text-black/70">Loading services...</div>
        ) : (
          <div>
            {serviceRows.map(row => renderRow(row, 'service'))}
          </div>
        )}
        <div className="flex justify-center mt-12">
          <Link
            to="/services"
            className="px-8 py-3 bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-800 text-black dark:text-white font-bold hover:bg-red-600 hover:text-white transition-all rounded-xl shadow-sm"
          >
            Browse All Services →
          </Link>
        </div>
      </section>

      {/* Fresh Picks - Completely unpredictable */}
      <section className="container mx-auto px-4 py-8 bg-white dark:bg-gray-900/30">
        <div className="mb-10">
          <p className="mb-3 text-sm font-bold uppercase tracking-[0.2em] text-red-600">
            New and worth discovering
          </p>
          <h2 className="text-4xl sm:text-5xl font-black leading-tight tracking-tight text-black dark:text-white">
            Fresh Picks
          </h2>
          <p className="mt-4 max-w-2xl text-base sm:text-lg leading-7 text-black dark:text-gray-200">
            Discover the latest products, properties, and provider offerings recently added to HafiConnect, all in one place.
          </p>
          <div className="mt-5 h-1 w-16 bg-red-600 rounded-full"></div>
        </div>
        {updateRows.length === 0 ? (
          <div className="text-center py-20 text-black/70">Loading fresh picks...</div>
        ) : (
          <div>
            {updateRows.map(row => renderRow(row, 'update'))}
          </div>
        )}
      </section>

      {/* How it Works */}
      <section className={`container mx-auto px-4 py-12 sm:py-20 ${darkMode ? 'bg-gray-950' : 'bg-white'}`}>
        <div className="grid grid-cols-1 lg:grid-cols-[minmax(0,1.15fr)_minmax(320px,0.85fr)] gap-10 lg:gap-16 items-stretch">
          <div className="flex flex-col justify-center">
            <div className="mb-8 sm:mb-10">
              <p className="mb-3 text-sm font-bold uppercase tracking-[0.2em] text-red-600">
                Simple from start to finish
              </p>
              <h2 className={`max-w-2xl text-4xl sm:text-5xl lg:text-6xl font-black leading-[0.98] tracking-tight ${darkMode ? 'text-white' : 'text-black'}`}>
                How It Works
              </h2>
              <p className={`mt-5 max-w-2xl text-base sm:text-lg leading-7 ${darkMode ? 'text-gray-300' : 'text-black'}`}>
                One platform to search, compare, chat, order, and receive what you need across services, products, and real estate.
              </p>
            </div>

            <div>
              {[
                {
                  step: '01',
                  title: 'Search what you need',
                  desc: 'Look up services, Made in Rwanda products, market items, or properties in one place.',
                },
                {
                  step: '02',
                  title: 'Compare nearby options',
                  desc: 'Review prices, locations, and available providers to find the best nearby match.',
                },
                {
                  step: '03',
                  title: 'Open details and chat',
                  desc: 'View a provider or item page, then contact the seller or service provider directly.',
                },
                {
                  step: '04',
                  title: 'Choose products or services',
                  desc: 'Select the right service, property, or product based on your budget and preferences.',
                },
                {
                  step: '05',
                  title: 'Place your order',
                  desc: 'Add items to cart, submit your order, or confirm the service request in a few taps.',
                },
                {
                  step: '06',
                  title: 'Receive and follow up',
                  desc: 'Track the order or service outcome and complete delivery through the same platform.',
                },
              ].map((item) => (
                <div
                  key={item.step}
                  className={`grid grid-cols-[72px_minmax(0,1fr)] gap-4 sm:gap-7 border-t py-5 sm:py-6 ${
                    darkMode ? 'border-gray-800' : 'border-gray-200'
                  }`}
                >
                  <div className={`text-2xl sm:text-3xl font-black tracking-tight ${darkMode ? 'text-red-400' : 'text-red-600'}`}>
                    {item.step}
                  </div>
                  <div>
                    <h3 className={`text-xl sm:text-2xl font-bold leading-tight ${darkMode ? 'text-white' : 'text-black'}`}>
                      {item.title}
                    </h3>
                    <p className={`mt-2 max-w-xl text-sm sm:text-base leading-6 ${darkMode ? 'text-gray-300' : 'text-black/85'}`}>
                      {item.desc}
                    </p>
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div className={`relative h-[500px] overflow-hidden ${darkMode ? 'bg-gray-900' : 'bg-gray-100'} lg:h-auto lg:min-h-[720px]`} style={{ borderRadius: '18px' }}>
            <img
              src={madeInRwandaImage}
              alt="Discover products and services on HafiConnect"
              className="absolute inset-0 z-0 h-full w-full object-cover object-center"
            />
            <div className="absolute inset-0 z-10 bg-gradient-to-t from-black/80 via-black/20 to-transparent" />
            <div className="absolute inset-x-0 bottom-0 z-20 p-6 sm:p-8">
              <p className="text-sm font-bold uppercase tracking-[0.18em] text-red-400">
                Discover locally
              </p>
              <p className="mt-2 max-w-sm text-xl font-bold leading-tight text-white sm:text-2xl">
                Find trusted people, products, and opportunities in one place.
              </p>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
};

export default HomePage;