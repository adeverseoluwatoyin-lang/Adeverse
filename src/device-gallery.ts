import { Capacitor, registerPlugin } from '@capacitor/core'

export type DeviceGalleryItem = {
  id: string
  fileName: string
  mimeType: string
  size: number
  dateAdded: string
  width?: number
  height?: number
  duration?: number
  albumName?: string
  thumbnail?: string
}
type DeviceGalleryPlugin = {
  getAccess(): Promise<{ images: boolean; videos: boolean; selected: boolean }>
  requestAccess(): Promise<{ images: boolean; videos: boolean; selected: boolean }>
  listMedia(options: { offset?: number; limit?: number; type?: 'all'|'photos'|'videos' }): Promise<{ items: DeviceGalleryItem[]; hasMore: boolean }>
  openMedia(options: { id: string; fileName: string; mimeType: string }): Promise<{ path: string; mimeType: string }>
  saveEditedCopy(options: { dataUrl: string; fileName: string; mimeType: string }): Promise<{ fileName: string }>
  clearCache(): Promise<void>
}
export const DeviceGallery = registerPlugin<DeviceGalleryPlugin>('DeviceGallery')
export { Capacitor }
