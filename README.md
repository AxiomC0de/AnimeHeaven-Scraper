# 🎌 AnimeHeaven Scraper API with Video Streaming

A comprehensive, real-time web scraper and streaming API for [AnimeHeaven.me](https://animeheaven.me) that provides instant access to anime information and video content without any local data storage.

## 🌟 What This Project Does

This project creates a **bridge API** that transforms the AnimeHeaven website into a structured, programmable interface. Instead of manually browsing the website, you can:

- **📊 Get structured anime data** - Convert messy HTML into clean JSON
- **🎬 Stream videos directly** - Extract and proxy video URLs for seamless playback
- **🔍 Search and browse** - Access all anime categories programmatically
- **📱 Build applications** - Use the API to create your own anime apps
- **🌐 Bypass CORS issues** - Built-in proxy eliminates browser restrictions

## 🛠️ How It Works

### The Technical Flow

1. **🌐 HTTP Request** → Your app calls our API (e.g., `/api/popular`)
2. **🕷️ Live Scraping** → Server fetches the actual AnimeHeaven page in real-time
3. **🔍 HTML Parsing** → Cheerio extracts anime titles, episodes, and metadata
4. **🧹 Data Processing** → Information is cleaned, deduplicated, and structured
5. **📦 JSON Response** → Clean, structured data is returned to your application
6. **🗑️ Memory Cleanup** → No data is stored; everything is stateless

### Video Streaming Process

1. **🎯 Episode Selection** → User selects an anime episode
2. **🔐 Hash Decoding** → Advanced algorithms decode AnimeHeaven's video URLs
3. **🎥 Video Extraction** → Multiple video sources and qualities are identified
4. **🌉 CORS Proxy** → Videos are proxied to bypass browser restrictions
5. **▶️ Seamless Playback** → Videos stream directly in your browser

## ✨ Key Features

### 🔄 Real-Time Data
- **No Database Required** - All data is fetched live from AnimeHeaven
- **Always Up-to-Date** - Information is as current as the source website
- **Zero Maintenance** - No data synchronization or storage concerns

### 🎬 Advanced Video Handling
- **Multiple Sources** - Automatically finds backup video links
- **Quality Options** - 1080p, 720p, and other available resolutions
- **Direct Streaming** - MP4 links for immediate playback
- **Embed Support** - Fallback to embedded players when needed

### 🛡️ Production-Ready
- **Error Recovery** - Automatic retries with exponential backoff
- **Security Headers** - Protected with Helmet.js middleware
- **CORS Enabled** - Ready for frontend integration
- **Rate Limiting** - Built-in protections against abuse

### 🌐 Cross-Platform
- **RESTful API** - Works with any programming language
- **Web Interface** - Included HTML frontend for testing
- **Mobile Friendly** - Responsive design for all devices

## � Quick Start

### Prerequisites
- **Node.js** (version 16 or higher) - [Download here](https://nodejs.org/)
- **Git** (for cloning) - [Download here](https://git-scm.com/)

### Installation

1. **Clone the repository:**
   ```bash
   git clone https://github.com/yourusername/anime-heaven-scraper.git
   cd anime-heaven-scraper
   ```

2. **Install dependencies:**
   ```bash
   npm install
   ```

3. **Start the server:**
   ```bash
   # Development mode (recommended)
   npm run dev
   
   # Production mode
   npm start
   ```

4. **Access the application:**
   - **🌐 Web Interface**: Open `http://localhost:8080` in your browser
   - **📋 API Docs**: Visit `http://localhost:8080/api/health` for status
   - **🎮 Test Frontend**: The HTML interface loads automatically

### 🎯 Try It Now!
1. Start the server with `npm run dev`
2. Open your browser to `http://localhost:8080`
3. Click "🔥 Popular" to see trending anime
4. Click any anime card to start watching episodes!

## 📁 Project Structure

```
test live scraper/
├── 📄 server.js           # Main API server with all scraping functionality
├── 🌐 index.html          # Interactive web interface for testing and browsing
├── 📋 package.json        # Dependencies and project configuration
├── 📋 package-lock.json   # Dependency lock file
├── ⚙️ .env               # Environment variables (API keys, ports, etc.)
├── 📖 README.md           # Project documentation (this file)
├── 📖 scraper.md          # Technical scraping guide and methodology
├── 📁 node_modules/       # NPM dependencies
└── 📁 .vscode/           # VS Code configuration (optional)
    ├── launch.json        # Debug configuration
    └── tasks.json         # Build tasks
```

### Key Files

- **`server.js`** - The complete AnimeHeaven scraper API with:
  - Advanced hash-based episode decoding
  - Video streaming proxy with CORS handling
  - Search functionality across all anime
  - Rate limiting and session management
  - Real-time scraping without data storage

- **`index.html`** - Full-featured web interface with:
  - Interactive anime browsing and search
  - Built-in video player with episode selection
  - Responsive design for all devices
  - Real-time anime data fetching


## 🎯 Available Endpoints

### Core Endpoints
- `GET /` - API documentation and available endpoints
- `GET /api/health` - Health check and server status

### AnimeHeaven Scrapers
- `GET /api/home` - Scrape AnimeHeaven homepage
- `GET /api/new` - Scrape new episodes page
- `GET /api/popular` - Scrape popular anime page
- `GET /api/2025winter` - Scrape 2025 winter season
- `GET /api/2024fall` - Scrape 2024 fall season  
- `GET /api/2024summer` - Scrape 2024 summer season
- `GET /api/2024spring` - Scrape 2024 spring season

### Advanced Endpoints
- `GET /api/scrape?url=URL&type=TYPE` - Generic scraper for any AnimeHeaven URL
- `GET /api/all` - Scrape all pages at once and combine results

### Video Streaming Endpoints
- `GET /api/video?url=EPISODE_URL` - Extract video URLs from a specific episode page
- `GET /api/anime/:animeId` - Get detailed anime information with episode list
- `GET /api/anime/:animeId?includeVideos=true` - Include video URLs for first 3 episodes

## 📊 Response Format

### Anime Listing Response
Each scraping endpoint returns a JSON response with the following structure:

```json
{
  "success": true,
  "url": "https://animeheaven.me/new.php",
  "pageType": "new",
  "pageTitle": "AnimeHeaven - New Episodes",
  "scrapedAt": "2025-01-08T12:00:00.000Z",
  "totalAnime": 25,
  "animeList": [
    {
      "title": "Anime Title",
      "animeId": "abc123",
      "url": "https://animeheaven.me/anime.php?abc123",
      "episodeLinks": [
        {
          "url": "https://animeheaven.me/gate.php",
          "episode": 12,
          "title": "Episode 12"
        }
      ],
      "latestEpisode": 12,
      "totalEpisodes": 24,
      "status": "Airing",
      "timeAgo": "2 h ago",
      "category": "new"
    }
  ],
  "featuredAnime": [],
  "metadata": {
    "attempt": 1,
    "responseTime": "1234ms"
  }
}
```

### Anime Details Response
```json
{
  "success": true,
  "animeId": "abc123",
  "title": "Anime Title",
  "description": "Anime description...",
  "poster": "https://animeheaven.me/image.php?xyz",
  "totalEpisodes": 12,
  "episodes": [
    {
      "episode": 1,
      "title": "Episode 1",
      "url": "https://animeheaven.me/gate.php",
      "videos": [
        {
          "url": "https://animeheaven.me/video.mp4",
          "quality": "1080p",
          "type": "mp4",
          "source": "direct"
        }
      ]
    }
  ],
  "scrapedAt": "2025-01-08T12:00:00.000Z"
}
```

### Video Extraction Response
```json
{
  "success": true,
  "episodeUrl": "https://animeheaven.me/gate.php",
  "scrapedAt": "2025-01-08T12:00:00.000Z",
  "totalVideos": 2,
  "videos": [
    {
      "url": "https://animeheaven.me/video.mp4",
      "quality": "1080p",
      "type": "mp4",
      "source": "direct"
    },
    {
      "url": "https://player.example.com/embed",
      "quality": "Stream",
      "type": "embed",
      "source": "embedded"
    }
  ]
}
```

## 🧪 Testing the API

### Using the Test Frontend
1. Open `index.html` in your browser (or it should be open already)
2. Click any of the scraping buttons to see anime listings
3. **NEW**: Click on any anime card or "Watch" button to open the video player
4. **NEW**: Select episodes and watch videos directly in the browser

### Using cURL for API Testing
```bash
# Test health endpoint
curl http://localhost:8080/api/health

# Scrape new episodes
curl http://localhost:8080/api/new

# Get anime details with episodes
curl http://localhost:8080/api/anime/9qhs3

# Get anime details with video URLs (first 3 episodes)
curl "http://localhost:8080/api/anime/9qhs3?includeVideos=true"

# Extract videos from specific episode
curl "http://localhost:8080/api/video?url=https://animeheaven.me/gate.php"

# Scrape all pages at once
curl http://localhost:8080/api/all
```

### Using Frontend JavaScript
```javascript
// Fetch anime listings
fetch('http://localhost:8080/api/new')
  .then(response => response.json())
  .then(data => {
    console.log(`Found ${data.totalAnime} anime`);
    data.animeList.forEach(anime => {
      console.log(`${anime.title} - Latest: Episode ${anime.latestEpisode}`);
    });
  });

// Get anime details with episodes
fetch('http://localhost:8080/api/anime/9qhs3')
  .then(response => response.json())
  .then(anime => {
    console.log(`${anime.title} has ${anime.episodes.length} episodes`);
  });

// Extract video URLs from episode
fetch('http://localhost:8080/api/video?url=https://animeheaven.me/gate.php')
  .then(response => response.json())
  .then(data => {
    console.log(`Found ${data.videos.length} video sources`);
    data.videos.forEach(video => {
      console.log(`${video.quality} - ${video.url}`);
    });
  });
```

## ⚙️ Configuration

You can modify the configuration in the `.env` file:

```env
# Server port
PORT=8080

# Request timeout (milliseconds)
REQUEST_TIMEOUT=15000

# Maximum retry attempts
MAX_RETRIES=3

# Environment
NODE_ENV=development
```

## 🔧 How It Works Under the Hood

### Architecture Overview
```
┌─────────────────┐    ┌─────────────────┐    ┌─────────────────┐
│   Your App/     │───▶│  AnimeHeaven    │───▶│  AnimeHeaven.me │
│   Browser       │    │  Scraper API    │    │  Website        │
└─────────────────┘    └─────────────────┘    └─────────────────┘
                              │
                              ▼
                       ┌─────────────────┐
                       │  Structured     │
                       │  JSON Data      │
                       └─────────────────┘
```

### 🕷️ Scraping Engine
- **Axios HTTP Client** - Makes requests with browser-like headers
- **Cheerio Parser** - jQuery-like server-side HTML manipulation
- **Intelligent Extraction** - Identifies anime titles, episodes, and metadata
- **Error Recovery** - Handles network failures and parsing errors

### 🎥 Video Processing
- **Dynamic Hash Decoding** - Reverse-engineers AnimeHeaven's video URL encoding
- **Multi-Source Detection** - Finds direct MP4 links and embedded players
- **Quality Recognition** - Automatically detects 1080p, 720p, and other resolutions
- **CORS Proxy** - Streams videos through our server to bypass browser restrictions

### 📊 Data Flow
1. **Request Processing** - Validates endpoints and parameters
2. **Live Scraping** - Fetches fresh data from AnimeHeaven.me
3. **Content Parsing** - Extracts structured information from HTML
4. **Data Cleaning** - Removes duplicates and normalizes formats
5. **JSON Serialization** - Returns clean, structured responses
6. **Memory Management** - Discards all data after response (stateless)

## 🛡️ Security Features

- **Helmet.js** - Security headers protection
- **CORS** - Cross-origin request handling
- **URL Validation** - Only allows AnimeHeaven.me URLs
- **Error Handling** - Prevents information leakage
- **Rate Limiting** - Built-in retry logic prevents abuse

## 🚨 Troubleshooting

### Common Issues

**"Server not running" error:**
- Make sure you ran `npm start` or `npm run dev`
- Check if port 8080 is available
- Try a different port by modifying the `.env` file

**"Failed to scrape" errors:**
- AnimeHeaven.me might be temporarily down
- Your IP might be rate-limited (try again later)
- Network connectivity issues

**Empty results:**
- The website structure might have changed
- Try different endpoints to see if the issue is specific to one page

### Debug Mode
Run with additional logging:
```bash
NODE_ENV=development npm run dev
```

## 📚 Based on the Developer's Guide

This scraper implements the patterns and best practices from the included `scraper.md` guide:

- ✅ Real-time, stateless scraping
- ✅ Browser-like headers for better success rates
- ✅ Retry logic with exponential backoff
- ✅ Error handling and graceful failures
- ✅ CORS support for frontend integration
- ✅ Security middleware (Helmet)
- ✅ Clean, structured API responses

## 📝 License

This project is licensed under the MIT License - see the [LICENSE](LICENSE) file for details.

## ⚠️ Important Disclaimers

### Educational Purpose
This project is created for **educational purposes** to demonstrate:
- Web scraping techniques and best practices
- API development with Node.js and Express
- Real-time data processing and streaming
- Frontend-backend integration

### Responsible Usage
When using this software, please:
- ✅ Respect AnimeHeaven.me's terms of service
- ✅ Implement reasonable rate limiting (included by default)
- ✅ Use for personal/educational projects only
- ✅ Consider the server load on the target website
- ❌ Don't use for commercial purposes without permission
- ❌ Don't abuse the API with excessive requests

### Legal Compliance
Users are responsible for ensuring their usage complies with:
- Local and international copyright laws
- Website terms of service
- Data protection regulations
- Fair use guidelines

**The developers are not responsible for any misuse of this software.**

## 🤝 Contributing

Contributions are welcome! Please feel free to submit a Pull Request. For major changes, please open an issue first to discuss what you would like to change.

### Development Guidelines
1. Fork the repository
2. Create a feature branch (`git checkout -b feature/AmazingFeature`)
3. Commit your changes (`git commit -m 'Add some AmazingFeature'`)
4. Push to the branch (`git push origin feature/AmazingFeature`)
5. Open a Pull Request

## 🐛 Reporting Issues

If you encounter any problems:
1. Check the [existing issues](https://github.com/yourusername/anime-heaven-scraper/issues)
2. Create a new issue with detailed information
3. Include error messages, steps to reproduce, and your environment details

## 📞 Support

- 📖 **Documentation**: This README and inline code comments
- 🐛 **Bug Reports**: Use GitHub Issues
- 💡 **Feature Requests**: Use GitHub Issues with the "enhancement" label
- 🤔 **Questions**: Use GitHub Discussions

---

**⭐ If you find this project useful, please consider giving it a star on GitHub!**
