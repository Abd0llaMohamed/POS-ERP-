const fs = require('fs');
let file = 'src/pages/POS.tsx';
let content = fs.readFileSync(file, 'utf8');

// Replace the handleCheckout success block
const searchStr = `
      if (res.ok) {
        // Trigger Print before clearing
        window.print();
        
        setCart([]);
        setCustomer(null);
        setCustomerPhone('');
        setDiscountValue('');
        alert('تم الدفع والإصدار بنجاح');
      } else {
`;

const replaceStr = `
      if (res.ok) {
        // Ensure UI is completely flushed before print dialog blocks it
        setTimeout(() => {
          try {
            window.print();
          } catch(e) {
            console.error('Print blocked or failed:', e);
          }
          // Safely clear the cart after print dialog closes or fails
          setCart([]);
          setCustomer(null);
          setCustomerPhone('');
          setDiscountValue('');
          setPaymentMethod('cash');
          // No alert here to prevent iframe blocking issues
        }, 150);
      } else {
`;

content = content.replace(searchStr, replaceStr);
fs.writeFileSync(file, content);
