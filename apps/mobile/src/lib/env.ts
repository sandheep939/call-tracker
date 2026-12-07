import { createReactNativeEnv } from '@call-tracker/env/react-native';

import { runtimeConfig } from '@/config';

export const clientEnv = createReactNativeEnv(runtimeConfig);
