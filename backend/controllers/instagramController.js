/**
 * BakeUrCurls — Instagram Feed Controller (Meta Instagram API)
 *
 * Fetches photos, Reels, and carousel items from @bakeurcurls via
 * Meta's official Instagram Graph API (`graph.instagram.com`),
 * caches results in memory, and automatically refreshes long-lived tokens.
 */

const crypto = require('crypto');
const InstagramToken = require('../models/InstagramToken');

const INSTAGRAM_PROFILE_URL = 'https://www.instagram.com/bakeurcurls/';
const CACHE_TTL_MS = 15 * 60 * 1000; // 15 minutes
const REFRESH_INTERVAL_MS = 7 * 24 * 60 * 60 * 1000; // Refresh token every 7 days

let feedCache = {
  items: [],
  username: 'bakeurcurls',
  fetchedAt: 0,
  configured: false,
};

function hashToken(token) {
  return crypto.createHash('sha256').update(String(token)).digest('hex');
}

/**
 * Resolve active Instagram access token (DB persisted refreshed token or env var)
 */
async function resolveAccessToken() {
  const envToken = (process.env.INSTAGRAM_ACCESS_TOKEN || '').trim();
  const envHash = envToken ? hashToken(envToken) : '';

  let doc = null;
  try {
    doc = await InstagramToken.findOne({ key: 'default' });
  } catch (_err) {
    // DB unavailable fallback
    return { token: envToken || null, doc: null };
  }

  // If operator updated INSTAGRAM_ACCESS_TOKEN in env, prefer the newly rotated token
  if (envToken && (!doc || doc.envTokenHash !== envHash)) {
    const expiresAt = new Date(Date.now() + 60 * 24 * 60 * 60 * 1000);
    doc = await InstagramToken.findOneAndUpdate(
      { key: 'default' },
      {
        key: 'default',
        accessToken: envToken,
        envTokenHash: envHash,
        expiresAt,
        refreshedAt: new Date(),
      },
      { upsert: true, new: true }
    );
    return { token: doc.accessToken, doc };
  }

  if (doc && doc.accessToken) {
    return { token: doc.accessToken, doc };
  }

  return { token: envToken || null, doc: null };
}

/**
 * Refresh long-lived Meta Instagram access token in background if older than 7 days
 */
async function maybeRefreshToken(doc) {
  if (!doc || !doc.accessToken) return;
  const lastRefreshed = doc.refreshedAt ? new Date(doc.refreshedAt).getTime() : 0;
  if (Date.now() - lastRefreshed < REFRESH_INTERVAL_MS) return;

  try {
    const url = new URL('https://graph.instagram.com/refresh_access_token');
    url.searchParams.set('grant_type', 'ig_refresh_token');
    url.searchParams.set('access_token', doc.accessToken);

    const response = await fetch(url.toString(), { method: 'GET' });
    if (!response.ok) return;

    const data = await response.json();
    if (data && data.access_token) {
      const expiresInMs = (Number(data.expires_in) || 60 * 24 * 60 * 60) * 1000;
      await InstagramToken.findByIdAndUpdate(doc._id, {
        accessToken: data.access_token,
        tokenType: data.token_type || 'bearer',
        expiresAt: new Date(Date.now() + expiresInMs),
        refreshedAt: new Date(),
      });
    }
  } catch (err) {
    console.warn('⚠️  Instagram token background refresh skipped:', err.message);
  }
}

/**
 * Expand Meta media items (IMAGE, VIDEO, CAROUSEL_ALBUM) into flat rotating slide items
 */
function normalizeMediaItems(rawList) {
  const slides = [];

  for (const post of rawList) {
    if (!post) continue;

    if (post.media_type === 'CAROUSEL_ALBUM' && post.children && Array.isArray(post.children.data) && post.children.data.length > 0) {
      for (const child of post.children.data) {
        if (!child.media_url) continue;
        slides.push({
          id: `${post.id}_${child.id}`,
          type: child.media_type === 'VIDEO' ? 'video' : 'image',
          mediaUrl: child.media_url,
          posterUrl: child.thumbnail_url || (child.media_type !== 'VIDEO' ? child.media_url : ''),
          caption: post.caption || '',
          permalink: post.permalink || INSTAGRAM_PROFILE_URL,
          timestamp: post.timestamp || null,
          isReel: child.media_type === 'VIDEO',
        });
      }
      continue;
    }

    if (post.media_url) {
      const isVideo = post.media_type === 'VIDEO';
      slides.push({
        id: post.id,
        type: isVideo ? 'video' : 'image',
        mediaUrl: post.media_url,
        posterUrl: post.thumbnail_url || (!isVideo ? post.media_url : ''),
        caption: post.caption || '',
        permalink: post.permalink || INSTAGRAM_PROFILE_URL,
        timestamp: post.timestamp || null,
        isReel: isVideo,
      });
    }
  }

  return slides.slice(0, 20);
}

/**
 * Fetch live posts & reels from Meta Instagram API
 */
async function fetchFromInstagramAPI(token) {
  const mediaUrl = new URL('https://graph.instagram.com/me/media');
  mediaUrl.searchParams.set(
    'fields',
    'id,caption,media_type,media_url,thumbnail_url,permalink,timestamp,children{id,media_type,media_url,thumbnail_url}'
  );
  mediaUrl.searchParams.set('limit', '12');
  mediaUrl.searchParams.set('access_token', token);

  const mediaRes = await fetch(mediaUrl.toString(), { method: 'GET' });
  const mediaJson = await mediaRes.json();

  if (!mediaRes.ok || mediaJson.error) {
    const errMsg = mediaJson?.error?.message || `Instagram API returned HTTP ${mediaRes.status}`;
    throw new Error(errMsg);
  }

  let username = 'bakeurcurls';
  try {
    const profileUrl = new URL('https://graph.instagram.com/me');
    profileUrl.searchParams.set('fields', 'username');
    profileUrl.searchParams.set('access_token', token);
    const profileRes = await fetch(profileUrl.toString(), { method: 'GET' });
    if (profileRes.ok) {
      const profileJson = await profileRes.json();
      if (profileJson.username) username = profileJson.username;
    }
  } catch (_e) {
    // Non-fatal; default username remains bakeurcurls
  }

  const items = normalizeMediaItems(Array.isArray(mediaJson.data) ? mediaJson.data : []);
  return { items, username };
}

/**
 * @desc    Get cached Instagram photos & Reels for website carousel
 * @route   GET /api/instagram
 * @access  Public
 */
const getInstagramFeed = async (req, res) => {
  try {
    const { token, doc } = await resolveAccessToken();

    if (!token) {
      return res.status(200).json({
        success: true,
        configured: false,
        username: 'bakeurcurls',
        profileUrl: INSTAGRAM_PROFILE_URL,
        items: [],
      });
    }

    const now = Date.now();
    const isFresh = feedCache.configured && now - feedCache.fetchedAt < CACHE_TTL_MS && feedCache.items.length > 0;

    if (isFresh) {
      return res.status(200).json({
        success: true,
        configured: true,
        cached: true,
        username: feedCache.username,
        profileUrl: `https://www.instagram.com/${feedCache.username}/`,
        items: feedCache.items,
      });
    }

    // Trigger token refresh check asynchronously if due
    if (doc) {
      maybeRefreshToken(doc).catch(() => {});
    }

    const { items, username } = await fetchFromInstagramAPI(token);

    feedCache = {
      items,
      username,
      fetchedAt: Date.now(),
      configured: true,
    };

    return res.status(200).json({
      success: true,
      configured: true,
      cached: false,
      username,
      profileUrl: `https://www.instagram.com/${username}/`,
      items,
    });
  } catch (err) {
    console.error('❌ Instagram Feed fetch error:', err.message);

    // Return stale cached data if available so website UI remains uninterrupted
    if (feedCache.items.length > 0) {
      return res.status(200).json({
        success: true,
        configured: true,
        cached: true,
        stale: true,
        username: feedCache.username,
        profileUrl: `https://www.instagram.com/${feedCache.username}/`,
        items: feedCache.items,
      });
    }

    return res.status(200).json({
      success: true,
      configured: true,
      username: 'bakeurcurls',
      profileUrl: INSTAGRAM_PROFILE_URL,
      items: [],
      message: 'Instagram feed temporarily unavailable.',
    });
  }
};

/**
 * @desc    Force refresh Instagram feed cache (Admin only)
 * @route   POST /api/instagram/refresh
 * @access  Private (Admin)
 */
const refreshInstagramFeed = async (req, res) => {
  try {
    feedCache.fetchedAt = 0;
    const { token, doc } = await resolveAccessToken();

    if (!token) {
      return res.status(400).json({
        success: false,
        configured: false,
        message: 'INSTAGRAM_ACCESS_TOKEN is not configured in environment variables.',
      });
    }

    if (doc) {
      await maybeRefreshToken(doc);
    }

    const { items, username } = await fetchFromInstagramAPI(token);
    feedCache = {
      items,
      username,
      fetchedAt: Date.now(),
      configured: true,
    };

    return res.status(200).json({
      success: true,
      configured: true,
      count: items.length,
      username,
      items,
    });
  } catch (err) {
    return res.status(502).json({
      success: false,
      message: `Failed to refresh Instagram feed: ${err.message}`,
    });
  }
};

/**
 * @desc    Check Instagram API token health without exposing secret token (Admin only)
 * @route   GET /api/instagram/status
 * @access  Private (Admin)
 */
const getInstagramStatus = async (_req, res) => {
  try {
    const { token, doc } = await resolveAccessToken();
    return res.status(200).json({
      success: true,
      configured: Boolean(token),
      username: doc?.username || feedCache.username || 'bakeurcurls',
      expiresAt: doc?.expiresAt || null,
      refreshedAt: doc?.refreshedAt || null,
      cachedItemCount: feedCache.items.length,
      cacheAgeSeconds: feedCache.fetchedAt ? Math.floor((Date.now() - feedCache.fetchedAt) / 1000) : null,
    });
  } catch (err) {
    return res.status(500).json({ success: false, message: 'Failed to inspect Instagram status.' });
  }
};

module.exports = {
  getInstagramFeed,
  refreshInstagramFeed,
  getInstagramStatus,
};
