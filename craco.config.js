const customJestConfig = require('./jest.config.js');
const path = require('path');

const DEFAULT_DEV_PROXY_TARGET = 'https://backend.victorycenter.online';

module.exports = {
    webpack: {
        alias: {
            '@': path.resolve(__dirname, 'src'),
        },
    },
    // A function (not an object) so the target is read when the dev server starts,
    // after CRA has loaded the .env* files (craco loads this file before that happens).
    devServer: (devServerConfig) => {
        // Accept the origin with or without a trailing slash or /api: requests already start with /api.
        const target =
            process.env.DEV_PROXY_TARGET?.trim()
                .replace(/\/+$/, '')
                .replace(/\/api$/i, '')
                .replace(/\/+$/, '') || DEFAULT_DEV_PROXY_TARGET;

        if (target !== DEFAULT_DEV_PROXY_TARGET) {
            // eslint-disable-next-line no-console -- one-line notice when a non-default backend is used
            console.log(`[craco] Proxying /api to ${target}`);
        }

        return {
            ...devServerConfig,
            proxy: {
                '/api': {
                    target,
                    changeOrigin: true,
                    secure: false,
                },
            },
        };
    },
    jest: {
        configure: (defaultJestConfig) => {
            const mergedConfig = {
                ...defaultJestConfig,
                ...customJestConfig,

                moduleNameMapper: {
                    ...defaultJestConfig.moduleNameMapper,
                    ...customJestConfig.moduleNameMapper,

                    '^@/(.*)$': '<rootDir>/src/$1',
                },
            };

            mergedConfig.transform = {
                '\\.svg$': '<rootDir>/src/jest/svgTransformer.js',
                ...mergedConfig.transform,
            };

            return mergedConfig;
        },
    },
};
