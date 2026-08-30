const postcssImport = require("postcss-import");
const postcssInlineSvg = require("postcss-inline-svg");

module.exports = {
    plugins: [postcssImport(), postcssInlineSvg()],
};
