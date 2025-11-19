"use node";

import { internalAction } from "./_generated/server";
import { v } from "convex/values";
import { internal } from "./_generated/api";
import type { Id } from "./_generated/dataModel";

const STORAGE_BACKED_COLLECTIONS = ["inputDocuments", "postAttachments"] as const;
const maxEmbedBytes = 10 * 1024 * 1024; // 10MB threshold for base64 embedding

export const generateUserExport = internalAction({
  args: { exportId: v.id("userDataExports") },
  returns: v.null(),
  handler: async (ctx, args) => {
    try {
      const row = await ctx.runQuery(internal.gdpr.getExportById, { exportId: args.exportId });
      if (!row) throw new Error("Export job not found");
      const jsonString: string = await ctx.runQuery(internal.gdpr.collectUserData, { userId: row.userId });

      const parsed = JSON.parse(jsonString) as Record<string, unknown>;
      const addFileData = async (item: any) => {
        if (!item?.storageId) return;
        const url = await ctx.storage.getUrl(item.storageId as Id<"_storage">);
        if (!url) {
          console.warn(`Failed to generate URL for storage item: ${item.storageId}`);
          return;
        }
        const controller = new AbortController();
        const timeoutId = setTimeout(() => controller.abort(), 30000);
        try {
          const res = await fetch(url, { signal: controller.signal });
          clearTimeout(timeoutId);
          if (!res.ok) {
            console.warn(`Failed to fetch storage item: ${item.storageId} status=${res.status}`);
            return;
          }

          const ct = res.headers.get("content-type");
          if (ct && !item.fileType) item.fileType = ct;

          const contentLengthHeader = res.headers.get("content-length");
          const sizeHint = contentLengthHeader ? parseInt(contentLengthHeader, 10) : null;

          if (sizeHint !== null && Number.isFinite(sizeHint) && sizeHint > maxEmbedBytes) {
            item.fileBase64 = null;
            item.fileUrl = url;
            item.fileSize = sizeHint;
            try { await res.body?.cancel?.(); } catch {}
            return;
          }

          const arrayBuffer = await res.arrayBuffer();
          const byteLength = arrayBuffer.byteLength;
          if (byteLength > maxEmbedBytes) {
            item.fileBase64 = null;
            item.fileUrl = url;
            item.fileSize = byteLength;
            return;
          }

          const base64 = Buffer.from(arrayBuffer).toString("base64");
          item.fileBase64 = base64;
          if (!item.fileSize) item.fileSize = byteLength;
        } catch (err) {
          clearTimeout(timeoutId);
          console.warn(`Timeout or error fetching storage item: ${item.storageId}`, err);
        }
      };

      await Promise.all(
        STORAGE_BACKED_COLLECTIONS.flatMap((key) => {
          const arr = parsed[key] as Array<any> | undefined;
          return Array.isArray(arr) ? arr.map((it) => addFileData(it)) : [];
        })
      );

      const finalString = JSON.stringify(parsed);
      const blob = new Blob([finalString], { type: "application/json" });
      const fileId = await ctx.storage.store(blob);
      await ctx.runMutation(internal.gdpr.markExportCompleted, { exportId: args.exportId, fileId });
      return null;
    } catch (err) {
      const message = err instanceof Error ? err.message : "Unknown error";
      await ctx.runMutation(internal.gdpr.markExportFailed, { exportId: args.exportId, errorMessage: message });
      return null;
    }
  },
});
