const fs = require('fs');
let file = 'src/pages/admin/Products.tsx';
let content = fs.readFileSync(file, 'utf8');

// Current invalid structure:
// <div className="p-6 overflow-y-auto flex-1">
//   <form id="productForm" ...>
//     ...
// </div>
// <div className="p-5 border-t border-gray-200 ...">
//   ...
// </div>
// </form>

// Let's move the <form> tag to be BEFORE the <div className="p-6 overflow-y-auto flex-1">
content = content.replace(
  '<div className="p-6 overflow-y-auto flex-1">\n              <form id="productForm" onSubmit={handleSubmit} className="grid grid-cols-1 md:grid-cols-2 gap-4">',
  '<form id="productForm" onSubmit={handleSubmit} className="flex flex-col h-full">\n            <div className="p-6 overflow-y-auto flex-1">\n              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">'
);

// We need to change the inner form styling to a div, since we changed the form to flex-col.
content = content.replace(
  '</div>\n            \n            <div className="p-5 border-t border-gray-200',
  '</div>\n            </div>\n            \n            <div className="p-5 border-t border-gray-200'
);

// I need to ensure the tags match.
fs.writeFileSync(file, content);
