// Run with Node.js after editing the JS or CSS. The resulting file works offline via file://.
const fs = require('fs');
const path = require('path');
const droplet = process.argv[2] === 'droplet';
const base = droplet ? path.join(__dirname, 'droplet') : __dirname;
const read = name => fs.readFileSync(path.join(base, name), 'utf8');
const license = fs.readFileSync(path.join(__dirname, 'vendor/THREE-LICENSE.txt'), 'utf8');
const html = read('index.html')
  .replace('<link rel="stylesheet" href="style.css">', () => '<style>\n'+read('style.css')+'\n</style>')
  .replace(/<script src="([^"]+)"><\/script>/g, (_,name) => '<script>\n'+read(name).replace(/<\/script/gi,'<\\/script')+'\n</script>')
  .replace('</head>',()=>'<!--\n'+license+'-->\n</head>');
fs.writeFileSync(path.join(__dirname, droplet ? '水滴.html' : '环日加速器.html'),html);
