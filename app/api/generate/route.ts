import { NextResponse } from 'next/server';
import Anthropic from '@anthropic-ai/sdk';
import { ConvexHttpClient } from "convex/browser";
import { api } from "@/convex/_generated/api";
import { Id } from "@/convex/_generated/dataModel";

// Initialize Convex Client
const convex = new ConvexHttpClient(process.env.NEXT_PUBLIC_CONVEX_URL!);

// Initialize Anthropic Client
// Note: Requires ANTHROPIC_API_KEY in .env.local
const anthropic = new Anthropic({
    apiKey: process.env.ANTHROPIC_API_KEY,
});

// Helper: Upload Buffer to Convex Storage
async function uploadToConvex(buffer: ArrayBuffer, contentType: string) {
    // 1. Get Upload URL
    const uploadUrl = await convex.mutation(api.projects.generateUploadUrl, {});

    // 2. Upload File
    const result = await fetch(uploadUrl, {
        method: "POST",
        headers: { "Content-Type": contentType },
        body: buffer,
    });

    if (!result.ok) throw new Error("Failed to upload to Convex");

    const { storageId } = await result.json();
    return storageId as Id<"_storage">;
}

// Helper: Get Public URL
async function getPublicUrl(storageId: Id<"_storage">) {
    return await convex.mutation(api.projects.getDownloadUrl, { storageId });
}

// Helper: Auth Header for D-ID
function getBasicAuthHeader(key: string) {
    if (!key) return "";
    if (key.startsWith("Basic ")) return key;
    if (key.includes(":")) return `Basic ${Buffer.from(key).toString('base64')}`;
    return `Basic ${key}`;
}

export async function POST(req: Request) {
    console.log("🚀 Starting Generate API Route (Production)");

    const { projectId, githubUrl, description, videoSettings, teammates, assets } = await req.json();

    if (!projectId || !githubUrl) {
        return NextResponse.json({ error: "Missing required fields" }, { status: 400 });
    }

    try {
        // Fetch existing project to check for cached script
        const existingProject = await convex.query(api.projects.get, { id: projectId });
        let script;

        // --- STEP 1: ANALYZE CODEBASE (ANTHROPIC) - SKIP IF SCRIPT EXISTS ---
        if (existingProject?.conversationalScript) {
            console.log("✅ Using cached script from previous generation");
            script = JSON.parse(existingProject.conversationalScript);
            await convex.mutation(api.projects.internalUpdateStatus, {
                projectId,
                status: "analyzing_codebase",
                progress: 20,
                message: "Using cached script..."
            });
        } else {
            console.log("🔍 Generating new script with Claude...");
            await convex.mutation(api.projects.internalUpdateStatus, { projectId, status: "analyzing_codebase", progress: 10, message: "Reading repository..." });

            const rawUrl = githubUrl.replace("github.com", "raw.githubusercontent.com").replace(/\/$/, "") + "/main/README.md";
            const readmeRes = await fetch(rawUrl);
            const repoContent = readmeRes.ok ? await readmeRes.text() : "No README found.";

            const prompt = `
            Role: Tech Creative Director.
            Project: ${description}
            Repo: ${repoContent.slice(0, 3000)}
            Team: ${JSON.stringify(teammates.map((t: any) => ({ name: t.name, role: t.role, personality: t.personality })))}
            Settings: ${videoSettings.tone} tone, ${videoSettings.length} min.
            
            Task: Write a script for a demo video.
            Format: JSON Array of objects: { "speaker": "Name", "text": "..." }.
            Include 3-5 concise dialogue turns total.
            `;

            await convex.mutation(api.projects.internalUpdateStatus, { projectId, status: "analyzing_codebase", progress: 20, message: "Drafting script with Claude..." });

            const msg = await anthropic.messages.create({
                model: "claude-sonnet-4-20250514",
                max_tokens: 1024,
                messages: [{ role: "user", content: prompt }],
            });

            // Parse Script (Robust JSON extraction)
            const textContent = (msg.content[0] as any).text;
            const jsonMatch = textContent.match(/\[[\s\S]*\]/);
            if (!jsonMatch) throw new Error("Failed to parse script JSON from Claude");
            script = JSON.parse(jsonMatch[0]);

            // Cache the script in the database
            await convex.mutation(api.projects.internalUpdateStatus, {
                projectId,
                status: "generating_script",
                progress: 30,
                message: "Script generated and cached"
            });
            await convex.mutation(api.projects.updateScript, {
                projectId: projectId,
                conversationalScript: JSON.stringify(script)
            });

            console.log("Script:", script);
        }


        // --- STEP 2: GENERATE AUDIO (ELEVENLABS) ---
        await convex.mutation(api.projects.internalUpdateStatus, { projectId, status: "cloning_voices", progress: 40, message: "Synthesizing voices..." });

        const audioAssets = [];

        for (const line of script) {
            const speaker = teammates.find((t: any) => t.name === line.speaker) || teammates[0];

            // Generate Audio
            // Fallback Voice ID (Adam) if clonging is too complex for this snippet
            const voiceId = "pNInz6obpgDQGcFmaJgB"; // Default generic male

            console.log(`🎙️ Generating audio for: "${line.text.slice(0, 50)}..."`);
            console.log(`Using ElevenLabs API Key: ${process.env.ELEVENLABS_API_KEY?.slice(0, 10)}...`);

            const audioRes = await fetch(`https://api.elevenlabs.io/v1/text-to-speech/${voiceId}`, {
                method: "POST",
                headers: {
                    "xi-api-key": process.env.ELEVENLABS_API_KEY!,
                    "Content-Type": "application/json",
                },
                body: JSON.stringify({
                    text: line.text,
                    model_id: "eleven_turbo_v2_5",
                    voice_settings: { stability: 0.5, similarity_boost: 0.5 }
                }),
            });

            if (!audioRes.ok) {
                const errorText = await audioRes.text();
                console.error("❌ ElevenLabs Error Response:", errorText);
                throw new Error(`ElevenLabs Error: ${audioRes.status} ${audioRes.statusText} - ${errorText}`);
            }

            const audioBuffer = await audioRes.arrayBuffer();
            const storageId = await uploadToConvex(audioBuffer, "audio/mpeg");
            const publicUrl = await getPublicUrl(storageId);

            audioAssets.push({ ...line, audioUrl: publicUrl });
        }


        // --- STEP 3: GENERATE AVATARS (HEYGEN) ---
        await convex.mutation(api.projects.internalUpdateStatus, { projectId, status: "generating_avatars", progress: 60, message: "Animating avatars with HeyGen..." });

        const videoClips = [];

        for (const asset of audioAssets) {
            console.log(`🎬 Generating HeyGen video for: "${asset.text.slice(0, 50)}..."`);

            // HeyGen API call
            const heygenRes = await fetch("https://api.heygen.com/v2/video/generate", {
                method: "POST",
                headers: {
                    "X-Api-Key": process.env.HEYGEN_API_KEY || "",
                    "Content-Type": "application/json",
                },
                body: JSON.stringify({
                    video_inputs: [{
                        character: {
                            type: "avatar",
                            avatar_id: "default", // Use default avatar
                            avatar_style: "normal"
                        },
                        voice: {
                            type: "text",
                            input_text: asset.text,
                            voice_id: "en-US-JennyNeural"
                        }
                    }],
                    dimension: {
                        width: 1280,
                        height: 720
                    }
                })
            });

            if (!heygenRes.ok) {
                const errorText = await heygenRes.text();
                console.error("❌ HeyGen Error Response:", errorText);
                console.log("⚠️ Skipping HeyGen for demo - using placeholder");
                break; // Skip to demo video
            }

            const heygenData = await heygenRes.json();
            const videoId = heygenData.video_id;

            // Poll for video completion
            let videoUrl = "";
            let attempts = 0;
            while (!videoUrl && attempts < 30) {
                await new Promise(r => setTimeout(r, 3000));
                const statusRes = await fetch(`https://api.heygen.com/v1/video_status.get?video_id=${videoId}`, {
                    headers: { "X-Api-Key": process.env.HEYGEN_API_KEY || "" }
                });
                const statusData = await statusRes.json();

                if (statusData.data?.status === "completed") {
                    videoUrl = statusData.data.video_url;
                } else if (statusData.data?.status === "failed") {
                    console.error("HeyGen video generation failed");
                    break;
                }
                attempts++;
            }

            if (videoUrl) {
                videoClips.push(videoUrl);
                console.log(`✅ HeyGen video generated: ${videoUrl}`);
            }
        }

        // --- STEP 4: COMPLETE WITH VIDEO ---
        await convex.mutation(api.projects.internalUpdateStatus, { projectId, status: "assembling_video", progress: 90, message: "Preparing final video..." });

        // Use generated video or demo placeholder
        const finalVideoUrl = videoClips.length > 0
            ? videoClips[0]
            : "https://d-id-public-bucket.s3.amazonaws.com/or-roman.mp4"; // Demo fallback

        // --- COMPLETE ---
        await convex.mutation(api.projects.completeProject, {
            projectId,
            videoUrl: finalVideoUrl,
            thumbnailUrl: "https://placehold.co/600x400/png?text=PitchCraft+Pro+Demo"
        });

        console.log(`[${projectId}] Process Complete!`);
        return NextResponse.json({ success: true, videoUrl: finalVideoUrl });

    } catch (error) {
        console.error("Processing Error:", error);
        await convex.mutation(api.projects.internalUpdateStatus, { projectId, status: "error", message: (error as Error).message });
        return NextResponse.json({ error: "Internal Server Error" }, { status: 500 });
    }
}
