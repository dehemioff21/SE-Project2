// Cubby Education Platform Configuration
// Advanced configuration options for customization

// API Configuration
const API_BASE_URL = 'http://localhost:5000';

const CUBBY_CONFIG = {
    // Theme Configuration
    theme: {
        colors: {
            primary: '#FF6B35',
            secondary: '#FFB366',
            accent: '#F7931E',
            pink: '#FF69B4',
            blue: '#4A90E2',
            green: '#7ED321',
            purple: '#BD10E0',
            dark: '#1a1a1a',
            light: '#ffffff'
        },
        fonts: {
            heading: "'Poppins', sans-serif",
            body: "'Inter', sans-serif"
        },
        borderRadius: {
            small: '0.5rem',
            medium: '1rem',
            large: '1.5rem',
            full: '9999px'
        },
        shadows: {
            small: '0 1px 3px rgba(0, 0, 0, 0.12), 0 1px 2px rgba(0, 0, 0, 0.24)',
            medium: '0 3px 6px rgba(0, 0, 0, 0.16), 0 3px 6px rgba(0, 0, 0, 0.23)',
            large: '0 10px 20px rgba(0, 0, 0, 0.19), 0 6px 6px rgba(0, 0, 0, 0.23)',
            xl: '0 14px 28px rgba(0, 0, 0, 0.25), 0 10px 10px rgba(0, 0, 0, 0.22)'
        }
    },

    // Animation Configuration
    animations: {
        duration: {
            fast: '0.15s',
            normal: '0.3s',
            slow: '0.5s',
            verySlowy: '1s'
        },
        easing: {
            easeInOut: 'cubic-bezier(0.4, 0, 0.2, 1)',
            easeOut: 'cubic-bezier(0, 0, 0.2, 1)',
            easeIn: 'cubic-bezier(0.4, 0, 1, 1)',
            bounce: 'cubic-bezier(0.68, -0.55, 0.265, 1.55)'
        },
        enabled: true,
        respectMotionPreference: true
    },

    // Layout Configuration
    layout: {
        maxWidth: '1400px',
        padding: {
            mobile: '1rem',
            tablet: '2rem',
            desktop: '3rem'
        },
        breakpoints: {
            mobile: '320px',
            tablet: '768px',
            desktop: '1024px',
            wide: '1200px'
        },
        navigation: {
            height: '4rem',
            sticky: true,
            hideOnScroll: true
        }
    },

    // Performance Configuration
    performance: {
        lazyLoading: {
            enabled: true,
            threshold: 0.1,
            rootMargin: '50px'
        },
        imageOptimization: {
            webpSupport: true,
            avifSupport: true,
            placeholder: 'data:image/svg+xml,%3Csvg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 400 300"%3E%3Crect width="100%25" height="100%25" fill="%23f0f0f0"/%3E%3C/svg%3E'
        },
        caching: {
            staticAssets: true,
            apiResponses: true,
            duration: 24 * 60 * 60 * 1000 // 24 hours
        }
    },

    // PWA Configuration
    pwa: {
        enabled: true,
        installPrompt: true,
        offlineSupport: true,
        backgroundSync: true,
        notifications: {
            enabled: false,
            vapidKey: '' // Add your VAPID key
        },
        caching: {
            strategy: 'cacheFirst', // 'cacheFirst', 'networkFirst', 'staleWhileRevalidate'
            maxAge: 30 * 24 * 60 * 60 * 1000 // 30 days
        }
    },

    // Accessibility Configuration
    accessibility: {
        focusVisible: true,
        highContrast: false,
        reducedMotion: 'auto', // 'auto', 'reduce', 'no-preference'
        fontSize: 'normal', // 'small', 'normal', 'large'
        keyboardNavigation: true,
        screenReaderSupport: true
    },

    // SEO Configuration
    seo: {
        siteName: 'Cubby - Education Platform for Kids',
        description: 'The best place to learn and play for kids - Professional curriculum, personal mentoring, and fun learning experiences',
        keywords: ['education', 'kids', 'learning', 'children', 'nursery', 'school'],
        author: 'Cubby Education Team',
        language: 'en',
        robots: 'index, follow',
        ogImage: '/Images/logo.jpg',
        twitterCard: 'summary_large_image'
    },

    // Analytics Configuration
    analytics: {
        googleAnalytics: {
            enabled: false,
            trackingId: '', // Add your GA tracking ID
            anonymizeIp: true
        },
        customEvents: {
            pageViews: true,
            interactions: true,
            formSubmissions: true,
            errors: true
        },
        performanceMonitoring: true
    },

    // API Configuration
    api: {
        baseUrl: '/api',
        timeout: 10000,
        retries: 3,
        endpoints: {
            contact: '/contact',
            enrollment: '/enrollment',
            newsletter: '/newsletter',
            feedback: '/feedback'
        },
        mock: false // Set to true for development
    },

    // Security Configuration
    security: {
        csp: {
            enabled: true,
            reportOnly: false
        },
        https: {
            enforced: true,
            hsts: true
        },
        sanitization: {
            enabled: true,
            allowedTags: ['b', 'i', 'em', 'strong', 'p', 'br']
        }
    },

    // Internationalization Configuration
    i18n: {
        enabled: false,
        defaultLanguage: 'en',
        supportedLanguages: ['en', 'es', 'fr', 'de'],
        autoDetect: true,
        fallback: 'en'
    },

    // Development Configuration
    development: {
        debug: false,
        verbose: false,
        hotReload: false,
        sourceMaps: true,
        performanceWarnings: true
    },

    // Feature Flags
    features: {
        darkMode: false,
        notifications: false,
        sharing: true,
        offline: true,
        installPrompt: true,
        backgroundSync: true,
        keyboardShortcuts: true,
        searchFunctionality: false,
        chatSupport: false,
        videoSupport: true,
        audioSupport: true,
        gameElements: false
    }
};

// Utility function to get configuration value
function getConfig(path, defaultValue = null) {
    const keys = path.split('.');
    let current = CUBBY_CONFIG;
    
    for (const key of keys) {
        if (current && typeof current === 'object' && key in current) {
            current = current[key];
        } else {
            return defaultValue;
        }
    }
    
    return current;
}

// Utility function to set configuration value
function setConfig(path, value) {
    const keys = path.split('.');
    const lastKey = keys.pop();
    let current = CUBBY_CONFIG;
    
    for (const key of keys) {
        if (!(key in current) || typeof current[key] !== 'object') {
            current[key] = {};
        }
        current = current[key];
    }
    
    current[lastKey] = value;
}

// Apply theme configuration to CSS custom properties
function applyTheme() {
    const root = document.documentElement;
    const colors = getConfig('theme.colors', {});
    
    Object.entries(colors).forEach(([name, value]) => {
        root.style.setProperty(`--${name}-color`, value);
    });
    
    const fonts = getConfig('theme.fonts', {});
    Object.entries(fonts).forEach(([name, value]) => {
        root.style.setProperty(`--${name}-font`, value);
    });
}

// Initialize configuration
function initConfig() {
    // Apply theme
    applyTheme();
    
    // Set up performance monitoring
    if (getConfig('analytics.performanceMonitoring')) {
        setupPerformanceMonitoring();
    }
    
    // Apply accessibility settings
    applyAccessibilitySettings();
    
    // Initialize features based on flags
    initializeFeatures();
}

// Apply accessibility settings
function applyAccessibilitySettings() {
    const root = document.documentElement;
    
    if (getConfig('accessibility.reducedMotion') === 'reduce') {
        root.style.setProperty('--animation-duration', '0.01ms');
    }
    
    if (getConfig('accessibility.highContrast')) {
        root.classList.add('high-contrast');
    }
    
    if (getConfig('accessibility.fontSize') === 'large') {
        root.classList.add('large-text');
    }
}

// Initialize features based on configuration
function initializeFeatures() {
    const features = getConfig('features', {});
    
    Object.entries(features).forEach(([feature, enabled]) => {
        if (enabled) {
            document.body.classList.add(`feature-${feature}`);
        }
    });
}

// Performance monitoring setup
function setupPerformanceMonitoring() {
    if ('PerformanceObserver' in window) {
        // Observe Core Web Vitals
        const observer = new PerformanceObserver((list) => {
            list.getEntries().forEach((entry) => {
                console.log(`Performance metric: ${entry.name} = ${entry.value}`);
                
                // Send to analytics if enabled
                if (getConfig('analytics.googleAnalytics.enabled') && window.gtag) {
                    gtag('event', 'performance_metric', {
                        event_category: 'Performance',
                        event_label: entry.name,
                        value: Math.round(entry.value)
                    });
                }
            });
        });
        
        observer.observe({ entryTypes: ['navigation', 'paint', 'largest-contentful-paint'] });
    }
}

// Export configuration for global access
if (typeof window !== 'undefined') {
    window.CUBBY_CONFIG = CUBBY_CONFIG;
    window.getConfig = getConfig;
    window.setConfig = setConfig;
    
    // Initialize when DOM is ready
    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', initConfig);
    } else {
        initConfig();
    }
}

// Export for module usage
if (typeof module !== 'undefined' && module.exports) {
    module.exports = {
        CUBBY_CONFIG,
        getConfig,
        setConfig,
        initConfig
    };
}