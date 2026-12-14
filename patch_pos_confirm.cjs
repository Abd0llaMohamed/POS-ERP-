const fs = require('fs');
let file = 'src/pages/POS.tsx';
let content = fs.readFileSync(file, 'utf8');

// We need two modals or one generic confirm modal.
// Let's add state for the suspended actions.
if (!content.includes('cartToResumeId')) {
  content = content.replace(
    "const [showSuspendedDrawer, setShowSuspendedDrawer] = useState(false);",
    "const [showSuspendedDrawer, setShowSuspendedDrawer] = useState(false);\n  const [cartToResumeId, setCartToResumeId] = useState<number | null>(null);\n  const [cartToDeleteId, setCartToDeleteId] = useState<number | null>(null);"
  );

  // Replace resume logic
  content = content.replace(
    `    if (cart.length > 0) {
      const confirm = window.confirm('لديك فاتورة حالية قيد الإدخال، هل تريد استبدالها بالفاتورة المعلقة؟');
      if (!confirm) return;
    }`,
    `    if (cart.length > 0 && cartToResumeId === null) {
      setCartToResumeId(id);
      return;
    }`
  );

  // Replace delete logic
  content = content.replace(
    `if (window.confirm('هل أنت متأكد من حذف هذه الفاتورة المعلقة؟')) {
                            const updated = suspendedCarts.filter(sc => sc.id !== c.id);
                            setSuspendedCarts(updated);
                            localStorage.setItem('suspendedCarts', JSON.stringify(updated));
                          }`,
    `setCartToDeleteId(c.id);`
  );

  const modals = `
      {/* Resume Confirmation Modal */}
      {cartToResumeId !== null && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-[60] p-4">
          <div className="bg-white rounded-lg shadow-xl w-full max-w-sm p-6 text-center">
            <h3 className="text-xl font-bold text-gray-900 mb-2">تنبيه</h3>
            <p className="text-gray-500 mb-6">لديك فاتورة حالية قيد الإدخال، هل تريد استبدالها بالفاتورة المعلقة؟ سيتم مسح الفاتورة الحالية.</p>
            <div className="flex gap-3 justify-center">
              <button 
                onClick={() => setCartToResumeId(null)}
                className="px-4 py-2 bg-gray-100 text-gray-700 hover:bg-gray-200 rounded-md font-medium transition-colors"
              >
                إلغاء
              </button>
              <button 
                onClick={() => {
                  const id = cartToResumeId;
                  setCartToResumeId(null);
                  setCart([]); // Clear current so it bypasses the check
                  setTimeout(() => resumeSuspendedCart(id), 0);
                }}
                className="px-4 py-2 bg-indigo-600 text-white hover:bg-indigo-700 rounded-md font-medium transition-colors"
              >
                نعم، استبدل
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Delete Suspended Cart Confirmation Modal */}
      {cartToDeleteId !== null && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-[60] p-4">
          <div className="bg-white rounded-lg shadow-xl w-full max-w-sm p-6 text-center">
            <h3 className="text-xl font-bold text-gray-900 mb-2">تأكيد الحذف</h3>
            <p className="text-gray-500 mb-6">هل أنت متأكد من حذف هذه الفاتورة المعلقة؟</p>
            <div className="flex gap-3 justify-center">
              <button 
                onClick={() => setCartToDeleteId(null)}
                className="px-4 py-2 bg-gray-100 text-gray-700 hover:bg-gray-200 rounded-md font-medium transition-colors"
              >
                إلغاء
              </button>
              <button 
                onClick={() => {
                  const updated = suspendedCarts.filter(sc => sc.id !== cartToDeleteId);
                  setSuspendedCarts(updated);
                  localStorage.setItem('suspendedCarts', JSON.stringify(updated));
                  setCartToDeleteId(null);
                }}
                className="px-4 py-2 bg-red-600 text-white hover:bg-red-700 rounded-md font-medium transition-colors"
              >
                نعم، احذف
              </button>
            </div>
          </div>
        </div>
      )}
  `;

  // Append modals before the final tag
  content = content.replace(/(<\/div>\s*<\/>\s*)$/, modals + "\n$1");
  fs.writeFileSync(file, content);
}
