export function sanitizeText(value, maxLen = 2000) {
  if (typeof value !== 'string') return '';
  // Strip null bytes & non-printable control chars (preserve \n and \t)
  const cleaned = value.replace(/[\x00-\x08\x0B\x0C\x0E-\x1F\x7F]/g, '').trim();
  return cleaned.length > maxLen ? cleaned.slice(0, maxLen) : cleaned;
}

export function sanitizeSingleLine(value, maxLen = 240) {
  return sanitizeText(value, maxLen).replace(/[\r\n\t]+/g, ' ').trim();
}

export function sanitizeEmail(value) {
  const clean = sanitizeSingleLine(value, 254).toLowerCase();
  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
  return emailRegex.test(clean) ? clean : null;
}

export function isValidHttpUrl(value) {
  const clean = sanitizeSingleLine(value, 512);
  try {
    const parsed = new URL(clean);
    return parsed.protocol === 'http:' || parsed.protocol === 'https:';
  } catch {
    return false;
  }
}

export function checkBotGuard(body) {
  if (!body || typeof body !== 'object') return { ok: true };
  if (typeof body.website_hp === 'string' && body.website_hp.trim().length > 0) {
    return { ok: false, reason: 'Automated submission rejected.' };
  }
  if (typeof body.formStartedAt === 'number' && Number.isFinite(body.formStartedAt)) {
    const elapsed = Date.now() - body.formStartedAt;
    if (elapsed >= 0 && elapsed < 700) {
      return { ok: false, reason: 'Submission arrived too quickly. Please review your entry and try again.' };
    }
  }
  return { ok: true };
}

export function createRateLimiter({ windowMs, max, message }) {
  const hits = new Map();

  return (req, res, next) => {
    const ip =
      (typeof req.headers['x-forwarded-for'] === 'string' && req.headers['x-forwarded-for'].split(',')[0].trim()) ||
      req.socket?.remoteAddress ||
      'unknown';
    const now = Date.now();
    const record = hits.get(ip);

    if (!record || now > record.resetAt) {
      hits.set(ip, { count: 1, resetAt: now + windowMs });
      return next();
    }

    if (record.count >= max) {
      const retryAfterSec = Math.max(1, Math.ceil((record.resetAt - now) / 1000));
      res.setHeader('Retry-After', String(retryAfterSec));
      return res.status(429).json({
        error: message || `Too many requests. Please wait ${retryAfterSec} seconds and try again.`,
      });
    }

    record.count += 1;
    next();
  };
}

export function securityHeadersMiddleware(_req, res, next) {
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('X-Frame-Options', 'DENY');
  res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
  res.setHeader('Permissions-Policy', 'camera=(), microphone=(), geolocation=()');
  res.setHeader('Strict-Transport-Security', 'max-age=31536000; includeSubDomains');
  res.setHeader(
    'Content-Security-Policy',
    [
      "default-src 'self'",
      "script-src 'self'",
      "style-src 'self' 'unsafe-inline' https://fonts.googleapis.com",
      "font-src 'self' https://fonts.gstatic.com data:",
      "img-src 'self' data: https:",
      "connect-src 'self'",
      "frame-ancestors 'none'",
      "base-uri 'self'",
      "form-action 'self'",
    ].join('; '),
  );
  next();
}

export function httpsEnforceMiddleware(req, res, next) {
  if (process.env.NODE_ENV !== 'production') return next();
  const host = String(req.headers.host || '');
  if (host.startsWith('localhost') || host.startsWith('127.0.0.1')) {
    return next();
  }
  const proto = req.headers['x-forwarded-proto'];
  if (!req.secure && proto !== 'https') {
    return res.redirect(301, `https://${host}${req.originalUrl}`);
  }
  next();
}
