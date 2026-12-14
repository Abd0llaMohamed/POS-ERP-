const fs = require('fs');
const file = 'db/index.ts';
let content = fs.readFileSync(file, 'utf8');

const mockUserQuery = `
      if (text.includes("SELECT user_id, email, role, is_active, created_at")) {
        return { rowCount: mockUsers.length, rows: [...mockUsers] };
      }
      if (text.includes("SELECT user_id FROM users WHERE email")) {
        const found = mockUsers.find(u => u.email === params?.[0]);
        return { rowCount: found ? 1 : 0, rows: found ? [found] : [] };
      }
      if (text.includes("INSERT INTO users (email, password_hash, role, is_active)")) {
        const newUser = {
          user_id: "usr_" + Math.random().toString(36).substr(2, 9),
          email: params?.[0],
          password_hash: params?.[1],
          role: params?.[2],
          is_active: true,
          created_at: new Date().toISOString()
        };
        mockUsers.unshift(newUser);
        return { rowCount: 1, rows: [newUser] };
      }
      if (text.includes("UPDATE users SET is_active = $1 WHERE user_id = $2")) {
        const u = mockUsers.find(u => u.user_id === params?.[1]);
        if (u) u.is_active = params?.[0];
        return { rowCount: 1, rows: [] };
      }
`;

if (!content.includes('SELECT user_id, email, role, is_active, created_at')) {
  content = content.replace(
    "// Mocking Purchases",
    mockUserQuery + "\n      // Mocking Purchases"
  );
  fs.writeFileSync(file, content);
}
