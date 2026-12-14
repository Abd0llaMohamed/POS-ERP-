const fs = require('fs');
const file = 'src/pages/admin/Users.tsx';
let content = fs.readFileSync(file, 'utf8');

content = content.replace("import { useState, useEffect } from 'react';", "import React, { useState, useEffect } from 'react';");
fs.writeFileSync(file, content);
