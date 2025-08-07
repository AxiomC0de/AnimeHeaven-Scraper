const express = require('express');
const cors = require('cors');
const axios = require('axios');
const cheerio = require('cheerio');
const helmet = require('helmet');
const puppeteer = require('puppeteer-extra');
const StealthPlugin = require('puppeteer-extra-plugin-stealth');
const { chromium } = require('playwright');
require('dotenv').config();

// Use stealth plugin to avoid detection (following scraper.md advanced techniques)
puppeteer.use(StealthPlugin());

const app = express();
app.use(helmet());
app.use(cors());
app.use(express.json());

const PORT = process.env.PORT || 8080;

// Enhanced browser headers for better success rate (following scraper.md guidelines)
const getBrowserHeaders = () => {
  const userAgents = [
    'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36',
    'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36',
    'Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36'
  ];
  
  return {
    'User-Agent': userAgents[Math.floor(Math.random() * userAgents.length)],
    'Accept': 'text/html,application/xhtml+xml,application/xml;q=0.9,image/webp,image/apng,*/*;q=0.8',
    'Accept-Language': 'en-US,en;q=0.9',
    'Accept-Encoding': 'gzip, deflate, br',
    'DNT': '1',
    'Connection': 'keep-alive',
    'Upgrade-Insecure-Requests': '1',
    'Sec-Fetch-Dest': 'document',
    'Sec-Fetch-Mode': 'navigate',
    'Sec-Fetch-Site': 'none',
    'Sec-Fetch-User': '?1',
    'Cache-Control': 'max-age=0',
    'Referer': 'https://animeheaven.me/'
  };
};

// Advanced URL validation and construction (fixing the megate.php bug)
const constructValidUrl = (baseHref, baseUrl = 'https://animeheaven.me') => {
  if (!baseHref) return null;
  
  // Already absolute URL
  if (baseHref.startsWith('http://') || baseHref.startsWith('https://')) {
    return baseHref;
  }
  
  // Root-relative URL: /gate.php?id=xyz
  if (baseHref.startsWith('/')) {
    return `${baseUrl}${baseHref}`;
  }
  
  // For anime pages, use proper format: anime.php?{id} instead of detail/{id}
  if (baseHref.includes('anime.php')) {
    return `${baseUrl}/${baseHref}`;
  }
  
  // Relative URL: gate.php?id=xyz
  // This is where the bug was happening - adding extra / caused megate.php
  if (baseHref.includes('gate.php') || baseHref.includes('watch') || baseHref.includes('episode')) {
    // Don't add extra slash for gate.php and similar files
    return `${baseUrl}/${baseHref}`;
  }
  
  return `${baseUrl}/${baseHref}`;
};

// Validate URLs to prevent the megate.php bug
const isValidAnimeHeavenUrl = (url) => {
  if (!url || typeof url !== 'string') return false;
  
  // Must contain animeheaven.me
  if (!url.includes('animeheaven.me')) return false;
  
  // Must NOT contain the malformed megate.php
  if (url.includes('megate.php')) {
    console.error(`❌ Blocked malformed URL: ${url}`);
    return false;
  }
  
  // Should contain valid endpoints
  const validPatterns = ['gate.php', 'anime.php', 'watch', 'episode', 'play', 'view'];
  const hasValidPattern = validPatterns.some(pattern => url.includes(pattern));
  
  if (!hasValidPattern) {
    console.warn(`⚠️ URL doesn't contain expected patterns: ${url}`);
  }
  
  return true;
};

// Advanced video extraction using headless browser (following scraper.md advanced techniques)
const extractVideoUrlsWithBrowser = async (episodeUrl, useHeadless = true) => {
  let browser = null;
  
  try {
    console.log(`🚀 Using headless browser for: ${episodeUrl}`);
    
    if (useHeadless) {
      // Use Puppeteer with stealth plugin (following scraper.md)
      browser = await puppeteer.launch({
        headless: true,
        args: [
          '--no-sandbox',
          '--disable-setuid-sandbox',
          '--disable-dev-shm-usage',
          '--disable-accelerated-2d-canvas',
          '--no-first-run',
          '--no-zygote',
          '--disable-gpu',
          '--disable-features=VizDisplayCompositor'
        ]
      });
    } else {
      // Use Playwright as alternative
      browser = await chromium.launch({
        headless: true,
        args: ['--no-sandbox', '--disable-setuid-sandbox']
      });
    }
    
    const page = useHeadless ? await browser.newPage() : await browser.newContext().then(context => context.newPage());
    
    // Set realistic viewport and user agent (following scraper.md)
    const viewports = [
      { width: 1366, height: 768 },
      { width: 1920, height: 1080 },
      { width: 1440, height: 900 }
    ];
    const viewport = viewports[Math.floor(Math.random() * viewports.length)];
    
    await page.setViewport(viewport);
    
    const userAgents = [
      'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36',
      'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36',
      'Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36'
    ];
    
    await page.setUserAgent(userAgents[Math.floor(Math.random() * userAgents.length)]);
    
    // Set additional headers
    await page.setExtraHTTPHeaders({
      'Accept-Language': 'en-US,en;q=0.9',
      'Referer': 'https://animeheaven.me/'
    });
    
    // Navigate to page and wait for content to load
    await page.goto(episodeUrl, { 
      waitUntil: 'networkidle2',
      timeout: 30000 
    });
    
    // Simulate human behavior (following scraper.md advanced techniques)
    await page.mouse.move(Math.random() * 1000, Math.random() * 800);
    await page.evaluate(() => {
      window.scrollBy(0, Math.random() * 1000);
    });
    
    // Wait for potential JavaScript to load video sources
    await new Promise(resolve => setTimeout(resolve, 2000 + Math.random() * 3000));
    
    // Extract video URLs using JavaScript evaluation
    const videos = await page.evaluate(() => {
      const videoSources = [];
      
      // Method 1: Direct video elements
      document.querySelectorAll('video').forEach(video => {
        if (video.src) {
          videoSources.push({
            url: video.src,
            quality: 'HD',
            type: 'video',
            source: 'HTML5 Video'
          });
        }
        
        video.querySelectorAll('source').forEach(source => {
          if (source.src) {
            videoSources.push({
              url: source.src,
              quality: 'HD',
              type: 'video',
              source: 'HTML5 Source'
            });
          }
        });
      });
      
      // Method 2: iFrame sources
      document.querySelectorAll('iframe').forEach(iframe => {
        if (iframe.src && (iframe.src.includes('embed') || iframe.src.includes('player'))) {
          const source = iframe.src.includes('streamtape') ? 'StreamTape' :
                        iframe.src.includes('doodstream') ? 'DoodStream' :
                        iframe.src.includes('mixdrop') ? 'MixDrop' : 'Embedded Player';
          
          videoSources.push({
            url: iframe.src,
            quality: 'Stream',
            type: 'embed',
            source: source
          });
        }
      });
      
      // Method 3: Direct MP4 links
      document.querySelectorAll('a[href*=".mp4"], a[download*=".mp4"]').forEach(link => {
        if (link.href && link.href.includes('.mp4')) {
          const text = link.textContent.trim();
          const quality = text.includes('1080') ? '1080p' : 
                         text.includes('720') ? '720p' : 
                         text.includes('480') ? '480p' : 'Standard';
          
          videoSources.push({
            url: link.href,
            quality: quality,
            type: 'mp4',
            source: 'Direct Download'
          });
        }
      });
      
      // Method 4: Streaming service links
      const streamingPatterns = ['streamtape', 'doodstream', 'mixdrop', 'upstream', 'fembed'];
      streamingPatterns.forEach(pattern => {
        document.querySelectorAll(`a[href*="${pattern}"]`).forEach(link => {
          if (link.href) {
            const hostName = pattern.charAt(0).toUpperCase() + pattern.slice(1);
            videoSources.push({
              url: link.href,
              quality: 'Stream',
              type: 'embed',
              source: hostName
            });
          }
        });
      });
      
      // Method 5: Check for video URLs in JavaScript variables
      const scripts = Array.from(document.querySelectorAll('script'));
      scripts.forEach(script => {
        const content = script.innerHTML;
        
        // Look for MP4 URLs
        const mp4Matches = content.match(/https?:\/\/[^"'\s]+\.mp4/g);
        if (mp4Matches) {
          mp4Matches.forEach(url => {
            videoSources.push({
              url: url,
              quality: 'Standard',
              type: 'mp4',
              source: 'JavaScript Variable'
            });
          });
        }
        
        // Look for streaming URLs
        const streamMatches = content.match(/https?:\/\/[^"'\s]+(streamtape|doodstream|mixdrop|upstream|fembed)[^"'\s]*/g);
        if (streamMatches) {
          streamMatches.forEach(url => {
            const hostName = url.includes('streamtape') ? 'StreamTape' :
                            url.includes('doodstream') ? 'DoodStream' :
                            url.includes('mixdrop') ? 'MixDrop' :
                            url.includes('upstream') ? 'UpStream' :
                            url.includes('fembed') ? 'Fembed' : 'Stream';
            
            videoSources.push({
              url: url,
              quality: 'Stream',
              type: 'embed',
              source: hostName + ' (JS)'
            });
          });
        }
      });
      
      // Remove duplicates
      const uniqueVideos = videoSources.filter((video, index, self) => 
        index === self.findIndex(v => v.url === video.url)
      );
      
      return uniqueVideos;
    });
    
    console.log(`🎥 Browser extraction found ${videos.length} video sources`);
    return videos;
    
  } catch (error) {
    console.error(`Browser extraction failed for ${episodeUrl}:`, error.message);
    return [];
  } finally {
    if (browser) {
      try {
        await browser.close();
      } catch (closeError) {
        console.error('Error closing browser:', closeError.message);
      }
    }
  }
};
// Enhanced utility function to extract video URLs from episode pages (improved version)
const extractVideoUrls = async (episodeUrl, retries = 3) => {
  // First validate the URL to prevent megate.php bug
  if (!isValidAnimeHeavenUrl(episodeUrl)) {
    logger.error(`Invalid URL rejected: ${episodeUrl}`);
    return [];
  }
  
  // Try browser-based extraction first for JavaScript-heavy content
  try {
    const browserVideos = await extractVideoUrlsWithBrowser(episodeUrl);
    if (browserVideos && browserVideos.length > 0) {
      logger.success(`Browser extraction successful: ${browserVideos.length} videos found`);
      return browserVideos;
    }
  } catch (browserError) {
    logger.warn(`Browser extraction failed, falling back to HTTP: ${browserError.message}`);
  }
  
  // Fallback to traditional HTTP scraping
  for (let attempt = 1; attempt <= retries; attempt++) {
    try {
      logger.info(`HTTP extraction attempt ${attempt}/${retries} for: ${episodeUrl}`);
      
      const response = await scrapingSession.getWithRetry(episodeUrl, 1, {
        validateStatus: function (status) {
          return status >= 200 && status < 400;
        }
      });

      logger.info(`Page loaded (${response.status}), content size: ${response.data.length} chars`);

      const $ = cheerio.load(response.data);
      const videos = [];

      // AnimeHeaven specific video extraction patterns
      
      // Method 1: Look for direct MP4 links
      $('a[href*=".mp4"], a[download*=".mp4"]').each((index, element) => {
        const $link = $(element);
        const href = $link.attr('href') || $link.attr('download');
        const text = $link.text().trim();
        
        if (href && href.includes('.mp4')) {
          const fullUrl = constructValidUrl(href);
          
          if (fullUrl && isValidAnimeHeavenUrl(fullUrl)) {
            const quality = text.includes('1080') ? '1080p' : 
                           text.includes('720') ? '720p' : 
                           text.includes('480') ? '480p' : 'Standard';
            
            videos.push({
              url: fullUrl,
              quality: quality,
              type: 'mp4',
              source: 'AnimeHeaven Direct'
            });
          }
        }
      });

      // Method 2: Look for video hosting links (common patterns)
      $('a[href*="streamtape"], a[href*="doodstream"], a[href*="mixdrop"], a[href*="upstream"], a[href*="fembed"]').each((index, element) => {
        const $link = $(element);
        const href = $link.attr('href');
        
        if (href) {
          const hostName = href.includes('streamtape') ? 'StreamTape' :
                          href.includes('doodstream') ? 'DoodStream' :
                          href.includes('mixdrop') ? 'MixDrop' :
                          href.includes('upstream') ? 'UpStream' :
                          href.includes('fembed') ? 'Fembed' : 'External';
          
          videos.push({
            url: href,
            quality: 'Stream',
            type: 'embed',
            source: hostName
          });
        }
      });

      // Method 3: Look for embedded players in iframes
      $('iframe').each((index, element) => {
        const $iframe = $(element);
        const src = $iframe.attr('src');
        const dataSrc = $iframe.attr('data-src');
        const actualSrc = src || dataSrc;
        
        if (actualSrc && (actualSrc.includes('embed') || actualSrc.includes('player'))) {
          const fullUrl = actualSrc.startsWith('http') ? actualSrc : constructValidUrl(actualSrc);
          
          const source = fullUrl.includes('streamtape') ? 'StreamTape' :
                        fullUrl.includes('doodstream') ? 'DoodStream' :
                        fullUrl.includes('mixdrop') ? 'MixDrop' : 'Embedded Player';
          
          videos.push({
            url: fullUrl,
            quality: 'Stream',
            type: 'embed',
            source: source
          });
        }
      });

      // Method 4: Look for HTML5 video elements
      $('video').each((index, element) => {
        const $video = $(element);
        const src = $video.attr('src');
        const $source = $video.find('source');
        
        if (src) {
          const fullUrl = constructValidUrl(src);
          if (fullUrl) {
            videos.push({
              url: fullUrl,
              quality: 'HD',
              type: 'video',
              source: 'HTML5 Player'
            });
          }
        }
        
        $source.each((i, sourceEl) => {
          const sourceSrc = $(sourceEl).attr('src');
          if (sourceSrc) {
            const fullUrl = constructValidUrl(sourceSrc);
            if (fullUrl) {
              videos.push({
                url: fullUrl,
                quality: 'HD',
                type: 'video',
                source: 'HTML5 Source'
              });
            }
          }
        });
      });

      // Method 5: Look for JavaScript-embedded video URLs in script tags
      $('script').each((index, element) => {
        const scriptContent = $(element).html();
        if (scriptContent) {
          // Look for video URLs in JavaScript
          const mp4Matches = scriptContent.match(/https?:\/\/[^"'\s]+\.mp4/g);
          if (mp4Matches) {
            mp4Matches.forEach(url => {
              videos.push({
                url: url,
                quality: 'Standard',
                type: 'mp4',
                source: 'JavaScript'
              });
            });
          }
          
          // Look for streaming service URLs
          const streamMatches = scriptContent.match(/https?:\/\/[^"'\s]+(streamtape|doodstream|mixdrop|upstream|fembed)[^"'\s]*/g);
          if (streamMatches) {
            streamMatches.forEach(url => {
              const hostName = url.includes('streamtape') ? 'StreamTape' :
                              url.includes('doodstream') ? 'DoodStream' :
                              url.includes('mixdrop') ? 'MixDrop' :
                              url.includes('upstream') ? 'UpStream' :
                              url.includes('fembed') ? 'Fembed' : 'Stream';
              
              videos.push({
                url: url,
                quality: 'Stream',
                type: 'embed',
                source: hostName + ' (JS)'
              });
            });
          }
        }
      });

      // Method 6: Look for AnimeHeaven-specific patterns with improved URL construction
      $('a[href*="gate.php"], a[href*="watch"], a[href*="play"]').each((index, element) => {
        const $link = $(element);
        const href = $link.attr('href');
        const text = $link.text().trim().toLowerCase();
        
        if (href && (text.includes('watch') || text.includes('play') || text.includes('stream') || href.includes('gate.php'))) {
          const fullUrl = constructValidUrl(href);
          
          // Skip if it's the same URL we're already processing or invalid
          if (fullUrl && fullUrl !== episodeUrl && isValidAnimeHeavenUrl(fullUrl)) {
            videos.push({
              url: fullUrl,
              quality: 'Stream',
              type: 'page',
              source: 'AnimeHeaven Player'
            });
          }
        }
      });

      // Remove duplicates and invalid URLs
      const validVideos = videos.filter(video => {
        if (!video.url) return false;
        if (video.url.includes('megate.php')) {
          logger.warn(`Filtered out malformed URL: ${video.url}`);
          return false;
        }
        return true;
      });

      const uniqueVideos = validVideos.filter((video, index, self) => 
        index === self.findIndex(v => v.url === video.url)
      );

      logger.success(`HTTP extraction found ${uniqueVideos.length} unique video sources`);
      
      if (uniqueVideos.length > 0) {
        return uniqueVideos;
      }

      // If no videos found, log debugging info
      if (uniqueVideos.length === 0 && attempt === 1) {
        logger.debug('Debug info - Page structure', {
          links: $('a').length,
          iframes: $('iframe').length,
          videos: $('video').length,
          scripts: $('script').length
        });
        
        // Log sample links
        $('a').slice(0, 5).each((i, el) => {
          const href = $(el).attr('href');
          const text = $(el).text().trim();
          logger.debug(`Sample ${i + 1}: ${href} - "${text}"`);
        });
      }

      return uniqueVideos;

    } catch (error) {
      logger.error(`HTTP attempt ${attempt} failed for ${episodeUrl}`, error);
      
      if (attempt === retries) {
        logger.error(`All HTTP attempts failed for ${episodeUrl}`);
        return [];
      }
      
      // Exponential backoff with jitter
      const delay = 1000 * Math.pow(2, attempt - 1) + Math.random() * 1000;
      await new Promise(resolve => setTimeout(resolve, delay));
    }
  }
  return [];
};

// Session management for human-like behavior (following scraper.md best practices)
class ScrapingSession {
  constructor() {
    this.session = axios.create({
      timeout: 20000,
      maxRedirects: 10,
      withCredentials: true,
      headers: getBrowserHeaders()
    });
    
    // Add response interceptor for debugging
    this.session.interceptors.response.use(
      response => {
        console.log(`✅ ${response.config.method?.toUpperCase()} ${response.config.url} -> ${response.status}`);
        return response;
      },
      error => {
        console.error(`❌ ${error.config?.method?.toUpperCase()} ${error.config?.url} -> ${error.response?.status || error.code}`);
        return Promise.reject(error);
      }
    );
  }
  
  async get(url, options = {}) {
    // Apply rate limiting
    await rateLimiter.waitIfNeeded();
    
    // Add random delay to appear more human-like
    const delay = 500 + Math.random() * 1500;
    await new Promise(resolve => setTimeout(resolve, delay));
    
    return this.session.get(url, {
      ...options,
      headers: {
        ...getBrowserHeaders(),
        ...options.headers
      }
    });
  }
  
  async getWithRetry(url, retries = 3, options = {}) {
    for (let attempt = 1; attempt <= retries; attempt++) {
      try {
        console.log(`🔄 Attempt ${attempt}/${retries} for: ${url}`);
        return await this.get(url, options);
      } catch (error) {
        console.error(`❌ Attempt ${attempt} failed:`, error.message);
        
        if (attempt === retries) {
          throw error;
        }
        
        // Exponential backoff with jitter
        const backoffDelay = (1000 * Math.pow(2, attempt - 1)) + (Math.random() * 1000);
        console.log(`⏳ Waiting ${Math.round(backoffDelay)}ms before retry...`);
        await new Promise(resolve => setTimeout(resolve, backoffDelay));
      }
    }
  }
}

// Create a shared session instance
const scrapingSession = new ScrapingSession();

// Hash decoding for AnimeHeaven episode system
const decodeEpisodeHash = async (episodeHash, retries = 3) => {
  for (let attempt = 1; attempt <= retries; attempt++) {
    try {
      logger.info(`🔑 Decoding episode hash: ${episodeHash} (attempt ${attempt}/${retries})`);
      
      // Step 1: Set the cookie (simulating the gate() JavaScript function)
      const headers = {
        ...getBrowserHeaders(),
        'Cookie': `key=${episodeHash}`,
        'Referer': 'https://animeheaven.me/'
      };
      
      // Step 2: Access gate.php with the cookie to get the video page
      const gateResponse = await scrapingSession.session.get('https://animeheaven.me/gate.php', {
        headers,
        timeout: 15000,
        validateStatus: function (status) {
          return status >= 200 && status < 400;
        }
      });
      
      if (gateResponse.status === 200) {
        logger.success(`Gate.php responded with ${gateResponse.data.length} bytes`);
        
        const $ = cheerio.load(gateResponse.data);
        const videos = [];
        
        // Extract direct MP4 video URLs
        const videoElements = $('video, source');
        videoElements.each((i, elem) => {
          const src = $(elem).attr('src');
          if (src && (src.includes('.mp4') || src.includes('video'))) {
            videos.push({
              type: 'mp4',
              url: src.startsWith('http') ? src : `https://animeheaven.me${src}`,
              quality: 'Direct',
              source: 'AnimeHeaven'
            });
          }
        });
        
        // Look for iframe embeds
        $('iframe').each((i, elem) => {
          const src = $(elem).attr('src');
          if (src) {
            videos.push({
              type: 'embed',
              url: src.startsWith('http') ? src : `https://animeheaven.me${src}`,
              quality: 'Embed',
              source: 'External'
            });
          }
        });
        
        // Extract video URLs from JavaScript redirects or location.href
        const pageContent = gateResponse.data;
        const redirectMatches = pageContent.match(/(?:location\.href|window\.location)\s*=\s*['"]([^'"]+)['"]/g);
        if (redirectMatches) {
          redirectMatches.forEach(match => {
            const url = match.match(/['"]([^'"]+)['"]/)?.[1];
            if (url && !url.includes('gate.php')) {
              videos.push({
                type: 'redirect',
                url: url.startsWith('http') ? url : `https://animeheaven.me${url}`,
                quality: 'Redirect',
                source: 'AnimeHeaven'
              });
            }
          });
        }
        
        // Look for video URLs in the page content using regex patterns
        const videoPatterns = [
          /https?:\/\/[^\s'"]*\.mp4[^\s'"]*/g,
          /https?:\/\/[^\s'"]*video[^\s'"]*/g,
          /https?:\/\/[^\s'"]*stream[^\s'"]*/g,
          /https?:\/\/f\d+\.animeheaven\.me\/[^\s'"]*/g
        ];
        
        videoPatterns.forEach((pattern, i) => {
          const matches = pageContent.match(pattern);
          if (matches) {
            matches.forEach(url => {
              // Skip if already found
              if (!videos.find(v => v.url === url)) {
                videos.push({
                  type: i === 0 ? 'mp4' : 'stream',
                  url: url,
                  quality: 'Auto-detected',
                  source: 'AnimeHeaven'
                });
              }
            });
          }
        });
        
        // Remove duplicates and invalid URLs
        const uniqueVideos = videos.filter((video, index, self) => 
          index === self.findIndex(v => v.url === video.url) &&
          video.url.length > 10 &&
          !video.url.includes('gate.php')
        );
        
        logger.success(`Decoded hash ${episodeHash}: found ${uniqueVideos.length} video sources`);
        return uniqueVideos;
        
      } else {
        logger.warn(`Gate.php returned status ${gateResponse.status}`);
      }
      
    } catch (error) {
      logger.error(`Hash decode attempt ${attempt} failed for ${episodeHash}`, error.message);
      
      if (attempt === retries) {
        logger.error(`All hash decode attempts failed for ${episodeHash}`);
        return [];
      }
      
      // Wait before retry
      const delay = 1000 * attempt + Math.random() * 1000;
      await new Promise(resolve => setTimeout(resolve, delay));
    }
  }
  
  return [];
};

// Rate limiting to avoid being blocked (following scraper.md best practices)
class RateLimiter {
  constructor(requestsPerMinute = 30) {
    this.requests = [];
    this.limit = requestsPerMinute;
  }
  
  async waitIfNeeded() {
    const now = Date.now();
    const minute = 60 * 1000;
    
    // Remove requests older than a minute
    this.requests = this.requests.filter(time => now - time < minute);
    
    if (this.requests.length >= this.limit) {
      const oldestRequest = Math.min(...this.requests);
      const waitTime = minute - (now - oldestRequest) + 100; // Add small buffer
      
      if (waitTime > 0) {
        console.log(`🚦 Rate limit hit, waiting ${Math.round(waitTime)}ms...`);
        await new Promise(resolve => setTimeout(resolve, waitTime));
      }
    }
    
    this.requests.push(now);
  }
}

const rateLimiter = new RateLimiter(20); // 20 requests per minute

// Enhanced logging system
const logger = {
  info: (msg, data = null) => {
    console.log(`ℹ️ ${new Date().toISOString()} - ${msg}`);
    if (data) console.log('   Data:', data);
  },
  
  success: (msg, data = null) => {
    console.log(`✅ ${new Date().toISOString()} - ${msg}`);
    if (data) console.log('   Data:', data);
  },
  
  warn: (msg, data = null) => {
    console.warn(`⚠️ ${new Date().toISOString()} - ${msg}`);
    if (data) console.warn('   Data:', data);
  },
  
  error: (msg, error = null) => {
    console.error(`❌ ${new Date().toISOString()} - ${msg}`);
    if (error) {
      console.error('   Error:', error.message);
      if (error.response) {
        console.error('   Status:', error.response.status);
        console.error('   Headers:', error.response.headers);
      }
    }
  },
  
  debug: (msg, data = null) => {
    if (process.env.DEBUG === 'true') {
      console.log(`🐛 ${new Date().toISOString()} - ${msg}`);
      if (data) console.log('   Debug Data:', data);
    }
  }
};
const parseAnimeData = ($, pageType) => {
  const animeList = [];
  
  // Look for anime links in the page
  $('a[href*="anime.php"]').each((index, element) => {
    const $element = $(element);
    const href = $element.attr('href');
    
    if (href && href.includes('anime.php')) {
      const title = $element.text().trim();
      const fullUrl = href.startsWith('http') ? href : `https://animeheaven.me${href}`;
      
      // Extract anime ID from URL
      const animeIdMatch = href.match(/anime\.php\?(.+)/);
      const animeId = animeIdMatch ? animeIdMatch[1] : null;
      
      // Look for episode links near this anime
      const $parent = $element.closest('tr, div, li, p');
      const episodeLinks = [];
      
      // Find episode links in the same container
      $parent.find('a[href*="gate.php"], a[href*="episode"], a[href*="watch"]').each((i, ep) => {
        const $ep = $(ep);
        const epHref = $ep.attr('href');
        const epText = $ep.text().trim();
        
        if (epHref) {
          // Fix URL construction - handle relative URLs properly
          let episodeUrl;
          if (epHref.startsWith('http://') || epHref.startsWith('https://')) {
            episodeUrl = epHref;
          } else if (epHref.startsWith('/')) {
            episodeUrl = `https://animeheaven.me${epHref}`;
          } else {
            // For relative URLs like "gate.php?id=xyz"
            episodeUrl = `https://animeheaven.me/${epHref}`;
          }
          
          const episodeMatch = epText.match(/Episode (\d+)/i);
          const episodeNumber = episodeMatch ? parseInt(episodeMatch[1]) : null;
          
          // Only add if URL looks valid
          if (episodeUrl.includes('animeheaven.me') && 
              (episodeUrl.includes('gate.php') || episodeUrl.includes('episode') || episodeUrl.includes('watch'))) {
            episodeLinks.push({
              url: episodeUrl,
              episode: episodeNumber,
              title: epText
            });
          }
        }
      });

      // Get additional info from parent elements
      const parentText = $parent.text().trim();
      const timeAgo = parentText.match(/(\d+\s+(h|d|w|m)\s+ago)/i);
      const status = parentText.toLowerCase().includes('finished') ? 'Finished' : 
                   parentText.toLowerCase().includes('airing') ? 'Airing' : 'Unknown';
      
      // Look for episode count
      const episodeCountMatch = parentText.match(/(\d+)\s*$/);
      const totalEpisodes = episodeCountMatch ? parseInt(episodeCountMatch[1]) : null;
      
      if (title && title.length > 2 && !title.match(/^\d+$/)) { // Filter out pure numbers
        animeList.push({
          title: title,
          animeId: animeId,
          url: fullUrl,
          episodeLinks: episodeLinks,
          latestEpisode: episodeLinks.length > 0 ? Math.max(...episodeLinks.map(ep => ep.episode || 0)) : null,
          totalEpisodes: totalEpisodes,
          status: status,
          timeAgo: timeAgo ? timeAgo[1] : null,
          category: pageType
        });
      }
    }
  });

  // Remove duplicates based on animeId
  const uniqueAnime = animeList.reduce((acc, current) => {
    const existing = acc.find(item => item.animeId === current.animeId);
    if (!existing) {
      acc.push(current);
    } else if (current.episodeLinks.length > existing.episodeLinks.length) {
      // Keep the one with more episode information
      const index = acc.indexOf(existing);
      acc[index] = current;
    }
    return acc;
  }, []);

  return uniqueAnime;
};

// Enhanced scraping function with retry logic
const scrapeAnimeHeaven = async (url, pageType, retries = 3) => {
  for (let attempt = 1; attempt <= retries; attempt++) {
    try {
      console.log(`Attempting to scrape ${url} (attempt ${attempt}/${retries})`);
      
      const response = await scrapingSession.getWithRetry(url, 3, {
        validateStatus: function (status) {
          return status >= 200 && status < 300;
        }
      });

      const $ = cheerio.load(response.data);
      
      // Parse the anime data
      const animeData = parseAnimeData($, pageType);
      
      // Get page title
      const pageTitle = $('title').text().trim() || `AnimeHeaven - ${pageType}`;
      
      // Get any featured/banner anime
      const featuredAnime = [];
      $('img[src*="banner"], a[href*="anime.php"] img').each((index, element) => {
        const $img = $(element);
        const $link = $img.closest('a[href*="anime.php"]');
        if ($link.length) {
          const title = $img.attr('alt') || $link.attr('title') || $link.text().trim();
          const href = $link.attr('href');
          if (title && href) {
            featuredAnime.push({
              title: title,
              url: href.startsWith('http') ? href : `https://animeheaven.me${href}`,
              imageUrl: $img.attr('src'),
              featured: true
            });
          }
        }
      });

      return {
        success: true,
        url: url,
        pageType: pageType,
        pageTitle: pageTitle,
        scrapedAt: new Date().toISOString(),
        totalAnime: animeData.length,
        animeList: animeData,
        featuredAnime: featuredAnime,
        metadata: {
          attempt: attempt,
          responseTime: `${Date.now()}ms`
        }
      };

    } catch (error) {
      console.error(`Attempt ${attempt} failed for ${url}:`, error.message);
      
      if (attempt === retries) {
        return {
          success: false,
          url: url,
          pageType: pageType,
          error: error.message,
          scrapedAt: new Date().toISOString(),
          totalAnime: 0,
          animeList: [],
          featuredAnime: []
        };
      }
      
      // Wait before retry
      await new Promise(resolve => setTimeout(resolve, 1000 * attempt));
    }
  }
};

// Routes for different AnimeHeaven pages
const routes = [
  { path: '/api/home', url: 'https://animeheaven.me/', type: 'home' },
  { path: '/api/new', url: 'https://animeheaven.me/new.php', type: 'new' },
  { path: '/api/popular', url: 'https://animeheaven.me/popular.php', type: 'popular' },
  { path: '/api/2025winter', url: 'https://animeheaven.me/2025winter.php', type: 'seasonal' },
  { path: '/api/2024fall', url: 'https://animeheaven.me/2024fall.php', type: 'seasonal' },
  { path: '/api/2024summer', url: 'https://animeheaven.me/2024summer.php', type: 'seasonal' },
  { path: '/api/2024spring', url: 'https://animeheaven.me/2024spring.php', type: 'seasonal' }
];

// Create routes dynamically
routes.forEach(route => {
  app.get(route.path, async (req, res) => {
    try {
      const result = await scrapeAnimeHeaven(route.url, route.type);
      res.json(result);
    } catch (error) {
      console.error(`Error in ${route.path}:`, error);
      res.status(500).json({
        success: false,
        error: 'Internal server error',
        message: error.message,
        path: route.path
      });
    }
  });
});

// Generic scrape endpoint (as per your original guide)
app.get('/api/scrape', async (req, res) => {
  const { url, type } = req.query;

  if (!url) {
    return res.status(400).json({ 
      success: false, 
      error: 'URL parameter is required',
      usage: 'Use ?url=https://animeheaven.me/page.php&type=pageType'
    });
  }

  // Validate that it's an animeheaven URL for security
  if (!url.includes('animeheaven.me')) {
    return res.status(400).json({
      success: false,
      error: 'Only animeheaven.me URLs are allowed'
    });
  }

  try {
    const pageType = type || 'generic';
    const result = await scrapeAnimeHeaven(url, pageType);
    res.json(result);
  } catch (error) {
    console.error(`Error scraping ${url}:`, error);
    res.status(500).json({
      success: false,
      error: 'Failed to scrape the website',
      message: error.message,
      url: url
    });
  }
});

// Get video URLs for a specific episode
app.get('/api/video', async (req, res) => {
  const { url, animeId, episode, hash } = req.query;

  if (!url && !animeId && !hash) {
    return res.status(400).json({ 
      success: false, 
      error: 'Either URL, animeId, or hash parameter is required',
      usage: 'Use ?url=https://animeheaven.me/gate.php or ?animeId=abc123&episode=1 or ?hash=episodeHash'
    });
  }

  try {
    let episodeUrl = url;
    let episodeHash = hash;
    
    // If hash is provided directly, use it
    if (episodeHash) {
      logger.info(`Using provided hash: ${episodeHash}`);
      const videos = await decodeEpisodeHash(episodeHash);
      
      return res.json({
        success: true,
        method: 'hash_decode',
        hash: episodeHash,
        scrapedAt: new Date().toISOString(),
        totalVideos: videos.length,
        videos: videos
      });
    }
    
    // If animeId and episode provided, find the episode hash
    if (animeId && episode) {
      logger.info(`Finding episode ${episode} for anime ${animeId}...`);
      
      const animePageUrl = `https://animeheaven.me/anime.php?${animeId}`;
      const animeResponse = await scrapingSession.getWithRetry(animePageUrl, 3);
      
      const $ = cheerio.load(animeResponse.data);
      
      // Look for hash-based episodes first
      const gateLinks = $('a[href="gate.php"][onclick]');
      let foundEpisode = null;
      
      gateLinks.each((i, element) => {
        const $ep = $(element);
        const onclickAttr = $ep.attr('onclick');
        const episodeText = $ep.find('.watch2').text().trim();
        const episodeNumber = parseInt(episodeText);
        
        if (episodeNumber === parseInt(episode)) {
          const hashMatch = onclickAttr.match(/gate\(['"]([^'"]+)['"]\)/);
          if (hashMatch) {
            foundEpisode = {
              hash: hashMatch[1],
              number: episodeNumber
            };
            logger.success(`Found episode ${episode} with hash: ${hashMatch[1]}`);
          }
        }
      });
      
      if (foundEpisode) {
        const videos = await decodeEpisodeHash(foundEpisode.hash);
        
        return res.json({
          success: true,
          method: 'hash_decode',
          animeId: animeId,
          episode: episode,
          hash: foundEpisode.hash,
          scrapedAt: new Date().toISOString(),
          totalVideos: videos.length,
          videos: videos
        });
      }
      
      // Fallback to traditional episode link search
      logger.warn(`No hash found for episode ${episode}, trying traditional method...`);
      
      $('a[href*="gate.php"], a[href*="episode"], a[href*="watch"]').each((i, element) => {
        const $ep = $(element);
        const epHref = $ep.attr('href');
        const epText = $ep.text().trim();
        
        if (epHref) {
          const episodeMatch = epText.match(/Episode (\d+)/i);
          const episodeNumber = episodeMatch ? parseInt(episodeMatch[1]) : null;
          
          if (episodeNumber === parseInt(episode)) {
            episodeUrl = epHref.startsWith('http') ? epHref : `https://animeheaven.me${epHref}`;
          }
        }
      });
      
      if (!episodeUrl) {
        return res.status(404).json({
          success: false,
          error: `Episode ${episode} not found for anime ${animeId}`,
          suggestion: 'Try using the hash parameter directly if you have it'
        });
      }
    }

    // Validate that it's an animeheaven URL for security
    if (episodeUrl && !episodeUrl.includes('animeheaven.me')) {
      return res.status(400).json({
        success: false,
        error: 'Only animeheaven.me URLs are allowed'
      });
    }

    logger.info(`Extracting video from URL: ${episodeUrl}`);
    const videos = await extractVideoUrls(episodeUrl);

    res.json({
      success: true,
      method: 'traditional',
      episodeUrl: episodeUrl,
      scrapedAt: new Date().toISOString(),
      totalVideos: videos.length,
      videos: videos
    });

  } catch (error) {
    logger.error(`Error extracting video`, error);
    res.status(500).json({
      success: false,
      error: 'Failed to extract video URLs',
      message: error.message,
      episodeUrl: episodeUrl || 'N/A',
      hash: episodeHash || 'N/A'
    });
  }
});

// Enhanced endpoint to get anime details with episode videos
app.get('/api/anime/:animeId', async (req, res) => {
  const { animeId } = req.params;
  const { includeVideos = false } = req.query;

  try {
    const animeUrl = `https://animeheaven.me/anime.php?${animeId}`;
    console.log(`Scraping anime details: ${animeUrl}`);
    
    // Enhanced headers following scraper.md guidelines
    const headers = {
      'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36',
      'Accept': 'text/html,application/xhtml+xml,application/xml;q=0.9,image/webp,image/apng,*/*;q=0.8',
      'Accept-Language': 'en-US,en;q=0.9',
      'Accept-Encoding': 'gzip, deflate, br',
      'Referer': 'https://animeheaven.me/',
      'Connection': 'keep-alive',
      'Upgrade-Insecure-Requests': '1',
      'Sec-Fetch-Dest': 'document',
      'Sec-Fetch-Mode': 'navigate',
      'Sec-Fetch-Site': 'same-origin',
      'Cache-Control': 'max-age=0'
    };
    
    const response = await scrapingSession.getWithRetry(animeUrl, 3, {
      validateStatus: function (status) {
        return status >= 200 && status < 400; // Accept redirects
      }
    });

    logger.success(`Response status: ${response.status}`);
    logger.info(`Content length: ${response.data.length}`);

    const $ = cheerio.load(response.data);
    
    // Debug: Log page structure
    logger.debug(`Page has ${$('*').length} elements`);
    logger.debug(`Found ${$('a').length} links`);
    logger.debug(`Found ${$('h1, h2, h3').length} headings`);
    
    // Enhanced anime information extraction with multiple selectors
    let title = '';
    
    // Try multiple selectors for title
    const titleSelectors = [
      'h1',
      '.anime-title',
      '.title',
      'h2',
      'h3',
      '[class*="title"]',
      '[id*="title"]'
    ];
    
    for (const selector of titleSelectors) {
      const foundTitle = $(selector).first().text().trim();
      if (foundTitle && foundTitle.length > 2) {
        title = foundTitle;
        console.log(`Found title with selector '${selector}': ${title}`);
        break;
      }
    }
    
    // Fallback to page title
    if (!title) {
      title = $('title').text().replace(' | AnimeHeaven.Me', '').replace(' - AnimeHeaven.Me', '').trim();
      console.log(`Using page title: ${title}`);
    }
    
    // Enhanced description extraction
    let description = '';
    const descriptionSelectors = [
      '.infodes_c',                    // NEW: Found in actual AnimeHeaven pages
      '[class*="infodes"]',           // NEW: More flexible version
      '.description',
      '.synopsis',
      '.summary',
      '.plot',
      '[class*="description"]',
      '[class*="synopsis"]',
      'p:contains("Synopsis")',
      'p:contains("Plot")',
      'p:contains("Story")'
    ];
    
    for (const selector of descriptionSelectors) {
      const foundDesc = $(selector).first().text().trim();
      if (foundDesc && foundDesc.length > 20) {
        description = foundDesc;
        console.log(`Found description with selector '${selector}': ${description.substring(0, 100)}...`);
        break;
      }
    }
    
    // If no specific description found, try first substantial paragraph
    if (!description) {
      $('p').each((i, el) => {
        const text = $(el).text().trim();
        if (text.length > 50 && !description) {
          description = text;
          console.log(`Using paragraph as description: ${description.substring(0, 100)}...`);
        }
      });
    }
    
    // Enhanced poster/image extraction
    let poster = null;
    const imageSelectors = [
      'img[src*="image.php"]',
      'img[src*="poster"]',
      'img[src*="cover"]',
      '.poster img',
      '.anime-image img',
      '.cover img',
      'img[alt*="poster"]',
      'img[alt*="cover"]'
    ];
    
    for (const selector of imageSelectors) {
      const foundImg = $(selector).first().attr('src');
      if (foundImg) {
        poster = foundImg.startsWith('http') ? foundImg : `https://animeheaven.me${foundImg}`;
        console.log(`Found poster with selector '${selector}': ${poster}`);
        break;
      }
    }
    
    // Enhanced episode links extraction with hash-based system support
    const episodes = [];
    logger.info('🔍 Searching for episode links with hash system...');
    
    // AnimeHeaven uses gate.php with hash-based episode system
    // Look for links with onclick="gate('hash')" pattern
    const gateLinks = $('a[href="gate.php"][onclick]');
    logger.info(`Found ${gateLinks.length} gate.php links with onclick handlers`);
    
    gateLinks.each((i, element) => {
      const $ep = $(element);
      const onclickAttr = $ep.attr('onclick');
      const idAttr = $ep.attr('id');
      
      // Extract hash from onclick="gate('hash')" or onclick="gate(\"hash\")"
      const hashMatch = onclickAttr.match(/gate\(['"]([^'"]+)['"]\)/);
      if (!hashMatch) {
        logger.debug(`No hash found in onclick: ${onclickAttr}`);
        return;
      }
      
      const episodeHash = hashMatch[1];
      
      // Extract episode information from the link structure
      const episodeText = $ep.find('.watch2').text().trim(); // Episode number
      const timeAgo = $ep.find('.watch1').last().text().trim(); // Time ago
      const episodeNumber = parseInt(episodeText) || (i + 1);
      
      // Create episode URL using the hash
      const episodeUrl = `https://animeheaven.me/gate.php`;
      
      const episode = {
        episode: episodeNumber,
        title: `Episode ${episodeNumber}`,
        url: episodeUrl,
        hash: episodeHash,
        timeAgo: timeAgo || 'Unknown',
        id: idAttr
      };
      
      episodes.push(episode);
      logger.success(`Added Episode ${episodeNumber} with hash: ${episodeHash}`);
    });
    
    // Sort episodes by number (descending order as they appear on the page)
    episodes.sort((a, b) => b.episode - a.episode);
    
    // If no hash-based episodes found, fall back to traditional method
    if (episodes.length === 0) {
      logger.warn('No hash-based episodes found, trying traditional episode detection...');
      
      // Legacy episode detection for older or different anime pages
      const episodeStrategies = [
        {
          name: 'Direct episode links with gate.php',
          selector: 'a[href*="gate.php"]',
          requiresEpisodeText: true
        },
        {
          name: 'Links containing "Episode" text',
          selector: 'a:contains("Episode"), a:contains("Ep")',
          requiresEpisodeText: true
        },
        {
          name: 'Table-based episode links',
          selector: 'table a, tr a, td a',
          requiresEpisodeText: true
        }
      ];
      
      for (const strategy of episodeStrategies) {
        if (episodes.length > 0) break;
        
        logger.info(`🎯 Trying strategy: ${strategy.name}`);
        const potentialLinks = $(strategy.selector);
        
        potentialLinks.each((i, element) => {
          const $ep = $(element);
          const epHref = $ep.attr('href');
          const epText = $ep.text().trim();
          
          if (!epHref || !epText) return;
          
          // Check if this looks like an episode link
          const looksLikeEpisode = /episode|ep\s*\d+/i.test(epText) || /\d+.*ago/i.test(epText);
          if (!looksLikeEpisode) return;
          
          // Extract episode number
          let episodeNumber = null;
          const episodeMatch = epText.match(/Episode\s*(\d+)|Ep\s*(\d+)|(\d+)/i);
          if (episodeMatch) {
            episodeNumber = parseInt(episodeMatch[1] || episodeMatch[2] || episodeMatch[3]);
          } else {
            episodeNumber = episodes.length + 1;
          }
          
          const episodeUrl = constructValidUrl(epHref);
          
          if (episodeUrl && isValidAnimeHeavenUrl(episodeUrl)) {
            episodes.push({
              episode: episodeNumber,
              title: epText,
              url: episodeUrl
            });
            logger.success(`Legacy method: Added Episode ${episodeNumber}`);
          }
        });
      }
    }
    
    logger.success(`📈 Total episodes found: ${episodes.length}`);
          /Ep\s*(\d+)/i,
    
    // Sort episodes by number (ascending order - Episode 1, 2, 3...)
    episodes.sort((a, b) => a.episode - b.episode);

    const animeData = {
      success: true,
      animeId: animeId,
      title: title || 'Unknown Title',
      description: description || 'No description available',
      poster: poster,
      totalEpisodes: episodes.length,
      episodes: episodes,
      scrapedAt: new Date().toISOString(),
      debug: {
        pageElements: $('*').length,
        totalLinks: $('a').length,
        titleFound: !!title,
        descriptionFound: !!description,
        posterFound: !!poster,
        episodesFound: episodes.length
      }
    };

    // Optionally include video URLs for each episode using hash decoding
    if (includeVideos === 'true' && episodes.length > 0) {
      logger.info('Including video URLs for episodes using hash decoding...');
      
      // Limit to first 3 episodes to avoid overloading
      const episodesToProcess = episodes.slice(0, 3);
      
      for (const episode of episodesToProcess) {
        try {
          logger.info(`Getting videos for episode ${episode.episode}...`);
          
          if (episode.hash) {
            // Use new hash decoding method
            const videos = await decodeEpisodeHash(episode.hash);
            episode.videos = videos;
            logger.success(`Hash decode: Found ${videos.length} videos for episode ${episode.episode}`);
          } else {
            // Fallback to traditional method for legacy episodes
            const videos = await extractVideoUrls(episode.url);
            episode.videos = videos;
            logger.info(`Legacy method: Found ${videos.length} videos for episode ${episode.episode}`);
          }
        } catch (error) {
          logger.error(`Failed to get videos for episode ${episode.episode}`, error.message);
          episode.videos = [];
        }
      }
    }

    logger.success(`Anime scraping completed successfully for: ${title}`);
    res.json(animeData);

  } catch (error) {
    console.error(`Error scraping anime ${animeId}:`, error);
    console.error('Error details:', {
      message: error.message,
      code: error.code,
      status: error.response?.status,
      statusText: error.response?.statusText
    });
    
    res.status(500).json({
      success: false,
      error: 'Failed to scrape anime details',
      message: error.message,
      animeId: animeId,
      details: {
        url: `https://animeheaven.me/anime.php?${animeId}`,
        errorType: error.code || error.name || 'Unknown',
        timestamp: new Date().toISOString()
      }
    });
  }
});

// Get all anime data at once
app.get('/api/all', async (req, res) => {
  try {
    console.log('Scraping all AnimeHeaven pages...');
    
    const promises = routes.map(route => 
      scrapeAnimeHeaven(route.url, route.type)
        .catch(error => ({
          success: false,
          url: route.url,
          pageType: route.type,
          error: error.message
        }))
    );

    const results = await Promise.all(promises);
    
    // Combine all successful results
    const allAnime = [];
    const summary = {
      success: true,
      scrapedAt: new Date().toISOString(),
      pages: results.map(result => ({
        url: result.url,
        pageType: result.pageType,
        success: result.success,
        totalAnime: result.totalAnime || 0,
        error: result.error || null
      })),
      totalPages: results.length,
      successfulPages: results.filter(r => r.success).length,
      failedPages: results.filter(r => !r.success).length
    };

    // Combine all anime from successful scrapes
    results.forEach(result => {
      if (result.success && result.animeList) {
        allAnime.push(...result.animeList);
      }
    });

    // Remove duplicates based on animeId
    const uniqueAnime = allAnime.reduce((acc, current) => {
      const existing = acc.find(item => item.animeId === current.animeId);
      if (!existing) {
        acc.push(current);
      }
      return acc;
    }, []);

    res.json({
      ...summary,
      totalUniqueAnime: uniqueAnime.length,
      totalAnimeEntries: allAnime.length,
      animeList: uniqueAnime,
      results: results
    });

  } catch (error) {
    console.error('Error in /api/all:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to scrape all pages',
      message: error.message
    });
  }
});

// Comprehensive test endpoint to validate improvements
app.get('/api/test', async (req, res) => {
  try {
    logger.info('🧪 Starting comprehensive scraper test...');
    
    const testResults = {
      timestamp: new Date().toISOString(),
      tests: {},
      summary: {
        passed: 0,
        failed: 0,
        total: 0
      }
    };
    
    // Test 1: URL Construction Validation
    logger.info('🔗 Testing URL construction...');
    const urlTests = [
      { input: 'gate.php?id=123', expected: 'https://animeheaven.me/gate.php?id=123' },
      { input: '/gate.php?id=123', expected: 'https://animeheaven.me/gate.php?id=123' },
      { input: 'anime.php?xyz', expected: 'https://animeheaven.me/anime.php?xyz' },
      { input: 'https://animeheaven.me/gate.php?id=123', expected: 'https://animeheaven.me/gate.php?id=123' }
    ];
    
    testResults.tests.urlConstruction = {
      passed: 0,
      failed: 0,
      details: []
    };
    
    urlTests.forEach(test => {
      const result = constructValidUrl(test.input);
      const passed = result === test.expected;
      
      if (passed) {
        testResults.tests.urlConstruction.passed++;
        logger.success(`URL test passed: ${test.input} -> ${result}`);
      } else {
        testResults.tests.urlConstruction.failed++;
        logger.error(`URL test failed: ${test.input} -> ${result} (expected: ${test.expected})`);
      }
      
      testResults.tests.urlConstruction.details.push({
        input: test.input,
        expected: test.expected,
        actual: result,
        passed: passed
      });
    });
    
    // Test 2: URL Validation
    logger.info('✅ Testing URL validation...');
    const validationTests = [
      { url: 'https://animeheaven.me/gate.php?id=123', shouldPass: true },
      { url: 'https://animeheaven.megate.php', shouldPass: false }, // This should be blocked
      { url: 'https://animeheaven.me/anime.php?xyz', shouldPass: true },
      { url: 'https://other-site.com/gate.php', shouldPass: false }
    ];
    
    testResults.tests.urlValidation = {
      passed: 0,
      failed: 0,
      details: []
    };
    
    validationTests.forEach(test => {
      const result = isValidAnimeHeavenUrl(test.url);
      const passed = result === test.shouldPass;
      
      if (passed) {
        testResults.tests.urlValidation.passed++;
        logger.success(`Validation test passed: ${test.url} -> ${result}`);
      } else {
        testResults.tests.urlValidation.failed++;
        logger.error(`Validation test failed: ${test.url} -> ${result} (expected: ${test.shouldPass})`);
      }
      
      testResults.tests.urlValidation.details.push({
        url: test.url,
        expected: test.shouldPass,
        actual: result,
        passed: passed
      });
    });
    
    // Test 3: Session Management
    logger.info('📡 Testing session management...');
    try {
      const testResponse = await scrapingSession.get('https://animeheaven.me/');
      testResults.tests.sessionManagement = {
        passed: 1,
        failed: 0,
        details: {
          status: testResponse.status,
          headers: Object.keys(testResponse.headers),
          contentLength: testResponse.data.length
        }
      };
      logger.success(`Session test passed: ${testResponse.status} status, ${testResponse.data.length} chars`);
    } catch (error) {
      testResults.tests.sessionManagement = {
        passed: 0,
        failed: 1,
        details: {
          error: error.message,
          status: error.response?.status
        }
      };
      logger.error('Session test failed', error);
    }
    
    // Test 4: Rate Limiting
    logger.info('🚦 Testing rate limiting...');
    const startTime = Date.now();
    
    try {
      // Make multiple requests to test rate limiting
      const requests = Array(5).fill().map((_, i) => 
        scrapingSession.get('https://animeheaven.me/')
          .then(() => ({ success: true, index: i }))
          .catch(error => ({ success: false, index: i, error: error.message }))
      );
      
      const results = await Promise.all(requests);
      const endTime = Date.now();
      const duration = endTime - startTime;
      
      testResults.tests.rateLimiting = {
        passed: results.filter(r => r.success).length,
        failed: results.filter(r => !r.success).length,
        details: {
          totalRequests: results.length,
          duration: `${duration}ms`,
          averageDelay: `${Math.round(duration / results.length)}ms`,
          results: results
        }
      };
      
      logger.success(`Rate limiting test completed: ${results.length} requests in ${duration}ms`);
    } catch (error) {
      testResults.tests.rateLimiting = {
        passed: 0,
        failed: 1,
        details: { error: error.message }
      };
      logger.error('Rate limiting test failed', error);
    }
    
    // Calculate summary
    Object.values(testResults.tests).forEach(test => {
      testResults.summary.passed += test.passed || 0;
      testResults.summary.failed += test.failed || 0;
    });
    testResults.summary.total = testResults.summary.passed + testResults.summary.failed;
    
    const successRate = testResults.summary.total > 0 ? 
      Math.round((testResults.summary.passed / testResults.summary.total) * 100) : 0;
    
    logger.info(`🎯 Test Summary: ${testResults.summary.passed}/${testResults.summary.total} passed (${successRate}%)`);
    
    res.json({
      success: true,
      message: 'Comprehensive scraper test completed',
      successRate: `${successRate}%`,
      ...testResults
    });
    
  } catch (error) {
    logger.error('Test endpoint failed', error);
    res.status(500).json({
      success: false,
      error: 'Test execution failed',
      message: error.message
    });
  }
});

// Search anime endpoint
app.get('/api/search', async (req, res) => {
  const { q: query } = req.query;

  if (!query) {
    return res.status(400).json({ 
      success: false, 
      error: 'Query parameter is required. Use ?q=anime_name'
    });
  }

  try {
    logger.info(`Searching for: "${query}"`);
    
    const searchUrl = `https://animeheaven.me/search.php?q=${encodeURIComponent(query)}`;
    const response = await scrapingSession.getWithRetry(searchUrl, 3);

    const $ = cheerio.load(response.data);
    const animes = [];

    // Search for anime containers in results
    $('.resultinner, .result, [class*="search"], [class*="anime"]').each((i, element) => {
      const $anime = $(element);
      
      // Look for title links
      const $titleLink = $anime.find('a[href*="anime.php"], a[href*="detail"]').first();
      
      if ($titleLink.length) {
        const title = $titleLink.text().trim() || 
                     $anime.find('h1, h2, h3, .title, [class*="title"]').first().text().trim();
        
        if (title) {
          const href = $titleLink.attr('href');
          let animeId = null;
          
          if (href) {
            // Extract anime ID from various URL formats
            const idMatch = href.match(/anime\.php\?([^&]+)/) || 
                           href.match(/detail\/([^\/\?]+)/) ||
                           href.match(/id=([^&]+)/);
            animeId = idMatch ? idMatch[1] : null;
          }
          
          // Get additional info
          const description = $anime.find('.description, .synopsis, .summary, p').first().text().trim();
          const status = $anime.find('.status, [class*="status"]').text().trim();
          const year = $anime.find('.year, [class*="year"]').text().trim();
          const genre = $anime.find('.genre, [class*="genre"]').text().trim();
          
          // Look for image
          const $img = $anime.find('img').first();
          const imageUrl = $img.length ? $img.attr('src') || $img.attr('data-src') : null;
          
          animes.push({
            title: title,
            animeId: animeId,
            href: href,
            description: description || null,
            status: status || null,
            year: year || null,
            genre: genre || null,
            imageUrl: imageUrl ? (imageUrl.startsWith('http') ? imageUrl : `https://animeheaven.me${imageUrl}`) : null
          });
        }
      }
    });

    // If no specific containers found, try a broader search
    if (animes.length === 0) {
      $('a[href*="anime.php"], a[href*="detail"]').each((i, element) => {
        const $link = $(element);
        const title = $link.text().trim();
        const href = $link.attr('href');
        
        if (title && href) {
          const idMatch = href.match(/anime\.php\?([^&]+)/) || 
                         href.match(/detail\/([^\/\?]+)/) ||
                         href.match(/id=([^&]+)/);
          const animeId = idMatch ? idMatch[1] : null;
          
          animes.push({
            title: title,
            animeId: animeId,
            href: href,
            description: null,
            status: null,
            year: null,
            genre: null,
            imageUrl: null
          });
        }
      });
    }

    logger.success(`Found ${animes.length} anime results for "${query}"`);

    res.json({
      success: true,
      query: query,
      searchUrl: searchUrl,
      totalResults: animes.length,
      scrapedAt: new Date().toISOString(),
      animes: animes
    });

  } catch (error) {
    logger.error(`Error searching for "${query}"`, error);
    res.status(500).json({
      success: false,
      error: 'Failed to search anime',
      message: error.message,
      query: query
    });
  }
});

// Simple video proxy endpoint with enhanced error handling
app.get('/proxy-video', async (req, res) => {
  const { videoUrl } = req.query;
  
  if (!videoUrl) {
    return res.status(400).json({ error: 'Video URL required' });
  }

  try {
    logger.info(`Proxying video: ${videoUrl}`);

    // Prepare headers for the video request
    const requestHeaders = {
      'Referer': new URL(videoUrl).origin,
      'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36',
      'Accept': 'video/webm,video/ogg,video/*;q=0.9,*/*;q=0.8',
      'Connection': 'keep-alive'
    };

    // Handle range requests for video seeking
    if (req.headers.range) {
      requestHeaders['Range'] = req.headers.range;
    }

    const response = await axios.get(videoUrl, {
      responseType: 'stream',
      headers: requestHeaders,
      timeout: 0, // No timeout for video streaming
      validateStatus: (status) => status < 400 || status === 206 || status === 416
    });

    // Copy headers from original response
    const responseHeaders = {
      'Content-Type': response.headers['content-type'],
      'Accept-Ranges': 'bytes',
      'Cache-Control': 'public, max-age=3600'
    };

    if (response.headers['content-length']) {
      responseHeaders['Content-Length'] = response.headers['content-length'];
    }

    if (response.headers['content-range']) {
      responseHeaders['Content-Range'] = response.headers['content-range'];
      res.status(206); // Partial Content
    }

    res.set(responseHeaders);

    // Handle stream errors and cleanup
    let streamClosed = false;

    response.data.on('error', (error) => {
      if (!streamClosed) {
        logger.error('Video stream error:', error.message);
        streamClosed = true;
        if (!res.headersSent) {
          res.status(500).end();
        }
      }
    });

    response.data.on('end', () => {
      streamClosed = true;
    });

    res.on('close', () => {
      streamClosed = true;
      if (response.data && typeof response.data.destroy === 'function') {
        response.data.destroy();
      }
    });

    // Pipe the video stream to client
    response.data.pipe(res);
    
  } catch (error) {
    logger.error('Video proxy error:', error.message);
    if (!res.headersSent) {
      res.status(500).json({ error: 'Failed to proxy video' });
    }
  }
});

// Enhanced API version with better error handling and range support
app.get('/api/proxy-video', async (req, res) => {
  const { url } = req.query;

  if (!url) {
    return res.status(400).json({ 
      success: false, 
      error: 'Video URL parameter is required. Use ?url=video_url'
    });
  }

  try {
    logger.info(`API Proxying video: ${url}`);
    
    // Prepare headers for the video request
    const requestHeaders = {
      'Referer': new URL(url).origin,
      'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36',
      'Accept': 'video/webm,video/ogg,video/*;q=0.9,*/*;q=0.8',
      'Connection': 'keep-alive'
    };

    // Handle range requests for video seeking
    if (req.headers.range) {
      requestHeaders['Range'] = req.headers.range;
      logger.info(`Range request: ${req.headers.range}`);
    }

    const response = await axios.get(url, {
      responseType: 'stream',
      headers: requestHeaders,
      timeout: 0, // No timeout for video streaming
      maxRedirects: 5,
      validateStatus: (status) => status < 400 || status === 206 || status === 416
    });

    // Set proper video headers for client
    const responseHeaders = {
      'Content-Type': response.headers['content-type'] || 'video/mp4',
      'Accept-Ranges': 'bytes',
      'Cache-Control': 'public, max-age=3600',
      'Access-Control-Allow-Origin': '*',
      'Access-Control-Allow-Methods': 'GET, HEAD, OPTIONS',
      'Access-Control-Allow-Headers': 'Range, Content-Type, Accept',
      'Access-Control-Expose-Headers': 'Content-Length, Content-Range, Accept-Ranges'
    };

    // Handle content length and range responses
    if (response.headers['content-length']) {
      responseHeaders['Content-Length'] = response.headers['content-length'];
    }
    
    if (response.headers['content-range']) {
      responseHeaders['Content-Range'] = response.headers['content-range'];
      res.status(206); // Partial Content
    }

    res.set(responseHeaders);

    // Handle stream errors and cleanup
    let streamClosed = false;

    response.data.on('error', (error) => {
      if (!streamClosed) {
        logger.error('Video stream error:', error.message);
        streamClosed = true;
        if (!res.headersSent) {
          res.status(500).end();
        }
      }
    });

    response.data.on('end', () => {
      logger.info('Video stream ended successfully');
      streamClosed = true;
    });

    res.on('close', () => {
      logger.info('Client disconnected, destroying stream');
      streamClosed = true;
      if (response.data && typeof response.data.destroy === 'function') {
        response.data.destroy();
      }
    });

    res.on('error', (error) => {
      logger.error('Response error:', error.message);
      streamClosed = true;
      if (response.data && typeof response.data.destroy === 'function') {
        response.data.destroy();
      }
    });

    // Pipe the video stream to client
    response.data.pipe(res);
    
  } catch (error) {
    logger.error('Error proxying video:', error.message);
    
    if (!res.headersSent) {
      res.status(error.response?.status || 500).json({
        success: false,
        error: 'Failed to proxy video',
        details: error.message,
        statusCode: error.response?.status
      });
    }
  }
});

// Alternative video streaming endpoint with different approach
app.get('/api/stream-video', async (req, res) => {
  const { url } = req.query;

  if (!url) {
    return res.status(400).json({ 
      success: false, 
      error: 'Video URL parameter is required'
    });
  }

  try {
    logger.info(`Alternative streaming for: ${url}`);

    // Try to get video info first without streaming
    const headResponse = await scrapingSession.axios({
      method: 'HEAD',
      url: url,
      headers: {
        'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36',
        'Referer': 'https://animeheaven.me/',
        'Accept': '*/*'
      },
      timeout: 10000
    });

    // Return video info for client to handle
    res.json({
      success: true,
      videoUrl: url,
      contentType: headResponse.headers['content-type'],
      contentLength: headResponse.headers['content-length'],
      acceptRanges: headResponse.headers['accept-ranges'],
      message: 'Video accessible - try direct playback',
      headers: Object.fromEntries(
        Object.entries(headResponse.headers).filter(([key]) => 
          ['content-type', 'content-length', 'accept-ranges', 'last-modified'].includes(key.toLowerCase())
        )
      )
    });

  } catch (error) {
    logger.error('Error checking video:', error);
    res.status(500).json({
      success: false,
      error: 'Cannot access video',
      statusCode: error.response?.status
    });
  }
});

// Debug video endpoint to understand what we're getting
app.get('/api/debug-video', async (req, res) => {
  const { url } = req.query;
  
  if (!url) {
    return res.status(400).json({ 
      success: false, 
      error: 'URL parameter is required. Use ?url=video_page_url'
    });
  }

  try {
    logger.info(`Debugging video extraction for: ${url}`);
    
    // Use our existing video extraction function
    const videos = await extractVideoUrls(url);
    
    // Get additional debug info by re-scraping the page
    const response = await scrapingSession.getWithRetry(url, 3);
    const $ = cheerio.load(response.data);
    
    // Extract all possible video-related elements
    const htmlVideos = [];
    $('video, source, iframe[src*="video"], iframe[src*="embed"], a[href*=".mp4"], a[href*=".m3u8"]').each((i, element) => {
      const $el = $(element);
      htmlVideos.push({
        tag: element.tagName,
        src: $el.attr('src'),
        href: $el.attr('href'),
        type: $el.attr('type'),
        text: $el.text().trim(),
        outerHTML: $el.toString().substring(0, 200) + '...'
      });
    });
    
    // Look for JavaScript video patterns
    const scriptContent = $('script').map((i, script) => $(script).html()).get().join('\n');
    const videoPatterns = [
      /(?:video|stream|mp4|m3u8).*?(?:http[s]?:\/\/[^\s"']+)/gi,
      /(?:src|url).*?[:=].*?["']([^"']*\.(?:mp4|m3u8|webm)[^"']*)["']/gi,
      /gate\(['"]([^'"]+)['"]\)/gi
    ];
    
    const jsVideoMatches = [];
    videoPatterns.forEach((pattern, index) => {
      const matches = [...scriptContent.matchAll(pattern)];
      matches.forEach(match => {
        jsVideoMatches.push({
          pattern: `Pattern ${index + 1}`,
          match: match[0],
          captured: match[1] || match[0]
        });
      });
    });
    
    res.json({
      success: true,
      message: 'Video debug info',
      url: url,
      scrapedAt: new Date().toISOString(),
      extractedVideos: videos,
      debug: {
        htmlVideos: htmlVideos,
        jsVideoMatches: jsVideoMatches.slice(0, 10), // Limit to first 10 matches
        totalJSMatches: jsVideoMatches.length,
        pageTitle: $('title').text(),
        hasVideoTags: $('video').length > 0,
        hasIframes: $('iframe').length > 0,
        hasGateFunction: scriptContent.includes('gate('),
        scriptContentPreview: scriptContent.substring(0, 500) + '...'
      },
      recommendations: {
        hasDirectMP4: videos.some(v => v.url && v.url.includes('.mp4')),
        hasStreaming: videos.some(v => v.url && v.url.includes('.m3u8')),
        hasVideoInHTML: htmlVideos.length > 0,
        hasJSVideoPatterns: jsVideoMatches.length > 0,
        possibleVideoUrls: videos.map(v => v.url).filter(Boolean),
        totalVideoSources: videos.length
      }
    });
    
  } catch (error) {
    logger.error('Error debugging video:', error);
    res.status(500).json({ 
      success: false,
      error: error.message,
      url: url,
      stack: process.env.NODE_ENV === 'development' ? error.stack : undefined
    });
  }
});

// Health check endpoint
app.get('/api/health', (req, res) => {
  res.json({
    status: 'healthy',
    timestamp: new Date().toISOString(),
    uptime: process.uptime(),
    availableEndpoints: [
      '/api/health',
      '/api/home',
      '/api/new',
      '/api/popular',
      '/api/2025winter',
      '/api/2024fall',
      '/api/2024summer',
      '/api/2024spring',
      '/api/scrape?url=URL&type=TYPE',
      '/api/all',
      '/api/video?url=EPISODE_URL',
      '/api/anime/:animeId?includeVideos=true'
    ]
  });
});

// Root endpoint with API documentation
app.get('/', (req, res) => {
  res.json({
    name: 'AnimeHeaven Scraper API',
    version: '2.0.0',
    description: 'Real-time scraper for AnimeHeaven.me with video streaming support',
    endpoints: {
      '/api/health': 'Health check and available endpoints',
      '/api/home': 'Scrape AnimeHeaven homepage',
      '/api/new': 'Scrape new episodes page',
      '/api/popular': 'Scrape popular anime page',
      '/api/2025winter': 'Scrape 2025 winter season',
      '/api/2024fall': 'Scrape 2024 fall season',
      '/api/2024summer': 'Scrape 2024 summer season',
      '/api/2024spring': 'Scrape 2024 spring season',
      '/api/scrape': 'Generic scraper with ?url=URL&type=TYPE parameters',
      '/api/all': 'Scrape all pages at once',
      '/api/video': 'Extract video URLs from episode page with ?url=EPISODE_URL',
      '/api/anime/:animeId': 'Get detailed anime info with episodes (?includeVideos=true for video URLs)'
    },
    usage: {
      scraping: 'GET /api/new',
      video: 'GET /api/video?url=https://animeheaven.me/gate.php',
      anime: 'GET /api/anime/9qhs3?includeVideos=true'
    },
    features: [
      'Real-time scraping (no data storage)',
      'Video URL extraction from episodes',
      'Direct MP4 and embedded video support',
      'Episode listing and navigation',
      'Interactive video player interface',
      'Retry logic for failed requests',
      'Browser-like headers for better success rate',
      'Duplicate removal',
      'Episode and status information',
      'Featured anime detection',
      'Error handling and reporting'
    ]
  });
});

// Error handling middleware
app.use((err, req, res, next) => {
  console.error('Unhandled error:', err);
  res.status(500).json({
    success: false,
    error: 'Internal server error',
    message: err.message
  });
});

// 404 handler
app.use((req, res) => {
  res.status(404).json({
    success: false,
    error: 'Endpoint not found',
    availableEndpoints: [
      '/',
      '/api/health',
      '/api/home',
      '/api/new',
      '/api/popular',
      '/api/2025winter',
      '/api/2024fall',
      '/api/2024summer',
      '/api/2024spring',
      '/api/scrape',
      '/api/all',
      '/api/video',
      '/api/anime/:animeId'
    ]
  });
});

app.listen(PORT, () => {
  logger.success('🚀 Enhanced AnimeHeaven Scraper API is running!');
  logger.info(`🌐 Server: http://localhost:${PORT}`);
  logger.info(`📊 Health check: http://localhost:${PORT}/api/health`);
  logger.info(`🧪 Comprehensive test: http://localhost:${PORT}/api/test`);
  logger.info(`🏠 Homepage scraping: http://localhost:${PORT}/api/home`);
  logger.info(`📱 All endpoints: http://localhost:${PORT}/`);
  logger.info('🎯 Features: Advanced video extraction, rate limiting, session management');
  logger.info('⚡ Improvements: Fixed URL construction, enhanced episode detection');
  logger.success('🎌 Ready to scrape AnimeHeaven.me with advanced techniques!');
});

module.exports = app;
