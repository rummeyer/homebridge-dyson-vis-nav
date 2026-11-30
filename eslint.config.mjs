// @ts-check
/* eslint-disable max-len */
import globals from 'globals';
import eslint from '@eslint/js';
import { defineConfig } from 'eslint/config';
import tseslint from 'typescript-eslint';

// ESLint options
export default defineConfig(
    // ESLint recommended rules
    eslint.configs.recommended,
    // typescript-eslint strict and stylistic rules
    ...tseslint.configs.strictTypeChecked,
    ...tseslint.configs.stylisticTypeChecked,
    {
        files: ['**/*.ts', 'eslint.config.mjs'],
        languageOptions: {
            globals:        globals.node,
            ecmaVersion:    'latest',
            sourceType:     'module',
            parserOptions: {
                projectService:         true
            }
        },
        rules: {
            '@typescript-eslint/no-unused-vars':                ['error', { args: 'all', argsIgnorePattern: '^_',  'varsIgnorePattern': '^_', ignoreRestSiblings: true }],
            '@typescript-eslint/restrict-template-expressions': ['error', { allowBoolean: true, allowNullish: true, allowNumber: true}],
            'brace-style':                                      ['warn', '1tbs', { allowSingleLine: true }],
            'comma-dangle':                                     ['warn', 'never'],
            'comma-spacing':                                    ['error'],
            'curly':                                            ['off'],
            'eqeqeq':                                           ['warn'],
            'indent':                                           ['warn', 4, {
                SwitchCase:             0,
                FunctionDeclaration:    { parameters:   'first' },
                FunctionExpression:     { parameters:   'first' },
                CallExpression:         { arguments:    'first' },
                ImportDeclaration:      'first',
                ArrayExpression:        'first',
                ignoredNodes:           ['ConditionalExpression']
            }],
            'lines-between-class-members':                      ['warn', 'always', { exceptAfterSingleLine:  true }],
            'max-len':                                          ['warn', 140],
            'no-trailing-spaces':                               ['warn'],
            'prefer-arrow-callback':                            ['warn'],
            'quotes':                                           ['warn', 'single', { avoidEscape: true }],
            'semi':                                             ['warn'],
            // Special rules for this project
            '@typescript-eslint/no-explicit-any':               ['error', { ignoreRestArgs: true }],
            '@typescript-eslint/no-deprecated':                 ['error']
        }
    }, {
        // matter-clusters.ts mirrors the shape of matter.js's own cluster
        // definitions (e.g. PowerSource.BatChargeLevel.Ok) so that the ported
        // Dyson layer reads identically to its Matterbridge original. That
        // requires namespaces.
        files: ['**/matter-clusters.ts'],
        rules: {
            '@typescript-eslint/no-namespace':                      'off'
        }
    }, {
        files: ['**/*-types.ts'],
        rules: {
            '@typescript-eslint/consistent-indexed-object-style':   'off'
        }
    }, {
        // Carried over from upstream byte for byte (see CONTRIBUTING.md):
        // a "≠" in a log message, and type helpers that resolve to {} for an
        // empty suite. Edited to please the linter they would no longer take
        // upstream fixes wholesale.
        files: ['**/ti-tagged-checker.ts', '**/ti-tagged-utils.ts'],
        rules: {
            'no-irregular-whitespace':                              'off',
            '@typescript-eslint/no-generated-empty-object-type':    'off'
        }
    }, {
        ignores: [ '**/ti/', 'dist/', 'homebridge-ui/' ]
    }
);