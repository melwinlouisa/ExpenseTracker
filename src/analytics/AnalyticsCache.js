/**
 * Analytics Cache System for frequently accessed calculations
 * Provides in-memory caching with TTL and pattern-based invalidation
 */
class AnalyticsCache {
  constructor() {
    this.cache = new Map();
    this.stats = {
      hits: 0,
      misses: 0,
      sets: 0,
      deletes: 0,
      clears: 0
    };
  }

  /**
   * Get cached data by key
   * @param {string} key - Cache key
   * @returns {Promise<any|null>} Cached data or null if not found/expired
   */
  async get(key) {
    const entry = this.cache.get(key);
    
    if (!entry) {
      this.stats.misses++;
      return null;
    }
    
    // Check if entry has expired
    if (entry.expiresAt && Date.now() > entry.expiresAt) {
      this.cache.delete(key);
      this.stats.misses++;
      return null;
    }
    
    this.stats.hits++;
    return entry.data;
  }

  /**
   * Set cached data with optional TTL
   * @param {string} key - Cache key
   * @param {any} data - Data to cache
   * @param {number} ttlSeconds - Time to live in seconds (default: 300 = 5 minutes)
   */
  async set(key, data, ttlSeconds = 300) {
    const expiresAt = ttlSeconds > 0 ? Date.now() + (ttlSeconds * 1000) : null;
    
    this.cache.set(key, {
      data,
      expiresAt,
      createdAt: Date.now()
    });
    
    this.stats.sets++;
  }

  /**
   * Delete cached data by key
   * @param {string} key - Cache key to delete
   */
  async delete(key) {
    const deleted = this.cache.delete(key);
    if (deleted) {
      this.stats.deletes++;
    }
    return deleted;
  }

  /**
   * Clear cache entries matching pattern or all if no pattern
   * @param {string|null} pattern - Pattern to match keys (supports wildcards with *)
   */
  async clear(pattern = null) {
    if (!pattern) {
      // Clear all cache
      this.cache.clear();
      this.stats.clears++;
      return;
    }

    // Convert wildcard pattern to regex
    const regexPattern = pattern
      .replace(/\*/g, '.*')
      .replace(/\?/g, '.');
    const regex = new RegExp(`^${regexPattern}$`);

    // Delete matching keys
    let deletedCount = 0;
    for (const key of this.cache.keys()) {
      if (regex.test(key)) {
        this.cache.delete(key);
        deletedCount++;
      }
    }

    if (deletedCount > 0) {
      this.stats.clears++;
    }
  }

  /**
   * Check if key exists in cache (and not expired)
   * @param {string} key - Cache key
   * @returns {boolean} True if key exists and not expired
   */
  has(key) {
    const entry = this.cache.get(key);
    
    if (!entry) {
      return false;
    }
    
    // Check if expired
    if (entry.expiresAt && Date.now() > entry.expiresAt) {
      this.cache.delete(key);
      return false;
    }
    
    return true;
  }

  /**
   * Get cache statistics
   * @returns {object} Cache statistics including hit rate
   */
  getStats() {
    const totalRequests = this.stats.hits + this.stats.misses;
    const hitRate = totalRequests > 0 ? (this.stats.hits / totalRequests) * 100 : 0;
    
    return {
      ...this.stats,
      totalRequests,
      hitRate: Math.round(hitRate * 100) / 100,
      cacheSize: this.cache.size
    };
  }

  /**
   * Clean up expired entries
   */
  cleanup() {
    const now = Date.now();
    let cleanedCount = 0;
    
    for (const [key, entry] of this.cache.entries()) {
      if (entry.expiresAt && now > entry.expiresAt) {
        this.cache.delete(key);
        cleanedCount++;
      }
    }
    
    return cleanedCount;
  }

  /**
   * Generate cache key from parameters
   * @param {string} prefix - Key prefix (e.g., 'cashflow', 'subscriptions')
   * @param {object} params - Parameters to include in key
   * @returns {string} Generated cache key
   */
  static generateKey(prefix, params = {}) {
    // Sort parameters for consistent key generation
    const sortedParams = Object.keys(params)
      .sort()
      .map(key => `${key}:${params[key]}`)
      .join('|');
    
    return sortedParams ? `${prefix}_${sortedParams}` : prefix;
  }

  /**
   * Get all cache keys
   * @returns {string[]} Array of all cache keys
   */
  getKeys() {
    return Array.from(this.cache.keys());
  }

  /**
   * Get cache entry info (for debugging)
   * @param {string} key - Cache key
   * @returns {object|null} Cache entry metadata
   */
  getEntryInfo(key) {
    const entry = this.cache.get(key);
    
    if (!entry) {
      return null;
    }
    
    return {
      key,
      createdAt: new Date(entry.createdAt).toISOString(),
      expiresAt: entry.expiresAt ? new Date(entry.expiresAt).toISOString() : null,
      isExpired: entry.expiresAt ? Date.now() > entry.expiresAt : false,
      dataSize: JSON.stringify(entry.data).length
    };
  }

  /**
   * Start automatic cleanup interval
   * @param {number} intervalMinutes - Cleanup interval in minutes (default: 5)
   */
  startCleanupInterval(intervalMinutes = 5) {
    if (this.cleanupInterval) {
      clearInterval(this.cleanupInterval);
    }
    
    this.cleanupInterval = setInterval(() => {
      const cleaned = this.cleanup();
      if (cleaned > 0) {
        console.log(`Analytics cache cleanup: removed ${cleaned} expired entries`);
      }
    }, intervalMinutes * 60 * 1000);
  }

  /**
   * Stop automatic cleanup interval
   */
  stopCleanupInterval() {
    if (this.cleanupInterval) {
      clearInterval(this.cleanupInterval);
      this.cleanupInterval = null;
    }
  }
}

// Export for both Node.js and browser environments
if (typeof module !== 'undefined' && module.exports) {
  module.exports = AnalyticsCache;
} else {
  window.AnalyticsCache = AnalyticsCache;
}