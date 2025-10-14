import express, { type Request, Response, NextFunction } from "express";
import session from "express-session";
import connectPgSimple from "connect-pg-simple";
import { registerRoutes } from "./routes";
import { setupVite, serveStatic, log } from "./vite";
import { passport } from "./passport";
import { initializeDatabase } from "./init";

const app = express();

// Trust proxy - Required for published apps behind Replit's reverse proxy
// This allows Express to recognize HTTPS connections and set secure cookies properly
app.set('trust proxy', 1);

app.use(express.json());
app.use(express.urlencoded({ extended: false }));

// Validate DATABASE_URL exists
const DATABASE_URL = process.env.DATABASE_URL;
if (!DATABASE_URL) {
  console.error("❌ ERROR: DATABASE_URL environment variable is not set!");
  console.error("Please ensure DATABASE_URL is configured in your deployment settings.");
  process.exit(1);
}

// Session configuration with PostgreSQL store with error handling
const PgSession = connectPgSimple(session);

let sessionStore: any;
try {
  sessionStore = new PgSession({
    conString: DATABASE_URL,
    tableName: "session", // Table name for sessions
    createTableIfMissing: true, // Auto-create session table if it doesn't exist
    pruneSessionInterval: 60 * 60, // Prune expired sessions every hour (in seconds)
    // Add error handling and timeout
    errorLog: (err: Error) => {
      console.error("Session store error:", err.message);
    },
  });

  // Handle session store errors gracefully
  sessionStore.on?.('error', (err: Error) => {
    console.error("Session store connection error:", err.message);
  });
} catch (error) {
  console.error("Failed to initialize session store:", error);
  // Use memory store as fallback for development only
  if (process.env.NODE_ENV !== 'production') {
    console.warn("⚠️  Using in-memory session store as fallback (development only)");
    const MemoryStore = require('memorystore')(session);
    sessionStore = new MemoryStore({
      checkPeriod: 86400000 // prune expired entries every 24h
    });
  } else {
    throw error;
  }
}

app.use(
  session({
    secret: process.env.SESSION_SECRET || "dev-secret-change-in-production",
    resave: false,
    saveUninitialized: false,
    store: sessionStore,
    cookie: {
      maxAge: 1000 * 60 * 60 * 24 * 7, // 1 week
      httpOnly: true,
      secure: process.env.NODE_ENV === "production",
      sameSite: "lax",
    },
  })
);

// Initialize Passport
app.use(passport.initialize());
app.use(passport.session());

app.use((req, res, next) => {
  const start = Date.now();
  const path = req.path;
  let capturedJsonResponse: Record<string, any> | undefined = undefined;

  const originalResJson = res.json;
  res.json = function (bodyJson, ...args) {
    capturedJsonResponse = bodyJson;
    return originalResJson.apply(res, [bodyJson, ...args]);
  };

  res.on("finish", () => {
    const duration = Date.now() - start;
    if (path.startsWith("/api")) {
      let logLine = `${req.method} ${path} ${res.statusCode} in ${duration}ms`;
      if (capturedJsonResponse) {
        logLine += ` :: ${JSON.stringify(capturedJsonResponse)}`;
      }

      if (logLine.length > 80) {
        logLine = logLine.slice(0, 79) + "…";
      }

      log(logLine);
    }
  });

  next();
});

// Database initialization with timeout and error handling
async function initializeDatabaseSafely() {
  const INIT_TIMEOUT = 30000; // 30 seconds timeout

  try {
    const timeoutPromise = new Promise((_, reject) => {
      setTimeout(() => reject(new Error('Database initialization timeout after 30s')), INIT_TIMEOUT);
    });

    await Promise.race([
      initializeDatabase(),
      timeoutPromise
    ]);
  } catch (error) {
    console.error("❌ Database initialization failed:", error);
    console.error("The application will continue but may have limited functionality.");
    console.error("Please check your DATABASE_URL and database connectivity.");
    
    // In production, we should still try to start the server
    // The database might become available later or this could be a temporary issue
    if (process.env.NODE_ENV === 'production') {
      console.warn("⚠️  Continuing startup despite database initialization failure...");
    } else {
      // In development, we want to know about the issue immediately
      throw error;
    }
  }
}

(async () => {
  try {
    // Initialize database with timeout and error handling
    // Use lazy loading approach - don't block server startup
    if (process.env.NODE_ENV === 'production') {
      // In production (Autoscale), initialize database in background
      // This allows the server to start quickly and handle health checks
      console.log("Starting database initialization in background...");
      initializeDatabaseSafely().catch(err => {
        console.error("Background database initialization failed:", err);
      });
    } else {
      // In development, initialize database synchronously for better debugging
      await initializeDatabaseSafely();
    }
    
    const server = await registerRoutes(app);

    app.use((err: any, _req: Request, res: Response, _next: NextFunction) => {
      const status = err.status || err.statusCode || 500;
      const message = err.message || "Internal Server Error";

      res.status(status).json({ message });
      throw err;
    });

    // importantly only setup vite in development and after
    // setting up all the other routes so the catch-all route
    // doesn't interfere with the other routes
    if (app.get("env") === "development") {
      await setupVite(app, server);
    } else {
      serveStatic(app);
    }

    // ALWAYS serve the app on the port specified in the environment variable PORT
    // Other ports are firewalled. Default to 5000 if not specified.
    // this serves both the API and the client.
    // It is the only port that is not firewalled.
    const port = parseInt(process.env.PORT || '5000', 10);
    server.listen({
      port,
      host: "0.0.0.0",
      reusePort: true,
    }, () => {
      log(`serving on port ${port}`);
    });
  } catch (error) {
    console.error("❌ Fatal error during server startup:", error);
    process.exit(1);
  }
})();
