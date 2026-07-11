const fs = require('fs');
const path = require('path');

const directories = [
  'k:/shams/Injaz/frontend/src/pages',
  'k:/shams/Injaz/frontend/src/components',
  'k:/shams/Injaz/frontend/src/layouts'
];

function processFile(filePath) {
  let content = fs.readFileSync(filePath, 'utf8');
  const originalContent = content;

  // 1. Replace Margins and Paddings
  content = content.replace(/\bml-([a-z0-9\-\.]+)\b/g, 'ms-$1');
  content = content.replace(/\bmr-([a-z0-9\-\.]+)\b/g, 'me-$1');
  content = content.replace(/\b-ml-([a-z0-9\-\.]+)\b/g, '-ms-$1');
  content = content.replace(/\b-mr-([a-z0-9\-\.]+)\b/g, '-me-$1');
  
  content = content.replace(/\bpl-([a-z0-9\-\.]+)\b/g, 'ps-$1');
  content = content.replace(/\bpr-([a-z0-9\-\.]+)\b/g, 'pe-$1');

  // 2. Replace Text Alignment
  content = content.replace(/\btext-left\b/g, 'text-start');
  content = content.replace(/\btext-right\b/g, 'text-end');

  // 3. Fix Borders
  content = content.replace(/\bborder-l-([a-z0-9\-\.]+)\b/g, 'border-s-$1');
  content = content.replace(/\bborder-r-([a-z0-9\-\.]+)\b/g, 'border-e-$1');
  content = content.replace(/\bborder-l\b/g, 'border-s');
  content = content.replace(/\bborder-r\b/g, 'border-e');

  // Fix Rounded Corners
  content = content.replace(/\brounded-l-([a-z0-9\-\.]+)\b/g, 'rounded-s-$1');
  content = content.replace(/\brounded-r-([a-z0-9\-\.]+)\b/g, 'rounded-e-$1');
  content = content.replace(/\brounded-l\b/g, 'rounded-s');
  content = content.replace(/\brounded-r\b/g, 'rounded-e');
  
  content = content.replace(/\brounded-tl-([a-z0-9\-\.]+)\b/g, 'rounded-ss-$1');
  content = content.replace(/\brounded-tr-([a-z0-9\-\.]+)\b/g, 'rounded-se-$1');
  content = content.replace(/\brounded-bl-([a-z0-9\-\.]+)\b/g, 'rounded-es-$1');
  content = content.replace(/\brounded-br-([a-z0-9\-\.]+)\b/g, 'rounded-ee-$1');

  // 4. Fix Positioning
  content = content.replace(/\bleft-([a-z0-9\-\.]+)\b/g, 'start-$1');
  content = content.replace(/\bright-([a-z0-9\-\.]+)\b/g, 'end-$1');
  content = content.replace(/\b-left-([a-z0-9\-\.]+)\b/g, '-start-$1');
  content = content.replace(/\b-right-([a-z0-9\-\.]+)\b/g, '-end-$1');

  // 5. Fix Directional Icons
  const directionalIcons = ['LogOut', 'ChevronRight', 'ChevronLeft', 'ArrowRight', 'ArrowLeft', 'Send', 'LogIn'];
  
  directionalIcons.forEach(icon => {
    const regex = new RegExp(`(<${icon}\\b[^>]*)(className=(['"\`])([^'"\`]*)\\3)?([^>]*\\/?>)`, 'g');
    content = content.replace(regex, (match, p1, p2, p3, p4, p5) => {
      // If it already has rtl:-scale-x-100 or rtl:rotate-180, skip it
      if (p4 && (p4.includes('rtl:-scale-x-100') || p4.includes('rtl:rotate-180'))) {
        return match;
      }
      
      if (p2) { // has className
        return `${p1}className=${p3}${p4} rtl:-scale-x-100${p3}${p5}`;
      } else { // no className
        return `${p1} className="rtl:-scale-x-100"${p5}`;
      }
    });
  });

  if (content !== originalContent) {
    fs.writeFileSync(filePath, content, 'utf8');
    console.log(`Updated ${filePath}`);
  }
}

function traverseDirectory(dir) {
  if (!fs.existsSync(dir)) return;
  const files = fs.readdirSync(dir);
  for (const file of files) {
    const fullPath = path.join(dir, file);
    if (fs.statSync(fullPath).isDirectory()) {
      traverseDirectory(fullPath);
    } else if (fullPath.endsWith('.tsx') || fullPath.endsWith('.jsx') || fullPath.endsWith('.ts') || fullPath.endsWith('.js')) {
      processFile(fullPath);
    }
  }
}

directories.forEach(dir => traverseDirectory(dir));
console.log('Sweep completed.');
