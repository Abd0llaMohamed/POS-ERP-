const fs = require('fs');
let file = 'src/pages/POS.tsx';
let content = fs.readFileSync(file, 'utf8');

// Replace the resume function logic to support force flag
content = content.replace(
  `const resumeSuspendedCart = (id: number) => {
    if (cart.length > 0 && cartToResumeId === null) {
      setCartToResumeId(id);
      return;
    }`,
  `const resumeSuspendedCart = (id: number, force: boolean = false) => {
    if (cart.length > 0 && !force) {
      setCartToResumeId(id);
      return;
    }`
);

// Fix the onClick in the modal
content = content.replace(
  `setTimeout(() => resumeSuspendedCart(id), 0);`,
  `resumeSuspendedCart(id, true);`
);

// Fix the onClick for resume to pass force=false or just id
// The original was onClick={() => resumeSuspendedCart(c.id)} which is fine.

fs.writeFileSync(file, content);
