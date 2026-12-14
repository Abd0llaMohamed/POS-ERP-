const fs = require('fs');
let serverFile = 'server.ts';
let serverCode = fs.readFileSync(serverFile, 'utf8');

if (!serverCode.includes('adjustmentRoutes')) {
  serverCode = serverCode.replace(
    'import userRoutes from "./src/routes/userRoutes";',
    'import userRoutes from "./src/routes/userRoutes";\nimport adjustmentRoutes from "./src/routes/adjustmentRoutes";'
  );
  
  serverCode = serverCode.replace(
    'app.use("/api/users", userRoutes);',
    'app.use("/api/users", userRoutes);\n  app.use("/api/adjustments", adjustmentRoutes);'
  );
  fs.writeFileSync(serverFile, serverCode);
}
