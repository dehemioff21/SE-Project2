// Service Worker for Cubby Education Platform
// Provides offline functionality and caching

const CACHE_NAME = 'cubby-education-v1.0.0';
const STATIC_CACHE = 'cubby-static-v1.0.0';
const DYNAMIC_CACHE = 'cubby-dynamic-v1.0.0';

// Resources to cache immediately
const STATIC_ASSETS = [
    '/',
    '/frontend/modern-index.html',
    '/frontend/advanced-styles.css',
    '/frontend/advanced-app.js',
    '/Images/1.png',
    '/Images/2.png',
    '/Images/3.png',
    '/Images/4.png',
    '/Images/5.png',
    '/Images/logo.jpg',
    'https://cdn.tailwindcss.com',
    'https://fonts.googleapis.com/css2?family=Poppins:wght@300;400;500;600;700;800&family=Inter:wght@300;400;500;600;700&display=swap',
    'https://cdnjs.cloudflare.com/ajax/libs/font-awesome/6.4.0/css/all.min.css',
    'https://unpkg.com/aos@2.3.1/dist/aos.css',
    'https://unpkg.com/aos@2.3.1/dist/aos.js'
];

// Install event - cache static assets
self.addEventListener('install', (event) => {
    console.log('[SW] Installing service worker...');
    
    event.waitUntil(
        caches.open(STATIC_CACHE)
            .then((cache) => {
                console.log('[SW] Caching static assets');
                return cache.addAll(STATIC_ASSETS.map(url => new Request(url, { mode: 'no-cors' })));
            })
            .catch((error) => {
                console.error('[SW] Failed to cache static assets:', error);
            })
    );
    
    // Force activation of new service worker
    self.skipWaiting();
});

// Activate event - clean up old caches
self.addEventListener('activate', (event) => {
    console.log('[SW] Activating service worker...');
    
    event.waitUntil(
        caches.keys()
            .then((cacheNames) => {
                return Promise.all(
                    cacheNames.map((cacheName) => {
                        if (cacheName !== STATIC_CACHE && cacheName !== DYNAMIC_CACHE) {
                            console.log('[SW] Deleting old cache:', cacheName);
                            return caches.delete(cacheName);
                        }
                    })
                );
            })
            .then(() => {
                // Take control of all pages
                return self.clients.claim();
            })
    );
});

// Fetch event - serve cached content when offline
self.addEventListener('fetch', (event) => {
    const { request } = event;
    const url = new URL(request.url);
    
    // Skip non-GET requests
    if (request.method !== 'GET') {
        return;
    }
    
    // Skip Chrome extension requests
    if (url.protocol === 'chrome-extension:') {
        return;
    }
    
    // Handle navigation requests
    if (request.mode === 'navigate') {
        event.respondWith(handleNavigateRequest(request));
        return;
    }
    
    // Handle static assets
    if (isStaticAsset(request.url)) {
        event.respondWith(handleStaticAsset(request));
        return;
    }
    
    // Handle API requests
    if (isApiRequest(request.url)) {
        event.respondWith(handleApiRequest(request));
        return;
    }
    
    // Default handling
    event.respondWith(handleDefault(request));
});

// Handle navigation requests (HTML pages)
async function handleNavigateRequest(request) {
    try {
        // Try network first
        const networkResponse = await fetch(request);
        
        if (networkResponse.ok) {
            // Cache successful responses
            const cache = await caches.open(DYNAMIC_CACHE);
            cache.put(request, networkResponse.clone());
            return networkResponse;
        }
        
        // If network fails, try cache
        const cachedResponse = await caches.match(request);
        if (cachedResponse) {
            return cachedResponse;
        }
        
        // If nothing in cache, return offline page
        return await caches.match('/frontend/modern-index.html');
        
    } catch (error) {
        console.log('[SW] Network failed, serving from cache:', error);
        
        // Try cache first
        const cachedResponse = await caches.match(request);
        if (cachedResponse) {
            return cachedResponse;
        }
        
        // Return main page as fallback
        return await caches.match('/frontend/modern-index.html');
    }
}

// Handle static assets (images, CSS, JS)
async function handleStaticAsset(request) {
    try {
        // Cache first strategy for static assets
        const cachedResponse = await caches.match(request);
        if (cachedResponse) {
            return cachedResponse;
        }
        
        // If not in cache, fetch from network
        const networkResponse = await fetch(request);
        
        if (networkResponse.ok) {
            // Cache the response
            const cache = await caches.open(STATIC_CACHE);
            cache.put(request, networkResponse.clone());
        }
        
        return networkResponse;
        
    } catch (error) {
        console.log('[SW] Failed to fetch static asset:', error);
        
        // Return cached version if available
        const cachedResponse = await caches.match(request);
        if (cachedResponse) {
            return cachedResponse;
        }
        
        // Return placeholder for images
        if (request.url.includes('.png') || request.url.includes('.jpg') || request.url.includes('.jpeg')) {
            return new Response('', { status: 404, statusText: 'Image not found' });
        }
        
        throw error;
    }
}

// Handle API requests
async function handleApiRequest(request) {
    try {
        // Network first strategy for API requests
        const networkResponse = await fetch(request);
        
        if (networkResponse.ok) {
            // Cache successful API responses
            const cache = await caches.open(DYNAMIC_CACHE);
            cache.put(request, networkResponse.clone());
        }
        
        return networkResponse;
        
    } catch (error) {
        console.log('[SW] API request failed, checking cache:', error);
        
        // Try to return cached API response
        const cachedResponse = await caches.match(request);
        if (cachedResponse) {
            // Add offline indicator header
            const response = cachedResponse.clone();
            response.headers.set('X-Served-From', 'cache');
            return response;
        }
        
        // Return offline response for API requests
        return new Response(
            JSON.stringify({
                error: 'Offline',
                message: 'This request is not available offline',
                cached: false
            }),
            {
                status: 503,
                statusText: 'Service Unavailable',
                headers: {
                    'Content-Type': 'application/json',
                    'X-Served-From': 'offline'
                }
            }
        );
    }
}

// Default handling
async function handleDefault(request) {
    try {
        // Try network first
        const networkResponse = await fetch(request);
        
        if (networkResponse.ok) {
            // Cache successful responses
            const cache = await caches.open(DYNAMIC_CACHE);
            cache.put(request, networkResponse.clone());
        }
        
        return networkResponse;
        
    } catch (error) {
        // Try cache
        const cachedResponse = await caches.match(request);
        if (cachedResponse) {
            return cachedResponse;
        }
        
        throw error;
    }
}

// Utility functions
function isStaticAsset(url) {
    return url.includes('.css') || 
           url.includes('.js') || 
           url.includes('.png') || 
           url.includes('.jpg') || 
           url.includes('.jpeg') || 
           url.includes('.gif') || 
           url.includes('.svg') || 
           url.includes('.woff') || 
           url.includes('.woff2') || 
           url.includes('.ttf') ||
           url.includes('fonts.googleapis.com') ||
           url.includes('cdnjs.cloudflare.com') ||
           url.includes('unpkg.com');
}

function isApiRequest(url) {
    return url.includes('/api/') || 
           url.includes('/backend/') ||
           url.includes('api.');
}

// Background sync for form submissions
self.addEventListener('sync', (event) => {
    console.log('[SW] Background sync triggered:', event.tag);
    
    if (event.tag === 'contact-form') {
        event.waitUntil(syncContactForm());
    }
    
    if (event.tag === 'enrollment-form') {
        event.waitUntil(syncEnrollmentForm());
    }
});

// Sync contact form submissions
async function syncContactForm() {
    try {
        const submissions = await getStoredSubmissions('contact-forms');
        
        for (const submission of submissions) {
            try {
                const response = await fetch('/api/contact', {
                    method: 'POST',
                    headers: {
                        'Content-Type': 'application/json'
                    },
                    body: JSON.stringify(submission.data)
                });
                
                if (response.ok) {
                    await removeStoredSubmission('contact-forms', submission.id);
                    console.log('[SW] Contact form synced successfully');
                }
            } catch (error) {
                console.error('[SW] Failed to sync contact form:', error);
            }
        }
    } catch (error) {
        console.error('[SW] Background sync failed:', error);
    }
}

// Sync enrollment form submissions
async function syncEnrollmentForm() {
    try {
        const submissions = await getStoredSubmissions('enrollment-forms');
        
        for (const submission of submissions) {
            try {
                const response = await fetch('/api/enrollment', {
                    method: 'POST',
                    headers: {
                        'Content-Type': 'application/json'
                    },
                    body: JSON.stringify(submission.data)
                });
                
                if (response.ok) {
                    await removeStoredSubmission('enrollment-forms', submission.id);
                    console.log('[SW] Enrollment form synced successfully');
                }
            } catch (error) {
                console.error('[SW] Failed to sync enrollment form:', error);
            }
        }
    } catch (error) {
        console.error('[SW] Background sync failed:', error);
    }
}

// IndexedDB helpers for storing form submissions
async function getStoredSubmissions(storeName) {
    return new Promise((resolve, reject) => {
        const request = indexedDB.open('CubbyOfflineDB', 1);
        
        request.onerror = () => reject(request.error);
        
        request.onsuccess = () => {
            const db = request.result;
            const transaction = db.transaction([storeName], 'readonly');
            const store = transaction.objectStore(storeName);
            const getAllRequest = store.getAll();
            
            getAllRequest.onsuccess = () => resolve(getAllRequest.result);
            getAllRequest.onerror = () => reject(getAllRequest.error);
        };
        
        request.onupgradeneeded = () => {
            const db = request.result;
            if (!db.objectStoreNames.contains(storeName)) {
                db.createObjectStore(storeName, { keyPath: 'id', autoIncrement: true });
            }
        };
    });
}

async function removeStoredSubmission(storeName, id) {
    return new Promise((resolve, reject) => {
        const request = indexedDB.open('CubbyOfflineDB', 1);
        
        request.onerror = () => reject(request.error);
        
        request.onsuccess = () => {
            const db = request.result;
            const transaction = db.transaction([storeName], 'readwrite');
            const store = transaction.objectStore(storeName);
            const deleteRequest = store.delete(id);
            
            deleteRequest.onsuccess = () => resolve();
            deleteRequest.onerror = () => reject(deleteRequest.error);
        };
    });
}

// Push notification handling
self.addEventListener('push', (event) => {
    console.log('[SW] Push notification received');
    
    const options = {
        body: event.data ? event.data.text() : 'New update from Cubby Education!',
        icon: '/Images/logo.jpg',
        badge: '/Images/logo.jpg',
        tag: 'cubby-notification',
        actions: [
            {
                action: 'view',
                title: 'View',
                icon: '/Images/logo.jpg'
            },
            {
                action: 'dismiss',
                title: 'Dismiss'
            }
        ],
        data: {
            url: '/',
            timestamp: Date.now()
        },
        requireInteraction: true,
        vibrate: [200, 100, 200]
    };
    
    event.waitUntil(
        self.registration.showNotification('Cubby Education', options)
    );
});

// Notification click handling
self.addEventListener('notificationclick', (event) => {
    console.log('[SW] Notification clicked:', event.action);
    
    event.notification.close();
    
    if (event.action === 'view') {
        event.waitUntil(
            clients.openWindow(event.notification.data.url || '/')
        );
    }
});

// Message handling from main thread
self.addEventListener('message', (event) => {
    console.log('[SW] Message received:', event.data);
    
    if (event.data && event.data.type === 'SKIP_WAITING') {
        self.skipWaiting();
    }
    
    if (event.data && event.data.type === 'GET_VERSION') {
        event.ports[0].postMessage({ version: CACHE_NAME });
    }
    
    if (event.data && event.data.type === 'CLEAR_CACHE') {
        event.waitUntil(clearAllCaches());
    }
});

// Clear all caches
async function clearAllCaches() {
    const cacheNames = await caches.keys();
    await Promise.all(
        cacheNames.map(cacheName => caches.delete(cacheName))
    );
    console.log('[SW] All caches cleared');
}

// Periodic background sync
self.addEventListener('periodicsync', (event) => {
    console.log('[SW] Periodic sync triggered:', event.tag);
    
    if (event.tag === 'update-content') {
        event.waitUntil(updateCachedContent());
    }
});

// Update cached content
async function updateCachedContent() {
    try {
        const cache = await caches.open(DYNAMIC_CACHE);
        const requests = await cache.keys();
        
        // Update cached resources
        await Promise.all(
            requests.map(async (request) => {
                try {
                    const response = await fetch(request);
                    if (response.ok) {
                        await cache.put(request, response);
                    }
                } catch (error) {
                    console.log('[SW] Failed to update cached resource:', request.url);
                }
            })
        );
        
        console.log('[SW] Cached content updated');
    } catch (error) {
        console.error('[SW] Failed to update cached content:', error);
    }
}

console.log('[SW] Service worker script loaded');