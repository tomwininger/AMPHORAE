const fs = require('fs');

let appContent = fs.readFileSync('/Users/tomwininger/Documents/kids anti/amphorae/src/App.jsx', 'utf8');

appContent = appContent.replace(/"publishDate":\s*"(\d{4})-(\d{2})-(\d{2})"/g, (match, y, m, d) => {
    // We know they were shifted back by 1 day. Let's shift them forward by 1 day!
    // But wait, what if the user manually added something in the DB?
    // This only fixes INITIAL_CAMPAIGNS.
    const dateObj = new Date(Date.UTC(parseInt(y), parseInt(m)-1, parseInt(d)));
    dateObj.setUTCDate(dateObj.getUTCDate() + 1);
    const correctedStr = dateObj.toISOString().split('T')[0];
    return `"publishDate": "${correctedStr}"`;
});

// Since the DB has the bad dates, let's change tracking id so it re-seeds!
appContent = appContent.replace(/"v3_csv_/g, '"v4_csv_');
appContent = appContent.replace(/c\.id === "v2_csv_1"/g, 'c.id === "v4_csv_1"');
appContent = appContent.replace(/c\.id === "v3_csv_1"/g, 'c.id === "v4_csv_1"');

fs.writeFileSync('/Users/tomwininger/Documents/kids anti/amphorae/src/App.jsx', appContent);
console.log("Fixed App.jsx dates to v4");
