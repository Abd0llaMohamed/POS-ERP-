const fs = require('fs');
let file = 'src/pages/admin/Products.tsx';
let content = fs.readFileSync(file, 'utf8');

// Add state for delete confirmation
if (!content.includes('productToDelete')) {
  content = content.replace(
    "const [editingProduct, setEditingProduct] = useState<Product | null>(null);",
    "const [editingProduct, setEditingProduct] = useState<Product | null>(null);\n  const [productToDelete, setProductToDelete] = useState<string | null>(null);"
  );
  
  // Replace the confirm logic in handleDelete
  content = content.replace(
    "if (!confirm('هل أنت متأكد من حذف هذا المنتج؟')) return;",
    ""
  );

  content = content.replace(
    "onClick={() => handleDelete(p.product_id)}",
    "onClick={() => setProductToDelete(p.product_id)}"
  );

  // Add the modal HTML at the end before final </div>)
  const confirmModalHTML = `
      {/* Delete Confirmation Modal */}
      {productToDelete && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-[60] p-4">
          <div className="bg-white rounded-lg shadow-xl w-full max-w-sm p-6 text-center">
            <AlertCircle className="w-12 h-12 text-red-500 mx-auto mb-4" />
            <h3 className="text-xl font-bold text-gray-900 mb-2">تأكيد الحذف</h3>
            <p className="text-gray-500 mb-6">هل أنت متأكد من رغبتك في حذف هذا المنتج بشكل نهائي؟</p>
            <div className="flex gap-3 justify-center">
              <button 
                onClick={() => setProductToDelete(null)}
                className="px-4 py-2 bg-gray-100 text-gray-700 hover:bg-gray-200 rounded-md font-medium transition-colors"
              >
                إلغاء
              </button>
              <button 
                onClick={() => {
                  handleDelete(productToDelete);
                  setProductToDelete(null);
                }}
                className="px-4 py-2 bg-red-600 text-white hover:bg-red-700 rounded-md font-medium transition-colors"
              >
                نعم، احذف المنتج
              </button>
            </div>
          </div>
        </div>
      )}
  `;
  
  // Replace the final </div>
  content = content.replace(/(<\/div>\s*\);\s*}\s*)$/, confirmModalHTML + "\n$1");
  fs.writeFileSync(file, content);
}
