import { mutation, query } from "./_generated/server";
import { v } from "convex/values";

export const create = mutation({
    args: {
        githubUrl: v.string(),
        description: v.optional(v.string()),
        numberOfTeammates: v.number(),
        teammates: v.array(v.object({
            name: v.string(),
            role: v.string(),
            personality: v.string(),
            voiceSampleId: v.optional(v.id("_storage")),
            photoId: v.optional(v.id("_storage")),
        })),
        videoSettings: v.object({
            length: v.union(v.literal(2), v.literal(3), v.literal(5)),
            tone: v.union(v.literal("corporate"), v.literal("casual"), v.literal("technical"), v.literal("enthusiastic")),
            targetAudience: v.string(),
            includeSubtitles: v.boolean(),
            includeBRoll: v.boolean(),
            includeCharts: v.boolean(),
        }),
        screenshotIds: v.optional(v.array(v.id("_storage"))),
        userId: v.string(),
    },
    handler: async (ctx, args) => {
        const projectId = await ctx.db.insert("projects", {
            ...args,
            status: "pending",
            progress: 0,
            createdAt: Date.now(),
            updatedAt: Date.now(),
        });
        return projectId;
    },
});

export const get = query({
    args: { id: v.id("projects") },
    handler: async (ctx, args) => {
        return await ctx.db.get(args.id);
    },
});

export const generateUploadUrl = mutation(async (ctx) => {
    return await ctx.storage.generateUploadUrl();
});

export const updateStatus = mutation({
    args: {
        projectId: v.id("projects"),
        status: v.union(
            v.literal("pending"),
            v.literal("analyzing_codebase"),
            v.literal("generating_script"),
            v.literal("cloning_voices"),
            v.literal("generating_audio"),
            v.literal("generating_avatars"),
            v.literal("assembling_video"),
            v.literal("complete"),
            v.literal("error")
        ),
        progress: v.optional(v.number()),
        message: v.optional(v.string())
    },
    handler: async (ctx, args) => {
        await ctx.db.patch(args.projectId, {
            status: args.status,
            progress: args.progress,
            updatedAt: Date.now(),
        });

        // Log the update (optional but good for debugging)
        if (args.message) {
            await ctx.db.insert("processingLogs", {
                projectId: args.projectId,
                step: args.status,
                message: args.message,
                timestamp: Date.now(),
            });
        }
    },
});

export const updateScript = mutation({
    args: {
        projectId: v.id("projects"),
        conversationalScript: v.string(),
    },
    handler: async (ctx, args) => {
        await ctx.db.patch(args.projectId, {
            conversationalScript: args.conversationalScript,
            updatedAt: Date.now(),
        });
    },
});

export const completeProject = mutation({
    args: {
        projectId: v.id("projects"),
        videoUrl: v.string(),
        thumbnailUrl: v.optional(v.string()),
    },
    handler: async (ctx, args) => {
        await ctx.db.patch(args.projectId, {
            status: "complete",
            progress: 100,
            finalVideoUrl: args.videoUrl,
            thumbnailUrl: args.thumbnailUrl,
            updatedAt: Date.now(),
        });
    },
});

// Helper for HTTP action to find project by ID (if needed, though we pass ID directly)
export const internalUpdateStatus = mutation({
    args: {
        projectId: v.string(), // String because it comes from JSON
        status: v.string(),
        progress: v.optional(v.number()),
        message: v.optional(v.string())
    },
    handler: async (ctx, args) => {
        // Cast string to ID
        const id = ctx.db.normalizeId("projects", args.projectId);
        if (!id) throw new Error("Invalid Project ID");

        // Validate status
        const validStatuses = [
            "pending", "analyzing_codebase", "generating_script",
            "cloning_voices", "generating_audio", "generating_avatars",
            "assembling_video", "complete", "error"
        ];

        if (!validStatuses.includes(args.status)) {
            throw new Error("Invalid status");
        }

        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        await ctx.db.patch(id, {
            status: args.status as any,
            progress: args.progress,
            updatedAt: Date.now(),
        });
    },
});

export const getDownloadUrl = mutation({
    args: { storageId: v.id("_storage") },
    handler: async (ctx, args) => {
        return await ctx.storage.getUrl(args.storageId);
    },
});
