package com.adeverse.app;

import android.Manifest;
import android.content.ContentUris;
import android.content.ContentValues;
import android.content.pm.PackageManager;
import android.database.Cursor;
import android.graphics.Bitmap;
import android.graphics.BitmapFactory;
import android.graphics.ImageDecoder;
import android.net.Uri;
import android.os.Build;
import android.provider.MediaStore;
import android.util.Base64;

import com.getcapacitor.JSArray;
import com.getcapacitor.JSObject;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;
import com.getcapacitor.annotation.Permission;
import com.getcapacitor.annotation.PermissionCallback;

import java.io.File;
import java.io.FileOutputStream;
import java.io.InputStream;
import java.io.OutputStream;
import java.util.ArrayList;
import java.util.Collections;
import java.util.Comparator;
import java.util.List;

@CapacitorPlugin(
    name = "DeviceGallery",
    permissions = {
        @Permission(alias = "images", strings = { Manifest.permission.READ_MEDIA_IMAGES }),
        @Permission(alias = "videos", strings = { Manifest.permission.READ_MEDIA_VIDEO }),
        @Permission(alias = "selected", strings = { Manifest.permission.READ_MEDIA_VISUAL_USER_SELECTED }),
        @Permission(alias = "legacy", strings = { Manifest.permission.READ_EXTERNAL_STORAGE })
    }
)
public class DeviceGalleryPlugin extends Plugin {
    private boolean granted(String permission) {
        return getContext().checkSelfPermission(permission) == PackageManager.PERMISSION_GRANTED;
    }
    private JSObject accessState() {
        JSObject state = new JSObject();
        if (Build.VERSION.SDK_INT >= 34) {
            state.put("images", granted(Manifest.permission.READ_MEDIA_IMAGES));
            state.put("videos", granted(Manifest.permission.READ_MEDIA_VIDEO));
            state.put("selected", granted(Manifest.permission.READ_MEDIA_VISUAL_USER_SELECTED));
        } else if (Build.VERSION.SDK_INT >= 33) {
            state.put("images", granted(Manifest.permission.READ_MEDIA_IMAGES));
            state.put("videos", granted(Manifest.permission.READ_MEDIA_VIDEO));
            state.put("selected", false);
        } else {
            boolean legacy = granted(Manifest.permission.READ_EXTERNAL_STORAGE);
            state.put("images", legacy); state.put("videos", legacy); state.put("selected", false);
        }
        return state;
    }
    @PluginMethod public void getAccess(PluginCall call) { call.resolve(accessState()); }
    @PluginMethod public void requestAccess(PluginCall call) {
        if (Build.VERSION.SDK_INT >= 34) requestPermissionForAliases(new String[]{"images","videos","selected"}, call, "permissionResult");
        else if (Build.VERSION.SDK_INT >= 33) requestPermissionForAliases(new String[]{"images","videos"}, call, "permissionResult");
        else requestPermissionForAliases(new String[]{"legacy"}, call, "permissionResult");
    }
    @PermissionCallback private void permissionResult(PluginCall call) { call.resolve(accessState()); }

    @PluginMethod public void listMedia(PluginCall call) {
        JSObject access = accessState();
        boolean canImages = access.optBoolean("images") || access.optBoolean("selected");
        boolean canVideos = access.optBoolean("videos") || access.optBoolean("selected");
        if (!canImages && !canVideos) { call.reject("Photo and video permission is required."); return; }
        int offset = Math.max(0, call.getInt("offset", 0));
        int limit = Math.min(100, Math.max(1, call.getInt("limit", 60)));
        String type = call.getString("type", "all");
        List<JSObject> rows = new ArrayList<>();
        Uri collection = MediaStore.Files.getContentUri("external");
        StringBuilder selection = new StringBuilder("(" + MediaStore.Files.FileColumns.MEDIA_TYPE + "=? OR " + MediaStore.Files.FileColumns.MEDIA_TYPE + "=?)");
        List<String> args = new ArrayList<>();
        args.add(String.valueOf(MediaStore.Files.FileColumns.MEDIA_TYPE_IMAGE));
        args.add(String.valueOf(MediaStore.Files.FileColumns.MEDIA_TYPE_VIDEO));
        if (!canImages) { selection = new StringBuilder(MediaStore.Files.FileColumns.MEDIA_TYPE + "=?"); args.clear(); args.add(String.valueOf(MediaStore.Files.FileColumns.MEDIA_TYPE_VIDEO)); }
        if (!canVideos) { selection = new StringBuilder(MediaStore.Files.FileColumns.MEDIA_TYPE + "=?"); args.clear(); args.add(String.valueOf(MediaStore.Files.FileColumns.MEDIA_TYPE_IMAGE)); }
        if ("photos".equals(type)) { selection = new StringBuilder(MediaStore.Files.FileColumns.MEDIA_TYPE + "=?"); args.clear(); args.add(String.valueOf(MediaStore.Files.FileColumns.MEDIA_TYPE_IMAGE)); }
        if ("videos".equals(type)) { selection = new StringBuilder(MediaStore.Files.FileColumns.MEDIA_TYPE + "=?"); args.clear(); args.add(String.valueOf(MediaStore.Files.FileColumns.MEDIA_TYPE_VIDEO)); }
        String[] projection = { MediaStore.Files.FileColumns._ID, MediaStore.MediaColumns.DISPLAY_NAME, MediaStore.MediaColumns.MIME_TYPE, MediaStore.MediaColumns.SIZE, MediaStore.MediaColumns.DATE_ADDED, MediaStore.MediaColumns.WIDTH, MediaStore.MediaColumns.HEIGHT, MediaStore.Video.VideoColumns.DURATION, MediaStore.Images.Media.BUCKET_DISPLAY_NAME, MediaStore.Files.FileColumns.MEDIA_TYPE };
        String order = MediaStore.MediaColumns.DATE_ADDED + " DESC";
        try (Cursor cursor = getContext().getContentResolver().query(collection, projection, selection.toString(), args.toArray(new String[0]), order)) {
            if (cursor != null) {
                int index = 0;
                while (cursor.moveToNext()) {
                    if (index++ < offset) continue;
                    if (rows.size() >= limit + 1) break;
                    long id = cursor.getLong(cursor.getColumnIndexOrThrow(MediaStore.Files.FileColumns._ID));
                    String name = cursor.getString(cursor.getColumnIndexOrThrow(MediaStore.MediaColumns.DISPLAY_NAME));
                    String mime = cursor.getString(cursor.getColumnIndexOrThrow(MediaStore.MediaColumns.MIME_TYPE));
                    int mediaType = cursor.getInt(cursor.getColumnIndexOrThrow(MediaStore.Files.FileColumns.MEDIA_TYPE));
                    if ((mediaType == MediaStore.Files.FileColumns.MEDIA_TYPE_IMAGE && !canImages) || (mediaType == MediaStore.Files.FileColumns.MEDIA_TYPE_VIDEO && !canVideos)) continue;
                    Uri uri = ContentUris.withAppendedId(collection, id);
                    JSObject item = new JSObject();
                    item.put("id", String.valueOf(id)); item.put("fileName", name == null ? "Media" : name);
                    item.put("mimeType", mime == null ? (mediaType == MediaStore.Files.FileColumns.MEDIA_TYPE_VIDEO ? "video/*" : "image/*") : mime);
                    item.put("size", cursor.getLong(cursor.getColumnIndexOrThrow(MediaStore.MediaColumns.SIZE)));
                    item.put("dateAdded", new java.util.Date(cursor.getLong(cursor.getColumnIndexOrThrow(MediaStore.MediaColumns.DATE_ADDED)) * 1000L).toInstant().toString());
                    int w = cursor.getColumnIndex(MediaStore.MediaColumns.WIDTH), h = cursor.getColumnIndex(MediaStore.MediaColumns.HEIGHT);
                    if (w >= 0) item.put("width", cursor.getInt(w)); if (h >= 0) item.put("height", cursor.getInt(h));
                    int d = cursor.getColumnIndex(MediaStore.Video.VideoColumns.DURATION); if (d >= 0 && !cursor.isNull(d)) item.put("duration", cursor.getLong(d) / 1000.0);
                    int a = cursor.getColumnIndex(MediaStore.Images.Media.BUCKET_DISPLAY_NAME); if (a >= 0) item.put("albumName", cursor.getString(a));
                    item.put("thumbnail", thumbnailBase64(uri, mediaType));
                    rows.add(item);
                }
            }
        } catch (Exception error) { call.reject("Could not read the device media library: " + error.getMessage()); return; }
        boolean more = rows.size() > limit;
        if (more) rows.remove(rows.size() - 1);
        JSArray array = new JSArray(); for (JSObject row : rows) array.put(row);
        JSObject result = new JSObject(); result.put("items", array); result.put("hasMore", more); call.resolve(result);
    }

    private String thumbnailBase64(Uri uri, int mediaType) {
        Bitmap bitmap = null;
        try {
            if (Build.VERSION.SDK_INT >= 29) bitmap = getContext().getContentResolver().loadThumbnail(uri, new android.util.Size(360, 360), null);
            else {
                long id = ContentUris.parseId(uri);
                if (mediaType == MediaStore.Files.FileColumns.MEDIA_TYPE_VIDEO) bitmap = MediaStore.Video.Thumbnails.getThumbnail(getContext().getContentResolver(), id, MediaStore.Video.Thumbnails.MINI_KIND, null);
                else bitmap = MediaStore.Images.Thumbnails.getThumbnail(getContext().getContentResolver(), id, MediaStore.Images.Thumbnails.MINI_KIND, null);
            }
            if (bitmap == null) return "";
            java.io.ByteArrayOutputStream output = new java.io.ByteArrayOutputStream();
            bitmap.compress(Bitmap.CompressFormat.JPEG, 72, output);
            return Base64.encodeToString(output.toByteArray(), Base64.NO_WRAP);
        } catch (Exception ignored) { return ""; }
        finally { if (bitmap != null) bitmap.recycle(); }
    }

    private Uri mediaUri(String id) {
        long mediaId = Long.parseLong(id);
        return ContentUris.withAppendedId(MediaStore.Files.getContentUri("external"), mediaId);
    }
    @PluginMethod public void openMedia(PluginCall call) {
        String id = call.getString("id"); String name = call.getString("fileName", "media-file");
        if (id == null) { call.reject("Media identifier is missing."); return; }
        File folder = new File(getContext().getCacheDir(), "gallery-open"); folder.mkdirs();
        File target = new File(folder, name.replaceAll("[^A-Za-z0-9._-]", "_"));
        try (InputStream input = getContext().getContentResolver().openInputStream(mediaUri(id)); OutputStream output = new FileOutputStream(target)) {
            if (input == null) throw new IllegalStateException("The original file is unavailable.");
            byte[] buffer = new byte[64 * 1024]; int count; while ((count = input.read(buffer)) > 0) output.write(buffer, 0, count);
            JSObject result = new JSObject(); result.put("path", target.getAbsolutePath()); result.put("mimeType", call.getString("mimeType", "application/octet-stream")); call.resolve(result);
        } catch (Exception error) { call.reject("Could not open this media file: " + error.getMessage()); }
    }
    @PluginMethod public void saveEditedCopy(PluginCall call) {
        String dataUrl = call.getString("dataUrl"); String fileName = call.getString("fileName", "ADEVERSE-edited.jpg");
        if (dataUrl == null || !dataUrl.contains(",")) { call.reject("Edited image data is missing."); return; }
        byte[] bytes;
        try { bytes = Base64.decode(dataUrl.substring(dataUrl.indexOf(",") + 1), Base64.DEFAULT); }
        catch (Exception error) { call.reject("Edited image data is invalid."); return; }
        ContentValues values = new ContentValues(); values.put(MediaStore.MediaColumns.DISPLAY_NAME, fileName); values.put(MediaStore.MediaColumns.MIME_TYPE, "image/jpeg");
        if (Build.VERSION.SDK_INT >= 29) { values.put(MediaStore.MediaColumns.RELATIVE_PATH, "Pictures/ADEVERSE Edited"); values.put(MediaStore.MediaColumns.IS_PENDING, 1); }
        Uri saved = getContext().getContentResolver().insert(MediaStore.Images.Media.EXTERNAL_CONTENT_URI, values);
        if (saved == null) { call.reject("Android could not create the edited copy."); return; }
        try (OutputStream output = getContext().getContentResolver().openOutputStream(saved)) {
            if (output == null) throw new IllegalStateException("Could not open the destination file.");
            output.write(bytes);
            if (Build.VERSION.SDK_INT >= 29) { ContentValues done = new ContentValues(); done.put(MediaStore.MediaColumns.IS_PENDING, 0); getContext().getContentResolver().update(saved, done, null, null); }
            JSObject result = new JSObject(); result.put("fileName", fileName); result.put("uri", saved.toString()); call.resolve(result);
        } catch (Exception error) { getContext().getContentResolver().delete(saved, null, null); call.reject("Could not save the edited copy: " + error.getMessage()); }
    }
    @PluginMethod public void clearCache(PluginCall call) {
        File folder = new File(getContext().getCacheDir(), "gallery-open");
        if (folder.exists()) { File[] files = folder.listFiles(); if (files != null) for (File file : files) file.delete(); }
        call.resolve();
    }
}
