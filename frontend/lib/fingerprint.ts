/**
 * Generates a stable and unique device fingerprint based on browser metadata
 * and screen resolution, persisting it locally for quick sessions.
 */
export const getDeviceFingerprint = (): string => {
  if (typeof window === 'undefined') return '';

  const localKey = 'anonconnect_fingerprint';
  let fingerprint = localStorage.getItem(localKey);

  if (fingerprint) {
    return fingerprint;
  }

  // Gather browser parameters
  const userAgent = navigator.userAgent || '';
  const language = navigator.language || 'en';
  const colorDepth = screen.colorDepth || 0;
  const width = screen.width || 0;
  const height = screen.height || 0;
  const timezone = Intl.DateTimeFormat().resolvedOptions().timeZone || 'UTC';

  // Generate pseudo-hash
  const baseString = `${userAgent}|${language}|${colorDepth}|${width}x${height}|${timezone}`;
  let hash = 0;
  for (let i = 0; i < baseString.length; i++) {
    const char = baseString.charCodeAt(i);
    hash = (hash << 5) - hash + char;
    hash |= 0; // Convert to 32bit integer
  }

  // Combine with a random suffix for high collision resistance
  const randomSuffix = Math.random().toString(36).substring(2, 10);
  fingerprint = `fp_${Math.abs(hash).toString(36)}_${randomSuffix}`;

  localStorage.setItem(localKey, fingerprint);
  return fingerprint;
};
