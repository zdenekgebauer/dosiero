import typescript from '@rollup/plugin-typescript';
import {terser} from 'rollup-plugin-terser';
import postcss from "rollup-plugin-postcss";
import postcssImport from "postcss-import";
import postcssInlineSvg from "postcss-inline-svg";

export default [
    {
        input: 'src/Dosiero.ts',
        plugins: [
            typescript({sourceMap: true, inlineSources: true}),
            terser({
                format: {
                    comments: false
                },
            })
        ],
        output: [
            {file: 'dist/dosiero.umd.min.js', name: 'dosiero', format: 'umd', sourcemap: true},
            {file: 'dist/dosiero.cjs.min.js', format: 'cjs', sourcemap: true},
            {file: 'dist/dosiero.esm.min.js', format: 'es', sourcemap: true}
        ],
    },
    {
        input: 'src/styles/default.css',
        plugins: [
            postcss({
                minimize: true,
                plugins: [
                    postcssImport(),
                    postcssInlineSvg()
                ],
                extract: true
            }),
        ],
        output: [
            {file: 'dist/themes/default.min.css'}
        ]
    }
    ,
    {
        input: 'src/styles/macos.css',
        plugins: [
            postcss({
                minimize: true,
                plugins: [
                    postcssImport(),
                    postcssInlineSvg()
                ],
                extract: true
            }),
        ],
        output: [
            {file: 'dist/themes/macos.min.css'}
        ]
    }
];
