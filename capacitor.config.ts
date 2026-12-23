import type { CapacitorConfig } from '@capacitor/cli'

const config: CapacitorConfig = {
  appId: 'com.adeverse.app',
  appName: 'ADEVERSE',
  webDir: 'dist',
  plugins: {
    DeviceGallery: {},
  },
}

export default config
