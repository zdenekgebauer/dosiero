import typescript from '@rollup/plugin-typescript';
import serve from 'rollup-plugin-serve'
import livereload from 'rollup-plugin-livereload';
import postcss from 'rollup-plugin-postcss';
import postcssImport from 'postcss-import';
import postcssInlineSvg from 'postcss-inline-svg';
import fg from 'fast-glob';

export default [
    {
        input: 'src/Dosiero.ts',
        plugins: [
            {
                name: 'watch-external',
                async buildStart() {
                    const files = await fg('dist/themes/*.css');
                    for (let file of files) {
                        this.addWatchFile(file);
                    }
                }
            },
            typescript({sourceMap: true, inlineSources: true}),
            serve({
                open: true,
                openPage: '/demo/iframe-esm.html',
                verbose: true, // Show server address in console (default: true)
                // Options used in setting up server
                host: 'localhost',
                port: 10001,
            }),
            livereload({watch: ['', 'dist']}),
        ],
        output: [
            {file: 'dist/dosiero.umd.js', name: 'dosiero', format: 'umd', sourcemap: true},
            {file: 'dist/dosiero.cjs.js', format: 'cjs', sourcemap: true},
            {file: 'dist/dosiero.esm.js', format: 'es', sourcemap: true}
        ],
    },
    {
        input: 'src/styles/default.css',
        plugins: [
            postcss({
                plugins: [
                    postcssImport(),
                    postcssInlineSvg()
                ],
                extract: true
            }),
        ],
        output: [
            {file: 'dist/themes/default.css'}
        ]
    }
    ,
    {
        input: 'src/styles/macos.css',
        plugins: [
            postcss({
                plugins: [
                    postcssImport(),
                    postcssInlineSvg()
                ],
                extract: true
            }),
        ],
        output: [
            {file: 'dist/themes/macos.css'}
        ]
    }
];
