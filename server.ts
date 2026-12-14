import express from "express";
import helmet from "helmet";
import cors from "cors";
import path from "path";
import { createServer as createViteServer } from "vite";
import authRoutes from "./src/routes/authRoutes";
import productRoutes from "./src/routes/productRoutes";
import salesRoutes from "./src/routes/salesRoutes";
import shiftRoutes from "./src/routes/shiftRoutes";
import expenseRoutes from "./src/routes/expenseRoutes";
import analyticsRoutes from "./src/routes/analyticsRoutes";
import purchaseRoutes from "./src/routes/purchaseRoutes";
import customerRoutes from "./src/routes/customerRoutes";
import requestsRoutes from "./src/routes/requestsRoutes";
import wholesaleRoutes from "./src/routes/wholesaleRoutes";
import userRoutes from "./src/routes/userRoutes";
import adjustmentRoutes from "./src/routes/adjustmentRoutes";

async function startServer() {
  const app = express();
  const PORT = 3000;

  // Security & Utility Middlewares
  app.use(helmet({
    contentSecurityPolicy: false,
    crossOriginEmbedderPolicy: false,
    xFrameOptions: false,
  })); // Secure HTTP headers (adjusted for iframe preview)
  app.use(cors()); // Enable CORS
  app.use(express.json()); // Parse JSON bodies
  app.use(express.urlencoded({ extended: true }));

  // API Routes placeholder
  app.get("/api/health", (req, res) => {
    res.json({ status: "ok", timestamp: new Date().toISOString() });
  });

  app.use("/api/auth", authRoutes);
  app.use("/api/products", productRoutes);
  app.use("/api/sales", salesRoutes);
  app.use("/api/shifts", shiftRoutes);
  app.use("/api/expenses", expenseRoutes);
  app.use("/api/analytics", analyticsRoutes);
  app.use("/api/purchases", purchaseRoutes);
  app.use("/api/customers", customerRoutes);
  app.use("/api/requests", requestsRoutes);
  app.use("/api/wholesale-requests", wholesaleRoutes);
  app.use("/api/users", userRoutes);
  app.use("/api/adjustments", adjustmentRoutes);

  // Global Error Handler for API routes
  app.use("/api", (err: any, req: express.Request, res: express.Response, next: express.NextFunction) => {
    console.error(err.stack);
    res.status(err.status || 500).json({
      error: {
        message: err.message || "Internal Server Error",
        // Do not leak stack traces in production
        ...(process.env.NODE_ENV === "development" && { stack: err.stack })
      }
    });
  });

  // Vite middleware for development (SPA fallback)
  if (process.env.NODE_ENV !== "production") {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), 'dist');
    app.use(express.static(distPath));
    // Use *all for Express v5, but we're on v4.21.2 based on package.json, so * is fine
    app.get('*', (req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`Server running on http://0.0.0.0:${PORT}`);
  });
}

startServer().catch(err => {
  console.error("Failed to start server:", err);
  process.exit(1);
});
