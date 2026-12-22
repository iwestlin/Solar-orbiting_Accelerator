// Run with Node.js after editing the JS or CSS. The resulting file works offline via file://.
const fs = require('fs');
const read = name => fs.readFileSync(name, 'utf8');
const html = read('index.html')
  .replace('<link rel="stylesheet" href="style.css">', () => '<style>\n'+read('style.css')+'\n</style>')
  .replace(/<script src="([^"]+)"><\/script>/g, (_,name) => '<script>\n'+read(name).replace(/<\/script/gi,'<\\/script')+'\n</script>')
  .replace('</head>',()=>'<!--\n'+read('vendor/THREE-LICENSE.txt')+'-->\n</head>');
fs.writeFileSync('环日加速器.html',html);
