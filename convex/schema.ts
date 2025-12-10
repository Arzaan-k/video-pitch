import { defineSchema, defineTable } from "convex/server";
import { v } from "convex/values";

export default defineSchema({
    projects: defineTable({
        userId: v.string(),
        githubUrl: v.string(),
        projectName: v.optional(v.string()), // Made optional as it might not be known at creation
        description: v.optional(v.string()),

        // CODEBASE ANALYSIS
        codebaseAnalysis: v.optional(v.object({
            architecture: v.string(),
            techStack: v.array(v.string()),
            features: v.array(v.string()),
            uniqueInnovations: v.string(),
            complexity: v.string()
        })),

        // TEAM CONFIGURATION
        numberOfTeammates: v.number(), // 1-3
        teammates: v.array(v.object({
            name: v.string(),
            role: v.string(), // "CEO", "CTO", "Designer", etc.
            personality: v.string(), // "enthusiastic", "technical", "casual"
            voiceSampleId: v.optional(v.id("_storage")), // Made optional for initial creation
            photoId: v.optional(v.id("_storage")), // Made optional
            voiceId: v.optional(v.string()), // ElevenLabs voice ID
            avatarVideoUrl: v.optional(v.string()), // HeyGen/D-ID video URL
            dialogue: v.optional(v.string()) // Their part of the script
        })),

        // VIDEO CONFIGURATION
        videoSettings: v.object({
            length: v.union(v.literal(2), v.literal(3), v.literal(5)), // minutes
            tone: v.union(
                v.literal("corporate"),
                v.literal("casual"),
                v.literal("technical"),
                v.literal("enthusiastic")
            ),
            targetAudience: v.string(), // "investors", "users", "developers"
            includeSubtitles: v.boolean(),
            includeBRoll: v.boolean(),
            includeCharts: v.boolean()
        }),

        // ASSETS
        screenshotIds: v.optional(v.array(v.id("_storage"))),
        screenRecordingId: v.optional(v.id("_storage")),
        logoId: v.optional(v.id("_storage")),

        // GENERATED CONTENT
        conversationalScript: v.optional(v.string()), // Full dialogue
        audioTracks: v.optional(v.array(v.object({
            person: v.string(),
            audioId: v.id("_storage"),
            timings: v.array(v.object({
                start: v.number(),
                end: v.number(),
                text: v.string()
            }))
        }))),

        // FINAL OUTPUT
        finalVideoUrl: v.optional(v.string()),
        thumbnailUrl: v.optional(v.string()),
        duration: v.optional(v.number()),

        // STATUS TRACKING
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

        currentStep: v.optional(v.string()),
        progress: v.optional(v.number()), // 0-100
        errorMessage: v.optional(v.string()),

        createdAt: v.number(),
        updatedAt: v.number()
    }).index("by_user", ["userId"]),

    // Store processing logs
    processingLogs: defineTable({
        projectId: v.id("projects"),
        step: v.string(),
        message: v.string(),
        timestamp: v.number(),
        data: v.optional(v.any())
    }).index("by_project", ["projectId"])
});
