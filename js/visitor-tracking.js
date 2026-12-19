import { getNeonClient } from './neon-client.js';

const visitorIdStorageKey = 'tahrin_visitor_id';
const uuidPattern = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
let cachedVisitorId;

function createVisitorId() {
    if (!window.crypto || typeof window.crypto.getRandomValues !== 'function') {
        throw new Error('Secure random number generation is unavailable.');
    }

    const bytes = window.crypto.getRandomValues(new Uint8Array(16));
    bytes[6] = (bytes[6] & 0x0f) | 0x40;
    bytes[8] = (bytes[8] & 0x3f) | 0x80;

    const hex = Array.from(bytes, function (byte) {
        return byte.toString(16).padStart(2, '0');
    }).join('');

    return hex.slice(0, 8) + '-' + hex.slice(8, 12) + '-' + hex.slice(12, 16) + '-' +
        hex.slice(16, 20) + '-' + hex.slice(20);
}

function getVisitorId() {
    if (cachedVisitorId) return cachedVisitorId;

    try {
        const savedId = window.localStorage.getItem(visitorIdStorageKey);
        if (savedId && uuidPattern.test(savedId)) {
            cachedVisitorId = savedId;
            return cachedVisitorId;
        }

        const visitorId = createVisitorId();
        window.localStorage.setItem(visitorIdStorageKey, visitorId);
        cachedVisitorId = visitorId;
        return cachedVisitorId;
    } catch (error) {
        console.warn('Could not persist the anonymous visitor ID; this visit will still be recorded.', error);
        cachedVisitorId = createVisitorId();
        return cachedVisitorId;
    }
}

function getDeviceType() {
    const userAgent = window.navigator.userAgent;
    const isIPadOS = window.navigator.platform === 'MacIntel' && window.navigator.maxTouchPoints > 1;

    if (isIPadOS || /ipad|tablet|playbook|silk/i.test(userAgent) ||
        (/android/i.test(userAgent) && !/mobile/i.test(userAgent))) {
        return 'tablet';
    }

    if (/mobi|iphone|ipod|android/i.test(userAgent)) return 'mobile';
    return 'desktop';
}

async function recordPageVisit() {
    const result = await getNeonClient()
        .from('site_visits')
        .insert({
            visitor_id: getVisitorId(),
            page_path: window.location.pathname,
            user_agent: window.navigator.userAgent.slice(0, 1024),
            device_type: getDeviceType()
        });

    if (result.error) throw result.error;
}

function setupLocationOptIn() {
    const locationButton = document.getElementById('share-approximate-location');
    const locationStatus = document.getElementById('location-sharing-status');
    if (!locationButton || !locationStatus) return;

    if (!window.navigator.geolocation) {
        locationButton.hidden = true;
        locationStatus.textContent = 'Location sharing is not available in this browser.';
        return;
    }

    locationButton.addEventListener('click', function () {
        locationButton.disabled = true;
        locationStatus.textContent = 'Waiting for browser location permission...';

        window.navigator.geolocation.getCurrentPosition(async function (position) {
            try {
                const result = await getNeonClient()
                    .from('site_visit_locations')
                    .insert({
                        visitor_id: getVisitorId(),
                        page_path: window.location.pathname,
                        latitude: Number(position.coords.latitude.toFixed(2)),
                        longitude: Number(position.coords.longitude.toFixed(2))
                    });

                if (result.error) throw result.error;

                locationButton.textContent = 'Location shared';
                locationStatus.textContent = 'Your approximate location was saved (rounded to about 1 km).';
            } catch (error) {
                console.error('Visitor location could not be saved.', error);
                locationButton.disabled = false;
                locationStatus.textContent = 'Your location could not be saved. Please try again later.';
            }
        }, function (error) {
            locationButton.disabled = false;
            if (error.code === 1) {
                locationStatus.textContent = 'Location permission was not granted. No location was saved.';
            } else if (error.code === 3) {
                locationStatus.textContent = 'The location request timed out. Please try again.';
            } else {
                locationStatus.textContent = 'Your location is unavailable. Please try again.';
            }
        }, {
            enableHighAccuracy: false,
            timeout: 10000,
            maximumAge: 600000
        });
    });
}

recordPageVisit().catch(function (error) {
    console.error('Website visit could not be saved.', error);
});

setupLocationOptIn();
