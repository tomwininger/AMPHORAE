const fs = require('fs');
let appContent = fs.readFileSync('/Users/tomwininger/Documents/kids anti/amphorae/src/App.jsx', 'utf8');
appContent = appContent.replace(/v4_csv_/g, 'v6_csv_');
appContent = appContent.replace(/v5_csv_/g, 'v6_csv_');
fs.writeFileSync('/Users/tomwininger/Documents/kids anti/amphorae/src/App.jsx', appContent);
console.log("Updated App.jsx successfully!");
