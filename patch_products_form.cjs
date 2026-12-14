const fs = require('fs');
let file = 'src/pages/admin/Products.tsx';
let content = fs.readFileSync(file, 'utf8');

// The structure is currently:
// <form id="productForm" ...> ... </form>
// </div> (end of form container)
// <div className="p-5 border-t border-gray-200 bg-gray-50 flex justify-end gap-3"> ... <button type="submit" form="productForm">...

// Let's replace the closing form tag and move it AFTER the footer.

content = content.replace(
  "</form>\n            </div>\n            \n            <div className=\"p-5 border-t border-gray-200 bg-gray-50 flex justify-end gap-3\">",
  "</div>\n            \n            <div className=\"p-5 border-t border-gray-200 bg-gray-50 flex justify-end gap-3\">"
);

content = content.replace(
  "حفظ المنتج\n              </button>\n            </div>",
  "حفظ المنتج\n              </button>\n            </div>\n            </form>"
);

// We also need to remove the `form="productForm"` from the submit button just in case.
content = content.replace(
  "type=\"submit\" \n                form=\"productForm\"",
  "type=\"submit\""
);

fs.writeFileSync(file, content);
